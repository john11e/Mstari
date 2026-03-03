import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { db } from '../config/database'
import { analyticsQueue } from '../jobs/queues'

const ResultUploadSchema = z.object({
  assessmentId: z.string().uuid(),
  results: z.array(z.object({
    studentId: z.string().uuid(),
    score: z.number().min(0).max(9999),
    teacherComment: z.string().max(500).optional(),
    rubricScores: z.record(z.number()).optional(), // {strandId: score}
  })).min(1).max(500),
})

const AssessmentCreateSchema = z.object({
  title: z.string().min(3),
  type: z.enum(['FORMATIVE','SUMMATIVE','DIAGNOSTIC','CAT','END_TERM','VIRTUAL_TEST','ASSIGNMENT']),
  subjectId: z.string().uuid().optional(),
  gradeLevel: z.string(),
  classStream: z.string().optional(),
  maxScore: z.number().default(100),
  weightPercent: z.number().min(0).max(100).default(100),
  dueDate: z.string().optional(),
  term: z.number().int().min(1).max(3),
  academicYear: z.number().int(),
  instructions: z.string().optional(),
})

export async function resultsRoutes(fastify: FastifyInstance) {

  // GET /api/v1/results/student/:studentId
  fastify.get('/student/:studentId', {
    onRequest: [fastify.authenticate],
  }, async (request: any, reply) => {
    const { studentId } = request.params as { studentId: string }
    const { term, year, subjectId, limit = 50, offset = 0 } = request.query as any

    // Verify access
    await assertResultAccess(request.user, studentId, reply)

    const params: any[] = [studentId]
    let whereClause = 'ar.student_id = $1'
    let paramIdx = 2

    if (term) { whereClause += ` AND a.term = $${paramIdx++}`; params.push(term) }
    if (year) { whereClause += ` AND a.academic_year = $${paramIdx++}`; params.push(year) }
    if (subjectId) { whereClause += ` AND a.subject_id = $${paramIdx++}`; params.push(subjectId) }

    const results = await db.query(`
      SELECT
        ar.id,
        ar.score,
        ar.max_score,
        ar.percentage,
        ar.grade_letter,
        ar.teacher_comment,
        ar.rubric_scores,
        ar.submitted_at,
        a.title as assessment_title,
        a.type as assessment_type,
        a.max_score as assessment_max,
        a.term,
        a.academic_year,
        a.due_date,
        s.name as subject_name,
        s.code as subject_code,
        s.color_hex as subject_color
      FROM assessment_results ar
      JOIN assessments a ON a.id = ar.assessment_id
      LEFT JOIN subjects s ON s.id = a.subject_id
      WHERE ${whereClause}
      ORDER BY ar.submitted_at DESC
      LIMIT $${paramIdx++} OFFSET $${paramIdx}
    `, [...params, limit, offset])

    const countResult = await db.query(
      `SELECT COUNT(*) FROM assessment_results ar JOIN assessments a ON a.id = ar.assessment_id WHERE ${whereClause}`,
      params
    )

    return reply.send({
      results: results.rows,
      total: parseInt(countResult.rows[0].count),
      limit: Number(limit),
      offset: Number(offset),
    })
  })

  // GET /api/v1/results/class/:assessmentId
  // Teacher view of all results for an assessment
  fastify.get('/class/:assessmentId', {
    onRequest: [fastify.authenticate],
  }, async (request: any, reply) => {
    const { assessmentId } = request.params as { assessmentId: string }

    if (!['teacher','admin','super_admin'].includes(request.user.role)) {
      return reply.status(403).send({ error: 'Forbidden' })
    }

    const results = await db.query(`
      SELECT
        ar.id, ar.score, ar.max_score, ar.percentage, ar.grade_letter,
        ar.teacher_comment, ar.rubric_scores, ar.submitted_at,
        u.first_name, u.last_name,
        s.nemis_number,
        a.title, a.max_score as assessment_max, a.term, a.academic_year
      FROM assessment_results ar
      JOIN students s ON s.id = ar.student_id
      JOIN users u ON u.id = s.id
      JOIN assessments a ON a.id = ar.assessment_id
      WHERE ar.assessment_id = $1
      ORDER BY u.last_name, u.first_name
    `, [assessmentId])

    // Aggregate stats
    const stats = results.rows.reduce((acc, r) => {
      if (r.percentage !== null) {
        acc.scores.push(Number(r.percentage))
      }
      return acc
    }, { scores: [] as number[] })

    const avg = stats.scores.length ? stats.scores.reduce((a: number, b: number) => a + b, 0) / stats.scores.length : 0
    const highest = stats.scores.length ? Math.max(...stats.scores) : 0
    const lowest = stats.scores.length ? Math.min(...stats.scores) : 0

    return reply.send({
      results: results.rows,
      stats: {
        total: results.rows.length,
        submitted: stats.scores.length,
        averagePercentage: Math.round(avg * 100) / 100,
        highestPercentage: highest,
        lowestPercentage: lowest,
      }
    })
  })

  // POST /api/v1/results/upload
  // Teacher bulk upload results
  fastify.post('/upload', {
    onRequest: [fastify.authenticate],
  }, async (request: any, reply) => {
    if (!['teacher','admin','super_admin'].includes(request.user.role)) {
      return reply.status(403).send({ error: 'Forbidden' })
    }

    const body = ResultUploadSchema.parse(request.body)

    // Validate assessment exists and teacher has access
    const assessment = await db.query(`
      SELECT a.*, tc.teacher_id FROM assessments a
      LEFT JOIN teacher_classes tc ON tc.subject_id = a.subject_id
        AND tc.grade_level = a.grade_level AND tc.school_id = a.school_id
      WHERE a.id = $1
    `, [body.assessmentId])

    if (!assessment.rows.length) {
      return reply.status(404).send({ error: 'Assessment not found' })
    }

    const { assessment: assess } = { assessment: assessment.rows[0] }

    // Upsert results
    const errors: any[] = []
    const successful: any[] = []

    for (const result of body.results) {
      try {
        await db.query(`
          INSERT INTO assessment_results
            (assessment_id, student_id, score, max_score, teacher_comment, rubric_scores, uploaded_by)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          ON CONFLICT (assessment_id, student_id) DO UPDATE SET
            score = EXCLUDED.score,
            teacher_comment = EXCLUDED.teacher_comment,
            rubric_scores = EXCLUDED.rubric_scores,
            uploaded_by = EXCLUDED.uploaded_by,
            updated_at = NOW()
        `, [
          body.assessmentId,
          result.studentId,
          result.score,
          assess.max_score,
          result.teacherComment || null,
          result.rubricScores ? JSON.stringify(result.rubricScores) : null,
          request.user.userId,
        ])
        successful.push(result.studentId)
      } catch (err: any) {
        errors.push({ studentId: result.studentId, error: err.message })
      }
    }

    // Queue analytics recalculation for all affected students
    for (const studentId of successful) {
      await analyticsQueue.add('recalculate', {
        studentId,
        assessmentId: body.assessmentId,
        triggeredBy: 'result_upload',
      }, { delay: 2000 })
    }

    // Queue notifications for parents
    await analyticsQueue.add('notify-parents', {
      studentIds: successful,
      assessmentId: body.assessmentId,
    }, { delay: 5000 })

    return reply.send({
      success: true,
      processed: successful.length,
      errors: errors.length,
      errorDetails: errors,
    })
  })

  // POST /api/v1/results/assessments
  // Create a new assessment
  fastify.post('/assessments', {
    onRequest: [fastify.authenticate],
  }, async (request: any, reply) => {
    if (!['teacher','admin','super_admin'].includes(request.user.role)) {
      return reply.status(403).send({ error: 'Forbidden' })
    }

    const body = AssessmentCreateSchema.parse(request.body)

    const result = await db.query(`
      INSERT INTO assessments
        (title, type, subject_id, grade_level, class_stream, school_id, teacher_id,
         max_score, weight_percent, due_date, instructions, term, academic_year)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      RETURNING *
    `, [
      body.title, body.type, body.subjectId || null, body.gradeLevel,
      body.classStream || null, request.user.schoolId, request.user.userId,
      body.maxScore, body.weightPercent, body.dueDate || null,
      body.instructions || null, body.term, body.academicYear,
    ])

    return reply.status(201).send(result.rows[0])
  })

  // GET /api/v1/results/assessments
  // Teacher's assessments
  fastify.get('/assessments', {
    onRequest: [fastify.authenticate],
  }, async (request: any, reply) => {
    const { year, term, gradeLevel } = request.query as any

    const result = await db.query(`
      SELECT a.*, s.name as subject_name, s.color_hex,
        COUNT(ar.id) as submitted_count
      FROM assessments a
      LEFT JOIN subjects s ON s.id = a.subject_id
      LEFT JOIN assessment_results ar ON ar.assessment_id = a.id
      WHERE a.teacher_id = $1
        AND ($2::int IS NULL OR a.academic_year = $2)
        AND ($3::int IS NULL OR a.term = $3)
        AND ($4::text IS NULL OR a.grade_level::text = $4)
      GROUP BY a.id, s.name, s.color_hex
      ORDER BY a.created_at DESC
    `, [request.user.userId, year || null, term || null, gradeLevel || null])

    return reply.send(result.rows)
  })
}

async function assertResultAccess(user: any, studentId: string, reply: any) {
  if (user.role === 'student' && user.userId !== studentId) {
    reply.status(403).send({ error: 'Cannot view another student\'s results' })
    throw new Error('Forbidden')
  }
  if (user.role === 'parent') {
    const linked = await db.query(
      `SELECT 1 FROM parent_student_links WHERE parent_id = $1 AND student_id = $2 AND verified_at IS NOT NULL`,
      [user.userId, studentId]
    )
    if (!linked.rows.length) {
      reply.status(403).send({ error: 'Not authorised to view this student\'s results' })
      throw new Error('Forbidden')
    }
  }
}
