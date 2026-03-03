import { Queue, Worker, Job } from 'bullmq'
import { redis } from '../config/redis'
import { db } from '../config/database'
import { sendSmsNotification } from '../utils/africas-talking'

// ─── Queue Definitions ────────────────────────────────────────

export const analyticsQueue = new Queue('analytics', {
  connection: redis,
  defaultJobOptions: {
    removeOnComplete: 100,
    removeOnFail: 200,
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
  },
})

export const uploadQueue = new Queue('uploads', {
  connection: redis,
  defaultJobOptions: {
    removeOnComplete: 50,
    removeOnFail: 100,
    attempts: 2,
  },
})

export const notificationQueue = new Queue('notifications', {
  connection: redis,
  defaultJobOptions: {
    removeOnComplete: 200,
    removeOnFail: 100,
    attempts: 3,
    backoff: { type: 'fixed', delay: 10000 },
  },
})

// ─── Analytics Worker ─────────────────────────────────────────

export const analyticsWorker = new Worker('analytics', async (job: Job) => {
  if (job.name === 'recalculate') {
    await recalculateStudentAnalytics(job.data.studentId, job.data.assessmentId)
  }

  if (job.name === 'notify-parents') {
    for (const studentId of job.data.studentIds) {
      await notificationQueue.add('result-uploaded', {
        studentId,
        assessmentId: job.data.assessmentId,
      })
    }
  }
}, { connection: redis, concurrency: 10 })

// ─── Notification Worker ──────────────────────────────────────

export const notificationWorker = new Worker('notifications', async (job: Job) => {
  if (job.name === 'result-uploaded') {
    await notifyParentsOfResult(job.data.studentId, job.data.assessmentId)
  }
  if (job.name === 'score-drop-alert') {
    await notifyScoreDrop(job.data.studentId, job.data.delta)
  }
}, { connection: redis, concurrency: 5 })

// ─── Upload Worker ────────────────────────────────────────────

export const uploadWorker = new Worker('uploads', async (job: Job) => {
  if (job.name === 'process-csv') {
    await processMarksheetCsv(job.data.jobId, job.data.fileBuffer)
  }
}, { connection: redis, concurrency: 3 })

// ─── Analytics Computation ────────────────────────────────────

async function recalculateStudentAnalytics(studentId: string, assessmentId: string) {
  const assessment = await db.query(
    'SELECT academic_year, term, subject_id FROM assessments WHERE id = $1',
    [assessmentId]
  )
  if (!assessment.rows.length) return

  const { academic_year, term, subject_id } = assessment.rows[0]

  // Get all results for this student/subject/term
  const results = await db.query(`
    SELECT ar.percentage, ar.submitted_at,
      EXTRACT(EPOCH FROM ar.submitted_at) as epoch
    FROM assessment_results ar
    JOIN assessments a ON a.id = ar.assessment_id
    WHERE ar.student_id = $1 AND a.subject_id = $2
      AND a.academic_year = $3 AND a.term = $4
      AND ar.percentage IS NOT NULL
    ORDER BY ar.submitted_at ASC
  `, [studentId, subject_id, academic_year, term])

  if (!results.rows.length) return

  const scores = results.rows.map((r: any) => Number(r.percentage))
  const epochs = results.rows.map((r: any) => Number(r.epoch))

  const rollingAvg = scores.reduce((a: number, b: number) => a + b, 0) / scores.length
  const highest = Math.max(...scores)
  const lowest = Math.min(...scores)

  // Linear regression slope
  const n = scores.length
  const trendSlope = n < 2 ? 0 : computeSlope(epochs, scores)

  // Improvement velocity (last 3 vs prev 3)
  const recent = scores.slice(-3)
  const previous = scores.slice(-6, -3)
  const recentAvg = recent.reduce((a: number, b: number) => a + b, 0) / (recent.length || 1)
  const prevAvg = previous.length ? previous.reduce((a: number, b: number) => a + b, 0) / previous.length : recentAvg
  const improvementVelocity = recentAvg - prevAvg

  // Predicted grade
  const predictedPct = Math.max(0, Math.min(100, rollingAvg + (trendSlope * 2)))
  const predictedGrade = getPredictedGrade(predictedPct)

  // Upsert snapshot
  const weekStart = getWeekStart()
  await db.query(`
    INSERT INTO analytics_snapshots
      (student_id, subject_id, academic_year, term, snapshot_week,
       rolling_avg, trend_slope, assessment_count, highest_score, lowest_score,
       predicted_grade, improvement_velocity, computed_at)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW())
    ON CONFLICT (student_id, subject_id, academic_year, term, snapshot_week)
    DO UPDATE SET
      rolling_avg = EXCLUDED.rolling_avg,
      trend_slope = EXCLUDED.trend_slope,
      assessment_count = EXCLUDED.assessment_count,
      highest_score = EXCLUDED.highest_score,
      lowest_score = EXCLUDED.lowest_score,
      predicted_grade = EXCLUDED.predicted_grade,
      improvement_velocity = EXCLUDED.improvement_velocity,
      computed_at = NOW()
  `, [studentId, subject_id, academic_year, term, weekStart,
      rollingAvg, trendSlope, n, highest, lowest, predictedGrade, improvementVelocity])

  // Alert parents if score dropped >10% from rolling average
  const latestScore = scores[scores.length - 1]
  if (latestScore < rollingAvg - 10) {
    await notificationQueue.add('score-drop-alert', {
      studentId,
      delta: latestScore - rollingAvg,
    }, { delay: 1000 })
  }
}

