'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import {
  BookOpen, BarChart3, Shield, Users, Star,
  ChevronRight, Smartphone, Globe, Award,
  GraduationCap, Brain, Palette, FlaskConical,
  ArrowRight, CheckCircle2, Menu, X
} from 'lucide-react'

const LEVELS = [
  { id: 'early', label: 'PP1–PP2', name: 'Early Years', color: '#FF8FAB', icon: '🌟', age: 'Ages 4–6' },
  { id: 'primary', label: 'Grade 1–6', name: 'Primary School', color: '#2563EB', icon: '📚', age: 'Ages 6–12' },
  { id: 'junior', label: 'Grade 7–9', name: 'Junior School', color: '#0891B2', icon: '🎯', age: 'Ages 12–15' },
  { id: 'senior', label: 'Grade 10–12', name: 'Senior School', color: '#1E3A8A', icon: '🏆', age: 'Ages 15–18' },
  { id: 'university', label: 'Year 1–4', name: 'University', color: '#1E293B', icon: '🎓', age: 'Higher Ed' },
]

const PATHWAYS = [
  {
    id: 'stem', label: 'STEM', icon: FlaskConical, color: 'from-blue-600 to-cyan-500',
    subjects: ['Mathematics', 'Biology', 'Chemistry', 'Physics', 'Computer Science'],
    careers: ['Engineer', 'Doctor', 'Data Scientist'],
  },
  {
    id: 'social', label: 'Social Sciences', icon: Globe, color: 'from-amber-500 to-orange-500',
    subjects: ['History & Government', 'Geography', 'Economics', 'Business Studies'],
    careers: ['Lawyer', 'Economist', 'Diplomat'],
  },
  {
    id: 'arts', label: 'Arts & Sports Science', icon: Palette, color: 'from-purple-600 to-pink-500',
    subjects: ['Music', 'Fine Art & Design', 'Sports Science', 'Performing Arts'],
    careers: ['Athlete', 'Musician', 'Designer'],
  },
]

const STATS = [
  { value: '500K+', label: 'Kenyan Learners' },
  { value: '15', label: 'Curriculum Levels' },
  { value: '47', label: 'Counties Served' },
  { value: '99.9%', label: 'Uptime' },
]

const FEATURES = [
  {
    icon: BarChart3,
    title: 'Real-Time Result Analytics',
    desc: 'Visual trends, subject heatmaps, and smart alerts keep parents informed and students motivated.',
    color: 'text-blue-600 bg-blue-50',
  },
  {
    icon: Shield,
    title: 'Parent-Verified Accounts',
    desc: 'Student accounts for K–G12 require National ID verification and SMS OTP — keeping minors protected.',
    color: 'text-green-600 bg-green-50',
  },
  {
    icon: Brain,
    title: 'CBC-Aligned Content',
    desc: 'Every Strand, Sub-strand, and Learning Area follows KICD 2026 guidelines to the letter.',
    color: 'text-purple-600 bg-purple-50',
  },
  {
    icon: Smartphone,
    title: 'Works Offline',
    desc: 'Downloaded content and results work without internet — critical for Kenya\'s variable connectivity.',
    color: 'text-amber-600 bg-amber-50',
  },
  {
    icon: Award,
    title: '3 Senior Pathways',
    desc: 'Dedicated STEM, Social Sciences, and Arts & Sports Science tracks with pathway-specific content.',
    color: 'text-red-600 bg-red-50',
  },
  {
    icon: Users,
    title: 'Teacher Portal',
    desc: 'Bulk mark uploads (CSV/Excel), assignment management, and virtual test creation in one place.',
    color: 'text-teal-600 bg-teal-50',
  },
]

