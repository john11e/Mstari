import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { db } from '../config/database'
import { redis } from '../config/redis'
import { sendSmsOtp } from '../utils/africas-talking'
import { hashPin, verifyPin, hashText, encryptNationalId } from '../utils/crypto'

// ─── Schemas ──────────────────────────────────────────────────

const StudentSignupSchema = z.object({
  // Parent info (required first)
  parentNationalId: z.string().min(7).max(15),
  parentPhone: z.string().regex(/^\+2547\d{8}$/, 'Must be a valid Kenyan number (+2547XXXXXXXX)'),
  parentFirstName: z.string().min(2),
  parentLastName: z.string().min(2),
  parentEmail: z.string().email().optional(),
  // Student info
  studentFirstName: z.string().min(2),
  studentLastName: z.string().min(2),
  gradeLevel: z.enum(['PP1','PP2','G1','G2','G3','G4','G5','G6','G7','G8','G9','G10','G11','G12']),
  schoolId: z.string().uuid(),
  admissionYear: z.number().int().min(2020).max(2030),
  nemisNumber: z.string().optional(),
  loginPin: z.string().length(4).regex(/^\d{4}$/),
  pathway: z.enum(['STEM','SOCIAL_SCIENCES','ARTS_AND_SPORTS_SCIENCE']).optional(),
})

const UniversitySignupSchema = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  email: z.string().email(),
  studentNumber: z.string().min(5),
  programmeId: z.string().uuid(),
  yearOfStudy: z.number().int().min(1).max(6),
  semester: z.number().int().min(1).max(2),
  password: z.string().min(8),
})

const StudentLoginSchema = z.object({
  phone: z.string(), // parent's phone to identify
  studentId: z.string().uuid(),
  pin: z.string().length(4),
})

const ParentLoginSchema = z.object({
  phone: z.string().regex(/^\+2547\d{8}$/),
  password: z.string().min(6),
})

const TeacherLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
})

const OtpVerifySchema = z.object({
  phone: z.string(),
  otp: z.string().length(6),
  linkId: z.string().uuid(),
})

// ─── Routes ───────────────────────────────────────────────────

