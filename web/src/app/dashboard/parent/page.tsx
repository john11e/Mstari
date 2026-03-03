'use client'

import { useState } from 'react'
import {
  LineChart, Line, BarChart, Bar, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, ResponsiveContainer, Tooltip, XAxis, YAxis,
  CartesianGrid, Cell
} from 'recharts'
import {
  TrendingUp, TrendingDown, Minus, Bell, Star,
  BookOpen, Users, ChevronDown, AlertTriangle,
  CheckCircle2, Clock, CreditCard
} from 'lucide-react'
import DashboardLayout from '@/components/layout/DashboardLayout'

// Mock data — replaced by API calls in production
const CHILDREN = [
  { id: '1', name: 'Amani Ochieng', grade: 'Grade 8', tier: 'junior', school: 'Westlands Academy', avatar: '👦' },
  { id: '2', name: 'Zawadi Ochieng', grade: 'Grade 5', tier: 'primary', school: 'Westlands Academy', avatar: '👧' },
]

const SUBJECT_METRICS = [
  { subject: 'Mathematics',        avg: 82.4, trend: 'improving', color: '#4CAF50', grade: 'A-' },
  { subject: 'English',            avg: 76.1, trend: 'stable',    color: '#2196F3', grade: 'B+' },
  { subject: 'Integrated Science', avg: 71.8, trend: 'improving', color: '#9C27B0', grade: 'B' },
  { subject: 'Kiswahili',          avg: 68.3, trend: 'declining', color: '#FF9800', grade: 'B-' },
  { subject: 'Business Studies',   avg: 65.0, trend: 'stable',    color: '#F44336', grade: 'B-' },
  { subject: 'Pre-Technical',      avg: 59.4, trend: 'declining', color: '#795548', grade: 'C+' },
]

const TREND_DATA = [
  { week: 'Wk 1', score: 68 }, { week: 'Wk 2', score: 72 }, { week: 'Wk 3', score: 70 },
  { week: 'Wk 4', score: 75 }, { week: 'Wk 5', score: 73 }, { week: 'Wk 6', score: 79 },
  { week: 'Wk 7', score: 77 }, { week: 'Wk 8', score: 82 },
]

const HEATMAP_DATA = [
  { term: 'T1 2024', math: 70, eng: 72, sci: 68, kis: 65, bus: 60 },
  { term: 'T2 2024', math: 74, eng: 73, sci: 71, kis: 66, bus: 63 },
  { term: 'T3 2024', math: 78, eng: 75, sci: 69, kis: 67, bus: 64 },
  { term: 'T1 2025', math: 80, eng: 74, sci: 73, kis: 68, bus: 63 },
  { term: 'T2 2025', math: 82, eng: 76, sci: 72, kis: 68, bus: 65 },
]

const RADAR_DATA = [
  { strand: 'Numbers', mastery: 85 }, { strand: 'Algebra', mastery: 78 },
  { strand: 'Geometry', mastery: 72 }, { strand: 'Statistics', mastery: 80 },
  { strand: 'Measurement', mastery: 88 },
]

const ALERTS = [
  { type: 'drop', msg: 'Kiswahili score dropped 9% this week', severity: 'warning', time: '2 hrs ago' },
  { type: 'result', msg: 'New CAT result uploaded — Business Studies: 65%', severity: 'info', time: '1 day ago' },
  { type: 'assignment', msg: '1 overdue assignment: Pre-Technical Studies', severity: 'warning', time: '3 days ago' },
]

function TrendIcon({ trend }: { trend: string }) {
  if (trend === 'improving') return <TrendingUp className="w-4 h-4 text-green-500" />
  if (trend === 'declining') return <TrendingDown className="w-4 h-4 text-red-500" />
  return <Minus className="w-4 h-4 text-gray-400" />
}

