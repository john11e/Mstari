// ── API Types ────────────────────────────────────────────────

export type UserRole = 'student' | 'university_student' | 'parent' | 'teacher' | 'admin' | 'super_admin'
export type VerificationStatus = 'pending' | 'verified' | 'suspended' | 'rejected'
export type CurriculumLevel = 'PP1' | 'PP2' | 'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'G6' | 'G7' | 'G8' | 'G9' | 'G10' | 'G11' | 'G12' | 'UNI_Y1' | 'UNI_Y2' | 'UNI_Y3' | 'UNI_Y4'
export type SchoolTier = 'early_years' | 'primary' | 'junior' | 'senior' | 'university'
export type Pathway = 'STEM' | 'SOCIAL_SCIENCES' | 'ARTS_AND_SPORTS_SCIENCE'
export type AssessmentType = 'FORMATIVE' | 'SUMMATIVE' | 'DIAGNOSTIC' | 'CAT' | 'END_TERM' | 'VIRTUAL_TEST' | 'ASSIGNMENT'
export type SubscriptionTier = 'free' | 'standard' | 'premium'

export interface User {
  id: string
  role: UserRole
  firstName: string
  lastName: string
  email?: string
  phone?: string
  verificationStatus: VerificationStatus
  avatarUrl?: string
  createdAt: string
}

export interface Student {
  id: string
  nemisNumber?: string
  schoolId: string
  gradeLevel: CurriculumLevel
  tier: SchoolTier
  pathway?: Pathway
  classStream?: string
  admissionYear: number
}

export interface Parent {
  id: string
  subscriptionTier: SubscriptionTier
  subscriptionStatus: string
  subscriptionExpiresAt?: string
  mpesaPhone?: string
}

export interface Teacher {
  id: string
  staffNumber?: string
  schoolId: string
  tscNumber?: string
  specialization: string[]
}

export interface School {
  id: string
  name: string
  nemisCode?: string
  county: string
  subCounty?: string
  isActive: boolean
}

export interface LearningArea {
  id: string
  code: string
  name: string
  level: 'PP1' | 'PP2'
  description?: string
  iconName?: string
  colorHex?: string
  displayOrder: number
}

export interface Subject {
  id: string
  code: string
  name: string
  shortName?: string
  level: CurriculumLevel
  pathway?: Pathway
  isCompulsory: boolean
  colorHex?: string
  displayOrder: number
}

export interface Strand {
  id: string
  subjectId: string
  name: string
  displayOrder: number
  subStrands?: SubStrand[]
}

export interface SubStrand {
  id: string
  strandId: string
  name: string
  learningOutcomes?: string[]
  displayOrder: number
}

export interface Assessment {
  id: string
  title: string
  type: AssessmentType
  subjectId?: string
  gradeLevel: CurriculumLevel
  classStream?: string
  schoolId?: string
  teacherId?: string
  academicYear: number
  term: number
  maxScore: number
  weightPercent: number
  dueDate?: string
  isPublished: boolean
  submittedCount?: number
}

export interface AssessmentResult {
  id: string
  assessmentId: string
  studentId: string
  score?: number
  maxScore: number
  percentage?: number
  gradeLetter?: string
  rubricScores?: Record<string, number>
  teacherComment?: string
  submittedAt: string
  assessment?: {
    title: string
    type: string
    term: number
    academicYear: number
    subjectName?: string
    subjectColor?: string
  }
}

export interface AnalyticsOverview {
  studentId: string
  academicYear: number
  term?: number
  overall: {
    overallAvg: number
    totalAssessments: number
    subjectsAssessed: number
  }
  subjectMetrics: SubjectMetric[]
  trendData: TrendPoint[]
  gradeDistribution: GradeCount[]
  attendance: {
    presentCount: number
    totalDays: number
    attendancePct: number
  }
}

export interface SubjectMetric {
  subjectId: string
  subjectName: string
  subjectCode: string
  colorHex?: string
  rollingAvg: number
  highest: number
  lowest: number
  assessmentCount: number
  trend: 'improving' | 'stable' | 'declining'
  trendSlope: number
}

export interface TrendPoint {
  percentage: number
  submittedAt: string
  assessmentType: string
  subjectName?: string
  colorHex?: string
}

export interface GradeCount {
  gradeLetter: string
  count: number
}

export interface UniversityUnit {
  id: string
  code: string
  name: string
  type: 'COMMON' | 'CORE' | 'ELECTIVE'
  credits: number
  yearOfStudy: number
  semester: number
  description?: string
}

export interface Programme {
  id: string
  code: string
  name: string
  shortName?: string
  faculty?: string
  durationYears: number
  units?: UniversityUnit[]
}

export interface SubscriptionPlan {
  id: string
  name: string
  tier: SubscriptionTier
  priceKes: number
  durationDays: number
  features: string[]
  isActive: boolean
}

export interface Notification {
  id: string
  userId: string
  type: string
  title: string
  body?: string
  isRead: boolean
  createdAt: string
}

// ── API Client ───────────────────────────────────────────────

export class MstariApiClient {
  private baseUrl: string
  private token: string | null = null

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl
    this.token = typeof window !== 'undefined' ? localStorage.getItem('mstari_token') : null
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
        ...options.headers,
      },
    })

    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || `HTTP ${res.status}`)
    }

    return res.json()
  }

  // Auth
  loginStudent(data: { phone: string; studentId: string; pin: string }) {
    return this.request('/api/v1/auth/login/student', { method: 'POST', body: JSON.stringify(data) })
  }

  loginParent(data: { phone: string; password: string }) {
    return this.request('/api/v1/auth/login/parent', { method: 'POST', body: JSON.stringify(data) })
  }

  loginTeacher(data: { email: string; password: string }) {
    return this.request('/api/v1/auth/login/teacher', { method: 'POST', body: JSON.stringify(data) })
  }

  // Results
  getStudentResults(studentId: string, params?: { term?: number; year?: number; subjectId?: string }) {
    const qs = new URLSearchParams(params as any).toString()
    return this.request<{ results: AssessmentResult[]; total: number }>(`/api/v1/results/student/${studentId}?${qs}`)
  }

  uploadResults(data: { assessmentId: string; results: { studentId: string; score: number }[] }) {
    return this.request('/api/v1/results/upload', { method: 'POST', body: JSON.stringify(data) })
  }

  // Analytics
  getStudentAnalytics(studentId: string, params?: { year?: number; term?: number }) {
    const qs = new URLSearchParams(params as any).toString()
    return this.request<AnalyticsOverview>(`/api/v1/analytics/student/${studentId}/overview?${qs}`)
  }

  getParentDashboard(parentId: string) {
    return this.request(`/api/v1/analytics/parent/${parentId}/dashboard`)
  }

  // Curriculum
  getLearningAreas(level?: string) {
    return this.request<LearningArea[]>(`/api/v1/curriculum/learning-areas?level=${level || ''}`)
  }

  getSubjects(params?: { level?: string; pathway?: string; tier?: string }) {
    const qs = new URLSearchParams(params as any).toString()
    return this.request<Subject[]>(`/api/v1/curriculum/subjects?${qs}`)
  }

  getProgrammes() {
    return this.request<Programme[]>('/api/v1/curriculum/programmes')
  }

  // Payments
  getPlans() {
    return this.request<SubscriptionPlan[]>('/api/v1/payments/plans')
  }

  initiatePayment(data: { planId: string; mpesaPhone: string }) {
    return this.request('/api/v1/payments/initiate', { method: 'POST', body: JSON.stringify(data) })
  }
}

export const api = new MstariApiClient(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001')
