import Fastify from 'fastify'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import jwt from '@fastify/jwt'
import rateLimit from '@fastify/rate-limit'
import { authRoutes } from './routes/auth'
import { resultsRoutes } from './routes/results'
import { analyticsRoutes } from './routes/analytics'
import { curriculumRoutes } from './routes/curriculum'
import { assignmentsRoutes } from './routes/assignments'
import { usersRoutes } from './routes/users'
import { paymentsRoutes } from './routes/payments'
import { notificationsRoutes } from './routes/notifications'
import { uploadRoutes } from './routes/uploads'
import { db } from './config/database'
import { redis } from './config/redis'

const server = Fastify({
  logger: {
    level: process.env.LOG_LEVEL || 'info',
    transport: process.env.NODE_ENV !== 'production'
      ? { target: 'pino-pretty', options: { colorize: true } }
      : undefined,
  },
})

// ─── Plugins ─────────────────────────────────────────────────

server.register(helmet, {
  contentSecurityPolicy: false,
})

server.register(cors, {
  origin: [
    'http://localhost:3000',
    'https://mstari.co.ke',
    'https://app.mstari.co.ke',
  ],
  credentials: true,
})

server.register(jwt, {
  secret: process.env.JWT_SECRET!,
  sign: { expiresIn: '7d' },
})

server.register(rateLimit, {
  redis,
  max: 1000,
  timeWindow: '1 minute',
  keyGenerator: (request) => request.ip,
})

// ─── Decorators ───────────────────────────────────────────────

server.decorate('authenticate', async function (request: any, reply: any) {
  try {
    await request.jwtVerify()
  } catch (err) {
    reply.status(401).send({ error: 'Unauthorised', message: 'Invalid or expired token' })
  }
})

// ─── Routes ───────────────────────────────────────────────────

server.register(authRoutes,          { prefix: '/api/v1/auth' })
server.register(usersRoutes,         { prefix: '/api/v1/users' })
server.register(resultsRoutes,       { prefix: '/api/v1/results' })
server.register(analyticsRoutes,     { prefix: '/api/v1/analytics' })
server.register(curriculumRoutes,    { prefix: '/api/v1/curriculum' })
server.register(assignmentsRoutes,   { prefix: '/api/v1/assignments' })
server.register(paymentsRoutes,      { prefix: '/api/v1/payments' })
server.register(notificationsRoutes, { prefix: '/api/v1/notifications' })
server.register(uploadRoutes,        { prefix: '/api/v1/uploads' })

// ─── Health ───────────────────────────────────────────────────

server.get('/health', async () => {
  const dbOk = await db.query('SELECT 1').then(() => true).catch(() => false)
  const redisOk = await redis.ping().then(() => true).catch(() => false)
  return {
    status: dbOk && redisOk ? 'healthy' : 'degraded',
    db: dbOk ? 'ok' : 'error',
    redis: redisOk ? 'ok' : 'error',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  }
})

// ─── Start ────────────────────────────────────────────────────

const start = async () => {
  try {
    await server.listen({ port: Number(process.env.PORT || 3001), host: '0.0.0.0' })
    server.log.info('🚀 Mstari API running on port 3001')
  } catch (err) {
    server.log.error(err)
    process.exit(1)
  }
}

start()
export { server }
