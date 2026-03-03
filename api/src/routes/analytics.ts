import type { FastifyInstance } from 'fastify'
import { db } from '../config/database'

export async function analyticsRoutes(fastify: FastifyInstance) {

  // GET /api/v1/analytics/student/:studentId/overview
  // Main analytics snapshot for a student
  fastify.get('/student/:studentId/overview', {
    onRequest: [fastify.authenticate],
  }, async (request: any, reply) => {
    const { studentId } = request.params as { studentId: string }
    const { year, term } = request.query as { year?: string; term?: string }

    const academicYear = year ? parseInt(year) : new Date().getFullYear()

    // Rolling average and trend per subject
    const subjectMetrics = await db.query(`
      WITH ranked_results AS (
        SELECT
          ar.student_id,
          ar.percentage,
          ar.submitted_at,
          a.subject_id,
          a.term,
          a.academic_year,
          s.name as subject_name,
          s.code as subject_code,
          s.color_hex,
          ROW_NUMBER() OVER (PARTITION BY a.subject_id ORDER BY ar.submitted_at DESC) as rn
        FROM assessment_results ar
        JOIN assessments a ON a.id = ar.assessment_id
        JOIN subjects s ON s.id = a.subject_id
        WHERE ar.student_id = $1 AND a.academic_year = $2
          AND ($3::int IS NULL OR a.term = $3)
          AND ar.percentage IS NOT NULL
      ),
      rolling AS (
        SELECT
          subject_id, subject_name, subject_code, color_hex,
          AVG(percentage) as rolling_avg,
          MAX(percentage) as highest,
          MIN(percentage) as lowest,
          COUNT(*) as assessment_count,
          -- Linear regression slope (trend)
          REGR_SLOPE(percentage, EXTRACT(EPOCH FROM submitted_at)) as trend_slope
        FROM ranked_results
        GROUP BY subject_id, subject_name, subject_code, color_hex
      )
      SELECT * FROM rolling ORDER BY rolling_avg DESC
    `, [studentId, academicYear, term ? parseInt(term) : null])

    // Overall average
    const overall = await db.query(`
      SELECT
        AVG(ar.percentage) as overall_avg,
        COUNT(ar.id) as total_assessments,
        COUNT(DISTINCT a.subject_id) as subjects_assessed
      FROM assessment_results ar
      JOIN assessments a ON a.id = ar.assessment_id
      WHERE ar.student_id = $1 AND a.academic_year = $2
        AND ar.percentage IS NOT NULL
    `, [studentId, academicYear])

    // Score trend over time (for sparkline)
    const trend = await db.query(`
      SELECT
        ar.percentage,
        ar.submitted_at,
        a.type as assessment_type,
        s.name as subject_name,
        s.color_hex
      FROM assessment_results ar
      JOIN assessments a ON a.id = ar.assessment_id
      LEFT JOIN subjects s ON s.id = a.subject_id
      WHERE ar.student_id = $1 AND a.academic_year = $2
        AND ar.percentage IS NOT NULL
      ORDER BY ar.submitted_at ASC
    `, [studentId, academicYear])

    // Grade distribution (A, B, C, D, E counts)
    const gradeDistribution = await db.query(`
      SELECT grade_letter, COUNT(*) as count
      FROM assessment_results ar
      JOIN assessments a ON a.id = ar.assessment_id
      WHERE ar.student_id = $1 AND a.academic_year = $2
        AND grade_letter IS NOT NULL
      GROUP BY grade_letter ORDER BY grade_letter
    `, [studentId, academicYear])

    // Attendance correlation
    const attendance = await db.query(`
      SELECT
        COUNT(*) FILTER (WHERE is_present = true) as present_count,
        COUNT(*) as total_days,
        ROUND(COUNT(*) FILTER (WHERE is_present = true) * 100.0 / NULLIF(COUNT(*), 0), 1) as attendance_pct
      FROM attendance
      WHERE student_id = $1
    `, [studentId])

    return reply.send({
      studentId,
      academicYear,
      term: term ? parseInt(term) : null,
      overall: overall.rows[0],
      subjectMetrics: subjectMetrics.rows.map(row => ({
        ...row,
        rolling_avg: Math.round(Number(row.rolling_avg) * 10) / 10,
        trend: Number(row.trend_slope) > 0 ? 'improving' : Number(row.trend_slope) < 0 ? 'declining' : 'stable',
        trend_slope: Number(row.trend_slope),
      })),
      trendData: trend.rows,
      gradeDistribution: gradeDistribution.rows,
      attendance: attendance.rows[0],
    })
  })

  // GET /api/v1/analytics/parent/:parentId/dashboard
  // Premium parent dashboard — all children
  fastify.get('/parent/:parentId/dashboard', {
    onRequest: [fastify.authenticate],
  }, async (request: any, reply) => {
    const { parentId } = request.params as { parentId: string }

    if (request.user.userId !== parentId && request.user.role !== 'admin') {
      return reply.status(403).send({ error: 'Forbidden' })
    }

    // Fetch all verified children
    const children = await db.query(`
      SELECT
        s.id, u.first_name, u.last_name, s.grade_level, s.tier, s.pathway,
        sc.name as school_name
      FROM parent_student_links psl
      JOIN students s ON s.id = psl.student_id
      JOIN users u ON u.id = s.id
      LEFT JOIN schools sc ON sc.id = s.school_id
      WHERE psl.parent_id = $1 AND psl.verified_at IS NOT NULL
    `, [parentId])

    // For each child, get quick metrics
    const childMetrics = await Promise.all(children.rows.map(async (child) => {
      const year = new Date().getFullYear()

      const metrics = await db.query(`
        SELECT
          AVG(ar.percentage) as overall_avg,
          COUNT(ar.id) as result_count,
          MAX(ar.submitted_at) as last_result_at,
          -- Improvement velocity: compare last 3 vs previous 3 results
          AVG(ar.percentage) FILTER (WHERE ar.id IN (
            SELECT id FROM assessment_results WHERE student_id = $1
            ORDER BY submitted_at DESC LIMIT 3
          )) - AVG(ar.percentage) FILTER (WHERE ar.id IN (
            SELECT id FROM assessment_results WHERE student_id = $1
            ORDER BY submitted_at DESC LIMIT 6 OFFSET 3
          )) as improvement_velocity
        FROM assessment_results ar
        JOIN assessments a ON a.id = ar.assessment_id
        WHERE ar.student_id = $1 AND a.academic_year = $2
      `, [child.id, year])

      const recentResults = await db.query(`
        SELECT ar.percentage, ar.grade_letter, a.term, a.type,
               s.name as subject_name, s.color_hex, ar.submitted_at
        FROM assessment_results ar
        JOIN assessments a ON a.id = ar.assessment_id
        LEFT JOIN subjects s ON s.id = a.subject_id
        WHERE ar.student_id = $1
        ORDER BY ar.submitted_at DESC LIMIT 5
      `, [child.id])

      const alerts = await getStudentAlerts(child.id)

      return {
        student: child,
        metrics: {
          overall_avg: Math.round(Number(metrics.rows[0].overall_avg || 0) * 10) / 10,
          result_count: parseInt(metrics.rows[0].result_count),
          last_result_at: metrics.rows[0].last_result_at,
          improvement_velocity: Math.round(Number(metrics.rows[0].improvement_velocity || 0) * 10) / 10,
        },
        recentResults: recentResults.rows,
        alerts,
      }
    }))

    return reply.send({ children: childMetrics })
  })

  // GET /api/v1/analytics/student/:studentId/subject-heatmap
  // Subject-by-term heatmap for parent view
  fastify.get('/student/:studentId/subject-heatmap', {
    onRequest: [fastify.authenticate],
  }, async (request: any, reply) => {
    const { studentId } = request.params as { studentId: string }

    const heatmap = await db.query(`
      SELECT
        s.code as subject_code,
        s.name as subject_name,
        s.color_hex,
        a.term,
        a.academic_year,
        AVG(ar.percentage) as avg_percentage,
        COUNT(ar.id) as assessment_count
      FROM assessment_results ar
      JOIN assessments a ON a.id = ar.assessment_id
      JOIN subjects s ON s.id = a.subject_id
      WHERE ar.student_id = $1 AND ar.percentage IS NOT NULL
      GROUP BY s.code, s.name, s.color_hex, a.term, a.academic_year
      ORDER BY a.academic_year, a.term, s.name
    `, [studentId])

    return reply.send({ heatmap: heatmap.rows })
  })

  // GET /api/v1/analytics/teacher/:teacherId/class-overview
  fastify.get('/teacher/:teacherId/class-overview', {
    onRequest: [fastify.authenticate],
  }, async (request: any, reply) => {
    const { teacherId } = request.params as { teacherId: string }
    const { assessmentId } = request.query as { assessmentId?: string }

    if (!['teacher','admin','super_admin'].includes(request.user.role)) {
      return reply.status(403).send({ error: 'Forbidden' })
    }

    const classStats = await db.query(`
      SELECT
        a.grade_level, a.class_stream,
        COUNT(ar.id) as student_count,
        AVG(ar.percentage) as class_avg,
        PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY ar.percentage) as median,
        MAX(ar.percentage) as highest,
        MIN(ar.percentage) as lowest,
        COUNT(ar.id) FILTER (WHERE ar.percentage >= 50) as passing_count,
        COUNT(ar.id) FILTER (WHERE ar.percentage < 50) as failing_count
      FROM assessment_results ar
      JOIN assessments a ON a.id = ar.assessment_id
      WHERE a.teacher_id = $1
        AND ($2::uuid IS NULL OR ar.assessment_id = $2)
      GROUP BY a.grade_level, a.class_stream
    `, [teacherId, assessmentId || null])

    return reply.send({ classStats: classStats.rows })
  })
}

