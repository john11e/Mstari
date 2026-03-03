// users.ts
import type { FastifyInstance } from 'fastify'
import { db } from '../config/database'

export async function usersRoutes(fastify: FastifyInstance) {
  // GET /api/v1/users/me
  fastify.get('/me', { onRequest: [fastify.authenticate] }, async (request: any, reply) => {
    const result = await db.query(
      `SELECT u.id, u.role, u.first_name, u.last_name, u.email, u.phone, u.avatar_url, u.verification_status, u.last_seen_at
       FROM users u WHERE u.id = $1`,
      [request.user.userId]
    )
    if (!result.rows.length) return reply.status(404).send({ error: 'User not found' })
    return reply.send(result.rows[0])
  })

  // PATCH /api/v1/users/me
  fastify.patch('/me', { onRequest: [fastify.authenticate] }, async (request: any, reply) => {
    const { firstName, lastName, avatarUrl } = request.body as any
    const result = await db.query(
      `UPDATE users SET first_name = COALESCE($1, first_name), last_name = COALESCE($2, last_name),
       avatar_url = COALESCE($3, avatar_url), updated_at = NOW() WHERE id = $4 RETURNING *`,
      [firstName || null, lastName || null, avatarUrl || null, request.user.userId]
    )
    return reply.send(result.rows[0])
  })

  // GET /api/v1/users/students (teacher view of their class)
  fastify.get('/students', { onRequest: [fastify.authenticate] }, async (request: any, reply) => {
    if (!['teacher','admin','super_admin'].includes(request.user.role)) {
      return reply.status(403).send({ error: 'Forbidden' })
    }
    const { gradeLevel, classStream } = request.query as any
    const students = await db.query(`
      SELECT s.id, u.first_name, u.last_name, s.grade_level, s.class_stream,
             s.nemis_number, s.pathway, sc.name as school_name
      FROM students s
      JOIN users u ON u.id = s.id
      LEFT JOIN schools sc ON sc.id = s.school_id
      WHERE s.school_id = $1
        AND ($2::text IS NULL OR s.grade_level::text = $2)
        AND ($3::text IS NULL OR s.class_stream = $3)
        AND u.verification_status = 'verified'
      ORDER BY u.last_name, u.first_name
    `, [request.user.schoolId, gradeLevel || null, classStream || null])
    return reply.send(students.rows)
  })
}

// notifications.ts
export async function notificationsRoutes(fastify: FastifyInstance) {
  // GET /api/v1/notifications
  fastify.get('/', { onRequest: [fastify.authenticate] }, async (request: any, reply) => {
    const { limit = 20, offset = 0 } = request.query as any
    const result = await db.query(
      `SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
      [request.user.userId, limit, offset]
    )
    const unread = await db.query(
      `SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND is_read = false`,
      [request.user.userId]
    )
    return reply.send({ notifications: result.rows, unreadCount: parseInt(unread.rows[0].count) })
  })

  // PATCH /api/v1/notifications/:id/read
  fastify.patch('/:id/read', { onRequest: [fastify.authenticate] }, async (request: any, reply) => {
    const { id } = request.params as { id: string }
    await db.query(
      `UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2`,
      [id, request.user.userId]
    )
    return reply.send({ success: true })
  })

  // PATCH /api/v1/notifications/read-all
  fastify.patch('/read-all', { onRequest: [fastify.authenticate] }, async (request: any, reply) => {
    await db.query(`UPDATE notifications SET is_read = true WHERE user_id = $1`, [request.user.userId])
    return reply.send({ success: true })
  })
}

// uploads.ts (stub for CSV upload handling)
export async function uploadRoutes(fastify: FastifyInstance) {
  fastify.post('/marksheet', { onRequest: [fastify.authenticate] }, async (request: any, reply) => {
    if (!['teacher','admin'].includes(request.user.role)) {
      return reply.status(403).send({ error: 'Forbidden' })
    }
    // In production: use @fastify/multipart to receive the file,
    // upload to Supabase Storage, then queue a BullMQ job
    return reply.send({
      jobId: 'mock-job-id',
      status: 'queued',
      message: 'File uploaded. Processing in background. You will be notified when complete.',
    })
  })
}
