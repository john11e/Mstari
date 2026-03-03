import type { FastifyInstance } from 'fastify'
import { db } from '../config/database'

export async function curriculumRoutes(fastify: FastifyInstance) {

  // GET /api/v1/curriculum/levels
  fastify.get('/levels', async (request, reply) => {
    const levels = await db.query(`
      SELECT level, tier, display_name, age_range, has_pathway, is_active
      FROM curriculum_configs ORDER BY
        CASE level
          WHEN 'PP1' THEN 1 WHEN 'PP2' THEN 2
          WHEN 'G1' THEN 3 WHEN 'G2' THEN 4 WHEN 'G3' THEN 5
          WHEN 'G4' THEN 6 WHEN 'G5' THEN 7 WHEN 'G6' THEN 8
          WHEN 'G7' THEN 9 WHEN 'G8' THEN 10 WHEN 'G9' THEN 11
          WHEN 'G10' THEN 12 WHEN 'G11' THEN 13 WHEN 'G12' THEN 14
          ELSE 99 END
    `)
    return reply.send(levels.rows)
  })

  // GET /api/v1/curriculum/learning-areas?level=PP1
  fastify.get('/learning-areas', async (request: any, reply) => {
    const { level } = request.query as { level?: string }
    const areas = await db.query(`
      SELECT * FROM learning_areas
      WHERE is_active = true AND ($1::text IS NULL OR level::text = $1)
      ORDER BY display_order
    `, [level || null])
    return reply.send(areas.rows)
  })

  // GET /api/v1/curriculum/learning-areas/:id/activities
  fastify.get('/learning-areas/:id/activities', async (request: any, reply) => {
    const { id } = request.params
    const activities = await db.query(`
      SELECT * FROM learning_activities
      WHERE learning_area_id = $1 AND is_active = true
      ORDER BY display_order
    `, [id])
    return reply.send(activities.rows)
  })

  // GET /api/v1/curriculum/subjects?level=G7&pathway=STEM
  fastify.get('/subjects', async (request: any, reply) => {
    const { level, pathway, tier } = request.query as any

    const subjects = await db.query(`
      SELECT s.*, cc.tier as level_tier, cc.display_name as level_display
      FROM subjects s
      JOIN curriculum_configs cc ON cc.level = s.level
      WHERE s.is_active = true
        AND ($1::text IS NULL OR s.level::text = $1)
        AND ($2::text IS NULL OR s.pathway::text = $2)
        AND ($3::text IS NULL OR cc.tier::text = $3)
      ORDER BY cc.level, s.display_order
    `, [level || null, pathway || null, tier || null])

    return reply.send(subjects.rows)
  })

  // GET /api/v1/curriculum/subjects/:id/strands
  fastify.get('/subjects/:id/strands', async (request: any, reply) => {
    const { id } = request.params
    const strands = await db.query(`
      SELECT st.*, json_agg(
        json_build_object(
          'id', ss.id, 'name', ss.name, 'display_order', ss.display_order,
          'learning_outcomes', ss.learning_outcomes
        ) ORDER BY ss.display_order
      ) FILTER (WHERE ss.id IS NOT NULL) as sub_strands
      FROM strands st
      LEFT JOIN sub_strands ss ON ss.strand_id = st.id
      WHERE st.subject_id = $1
      GROUP BY st.id ORDER BY st.display_order
    `, [id])

    return reply.send(strands.rows)
  })

  // GET /api/v1/curriculum/programmes
  fastify.get('/programmes', async (request, reply) => {
    const programmes = await db.query(`
      SELECT p.*,
        json_agg(json_build_object(
          'id', uu.id, 'code', uu.code, 'name', uu.name,
          'type', uu.type, 'credits', uu.credits,
          'year_of_study', uu.year_of_study, 'semester', uu.semester
        ) ORDER BY uu.year_of_study, uu.semester, uu.type) as units
      FROM programmes p
      LEFT JOIN programme_units pu ON pu.programme_id = p.id
      LEFT JOIN university_units uu ON uu.id = pu.unit_id
      WHERE p.is_active = true
      GROUP BY p.id ORDER BY p.name
    `)
    return reply.send(programmes.rows)
  })

  // GET /api/v1/curriculum/resources
  fastify.get('/resources', {
    onRequest: [fastify.authenticate],
  }, async (request: any, reply) => {
    const { subjectId, type, search, limit = 20, offset = 0 } = request.query as any

    // Check if premium content requires subscription
    const user = request.user
    const isPremium = await checkPremiumAccess(user.userId, user.role)

    const resources = await db.query(`
      SELECT cr.*,
        s.name as subject_name, s.color_hex
      FROM content_resources cr
      LEFT JOIN subjects s ON s.id = cr.subject_id
      WHERE cr.is_active = true
        AND ($1::uuid IS NULL OR cr.subject_id = $1)
        AND ($2::text IS NULL OR cr.resource_type = $2)
        AND (NOT cr.is_premium OR $3 = true)
        AND ($4::text IS NULL OR
          to_tsvector('english', cr.title || ' ' || COALESCE(cr.description, ''))
          @@ plainto_tsquery('english', $4))
      ORDER BY cr.created_at DESC
      LIMIT $5 OFFSET $6
    `, [subjectId || null, type || null, isPremium, search || null, limit, offset])

    return reply.send(resources.rows)
  })

  // GET /api/v1/curriculum/pathways
  fastify.get('/pathways', async (request, reply) => {
    return reply.send([
      {
        id: 'STEM',
        name: 'STEM Pathway',
        description: 'Sciences, Mathematics, Technical and Applied subjects',
        icon: '🔬',
        color: '#1D4ED8',
        subjects: ['Mathematics', 'Biology', 'Chemistry', 'Physics', 'Computer Science', 'Technical Drawing', 'Agriculture Science'],
        careers: ['Engineer', 'Doctor', 'Scientist', 'Programmer', 'Architect', 'Data Analyst'],
      },
      {
        id: 'SOCIAL_SCIENCES',
        name: 'Social Sciences Pathway',
        description: 'Humanities, Business, Languages and Social Sciences',
        icon: '🌍',
        color: '#D97706',
        subjects: ['History & Government', 'Geography', 'Business Studies', 'Economics', 'Languages'],
        careers: ['Lawyer', 'Economist', 'Journalist', 'Diplomat', 'Social Worker', 'Teacher'],
      },
      {
        id: 'ARTS_AND_SPORTS_SCIENCE',
        name: 'Arts & Sports Science Pathway',
        description: 'Performing Arts, Visual Arts, Sports Science',
        icon: '🎨',
        color: '#7C3AED',
        subjects: ['Music', 'Fine Art & Design', 'Sports Science', 'Performing Arts', 'Drama'],
        careers: ['Athlete', 'Musician', 'Graphic Designer', 'Sports Coach', 'Arts Teacher', 'Filmmaker'],
      },
    ])
  })
}

async function checkPremiumAccess(userId: string, role: string): Promise<boolean> {
  if (['teacher', 'admin', 'super_admin'].includes(role)) return true

  const result = await db.query(`
    SELECT 1 FROM parents WHERE id = $1
    AND subscription_status = 'active'
    AND subscription_tier = 'premium'
    AND (subscription_expires_at IS NULL OR subscription_expires_at > NOW())
  `, [userId])

  return result.rows.length > 0
}
