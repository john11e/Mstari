'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, BookOpen, BarChart3, FileText,
  ClipboardList, Settings, LogOut, Menu, X,
  Users, Upload, Bell, Star, GraduationCap
} from 'lucide-react'

type Role = 'student' | 'parent' | 'teacher' | 'admin' | 'university'

const NAV_ITEMS: Record<Role, { href: string; icon: any; label: string; badge?: string }[]> = {
  student: [
    { href: '/dashboard/student', icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/curriculum', icon: BookOpen, label: 'Curriculum' },
    { href: '/assignments', icon: ClipboardList, label: 'Assignments' },
    { href: '/tests', icon: FileText, label: 'Virtual Tests' },
    { href: '/results', icon: BarChart3, label: 'My Results' },
    { href: '/settings', icon: Settings, label: 'Settings' },
  ],
  parent: [
    { href: '/dashboard/parent', icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/dashboard/parent/analytics', icon: BarChart3, label: 'Analytics', badge: 'Premium' },
    { href: '/dashboard/parent/children', icon: Users, label: 'My Children' },
    { href: '/dashboard/parent/notifications', icon: Bell, label: 'Alerts' },
    { href: '/dashboard/parent/subscription', icon: Star, label: 'Subscription' },
    { href: '/settings', icon: Settings, label: 'Settings' },
  ],
  teacher: [
    { href: '/dashboard/teacher', icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/dashboard/teacher/marks', icon: Upload, label: 'Upload Marks' },
    { href: '/dashboard/teacher/assessments', icon: ClipboardList, label: 'Assessments' },
    { href: '/dashboard/teacher/assignments', icon: FileText, label: 'Assignments' },
    { href: '/dashboard/teacher/tests', icon: FileText, label: 'Virtual Tests' },
    { href: '/dashboard/teacher/analytics', icon: BarChart3, label: 'Class Analytics' },
    { href: '/settings', icon: Settings, label: 'Settings' },
  ],
  admin: [
    { href: '/dashboard/admin', icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/dashboard/admin/users', icon: Users, label: 'Users' },
    { href: '/dashboard/admin/schools', icon: GraduationCap, label: 'Schools' },
    { href: '/dashboard/admin/analytics', icon: BarChart3, label: 'Analytics' },
    { href: '/settings', icon: Settings, label: 'Settings' },
  ],
  university: [
    { href: '/dashboard/student', icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/curriculum', icon: BookOpen, label: 'Units & Courses' },
    { href: '/results', icon: BarChart3, label: 'Transcripts' },
    { href: '/settings', icon: Settings, label: 'Settings' },
  ],
}

const ROLE_THEME: Record<Role, { bg: string; accent: string; label: string; emoji: string }> = {
  student:    { bg: 'from-blue-700 to-blue-900',    accent: '#22C55E', label: 'Student Portal',     emoji: '📚' },
  parent:     { bg: 'from-green-700 to-green-900',  accent: '#D4A017', label: 'Parent Dashboard',   emoji: '👨‍👩‍👧' },
  teacher:    { bg: 'from-purple-700 to-purple-900',accent: '#F59E0B', label: 'Teacher Portal',     emoji: '🏫' },
  admin:      { bg: 'from-gray-700 to-gray-900',    accent: '#EF4444', label: 'Admin Panel',        emoji: '⚙️' },
  university: { bg: 'from-slate-700 to-slate-900',  accent: '#64748B', label: 'University Portal',  emoji: '🎓' },
}

interface Props {
  children: React.ReactNode
  role: Role
  userName?: string
}

export default function DashboardLayout({ children, role, userName = 'User' }: Props) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const pathname = usePathname()
  const theme = ROLE_THEME[role]
  const navItems = NAV_ITEMS[role]

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* ── Sidebar ──────────────────────────────────────── */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-gradient-to-b ${theme.bg} text-white transform transition-transform duration-300 lg:translate-x-0 lg:static lg:inset-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {/* Logo */}
        <div className="h-16 flex items-center gap-3 px-6 border-b border-white/10">
          <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
            <span className="text-white font-bold font-display text-sm">M</span>
          </div>
          <div>
            <span className="font-display font-bold">Mstari</span>
            <p className="text-white/50 text-[10px] leading-none">{theme.label}</p>
          </div>
          <button className="ml-auto lg:hidden p-1 rounded hover:bg-white/10" onClick={() => setSidebarOpen(false)}>
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* User info */}
        <div className="px-6 py-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-xl">
              {theme.emoji}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate">{userName}</p>
              <p className="text-white/50 text-xs capitalize">{role}</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-5 space-y-1 overflow-y-auto">
          {navItems.map(item => {
            const isActive = pathname === item.href
            return (
              <Link key={item.href} href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-white/20 text-white shadow-sm'
                    : 'text-white/60 hover:bg-white/10 hover:text-white'
                }`}>
                <item.icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-white' : ''}`} />
                <span className="flex-1">{item.label}</span>
                {item.badge && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md"
                    style={{ backgroundColor: theme.accent + '30', color: theme.accent }}>
                    {item.badge}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        {/* Logout */}
        <div className="p-4 border-t border-white/10">
          <Link href="/auth/login"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-white/50 hover:bg-white/10 hover:text-white transition-colors">
            <LogOut className="w-5 h-5" />
            Sign Out
          </Link>
        </div>
      </aside>

      {/* Overlay (mobile) */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ── Main Content ─────────────────────────────────── */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="h-16 bg-white border-b border-gray-100 flex items-center gap-4 px-4 lg:px-6 sticky top-0 z-20">
          <button className="lg:hidden p-2 rounded-lg hover:bg-gray-100" onClick={() => setSidebarOpen(true)}>
            <Menu className="w-5 h-5 text-gray-600" />
          </button>
          <div className="flex-1" />
          {/* Breadcrumb / context */}
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-400 hidden sm:block">Term 2, 2026</span>
            <div className="w-8 h-8 rounded-lg bg-brand-navy/10 flex items-center justify-center text-lg">
              {theme.emoji}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-8 overflow-auto animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  )
}