async function notifyParentsOfResult(studentId: string, assessmentId: string) {
  const data = await db.query(`
    SELECT
      u_parent.phone, u_parent.first_name as parent_name,
      u_student.first_name as student_name,
      ar.percentage, ar.grade_letter, a.title, s.name as subject_name
    FROM parent_student_links psl
    JOIN users u_parent ON u_parent.id = psl.parent_id
    JOIN users u_student ON u_student.id = psl.student_id
    JOIN assessment_results ar ON ar.student_id = psl.student_id AND ar.assessment_id = $2
    JOIN assessments a ON a.id = $2
    LEFT JOIN subjects s ON s.id = a.subject_id
    WHERE psl.student_id = $1 AND psl.verified_at IS NOT NULL
  `, [studentId, assessmentId])

  for (const row of data.rows) {
    const msg = `Mstari: ${row.student_name}'s ${row.subject_name || 'assessment'} result is in. Score: ${row.percentage?.toFixed(1)}% (${row.grade_letter}). Login to Mstari to view details.`
    await sendSmsNotification(row.phone, msg)

    // Also store in DB
    await db.query(`
      INSERT INTO notifications (user_id, type, title, body, sent_sms)
      SELECT id, 'result_uploaded', 'New Result Available', $1, true
      FROM users WHERE phone = $2
    `, [msg, row.phone])
  }
}

async function notifyScoreDrop(studentId: string, delta: number) {
  const data = await db.query(`
    SELECT u_parent.phone, u_parent.first_name, u_student.first_name as student_name
    FROM parent_student_links psl
    JOIN users u_parent ON u_parent.id = psl.parent_id
    JOIN users u_student ON u_student.id = psl.student_id
    WHERE psl.student_id = $1 AND psl.verified_at IS NOT NULL
  `, [studentId])

  for (const row of data.rows) {
    const msg = `Mstari Alert: ${row.student_name}'s latest score dropped ${Math.abs(delta).toFixed(1)}% below their average. Log in for details.`
    await sendSmsNotification(row.phone, msg)
  }
}

async function processMarksheetCsv(jobId: string, fileBuffer: Buffer) {
  // Stub: real implementation parses CSV, maps student IDs, validates scores
  await db.query("UPDATE bulk_upload_jobs SET status = 'processing', started_at = NOW() WHERE id = $1", [jobId])
  // ... CSV parsing logic
  await db.query("UPDATE bulk_upload_jobs SET status = 'completed', completed_at = NOW() WHERE id = $1", [jobId])
}

// ─── Helpers ──────────────────────────────────────────────────

function computeSlope(x: number[], y: number[]): number {
  const n = x.length
  const sumX = x.reduce((a, b) => a + b, 0)
  const sumY = y.reduce((a, b) => a + b, 0)
  const sumXY = x.reduce((acc, xi, i) => acc + xi * y[i], 0)
  const sumXX = x.reduce((acc, xi) => acc + xi * xi, 0)
  const denom = n * sumXX - sumX * sumX
  if (denom === 0) return 0
  return (n * sumXY - sumX * sumY) / denom
}

function getPredictedGrade(pct: number): string {
  if (pct >= 80) return 'A'
  if (pct >= 75) return 'A-'
  if (pct >= 70) return 'B+'
  if (pct >= 65) return 'B'
  if (pct >= 60) return 'B-'
  if (pct >= 55) return 'C+'
  if (pct >= 50) return 'C'
  if (pct >= 40) return 'D'
  return 'E'
}

function getWeekStart(): string {
  const d = new Date()
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1)
  d.setDate(diff)
  return d.toISOString().split('T')[0]
}