export default function LandingPage() {
  const [activeLevel, setActiveLevel] = useState(0)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveLevel(prev => (prev + 1) % LEVELS.length)
    }, 3000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="min-h-screen bg-white">
      {/* ── Navigation ────────────────────────────────────── */}
      <nav className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-white/95 backdrop-blur-sm shadow-sm border-b border-gray-100' : 'bg-transparent'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-navy to-brand-navyLight flex items-center justify-center shadow-lg">
                <span className="text-white text-sm font-bold font-display">M</span>
              </div>
              <div>
                <span className="font-display font-bold text-xl text-brand-navyDark tracking-tight">Mstari</span>
                <p className="text-[10px] text-gray-500 leading-none -mt-0.5 hidden sm:block">Pathways Edu-Tech Group</p>
              </div>
            </div>

            {/* Desktop nav */}
            <div className="hidden lg:flex items-center gap-8">
              {['Features', 'Pathways', 'Curriculum', 'Pricing'].map(item => (
                <a key={item} href={`#${item.toLowerCase()}`}
                  className="text-sm font-medium text-gray-600 hover:text-brand-navy transition-colors">
                  {item}
                </a>
              ))}
            </div>

            <div className="hidden lg:flex items-center gap-3">
              <Link href="/auth/login"
                className="text-sm font-medium text-brand-navy hover:text-brand-navyDark transition-colors px-4 py-2">
                Sign In
              </Link>
              <Link href="/auth/signup"
                className="flex items-center gap-2 bg-brand-navy text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-navyDark transition-all shadow-lg shadow-brand-navy/20">
                Get Started <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            <button className="lg:hidden p-2 rounded-lg hover:bg-gray-100"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-gray-100 p-4 space-y-3 animate-fade-in">
            {['Features', 'Pathways', 'Curriculum', 'Pricing'].map(item => (
              <a key={item} href={`#${item.toLowerCase()}`}
                className="block py-2 text-sm font-medium text-gray-700"
                onClick={() => setMobileMenuOpen(false)}>
                {item}
              </a>
            ))}
            <div className="pt-3 border-t border-gray-100 flex flex-col gap-2">
              <Link href="/auth/login" className="text-center py-2.5 text-sm font-medium text-brand-navy border border-brand-navy rounded-xl">Sign In</Link>
              <Link href="/auth/signup" className="text-center py-2.5 text-sm font-semibold text-white bg-brand-navy rounded-xl">Get Started</Link>
            </div>
          </div>
        )}
      </nav>

      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="relative min-h-screen flex items-center overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-brand-navyDark via-brand-navy to-blue-900" />
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'radial-gradient(circle at 25% 25%, #D4A017 0%, transparent 50%), radial-gradient(circle at 75% 75%, #3B5BBD 0%, transparent 50%)' }} />
        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-5"
          style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '64px 64px' }} />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left */}
            <div className="animate-fade-in">
              <div className="inline-flex items-center gap-2 bg-brand-gold/20 border border-brand-gold/40 text-brand-goldLight px-4 py-1.5 rounded-full text-sm font-medium mb-8">
                <Star className="w-3.5 h-3.5 fill-current" />
                KICD CBC 2026 Aligned — Grade 12 Ready
              </div>

              <h1 className="font-display text-5xl lg:text-6xl xl:text-7xl font-bold text-white leading-[1.1] mb-6">
                The Blueprint<br />
                <span className="gold-gradient">for Your Future.</span>
              </h1>

              <p className="text-lg text-blue-100 leading-relaxed mb-10 max-w-xl">
                Kenya's most complete educational platform. From PP1 to University,
                Mstari delivers CBC-aligned learning, real-time analytics, and
                parent-verified accounts — built for every Kenyan learner.
              </p>

              <div className="flex flex-wrap gap-4 mb-12">
                <Link href="/auth/signup"
                  className="flex items-center gap-2 bg-brand-gold text-brand-navyDark px-7 py-3.5 rounded-xl font-bold text-base hover:bg-brand-goldLight transition-all shadow-xl shadow-brand-gold/30 animate-pulse-gold">
                  Start Learning Free <ArrowRight className="w-4 h-4" />
                </Link>
                <Link href="#features"
                  className="flex items-center gap-2 bg-white/10 border border-white/20 text-white px-7 py-3.5 rounded-xl font-semibold text-base hover:bg-white/20 transition-all backdrop-blur-sm">
                  See How It Works
                </Link>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
                {STATS.map(stat => (
                  <div key={stat.label}>
                    <div className="text-2xl font-bold text-white font-display">{stat.value}</div>
                    <div className="text-xs text-blue-300 mt-0.5">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right — Level selector */}
            <div className="hidden lg:block animate-fade-in">
              <div className="relative bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl p-6 shadow-2xl">
                <p className="text-blue-200 text-xs font-medium uppercase tracking-widest mb-5">Curriculum Coverage</p>

                <div className="space-y-3">
                  {LEVELS.map((level, i) => (
                    <button key={level.id}
                      onClick={() => setActiveLevel(i)}
                      className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all duration-300 ${
                        activeLevel === i
                          ? 'bg-white shadow-lg scale-[1.02]'
                          : 'bg-white/10 hover:bg-white/20'
                      }`}>
                      <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                        style={{ backgroundColor: activeLevel === i ? level.color + '20' : 'rgba(255,255,255,0.1)' }}>
                        {level.icon}
                      </div>
                      <div className="text-left flex-1 min-w-0">
                        <div className={`font-semibold text-sm ${activeLevel === i ? 'text-gray-900' : 'text-white'}`}>
                          {level.name}
                        </div>
                        <div className={`text-xs ${activeLevel === i ? 'text-gray-500' : 'text-blue-300'}`}>
                          {level.label} · {level.age}
                        </div>
                      </div>
                      {activeLevel === i && (
                        <CheckCircle2 className="w-5 h-5 flex-shrink-0" style={{ color: level.color }} />
                      )}
                    </button>
                  ))}
                </div>

                <div className="mt-6 pt-5 border-t border-white/20 flex items-center justify-between">
                  <div className="text-blue-200 text-xs">Available on iOS, Android & Web</div>
                  <div className="flex gap-2">
                    {['📱','💻','🌐'].map((emoji, i) => (
                      <span key={i} className="text-lg">{emoji}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ────────────────────────────────────── */}
      <section id="features" className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 text-brand-navy bg-brand-navy/10 px-4 py-1.5 rounded-full text-sm font-medium mb-4">
              Why Mstari?
            </div>
            <h2 className="font-display text-4xl lg:text-5xl font-bold text-brand-navyDark mb-4">
              Everything a Kenyan learner needs
            </h2>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              Built from the ground up for the CBC curriculum, Kenya's connectivity realities, and M-Pesa payments.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(f => (
              <div key={f.title} className="bg-white rounded-2xl p-7 border border-gray-100 card-hover">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 ${f.color}`}>
                  <f.icon className="w-6 h-6" />
                </div>
                <h3 className="font-semibold text-lg text-gray-900 mb-2">{f.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pathways ────────────────────────────────────── */}
      <section id="pathways" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 text-purple-700 bg-purple-50 px-4 py-1.5 rounded-full text-sm font-medium mb-4">
              <GraduationCap className="w-4 h-4" />
              Grade 10–12 Senior School
            </div>
            <h2 className="font-display text-4xl lg:text-5xl font-bold text-brand-navyDark mb-4">
              Three KICD Pathways
            </h2>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              Mstari supports all three CBC Senior School pathways for the landmark 2026 Grade 12 cohort.
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {PATHWAYS.map(p => (
              <div key={p.id} className="relative overflow-hidden rounded-3xl group card-hover cursor-pointer">
                <div className={`absolute inset-0 bg-gradient-to-br ${p.color} opacity-10 group-hover:opacity-20 transition-opacity`} />
                <div className="relative p-8 border border-gray-100 rounded-3xl bg-white">
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${p.color} flex items-center justify-center mb-6 shadow-lg`}>
                    <p.icon className="w-7 h-7 text-white" />
                  </div>
                  <h3 className="font-bold text-xl text-gray-900 mb-2">{p.label}</h3>
                  <p className="text-sm text-gray-500 mb-5">Pathway</p>
                  <div className="space-y-2 mb-6">
                    {p.subjects.map(s => (
                      <div key={s} className="flex items-center gap-2 text-sm text-gray-700">
                        <div className={`w-1.5 h-1.5 rounded-full bg-gradient-to-r ${p.color} flex-shrink-0`} />
                        {s}
                      </div>
                    ))}
                  </div>
                  <div className="pt-5 border-t border-gray-100">
                    <p className="text-xs text-gray-500 mb-2">Possible Careers</p>
                    <div className="flex flex-wrap gap-2">
                      {p.careers.map(c => (
                        <span key={c} className="text-xs bg-gray-100 text-gray-700 px-2.5 py-1 rounded-full">{c}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Analytics Preview ─────────────────────────── */}
      <section className="py-24 bg-brand-navyDark text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <div className="inline-flex items-center gap-2 text-brand-gold bg-brand-gold/20 px-4 py-1.5 rounded-full text-sm font-medium mb-6">
                <BarChart3 className="w-4 h-4" />
                Premium Analytics
              </div>
              <h2 className="font-display text-4xl lg:text-5xl font-bold mb-6 leading-tight">
                Parents see the full picture.
                <span className="block text-brand-gold">Always.</span>
              </h2>
              <p className="text-blue-200 text-lg leading-relaxed mb-8">
                The Mstari parent dashboard surfaces rolling averages, score trends, subject heatmaps,
                and smart alerts — so you always know how your child is progressing before report day.
              </p>
              <ul className="space-y-4">
                {[
                  'Rolling average across the last 5 assessments per subject',
                  'Visual trend (improving / stable / declining) with sparklines',
                  'Subject heatmap across all terms',
                  'Smart SMS alerts when scores drop >10% from average',
                  'Competency mastery radar chart per KICD Strand',
                ].map(item => (
                  <li key={item} className="flex items-start gap-3 text-sm text-blue-100">
                    <CheckCircle2 className="w-5 h-5 text-brand-gold flex-shrink-0 mt-0.5" />
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-10">
                <Link href="/auth/signup?role=parent"
                  className="inline-flex items-center gap-2 bg-brand-gold text-brand-navyDark px-7 py-3.5 rounded-xl font-bold hover:bg-brand-goldLight transition-all shadow-xl shadow-brand-gold/20">
                  Try Free for 14 Days <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Fake analytics card */}
            <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-6 border border-white/20">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <p className="text-sm text-blue-300">Wanjiku Kamau — Grade 8</p>
                  <p className="font-bold text-lg">Term 2, 2026 Overview</p>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-bold text-brand-gold font-display">73.4%</p>
                  <p className="text-xs text-green-400">↑ +4.2% from last term</p>
                </div>
              </div>

              {/* Fake subject bars */}
              {[
                { sub: 'Mathematics', pct: 82, color: '#22C55E' },
                { sub: 'English', pct: 76, color: '#3B82F6' },
                { sub: 'Integrated Science', pct: 71, color: '#8B5CF6' },
                { sub: 'Kiswahili', pct: 68, color: '#F59E0B' },
                { sub: 'Pre-Technical Studies', pct: 60, color: '#EF4444' },
              ].map(s => (
                <div key={s.sub} className="mb-4">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-white/80">{s.sub}</span>
                    <span className="font-semibold" style={{ color: s.color }}>{s.pct}%</span>
                  </div>
                  <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-1000"
                      style={{ width: `${s.pct}%`, backgroundColor: s.color }} />
                  </div>
                </div>
              ))}

              <div className="mt-5 pt-5 border-t border-white/20 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  <span className="text-xs text-blue-300">Updated 2 minutes ago</span>
                </div>
                <span className="text-xs text-brand-gold font-medium">View Full Report →</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────── */}
      <section className="py-24 bg-gradient-to-r from-brand-gold to-amber-400">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="font-display text-4xl lg:text-5xl font-bold text-brand-navyDark mb-4">
            Ready to write your blueprint?
          </h2>
          <p className="text-brand-navyDark/70 text-lg mb-10">
            Join thousands of Kenyan learners, parents, and teachers already on Mstari.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/auth/signup"
              className="flex items-center gap-2 bg-brand-navyDark text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-brand-navy transition-all shadow-xl">
              Create Free Account <ArrowRight className="w-5 h-5" />
            </Link>
            <Link href="/auth/signup?role=teacher"
              className="flex items-center gap-2 bg-white/80 text-brand-navyDark px-8 py-4 rounded-xl font-bold text-lg hover:bg-white transition-all">
              I'm a Teacher
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────── */}
      <footer className="bg-brand-navyDark text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-10 mb-12">
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 rounded-xl bg-brand-gold flex items-center justify-center">
                  <span className="text-brand-navyDark font-bold font-display">M</span>
                </div>
                <span className="font-display font-bold text-xl">Mstari</span>
              </div>
              <p className="text-blue-300 text-sm leading-relaxed max-w-xs">
                The Blueprint for Your Future. Kenya's comprehensive CBC/CBE educational platform,
                built by Pathways Edu-Tech Group.
              </p>
            </div>
            {[
              { title: 'Platform', links: ['Student Login', 'Parent Dashboard', 'Teacher Portal', 'University Access'] },
              { title: 'Curriculum', links: ['Early Years (PP1–PP2)', 'Primary (G1–G6)', 'Junior (G7–G9)', 'Senior (G10–G12)', 'University'] },
            ].map(col => (
              <div key={col.title}>
                <h4 className="font-semibold text-sm mb-4 text-brand-gold">{col.title}</h4>
                <ul className="space-y-2">
                  {col.links.map(link => (
                    <li key={link}><a href="#" className="text-sm text-blue-300 hover:text-white transition-colors">{link}</a></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-blue-400">
            <p>© 2026 Pathways Edu-Tech Group. All rights reserved.</p>
            <p>Aligned to KICD CBC 2026 Guidelines · Data Protection Act 2019 Compliant</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
