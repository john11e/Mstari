'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, ArrowLeft, Loader2 } from 'lucide-react'

type Role = 'student' | 'parent' | 'teacher' | 'university'

const ROLES = [
  { id: 'student',    label: 'Student',            icon: '📚', desc: 'PP1 – Grade 12',     color: 'border-blue-300 bg-blue-50 text-blue-800' },
  { id: 'parent',     label: 'Parent / Guardian',  icon: '👨‍👩‍👧', desc: 'Manage your child\'s account', color: 'border-green-300 bg-green-50 text-green-800' },
  { id: 'teacher',    label: 'Teacher / Admin',    icon: '🏫', desc: 'Portal access',       color: 'border-purple-300 bg-purple-50 text-purple-800' },
  { id: 'university', label: 'University Student', icon: '🎓', desc: 'Higher Education',    color: 'border-amber-300 bg-amber-50 text-amber-800' },
]

export default function LoginPage() {
  const router = useRouter()
  const [role, setRole] = useState<Role>('student')
  const [step, setStep] = useState<'role' | 'credentials'>('role')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Form state
  const [phone, setPhone] = useState('+254')
  const [studentId, setStudentId] = useState('')
  const [pin, setPin] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      let endpoint = '/api/v1/auth/login/'
      let body: Record<string, string> = {}

      switch (role) {
        case 'student':
          endpoint += 'student'
          body = { phone, studentId, pin }
          break
        case 'parent':
          endpoint += 'parent'
          body = { phone, password }
          break
        case 'teacher':
          endpoint += 'teacher'
          body = { email, password }
          break
        case 'university':
          endpoint += 'university'
          body = { email, password }
          break
      }

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Login failed. Please check your credentials.')
        return
      }

      // Store token
      localStorage.setItem('mstari_token', data.token)
      localStorage.setItem('mstari_user', JSON.stringify(data.user))

      // Redirect based on role
      const redirectMap: Record<Role, string> = {
        student: '/dashboard/student',
        parent: '/dashboard/parent',
        teacher: '/dashboard/teacher',
        university: '/dashboard/student',
      }
      router.push(redirectMap[role])
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-navyDark via-brand-navy to-blue-900 flex items-center justify-center p-4">
      {/* Background decoration */}
      <div className="absolute inset-0 opacity-10"
        style={{ backgroundImage: 'radial-gradient(circle at 30% 70%, #D4A017 0%, transparent 50%)' }} />

      <div className="relative w-full max-w-md">
        {/* Card */}
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-brand-navyDark p-8 text-white">
            <Link href="/" className="inline-flex items-center gap-2 text-blue-300 hover:text-white text-sm mb-6 transition-colors">
              <ArrowLeft className="w-4 h-4" /> Back to home
            </Link>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-brand-gold flex items-center justify-center">
                <span className="text-brand-navyDark font-bold font-display">M</span>
              </div>
              <span className="font-display font-bold text-xl">Mstari</span>
            </div>
            <h1 className="font-display text-2xl font-bold mt-4 mb-1">Welcome back</h1>
            <p className="text-blue-300 text-sm">Sign in to continue your learning journey</p>
          </div>

          <div className="p-8">
            {step === 'role' ? (
              <>
                <p className="text-sm font-medium text-gray-700 mb-4">I am signing in as a…</p>
                <div className="grid grid-cols-2 gap-3 mb-6">
                  {ROLES.map(r => (
                    <button key={r.id}
                      onClick={() => setRole(r.id as Role)}
                      className={`flex flex-col items-start gap-1 p-4 rounded-2xl border-2 text-left transition-all ${
                        role === r.id ? r.color + ' border-2' : 'border-gray-100 hover:border-gray-200 bg-white'
                      }`}>
                      <span className="text-2xl">{r.icon}</span>
                      <span className="font-semibold text-sm text-gray-900">{r.label}</span>
                      <span className="text-xs text-gray-500">{r.desc}</span>
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setStep('credentials')}
                  className="w-full bg-brand-navy text-white py-3.5 rounded-xl font-semibold hover:bg-brand-navyDark transition-colors">
                  Continue as {ROLES.find(r => r.id === role)?.label}
                </button>
              </>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <button type="button" onClick={() => setStep('role')}
                  className="flex items-center gap-1 text-sm text-gray-500 hover:text-brand-navy mb-2 transition-colors">
                  <ArrowLeft className="w-3.5 h-3.5" /> Change role
                </button>

                <div className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium ${ROLES.find(r => r.id === role)?.color}`}>
                  <span>{ROLES.find(r => r.id === role)?.icon}</span>
                  Signing in as: {ROLES.find(r => r.id === role)?.label}
                </div>

                {(role === 'student') && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1.5">Parent's Phone Number</label>
                      <input type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                        placeholder="+254712345678" required
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1.5">Your 4-Digit PIN</label>
                      <input type="password" value={pin} onChange={e => setPin(e.target.value)}
                        maxLength={4} pattern="\d{4}" placeholder="••••" required
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy tracking-widest text-center text-xl" />
                    </div>
                  </>
                )}

                {(role === 'parent') && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1.5">Phone Number</label>
                      <input type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                        placeholder="+254712345678" required
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1.5">Password</label>
                      <div className="relative">
                        <input type={showPassword ? 'text' : 'password'} value={password}
                          onChange={e => setPassword(e.target.value)} required
                          placeholder="••••••••"
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy pr-10" />
                        <button type="button" onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {(role === 'teacher' || role === 'university') && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1.5">Email Address</label>
                      <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                        placeholder="name@school.ac.ke" required
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1.5">Password</label>
                      <div className="relative">
                        <input type={showPassword ? 'text' : 'password'} value={password}
                          onChange={e => setPassword(e.target.value)} required placeholder="••••••••"
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy pr-10" />
                        <button type="button" onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
                    {error}
                  </div>
                )}

                <button type="submit" disabled={loading}
                  className="w-full bg-brand-navy text-white py-3.5 rounded-xl font-semibold hover:bg-brand-navyDark transition-colors flex items-center justify-center gap-2 disabled:opacity-60">
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {loading ? 'Signing in…' : 'Sign In'}
                </button>

                <p className="text-center text-sm text-gray-600">
                  No account?{' '}
                  <Link href="/auth/signup" className="text-brand-navy font-medium hover:text-brand-navyDark">
                    Create one
                  </Link>
                </p>
              </form>
            )}
          </div>
        </div>

        <p className="text-center text-blue-300/60 text-xs mt-6">
          Pathways Edu-Tech Group · KICD CBC 2026 · Data Protection Act 2019
        </p>
      </div>
    </div>
  )
}
