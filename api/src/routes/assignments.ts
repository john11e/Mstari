// assignments.ts
import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { db } from '../config/database'

const AssignmentSchema = z.object({
  title: z.string().min(3),
  description: z.string().optional(),
  subjectId: z.string().uuid().optional(),
  gradeLevel: z.string(),
  classStream: z.string().optional(),
  dueDate: z.string().datetime(),
  maxMarks: z.number().default(100),
  instructions: z.string().optional(),
  term: z.number().int().min(1).max(3),
  academicYear: z.number().int(),
})

export async function assignmentsRoutes(fastify: FastifyInstance) {
  // GET /api/v1/assignments
  fastify.get('/', { onRequest: [fastify.authenticate] }, async (request: any, reply) => {
    const user = request.user
    const { gradeLevel, classStream } = request.query as any

    let assignments

    if (user.role === 'teacher' || user.role === 'admin') {
      assignments = await db.query(`
        SELECT a.*, s.name as subject_name, s.color_hex,
          COUNT(sub.id) as submission_count
        FROM assignments a
        LEFT JOIN subjects s ON s.id = a.subject_id
        LEFT JOIN assignment_submissions sub ON sub.assignment_id = a.id
        WHERE a.teacher_id = $1
        GROUP BY a.id, s.name, s.color_hex
        ORDER BY a.due_date DESC
      `, [user.userId])
    } else if (user.role === 'student') {
      assignments = await db.query(`
        SELECT a.*, s.name as subject_name, s.color_hex,
          sub.id as my_submission_id,
          sub.submitted_at as my_submitted_at,
          sub.marks_awarded
        FROM assignments a
        LEFT JOIN subjects s ON s.id = a.subject_id
        LEFT JOIN assignment_submissions sub ON sub.assignment_id = a.id AND sub.student_id = $1
        WHERE a.grade_level::text = $2 AND a.is_published = true
          AND ($3::text IS NULL OR a.class_stream = $3)
        ORDER BY a.due_date ASC
      `, [user.userId, user.gradeLevel, classStream || null])
    } else {
      return reply.status(403).send({ error: 'Forbidden' })
    }

    return reply.send(assignments.rows)
  })

  // POST /api/v1/assignments
  fastify.post('/', { onRequest: [fastify.authenticate] }, async (request: any, reply) => {
    if (!['teacher','admin'].includes(request.user.role)) {
      return reply.status(403).send({ error: 'Forbidden' })
    }
    const body = AssignmentSchema.parse(request.body)
    const result = await db.query(`
      INSERT INTO assignments
        (title, description, subject_id, grade_level, class_stream, school_id,
         teacher_id, due_date, max_marks, instructions, is_published, term, academic_year)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,true,$11,$12)
      RETURNING *
    `, [body.title, body.description || null, body.subjectId || null, body.gradeLevel,
        body.classStream || null, request.user.schoolId, request.user.userId,
        body.dueDate, body.maxMarks, body.instructions || null, body.term, body.academicYear])
    return reply.status(201).send(result.rows[0])
  })

  // POST /api/v1/assignments/:id/submit
  fastify.post('/:id/submit', { onRequest: [fastify.authenticate] }, async (request: any, reply) => {
    if (request.user.role !== 'student') return reply.status(403).send({ error: 'Forbidden' })
    const { id } = request.params as { id: string }
    const { content } = request.body as { content?: string }

    const result = await db.query(`
      INSERT INTO assignment_submissions (assignment_id, student_id, content)
      VALUES ($1, $2, $3)
      ON CONFLICT (assignment_id, student_id) DO UPDATE SET content = EXCLUDED.content, submitted_at = NOW()
      RETURNING *
    `, [id, request.user.userId, content || null])
    return reply.status(201).send(result.rows[0])
  })
}