function GradeChip({ grade }: { grade: string }) {
  const colors: Record<string, string> = {
    'A': 'bg-green-100 text-green-700', 'A-': 'bg-green-100 text-green-700',
    'B+': 'bg-blue-100 text-blue-700', 'B': 'bg-blue-100 text-blue-700', 'B-': 'bg-blue-100 text-blue-700',
    'C+': 'bg-amber-100 text-amber-700', 'C': 'bg-amber-100 text-amber-700',
    'D': 'bg-red-100 text-red-700', 'E': 'bg-red-100 text-red-700',
  }
  return (
    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${colors[grade] || 'bg-gray-100 text-gray-700'}`}>
      {grade}
    </span>
  )
}

function HeatCell({ value }: { value: number }) {
  const bg = value >= 75 ? 'bg-green-500' : value >= 60 ? 'bg-amber-400' : 'bg-red-400'
  return (
    <div className={`w-full h-9 rounded-lg flex items-center justify-center text-white text-xs font-semibold ${bg}`}>
      {value}%
    </div>
  )
}

export default function ParentDashboard() {
  const [activeChild, setActiveChild] = useState(0)
  const [activeTab, setActiveTab] = useState<'overview' | 'subjects' | 'heatmap' | 'competency'>('overview')

  const child = CHILDREN[activeChild]

  return (
    <DashboardLayout role="parent">
      {/* Child Selector */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-2xl font-bold text-gray-900">Parent Dashboard</h1>
          <p className="text-gray-500 text-sm mt-0.5">Track your child's academic journey</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Alerts Bell */}
          <div className="relative">
            <button className="p-2.5 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
              <Bell className="w-5 h-5 text-gray-600" />
            </button>
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
              {ALERTS.length}
            </span>
          </div>
        </div>
      </div>

      {/* Child Tabs */}
      <div className="flex gap-3 mb-8 flex-wrap">
        {CHILDREN.map((c, i) => (
          <button key={c.id} onClick={() => setActiveChild(i)}
            className={`flex items-center gap-3 px-4 py-3 rounded-2xl border-2 transition-all ${
              activeChild === i
                ? 'bg-brand-navy text-white border-brand-navy shadow-lg shadow-brand-navy/20'
                : 'bg-white border-gray-200 text-gray-700 hover:border-brand-navy/30'
            }`}>
            <span className="text-2xl">{c.avatar}</span>
            <div className="text-left">
              <p className={`font-semibold text-sm ${activeChild === i ? 'text-white' : 'text-gray-900'}`}>{c.name}</p>
              <p className={`text-xs ${activeChild === i ? 'text-blue-200' : 'text-gray-500'}`}>{c.grade} · {c.school}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Alerts */}
      <div className="space-y-2 mb-8">
        {ALERTS.map((alert, i) => (
          <div key={i} className={`flex items-start gap-3 px-4 py-3 rounded-xl border text-sm ${
            alert.severity === 'warning' ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-blue-50 border-blue-200 text-blue-800'
          }`}>
            {alert.severity === 'warning' ? <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" /> : <Bell className="w-4 h-4 mt-0.5 flex-shrink-0" />}
            <span className="flex-1">{child.name}: {alert.msg}</span>
            <span className="text-xs opacity-60 whitespace-nowrap">{alert.time}</span>
          </div>
        ))}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Overall Average', value: '73.4%', sub: '↑ +4.2% from last term', color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Improvement', value: '+4.2%', sub: 'Velocity this month', color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Assessments', value: '18', sub: 'This term', color: 'text-purple-600', bg: 'bg-purple-50' },
          { label: 'Attendance', value: '94%', sub: '47/50 days present', color: 'text-amber-600', bg: 'bg-amber-50' },
        ].map(kpi => (
          <div key={kpi.label} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <p className="text-xs text-gray-500 mb-2">{kpi.label}</p>
            <p className={`text-2xl font-bold font-display ${kpi.color}`}>{kpi.value}</p>
            <p className="text-xs text-gray-400 mt-1">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Analytics Tabs */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex border-b border-gray-100 overflow-x-auto">
          {[
            { id: 'overview', label: 'Score Trend' },
            { id: 'subjects', label: 'By Subject' },
            { id: 'heatmap', label: 'Term Heatmap' },
            { id: 'competency', label: 'Competency Map' },
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as any)}
              className={`px-6 py-4 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'text-brand-navy border-brand-navy'
                  : 'text-gray-500 border-transparent hover:text-gray-700'
              }`}>
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'overview' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-semibold text-gray-900">{child.name}'s Score Trend</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Weekly rolling average across all subjects, Term 2 2026</p>
                </div>
                <div className="flex items-center gap-2 bg-green-50 text-green-700 text-sm px-3 py-1.5 rounded-xl">
                  <TrendingUp className="w-4 h-4" />
                  Improving
                </div>
              </div>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={TREND_DATA}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="week" tick={{ fontSize: 12 }} />
                  <YAxis domain={[50, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', fontSize: 12 }}
                    formatter={(v: any) => [`${v}%`, 'Average Score']} />
                  <Line dataKey="score" stroke="#1E3A8A" strokeWidth={2.5} dot={{ r: 5, fill: '#D4A017', strokeWidth: 2, stroke: '#1E3A8A' }} activeDot={{ r: 7 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {activeTab === 'subjects' && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-6">Performance by Subject</h3>
              <div className="space-y-4">
                {SUBJECT_METRICS.map(s => (
                  <div key={s.subject} className="flex items-center gap-4">
                    <div className="w-36 text-sm text-gray-700 font-medium flex-shrink-0 truncate">{s.subject}</div>
                    <div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${s.avg}%`, backgroundColor: s.color }} />
                    </div>
                    <div className="flex items-center gap-2 w-24 justify-end flex-shrink-0">
                      <span className="text-sm font-semibold text-gray-900">{s.avg}%</span>
                      <GradeChip grade={s.grade} />
                      <TrendIcon trend={s.trend} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'heatmap' && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Subject × Term Heatmap</h3>
              <p className="text-xs text-gray-500 mb-6">Green ≥75% · Amber 60–74% · Red &lt;60%</p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="text-left py-2 pr-4 text-gray-500 font-medium text-xs">Term</th>
                      {['Math', 'English', 'Science', 'Kiswahili', 'Business'].map(h => (
                        <th key={h} className="text-center py-2 px-2 text-gray-500 font-medium text-xs">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {HEATMAP_DATA.map(row => (
                      <tr key={row.term}>
                        <td className="py-2 pr-4 text-gray-600 font-medium text-xs whitespace-nowrap">{row.term}</td>
                        {[row.math, row.eng, row.sci, row.kis, row.bus].map((v, i) => (
                          <td key={i} className="py-1 px-2">
                            <HeatCell value={v} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'competency' && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-1">Competency Mastery — Mathematics</h3>
              <p className="text-xs text-gray-500 mb-6">Per KICD CBC Strand breakdown (% mastery)</p>
              <div className="grid md:grid-cols-2 gap-8 items-center">
                <ResponsiveContainer width="100%" height={280}>
                  <RadarChart data={RADAR_DATA}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="strand" tick={{ fontSize: 12 }} />
                    <Radar name="Mastery" dataKey="mastery" stroke="#1E3A8A" fill="#1E3A8A" fillOpacity={0.2} />
                    <Tooltip formatter={(v: any) => [`${v}%`, 'Mastery']} />
                  </RadarChart>
                </ResponsiveContainer>
                <div className="space-y-4">
                  {RADAR_DATA.map(d => (
                    <div key={d.strand}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-700">{d.strand}</span>
                        <span className="font-semibold text-brand-navy">{d.mastery}%</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-brand-navy rounded-full" style={{ width: `${d.mastery}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Premium CTA */}
      <div className="mt-6 bg-gradient-to-r from-brand-navyDark to-brand-navy rounded-2xl p-6 text-white flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Star className="w-4 h-4 text-brand-gold fill-current" />
            <span className="text-sm font-semibold text-brand-gold">Mstari Premium</span>
          </div>
          <p className="font-bold text-lg">Unlock AI study recommendations & predicted grades</p>
          <p className="text-blue-200 text-sm mt-1">KES 599/month · Cancel anytime via M-Pesa</p>
        </div>
        <button className="flex-shrink-0 flex items-center gap-2 bg-brand-gold text-brand-navyDark px-5 py-3 rounded-xl font-bold text-sm hover:bg-brand-goldLight transition-colors ml-4">
          <CreditCard className="w-4 h-4" /> Upgrade
        </button>
      </div>
    </DashboardLayout>
  )
}