async function getStudentAlerts(studentId: string): Promise<any[]> {
  const alerts: any[] = []

  // Check if any recent result dropped >10% from rolling average
  const recentDrops = await db.query(`
    WITH recent_avg AS (
      SELECT AVG(percentage) as avg FROM assessment_results
      WHERE student_id = $1 ORDER BY submitted_at DESC LIMIT 5
    ),
    latest AS (
      SELECT percentage, submitted_at FROM assessment_results
      WHERE student_id = $1 ORDER BY submitted_at DESC LIMIT 1
    )
    SELECT l.percentage, r.avg,
      (l.percentage - r.avg) as delta
    FROM latest l, recent_avg r
    WHERE (l.percentage - r.avg) < -10
  `, [studentId])

  if (recentDrops.rows.length > 0) {
    alerts.push({
      type: 'score_drop',
      severity: 'warning',
      message: `Recent score dropped ${Math.abs(recentDrops.rows[0].delta).toFixed(1)}% below average`,
    })
  }

  // Overdue assignments
  const overdue = await db.query(`
    SELECT COUNT(*) as count FROM assignments a
    WHERE a.grade_level = (SELECT grade_level FROM students WHERE id = $1)
      AND a.due_date < NOW()
      AND NOT EXISTS (
        SELECT 1 FROM assignment_submissions s WHERE s.assignment_id = a.id AND s.student_id = $1
      )
  `, [studentId])

  if (parseInt(overdue.rows[0].count) > 0) {
    alerts.push({
      type: 'overdue_assignment',
      severity: 'info',
      message: `${overdue.rows[0].count} overdue assignment(s)`,
    })
  }

  return alerts
}