export async function authRoutes(fastify: FastifyInstance) {

  // POST /api/v1/auth/signup/student
  // Step 1: Initiate student signup — sends OTP to parent
  fastify.post('/signup/student', {
    schema: {
      summary: 'Initiate student account creation (requires parent verification)',
      tags: ['auth'],
    }
  }, async (request, reply) => {
    const body = StudentSignupSchema.parse(request.body)

    // Check if parent already exists
    let parentUser = await db.query(
      'SELECT u.id, p.id as parent_id FROM users u JOIN parents p ON p.id = u.id WHERE u.phone = $1',
      [body.parentPhone]
    )

    let parentId: string

    if (parentUser.rows.length === 0) {
      // Create new parent user
      const newParent = await db.query(`
        INSERT INTO users (role, first_name, last_name, phone, national_id_hash, verification_status)
        VALUES ('parent', $1, $2, $3, $4, 'pending')
        RETURNING id
      `, [body.parentFirstName, body.parentLastName, body.parentPhone, encryptNationalId(body.parentNationalId)])

      parentId = newParent.rows[0].id

      await db.query(
        'INSERT INTO parents (id, subscription_tier, subscription_status) VALUES ($1, $2, $3)',
        [parentId, 'free', 'trial']
      )
    } else {
      parentId = parentUser.rows[0].parent_id
    }

    // Create student user (unverified)
    const tier = getTier(body.gradeLevel)
    const pinHash = await hashPin(body.loginPin)

    const studentResult = await db.query(`
      INSERT INTO users (role, first_name, last_name, verification_status)
      VALUES ('student', $1, $2, 'pending') RETURNING id
    `, [body.studentFirstName, body.studentLastName])
    const studentId = studentResult.rows[0].id

    await db.query(`
      INSERT INTO students (id, grade_level, tier, school_id, admission_year, nemis_number, login_pin_hash, pathway)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `, [studentId, body.gradeLevel, tier, body.schoolId, body.admissionYear, body.nemisNumber || null, pinHash, body.pathway || null])

    // Create parent-student link (unverified)
    const otp = generateOtp()
    const otpHash = await hashText(otp)
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000) // 10 min

    const linkResult = await db.query(`
      INSERT INTO parent_student_links (parent_id, student_id, otp_hash, otp_expires_at)
      VALUES ($1, $2, $3, $4) RETURNING id
    `, [parentId, studentId, otpHash, otpExpires])

    // Send OTP via Africa's Talking
    await sendSmsOtp(body.parentPhone, otp, body.studentFirstName)

    return reply.status(201).send({
      success: true,
      linkId: linkResult.rows[0].id,
      studentId,
      message: `OTP sent to ${maskPhone(body.parentPhone)}. Valid for 10 minutes.`,
    })
  })

  // POST /api/v1/auth/verify-otp
  fastify.post('/verify-otp', async (request, reply) => {
    const body = OtpVerifySchema.parse(request.body)

    const linkResult = await db.query(`
      SELECT psl.*, u.phone as parent_phone
      FROM parent_student_links psl
      JOIN parents p ON p.id = psl.parent_id
      JOIN users u ON u.id = p.id
      WHERE psl.id = $1 AND psl.verified_at IS NULL
    `, [body.linkId])

    if (!linkResult.rows.length) {
      return reply.status(404).send({ error: 'Link not found or already verified' })
    }

    const link = linkResult.rows[0]

    if (new Date(link.otp_expires_at) < new Date()) {
      return reply.status(400).send({ error: 'OTP expired. Please request a new one.' })
    }

    const isValid = await verifyPin(body.otp, link.otp_hash)
    if (!isValid) {
      return reply.status(400).send({ error: 'Invalid OTP.' })
    }

    // Mark link as verified and activate student
    await db.query('UPDATE parent_student_links SET verified_at = NOW() WHERE id = $1', [link.id])
    await db.query('UPDATE users SET verification_status = $1 WHERE id = $2', ['verified', link.student_id])
    await db.query('UPDATE users SET verification_status = $1 WHERE id = $2', ['verified', link.parent_id])

    // Issue tokens
    const token = fastify.jwt.sign({
      userId: link.parent_id,
      role: 'parent',
      studentId: link.student_id,
    })

    return reply.send({ success: true, token, message: 'Account verified successfully!' })
  })

  // POST /api/v1/auth/signup/university
  fastify.post('/signup/university', async (request, reply) => {
    const body = UniversitySignupSchema.parse(request.body)

    const existing = await db.query('SELECT id FROM users WHERE email = $1', [body.email])
    if (existing.rows.length) {
      return reply.status(409).send({ error: 'Email already registered.' })
    }

    const passwordHash = await hashText(body.password)

    const userResult = await db.query(`
      INSERT INTO users (role, first_name, last_name, email, verification_status)
      VALUES ('university_student', $1, $2, $3, 'pending') RETURNING id
    `, [body.firstName, body.lastName, body.email])
    const userId = userResult.rows[0].id

    await db.query(`
      INSERT INTO university_students (id, student_number, programme_id, year_of_study, semester)
      VALUES ($1, $2, $3, $4, $5)
    `, [userId, body.studentNumber, body.programmeId, body.yearOfStudy, body.semester])

    // In production: send email verification
    const verifyToken = fastify.jwt.sign({ userId, purpose: 'email_verify' }, { expiresIn: '24h' })
    await redis.setex(`email_verify:${userId}`, 86400, verifyToken)

    return reply.status(201).send({
      success: true,
      message: 'Account created. Please check your email to verify your account.',
      userId,
    })
  })

  // POST /api/v1/auth/login/student
  fastify.post('/login/student', async (request, reply) => {
    const body = StudentLoginSchema.parse(request.body)

    const result = await db.query(`
      SELECT s.id, s.login_pin_hash, s.grade_level, s.tier, s.pathway, s.school_id,
             u.first_name, u.last_name, u.verification_status
      FROM students s JOIN users u ON u.id = s.id
      WHERE s.id = $1
    `, [body.studentId])

    if (!result.rows.length) {
      return reply.status(401).send({ error: 'Invalid credentials.' })
    }

    const student = result.rows[0]
    if (student.verification_status !== 'verified') {
      return reply.status(403).send({ error: 'Account not yet verified by parent.' })
    }

    const pinValid = await verifyPin(body.pin, student.login_pin_hash)
    if (!pinValid) {
      return reply.status(401).send({ error: 'Invalid PIN.' })
    }

    await db.query('UPDATE users SET last_seen_at = NOW() WHERE id = $1', [student.id])

    const token = fastify.jwt.sign({
      userId: student.id,
      role: 'student',
      gradeLevel: student.grade_level,
      tier: student.tier,
      pathway: student.pathway,
      schoolId: student.school_id,
    })

    return reply.send({
      token,
      user: {
        id: student.id,
        firstName: student.first_name,
        lastName: student.last_name,
        role: 'student',
        gradeLevel: student.grade_level,
        tier: student.tier,
        pathway: student.pathway,
      }
    })
  })

  // POST /api/v1/auth/login/parent
  fastify.post('/login/parent', async (request, reply) => {
    const body = ParentLoginSchema.parse(request.body)

    const result = await db.query(`
      SELECT u.id, u.first_name, u.last_name, u.verification_status,
             p.subscription_tier, p.subscription_status, p.subscription_expires_at
      FROM users u JOIN parents p ON p.id = u.id
      WHERE u.phone = $1
    `, [body.phone])

    if (!result.rows.length) {
      return reply.status(401).send({ error: 'Invalid credentials.' })
    }

    const parent = result.rows[0]

    // Fetch linked children
    const children = await db.query(`
      SELECT s.id, u.first_name, u.last_name, s.grade_level, s.tier, s.pathway
      FROM parent_student_links psl
      JOIN students s ON s.id = psl.student_id
      JOIN users u ON u.id = s.id
      WHERE psl.parent_id = $1 AND psl.verified_at IS NOT NULL
    `, [parent.id])

    const token = fastify.jwt.sign({
      userId: parent.id,
      role: 'parent',
      subscriptionTier: parent.subscription_tier,
    })

    return reply.send({
      token,
      user: {
        id: parent.id,
        firstName: parent.first_name,
        lastName: parent.last_name,
        role: 'parent',
        subscriptionTier: parent.subscription_tier,
        subscriptionStatus: parent.subscription_status,
      },
      children: children.rows,
    })
  })

  // POST /api/v1/auth/login/teacher
  fastify.post('/login/teacher', async (request, reply) => {
    const body = TeacherLoginSchema.parse(request.body)

    const result = await db.query(`
      SELECT u.id, u.first_name, u.last_name, u.role, t.school_id, t.staff_number, t.tsc_number, t.specialization
      FROM users u JOIN teachers t ON t.id = u.id
      WHERE u.email = $1 AND u.verification_status = 'verified'
    `, [body.email])

    if (!result.rows.length) {
      return reply.status(401).send({ error: 'Invalid credentials.' })
    }

    const teacher = result.rows[0]
    const token = fastify.jwt.sign({
      userId: teacher.id,
      role: teacher.role, // teacher or admin
      schoolId: teacher.school_id,
    })

    return reply.send({
      token,
      user: {
        id: teacher.id,
        firstName: teacher.first_name,
        lastName: teacher.last_name,
        role: teacher.role,
        schoolId: teacher.school_id,
        tscNumber: teacher.tsc_number,
        specialization: teacher.specialization,
      }
    })
  })

  // POST /api/v1/auth/refresh
  fastify.post('/refresh', { onRequest: [fastify.authenticate] }, async (request: any, reply) => {
    const user = request.user
    const newToken = fastify.jwt.sign(user)
    return reply.send({ token: newToken })
  })
}

// ─── Helpers ──────────────────────────────────────────────────

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

function maskPhone(phone: string): string {
  return phone.slice(0, 5) + '****' + phone.slice(-3)
}

function getTier(level: string): string {
  if (['PP1','PP2'].includes(level)) return 'early_years'
  if (['G1','G2','G3','G4','G5','G6'].includes(level)) return 'primary'
  if (['G7','G8','G9'].includes(level)) return 'junior'
  return 'senior'
}
