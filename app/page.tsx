'use client'

import React, { useState, useCallback, useMemo, useRef } from 'react'
import { callAIAgent, AIAgentResponse } from '@/lib/aiAgent'
import { FiSearch, FiFilter, FiDownload, FiX, FiChevronDown, FiChevronUp, FiArrowLeft, FiExternalLink, FiMail, FiUser, FiUsers, FiMapPin, FiBriefcase, FiGlobe, FiRefreshCw, FiAlertCircle, FiCheckCircle, FiMinusCircle } from 'react-icons/fi'
import { HiOutlineOfficeBuilding } from 'react-icons/hi'
import { BiBuildings } from 'react-icons/bi'

// ── Types ──────────────────────────────────────────────────────────

interface ContactResult {
  company_name: string
  industry: string
  location: string
  employee_count: string
  website: string
  founder_name: string
  founder_title: string
  founder_email: string
  contact2_name: string
  contact2_title: string
  contact2_email: string
  contact3_name: string
  contact3_title: string
  contact3_email: string
  confidence_score: string
  verification_notes: string
}

interface AgentData {
  results: ContactResult[]
  total_companies: number
  total_contacts: number
  high_confidence_count: number
  medium_confidence_count: number
  low_confidence_count: number
  search_summary: string
}

// ── Constants ──────────────────────────────────────────────────────

const MANAGER_AGENT_ID = '69984cf0abeadbdc8c20f5b4'

const INDUSTRIES = [
  'Technology', 'Healthcare', 'Finance', 'Real Estate', 'Manufacturing',
  'Education', 'Retail', 'Energy', 'Media', 'Consulting',
  'Automotive', 'Telecommunications', 'Logistics', 'Agriculture', 'Legal'
]

const JOB_TITLES = [
  'CEO', 'CTO', 'CMO', 'COO', 'CFO', 'Head of Sales',
  'VP Engineering', 'HR Manager', 'VP Marketing', 'Director of Operations'
]

const SAMPLE_RESULTS: ContactResult[] = [
  {
    company_name: 'GreenTech Solutions',
    industry: 'Technology',
    location: 'San Francisco, CA',
    employee_count: '250',
    website: 'https://greentechsolutions.com',
    founder_name: 'Sarah Chen',
    founder_title: 'CEO & Co-Founder',
    founder_email: 'sarah.chen@greentechsolutions.com',
    contact2_name: 'Marcus Rivera',
    contact2_title: 'CTO',
    contact2_email: 'marcus.r@greentechsolutions.com',
    contact3_name: 'Priya Patel',
    contact3_title: 'VP Engineering',
    contact3_email: 'priya@greentechsolutions.com',
    confidence_score: 'High',
    verification_notes: 'All emails verified via domain MX records'
  },
  {
    company_name: 'Apex Healthcare AI',
    industry: 'Healthcare',
    location: 'Boston, MA',
    employee_count: '500',
    website: 'https://apexhealthcareai.com',
    founder_name: 'Dr. James Whitfield',
    founder_title: 'CEO',
    founder_email: 'j.whitfield@apexhealthcareai.com',
    contact2_name: 'Linda Chow',
    contact2_title: 'CMO',
    contact2_email: 'linda.chow@apexhealthcareai.com',
    contact3_name: 'Robert Singh',
    contact3_title: 'Head of Sales',
    contact3_email: 'Email not found',
    confidence_score: 'Medium',
    verification_notes: 'Founder and CMO emails verified. Head of Sales email could not be confirmed.'
  },
  {
    company_name: 'FinWave Capital',
    industry: 'Finance',
    location: 'New York, NY',
    employee_count: '120',
    website: 'https://finwavecapital.com',
    founder_name: 'Daniel Okafor',
    founder_title: 'Founder & Managing Partner',
    founder_email: 'daniel@finwavecapital.com',
    contact2_name: 'Elena Rossi',
    contact2_title: 'COO',
    contact2_email: 'erossi@finwavecapital.com',
    contact3_name: 'Tom Baker',
    contact3_title: 'CFO',
    contact3_email: 'tbaker@finwavecapital.com',
    confidence_score: 'High',
    verification_notes: 'All contacts verified. Domain active.'
  },
  {
    company_name: 'EduSpark Learning',
    industry: 'Education',
    location: 'Austin, TX',
    employee_count: '80',
    website: 'https://edusparklearning.io',
    founder_name: 'Maria Gonzalez',
    founder_title: 'CEO',
    founder_email: 'maria@edusparklearning.io',
    contact2_name: 'Kevin Nguyen',
    contact2_title: 'CTO',
    contact2_email: 'kevin.n@edusparklearning.io',
    contact3_name: '',
    contact3_title: '',
    contact3_email: '',
    confidence_score: 'Low',
    verification_notes: 'Only 2 contacts found. Third contact unavailable.'
  },
  {
    company_name: 'NovaBuild Construction',
    industry: 'Real Estate',
    location: 'Chicago, IL',
    employee_count: '340',
    website: 'https://novabuild.co',
    founder_name: 'Jack Morrison',
    founder_title: 'President & Founder',
    founder_email: 'jack.morrison@novabuild.co',
    contact2_name: 'Aisha Mbeki',
    contact2_title: 'VP Operations',
    contact2_email: 'aisha.m@novabuild.co',
    contact3_name: 'Chris Tanaka',
    contact3_title: 'Director of Sales',
    contact3_email: 'chris.t@novabuild.co',
    confidence_score: 'High',
    verification_notes: 'All emails confirmed via SMTP verification'
  }
]

const SAMPLE_AGENT_DATA: AgentData = {
  results: SAMPLE_RESULTS,
  total_companies: 5,
  total_contacts: 14,
  high_confidence_count: 3,
  medium_confidence_count: 1,
  low_confidence_count: 1,
  search_summary: 'Found 5 companies across Technology, Healthcare, Finance, Education, and Real Estate industries in major US metropolitan areas. 14 decision-maker contacts identified with 3 high-confidence, 1 medium-confidence, and 1 low-confidence result.'
}

// ── Helpers ────────────────────────────────────────────────────────

function parseAgentResults(result: AIAgentResponse): { data: AgentData | null; files: any[] } {
  const files = Array.isArray(result?.module_outputs?.artifact_files)
    ? result.module_outputs!.artifact_files
    : []

  if (!result.success) return { data: null, files }

  let data = result?.response?.result

  if (data && typeof data === 'object' && !Array.isArray(data)) {
    if (Array.isArray(data.results)) {
      return {
        data: {
          results: data.results,
          total_companies: data.total_companies ?? 0,
          total_contacts: data.total_contacts ?? 0,
          high_confidence_count: data.high_confidence_count ?? 0,
          medium_confidence_count: data.medium_confidence_count ?? 0,
          low_confidence_count: data.low_confidence_count ?? 0,
          search_summary: data.search_summary ?? ''
        },
        files
      }
    }
    if (data.response && typeof data.response === 'object' && Array.isArray(data.response.results)) {
      const inner = data.response
      return {
        data: {
          results: inner.results,
          total_companies: inner.total_companies ?? 0,
          total_contacts: inner.total_contacts ?? 0,
          high_confidence_count: inner.high_confidence_count ?? 0,
          medium_confidence_count: inner.medium_confidence_count ?? 0,
          low_confidence_count: inner.low_confidence_count ?? 0,
          search_summary: inner.search_summary ?? ''
        },
        files
      }
    }
  }

  if (result.raw_response) {
    try {
      const parsed = JSON.parse(result.raw_response)
      if (Array.isArray(parsed?.results)) {
        return {
          data: {
            results: parsed.results,
            total_companies: parsed.total_companies ?? 0,
            total_contacts: parsed.total_contacts ?? 0,
            high_confidence_count: parsed.high_confidence_count ?? 0,
            medium_confidence_count: parsed.medium_confidence_count ?? 0,
            low_confidence_count: parsed.low_confidence_count ?? 0,
            search_summary: parsed.search_summary ?? ''
          },
          files
        }
      }
      if (parsed?.result && Array.isArray(parsed.result.results)) {
        const inner = parsed.result
        return {
          data: {
            results: inner.results,
            total_companies: inner.total_companies ?? 0,
            total_contacts: inner.total_contacts ?? 0,
            high_confidence_count: inner.high_confidence_count ?? 0,
            medium_confidence_count: inner.medium_confidence_count ?? 0,
            low_confidence_count: inner.low_confidence_count ?? 0,
            search_summary: inner.search_summary ?? ''
          },
          files
        }
      }
    } catch {
      // ignore parse errors
    }
  }

  return { data: null, files }
}

function getConfidenceBadge(score: string) {
  const normalized = (score ?? '').toLowerCase().trim()
  if (normalized.includes('high')) {
    return { label: 'High', bg: 'bg-emerald-100', text: 'text-emerald-700', border: 'border-emerald-200' }
  }
  if (normalized.includes('medium') || normalized.includes('med')) {
    return { label: 'Medium', bg: 'bg-amber-100', text: 'text-amber-700', border: 'border-amber-200' }
  }
  if (normalized.includes('low')) {
    return { label: 'Low', bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200' }
  }
  return { label: score || 'N/A', bg: 'bg-gray-100', text: 'text-gray-600', border: 'border-gray-200' }
}

function renderEmail(email: string | undefined) {
  if (!email || email.toLowerCase() === 'email not found' || email.toLowerCase() === 'not found' || email.trim() === '') {
    return <span className="text-gray-400 italic text-xs">Email not found</span>
  }
  return (
    <a href={`mailto:${email}`} className="text-emerald-700 hover:text-emerald-900 hover:underline text-xs break-all transition-colors duration-200">
      {email}
    </a>
  )
}

function exportToCSV(results: ContactResult[], artifactFiles: any[]) {
  if (Array.isArray(artifactFiles) && artifactFiles.length > 0 && artifactFiles[0]?.file_url) {
    window.open(artifactFiles[0].file_url, '_blank')
    return
  }

  const headers = ['Company', 'Industry', 'Location', 'Employee Count', 'Website', 'Founder Name', 'Founder Title', 'Founder Email', 'Contact 2 Name', 'Contact 2 Title', 'Contact 2 Email', 'Contact 3 Name', 'Contact 3 Title', 'Contact 3 Email', 'Confidence Score', 'Verification Notes']

  const csvRows = [headers.join(',')]
  for (const r of results) {
    csvRows.push([
      `"${(r.company_name || '').replace(/"/g, '""')}"`,
      `"${(r.industry || '').replace(/"/g, '""')}"`,
      `"${(r.location || '').replace(/"/g, '""')}"`,
      `"${(r.employee_count || '').replace(/"/g, '""')}"`,
      `"${(r.website || '').replace(/"/g, '""')}"`,
      `"${(r.founder_name || '').replace(/"/g, '""')}"`,
      `"${(r.founder_title || '').replace(/"/g, '""')}"`,
      `"${(r.founder_email || '').replace(/"/g, '""')}"`,
      `"${(r.contact2_name || '').replace(/"/g, '""')}"`,
      `"${(r.contact2_title || '').replace(/"/g, '""')}"`,
      `"${(r.contact2_email || '').replace(/"/g, '""')}"`,
      `"${(r.contact3_name || '').replace(/"/g, '""')}"`,
      `"${(r.contact3_title || '').replace(/"/g, '""')}"`,
      `"${(r.contact3_email || '').replace(/"/g, '""')}"`,
      `"${(r.confidence_score || '').replace(/"/g, '""')}"`,
      `"${(r.verification_notes || '').replace(/"/g, '""')}"`
    ].join(','))
  }

  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `feeds-contacts-export.csv`
  a.click()
  URL.revokeObjectURL(url)
}

// ── ErrorBoundary ──────────────────────────────────────────────────

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ── Sub-Components ─────────────────────────────────────────────────

function GlassCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white/75 backdrop-blur-[16px] border border-white/40 shadow-md rounded-xl ${className}`}>
      {children}
    </div>
  )
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number | string; color: string }) {
  return (
    <GlassCard className="p-5 flex items-center gap-4">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
        {icon}
      </div>
      <div>
        <div className="text-2xl font-semibold tracking-tight text-foreground">{value}</div>
        <div className="text-xs text-muted-foreground font-medium">{label}</div>
      </div>
    </GlassCard>
  )
}

function FilterTag({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100/80 text-emerald-800 text-xs font-medium border border-emerald-200/60 transition-all duration-200 hover:bg-emerald-200/80">
      {label}
      <button onClick={onRemove} className="hover:text-emerald-950 transition-colors" aria-label={`Remove ${label}`}>
        <FiX className="w-3 h-3" />
      </button>
    </span>
  )
}

function MultiSelect({ label, icon, options, selected, onChange, placeholder }: {
  label: string
  icon: React.ReactNode
  options: string[]
  selected: string[]
  onChange: (val: string[]) => void
  placeholder: string
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const toggleOption = (opt: string) => {
    if (selected.includes(opt)) {
      onChange(selected.filter(s => s !== opt))
    } else {
      onChange([...selected, opt])
    }
  }

  return (
    <div className="relative" ref={containerRef}>
      <label className="block text-xs font-medium text-muted-foreground mb-1.5 tracking-wide">{label}</label>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-3 py-2.5 bg-white/80 border border-border rounded-xl text-sm text-foreground hover:border-emerald-300 focus:outline-none focus:ring-2 focus:ring-ring/30 transition-all duration-200"
      >
        <span className="text-muted-foreground">{icon}</span>
        <span className={`flex-1 text-left truncate ${selected.length === 0 ? 'text-muted-foreground' : 'text-foreground'}`}>
          {selected.length === 0 ? placeholder : `${selected.length} selected`}
        </span>
        {open ? <FiChevronUp className="w-4 h-4 text-muted-foreground" /> : <FiChevronDown className="w-4 h-4 text-muted-foreground" />}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute z-50 mt-1 w-full bg-white border border-border rounded-xl shadow-lg max-h-56 overflow-y-auto py-1">
            {options.map(opt => (
              <button
                key={opt}
                type="button"
                onClick={() => toggleOption(opt)}
                className={`w-full text-left px-3 py-2 text-sm hover:bg-emerald-50 transition-colors flex items-center gap-2 ${selected.includes(opt) ? 'bg-emerald-50 text-emerald-800 font-medium' : 'text-foreground'}`}
              >
                <span className={`w-4 h-4 rounded border flex items-center justify-center text-xs ${selected.includes(opt) ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-gray-300'}`}>
                  {selected.includes(opt) && <FiCheckCircle className="w-3 h-3" />}
                </span>
                {opt}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function SkeletonLoader() {
  return (
    <div className="space-y-3 mt-6">
      <div className="flex items-center gap-3 mb-4">
        <FiRefreshCw className="w-5 h-5 text-emerald-600 animate-spin" />
        <span className="text-sm text-muted-foreground font-medium">Searching companies and extracting contacts... This may take a few minutes.</span>
      </div>
      {[...Array(8)].map((_, i) => (
        <div key={i} className="h-14 rounded-xl bg-muted/50 animate-pulse" style={{ animationDelay: `${i * 120}ms` }} />
      ))}
    </div>
  )
}

function SortHeader({ label, field, currentField, direction, onSort }: {
  label: string
  field: string
  currentField: string
  direction: 'asc' | 'desc'
  onSort: (field: string) => void
}) {
  const isActive = currentField === field
  return (
    <button onClick={() => onSort(field)} className="flex items-center gap-1 group hover:text-foreground transition-colors text-left">
      <span>{label}</span>
      <span className={`transition-opacity ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-50'}`}>
        {isActive && direction === 'asc' ? <FiChevronUp className="w-3 h-3" /> : <FiChevronDown className="w-3 h-3" />}
      </span>
    </button>
  )
}

function AgentStatusPanel({ isActive }: { isActive: boolean }) {
  return (
    <GlassCard className="p-4 mt-8">
      <div className="flex items-center gap-3 mb-2">
        <BiBuildings className="w-4 h-4 text-emerald-600" />
        <span className="text-xs font-semibold text-foreground tracking-wide uppercase">Agent Status</span>
      </div>
      <div className="flex items-center gap-3 py-2 px-3 bg-white/50 rounded-lg">
        <div className={`w-2.5 h-2.5 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-gray-300'}`} />
        <div className="flex-1">
          <div className="text-xs font-medium text-foreground">Contact Discovery Manager</div>
          <div className="text-[10px] text-muted-foreground">Coordinates company search, contact extraction, and email verification</div>
        </div>
        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
          {isActive ? 'Processing' : 'Idle'}
        </span>
      </div>
    </GlassCard>
  )
}

// ── Main Page ──────────────────────────────────────────────────────

export default function Page() {
  // View state
  const [view, setView] = useState<'search' | 'results'>('search')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<ContactResult[]>([])
  const [agentData, setAgentData] = useState<AgentData | null>(null)
  const [artifactFiles, setArtifactFiles] = useState<any[]>([])
  const [sampleMode, setSampleMode] = useState(false)

  // Search filters
  const [searchKeyword, setSearchKeyword] = useState('')
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>([])
  const [locationInput, setLocationInput] = useState('')
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [companySizeMin, setCompanySizeMin] = useState('')
  const [companySizeMax, setCompanySizeMax] = useState('')
  const [revenueRange, setRevenueRange] = useState('')
  const [targetTitles, setTargetTitles] = useState<string[]>([])

  // Sort state
  const [sortField, setSortField] = useState<string>('confidence_score')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')

  // Active agent tracking
  const [activeAgent, setActiveAgent] = useState(false)

  // Compute active filters
  const activeFilters = useMemo(() => {
    const filters: { key: string; label: string }[] = []
    if (searchKeyword.trim()) filters.push({ key: 'keyword', label: `"${searchKeyword.trim()}"` })
    selectedIndustries.forEach(ind => filters.push({ key: `ind-${ind}`, label: ind }))
    if (locationInput.trim()) filters.push({ key: 'location', label: locationInput.trim() })
    if (companySizeMin || companySizeMax) {
      filters.push({ key: 'size', label: `${companySizeMin || '1'}-${companySizeMax || '10000+'} employees` })
    }
    if (revenueRange) filters.push({ key: 'revenue', label: revenueRange })
    targetTitles.forEach(t => filters.push({ key: `title-${t}`, label: t }))
    return filters
  }, [searchKeyword, selectedIndustries, locationInput, companySizeMin, companySizeMax, revenueRange, targetTitles])

  const removeFilter = useCallback((key: string) => {
    if (key === 'keyword') setSearchKeyword('')
    else if (key.startsWith('ind-')) setSelectedIndustries(prev => prev.filter(i => `ind-${i}` !== key))
    else if (key === 'location') setLocationInput('')
    else if (key === 'size') { setCompanySizeMin(''); setCompanySizeMax('') }
    else if (key === 'revenue') setRevenueRange('')
    else if (key.startsWith('title-')) setTargetTitles(prev => prev.filter(t => `title-${t}` !== key))
  }, [])

  const clearAllFilters = useCallback(() => {
    setSearchKeyword('')
    setSelectedIndustries([])
    setLocationInput('')
    setCompanySizeMin('')
    setCompanySizeMax('')
    setRevenueRange('')
    setTargetTitles([])
  }, [])

  // Sorted results
  const displayResults = useMemo(() => {
    const data = sampleMode && view === 'results' && results.length === 0 ? SAMPLE_RESULTS : results
    if (!Array.isArray(data) || data.length === 0) return []

    const sorted = [...data].sort((a, b) => {
      const aVal = (a as any)[sortField] ?? ''
      const bVal = (b as any)[sortField] ?? ''

      if (sortField === 'confidence_score') {
        const order: Record<string, number> = { high: 3, medium: 2, med: 2, low: 1 }
        const aScore = order[(aVal as string).toLowerCase()] ?? 0
        const bScore = order[(bVal as string).toLowerCase()] ?? 0
        return sortDirection === 'asc' ? aScore - bScore : bScore - aScore
      }

      if (sortField === 'employee_count') {
        const aNum = parseInt(String(aVal).replace(/\D/g, '')) || 0
        const bNum = parseInt(String(bVal).replace(/\D/g, '')) || 0
        return sortDirection === 'asc' ? aNum - bNum : bNum - aNum
      }

      const aStr = String(aVal).toLowerCase()
      const bStr = String(bVal).toLowerCase()
      return sortDirection === 'asc' ? aStr.localeCompare(bStr) : bStr.localeCompare(aStr)
    })

    return sorted
  }, [results, sortField, sortDirection, sampleMode, view])

  const displayAgentData = useMemo(() => {
    if (sampleMode && !agentData && view === 'results') return SAMPLE_AGENT_DATA
    return agentData
  }, [agentData, sampleMode, view])

  const handleSort = useCallback((field: string) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('desc')
    }
  }, [sortField])

  const handleSearch = useCallback(async () => {
    if (!searchKeyword.trim() && selectedIndustries.length === 0 && !locationInput.trim() && targetTitles.length === 0) {
      setError('Please enter at least one search keyword, industry, location, or target title to search.')
      return
    }

    setLoading(true)
    setError(null)
    setActiveAgent(true)

    const messageParts: string[] = ['Find decision-maker contacts for companies matching these criteria:']
    if (selectedIndustries.length > 0) messageParts.push(`- Industry: ${selectedIndustries.join(', ')}`)
    if (locationInput.trim()) messageParts.push(`- Location: ${locationInput.trim()}`)
    if (companySizeMin || companySizeMax) messageParts.push(`- Company Size: ${companySizeMin || '1'} to ${companySizeMax || '10000+'} employees`)
    if (revenueRange) messageParts.push(`- Revenue Range: ${revenueRange}`)
    if (targetTitles.length > 0) messageParts.push(`- Target Job Titles: ${targetTitles.join(', ')}`)
    if (searchKeyword.trim()) messageParts.push(`- Keywords: ${searchKeyword.trim()}`)

    const message = messageParts.join('\n')

    try {
      const result: AIAgentResponse = await callAIAgent(message, MANAGER_AGENT_ID)
      setActiveAgent(false)

      const { data, files } = parseAgentResults(result)

      if (data && Array.isArray(data.results) && data.results.length > 0) {
        setResults(data.results)
        setAgentData(data)
        setArtifactFiles(files)
        setView('results')
        setError(null)
      } else if (result.success) {
        setResults([])
        setAgentData(data)
        setArtifactFiles(files)
        setView('results')
        setError(null)
      } else {
        setError(result.error || result?.response?.message || 'Failed to retrieve contacts. Please try again.')
      }
    } catch (err) {
      setActiveAgent(false)
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgent(false)
    }
  }, [searchKeyword, selectedIndustries, locationInput, companySizeMin, companySizeMax, revenueRange, targetTitles])

  const handleRefineSearch = useCallback(() => {
    setView('search')
    setError(null)
  }, [])

  const handleRetry = useCallback(() => {
    setError(null)
    handleSearch()
  }, [handleSearch])

  return (
    <ErrorBoundary>
      <div className="min-h-screen font-sans" style={{ background: 'linear-gradient(135deg, hsl(160 40% 94%) 0%, hsl(180 35% 93%) 30%, hsl(160 35% 95%) 60%, hsl(140 40% 94%) 100%)', letterSpacing: '-0.01em', lineHeight: '1.55' }}>

        {/* ── Header ── */}
        <header className="sticky top-0 z-30 bg-white/60 backdrop-blur-[16px] border-b border-white/30 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center shadow-md shadow-emerald-600/20">
                <FiUsers className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-foreground tracking-tight">Feeds</h1>
                <p className="text-xs text-muted-foreground">AI Decision-Maker Contact Finder</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <span className="text-xs font-medium text-muted-foreground">Sample Data</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={sampleMode}
                  onClick={() => {
                    const next = !sampleMode
                    setSampleMode(next)
                    if (next && view === 'search') {
                      setView('results')
                    }
                  }}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 ${sampleMode ? 'bg-emerald-600' : 'bg-gray-300'}`}
                >
                  <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${sampleMode ? 'translate-x-[18px]' : 'translate-x-[3px]'}`} />
                </button>
              </label>
            </div>
          </div>
        </header>

        {/* ── Main Content ── */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

          {/* ── Search View ── */}
          {view === 'search' && !loading && (
            <div className="max-w-3xl mx-auto space-y-6">

              {/* Hero */}
              <div className="text-center pt-6 pb-2">
                <h2 className="text-3xl font-semibold text-foreground tracking-tight mb-2">Find Decision-Makers</h2>
                <p className="text-sm text-muted-foreground max-w-lg mx-auto">Search for companies and discover verified contact information for key decision-makers, founders, and executives.</p>
              </div>

              {/* Search bar */}
              <GlassCard className="p-1.5">
                <div className="flex items-center gap-2">
                  <div className="flex-1 flex items-center gap-2 px-4 py-2.5">
                    <FiSearch className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    <input
                      type="text"
                      placeholder="Search companies or keywords..."
                      value={searchKeyword}
                      onChange={(e) => setSearchKeyword(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleSearch() }}
                      className="flex-1 bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground"
                    />
                  </div>
                  <button
                    onClick={handleSearch}
                    disabled={loading}
                    className="px-6 py-2.5 bg-emerald-600 text-white rounded-[calc(0.875rem-4px)] text-sm font-medium hover:bg-emerald-700 active:scale-[0.98] transition-all duration-200 shadow-md shadow-emerald-600/20 flex items-center gap-2"
                  >
                    <FiSearch className="w-4 h-4" />
                    Find Contacts
                  </button>
                </div>
              </GlassCard>

              {/* Filter bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <MultiSelect
                  label="Industry"
                  icon={<FiBriefcase className="w-4 h-4" />}
                  options={INDUSTRIES}
                  selected={selectedIndustries}
                  onChange={setSelectedIndustries}
                  placeholder="Select industries..."
                />

                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5 tracking-wide">Location</label>
                  <div className="flex items-center gap-2 px-3 py-2.5 bg-white/80 border border-border rounded-xl hover:border-emerald-300 focus-within:ring-2 focus-within:ring-ring/30 transition-all duration-200">
                    <FiMapPin className="w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="City, State or Country..."
                      value={locationInput}
                      onChange={(e) => setLocationInput(e.target.value)}
                      className="flex-1 bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground"
                    />
                  </div>
                </div>

                <div className="flex items-end">
                  <button
                    onClick={() => setShowAdvanced(!showAdvanced)}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-white/80 border border-border rounded-xl text-sm text-foreground hover:border-emerald-300 hover:bg-emerald-50/50 transition-all duration-200"
                  >
                    <FiFilter className="w-4 h-4" />
                    Advanced Filters
                    {showAdvanced ? <FiChevronUp className="w-4 h-4" /> : <FiChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Advanced Filters */}
              {showAdvanced && (
                <GlassCard className="p-5 space-y-5">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <FiFilter className="w-4 h-4 text-emerald-600" />
                    Advanced Filters
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1.5">Company Size (Employees)</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          placeholder="Min"
                          value={companySizeMin}
                          onChange={(e) => setCompanySizeMin(e.target.value)}
                          className="flex-1 px-3 py-2 bg-white/80 border border-border rounded-xl text-sm text-foreground outline-none focus:ring-2 focus:ring-ring/30 transition-all"
                        />
                        <span className="text-muted-foreground text-xs">to</span>
                        <input
                          type="number"
                          placeholder="Max"
                          value={companySizeMax}
                          onChange={(e) => setCompanySizeMax(e.target.value)}
                          className="flex-1 px-3 py-2 bg-white/80 border border-border rounded-xl text-sm text-foreground outline-none focus:ring-2 focus:ring-ring/30 transition-all"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1.5">Revenue Range</label>
                      <select
                        value={revenueRange}
                        onChange={(e) => setRevenueRange(e.target.value)}
                        className="w-full px-3 py-2 bg-white/80 border border-border rounded-xl text-sm text-foreground outline-none focus:ring-2 focus:ring-ring/30 transition-all appearance-none"
                      >
                        <option value="">Any Revenue</option>
                        <option value="$0 - $1M">$0 - $1M</option>
                        <option value="$1M - $10M">$1M - $10M</option>
                        <option value="$10M - $50M">$10M - $50M</option>
                        <option value="$50M - $100M">$50M - $100M</option>
                        <option value="$100M - $500M">$100M - $500M</option>
                        <option value="$500M+">$500M+</option>
                      </select>
                    </div>
                  </div>
                  <MultiSelect
                    label="Target Job Titles"
                    icon={<FiUser className="w-4 h-4" />}
                    options={JOB_TITLES}
                    selected={targetTitles}
                    onChange={setTargetTitles}
                    placeholder="Select job titles..."
                  />
                </GlassCard>
              )}

              {/* Active Filters Tags */}
              {activeFilters.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground font-medium mr-1">Active filters:</span>
                  {activeFilters.map(f => (
                    <FilterTag key={f.key} label={f.label} onRemove={() => removeFilter(f.key)} />
                  ))}
                  <button onClick={clearAllFilters} className="text-xs text-emerald-700 hover:text-emerald-900 font-medium hover:underline ml-1 transition-colors">
                    Clear All
                  </button>
                </div>
              )}

              {/* Error state */}
              {error && (
                <GlassCard className="p-5 border-red-200/60">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                      <FiAlertCircle className="w-5 h-5 text-red-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-red-800 mb-1">Search Error</p>
                      <p className="text-xs text-red-600">{error}</p>
                    </div>
                    <button onClick={handleRetry} className="px-3 py-1.5 bg-red-100 text-red-700 rounded-lg text-xs font-medium hover:bg-red-200 transition-colors flex items-center gap-1">
                      <FiRefreshCw className="w-3 h-3" />
                      Retry
                    </button>
                  </div>
                </GlassCard>
              )}

              {/* Agent Status */}
              <AgentStatusPanel isActive={activeAgent} />
            </div>
          )}

          {/* ── Loading State ── */}
          {loading && (
            <div className="max-w-5xl mx-auto">
              <GlassCard className="p-6">
                <SkeletonLoader />
              </GlassCard>
              <AgentStatusPanel isActive={true} />
            </div>
          )}

          {/* ── Results View ── */}
          {view === 'results' && !loading && (
            <div className="space-y-6">

              {/* Back + Export row */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <button onClick={handleRefineSearch} className="flex items-center gap-2 text-sm text-emerald-700 hover:text-emerald-900 font-medium transition-colors">
                  <FiArrowLeft className="w-4 h-4" />
                  Refine Search
                </button>
                <div className="flex items-center gap-3">
                  {activeFilters.length > 0 && (
                    <div className="hidden sm:flex flex-wrap items-center gap-1.5 mr-2">
                      {activeFilters.slice(0, 3).map(f => (
                        <span key={f.key} className="px-2 py-1 text-[10px] bg-emerald-100/60 text-emerald-700 rounded-full border border-emerald-200/40 font-medium">{f.label}</span>
                      ))}
                      {activeFilters.length > 3 && (
                        <span className="text-[10px] text-muted-foreground font-medium">+{activeFilters.length - 3} more</span>
                      )}
                    </div>
                  )}
                  {displayResults.length > 0 && (
                    <button
                      onClick={() => exportToCSV(displayResults, artifactFiles)}
                      className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-medium hover:bg-emerald-700 active:scale-[0.98] transition-all duration-200 shadow-md shadow-emerald-600/20"
                    >
                      <FiDownload className="w-4 h-4" />
                      Export CSV
                    </button>
                  )}
                </div>
              </div>

              {/* Summary + Stats */}
              {displayAgentData && (
                <>
                  {/* Search Summary */}
                  {displayAgentData.search_summary && (
                    <GlassCard className="p-5">
                      <p className="text-sm text-foreground leading-relaxed">{displayAgentData.search_summary}</p>
                    </GlassCard>
                  )}

                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    <StatCard
                      icon={<HiOutlineOfficeBuilding className="w-5 h-5 text-emerald-700" />}
                      label="Companies Found"
                      value={displayAgentData.total_companies}
                      color="bg-emerald-100"
                    />
                    <StatCard
                      icon={<FiUsers className="w-5 h-5 text-blue-700" />}
                      label="Total Contacts"
                      value={displayAgentData.total_contacts}
                      color="bg-blue-100"
                    />
                    <StatCard
                      icon={<FiCheckCircle className="w-5 h-5 text-emerald-700" />}
                      label="High Confidence"
                      value={displayAgentData.high_confidence_count}
                      color="bg-emerald-100"
                    />
                    <StatCard
                      icon={<FiMinusCircle className="w-5 h-5 text-amber-700" />}
                      label="Medium Confidence"
                      value={displayAgentData.medium_confidence_count}
                      color="bg-amber-100"
                    />
                    <StatCard
                      icon={<FiAlertCircle className="w-5 h-5 text-red-600" />}
                      label="Low Confidence"
                      value={displayAgentData.low_confidence_count}
                      color="bg-red-100"
                    />
                  </div>
                </>
              )}

              {/* Error state */}
              {error && (
                <GlassCard className="p-5 border-red-200/60">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                      <FiAlertCircle className="w-5 h-5 text-red-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-red-800 mb-1">Error</p>
                      <p className="text-xs text-red-600">{error}</p>
                    </div>
                    <button onClick={handleRetry} className="px-3 py-1.5 bg-red-100 text-red-700 rounded-lg text-xs font-medium hover:bg-red-200 transition-colors flex items-center gap-1">
                      <FiRefreshCw className="w-3 h-3" />
                      Retry
                    </button>
                  </div>
                </GlassCard>
              )}

              {/* Results Table */}
              {displayResults.length > 0 ? (
                <GlassCard className="overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left min-w-[1200px]">
                      <thead>
                        <tr className="border-b border-border/60 bg-white/30">
                          <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            <SortHeader label="Company" field="company_name" currentField={sortField} direction={sortDirection} onSort={handleSort} />
                          </th>
                          <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            <SortHeader label="Industry" field="industry" currentField={sortField} direction={sortDirection} onSort={handleSort} />
                          </th>
                          <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            <SortHeader label="Location" field="location" currentField={sortField} direction={sortDirection} onSort={handleSort} />
                          </th>
                          <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            <SortHeader label="Size" field="employee_count" currentField={sortField} direction={sortDirection} onSort={handleSort} />
                          </th>
                          <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Founder</th>
                          <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Contact 2</th>
                          <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Contact 3</th>
                          <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider text-center">
                            <SortHeader label="Confidence" field="confidence_score" currentField={sortField} direction={sortDirection} onSort={handleSort} />
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {displayResults.map((row, idx) => {
                          const badge = getConfidenceBadge(row?.confidence_score ?? '')
                          return (
                            <tr key={idx} className="border-b border-border/30 hover:bg-emerald-50/30 transition-colors duration-150">
                              {/* Company */}
                              <td className="px-4 py-3.5">
                                <div className="font-medium text-sm text-foreground">{row?.company_name || 'N/A'}</div>
                                {row?.website && (
                                  <a href={row.website.startsWith('http') ? row.website : `https://${row.website}`} target="_blank" rel="noopener noreferrer" className="text-[10px] text-emerald-600 hover:text-emerald-800 hover:underline flex items-center gap-0.5 mt-0.5 transition-colors">
                                    <FiGlobe className="w-2.5 h-2.5" />
                                    {row.website.replace(/^https?:\/\//, '')}
                                  </a>
                                )}
                              </td>
                              {/* Industry */}
                              <td className="px-4 py-3.5">
                                <span className="text-xs text-foreground">{row?.industry || 'N/A'}</span>
                              </td>
                              {/* Location */}
                              <td className="px-4 py-3.5">
                                <span className="text-xs text-foreground flex items-center gap-1">
                                  <FiMapPin className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                                  {row?.location || 'N/A'}
                                </span>
                              </td>
                              {/* Employee Count */}
                              <td className="px-4 py-3.5">
                                <span className="text-xs text-foreground">{row?.employee_count || 'N/A'}</span>
                              </td>
                              {/* Founder */}
                              <td className="px-4 py-3.5">
                                <div className="space-y-0.5">
                                  <div className="text-xs font-medium text-foreground flex items-center gap-1">
                                    <FiUser className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                                    {row?.founder_name || 'N/A'}
                                  </div>
                                  {row?.founder_title && <div className="text-[10px] text-muted-foreground pl-4">{row.founder_title}</div>}
                                  <div className="pl-4 flex items-center gap-1">
                                    <FiMail className="w-2.5 h-2.5 text-muted-foreground flex-shrink-0" />
                                    {renderEmail(row?.founder_email)}
                                  </div>
                                </div>
                              </td>
                              {/* Contact 2 */}
                              <td className="px-4 py-3.5">
                                {row?.contact2_name ? (
                                  <div className="space-y-0.5">
                                    <div className="text-xs font-medium text-foreground">{row.contact2_name}</div>
                                    {row?.contact2_title && <div className="text-[10px] text-muted-foreground">{row.contact2_title}</div>}
                                    <div className="flex items-center gap-1">
                                      <FiMail className="w-2.5 h-2.5 text-muted-foreground flex-shrink-0" />
                                      {renderEmail(row?.contact2_email)}
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-gray-400 italic text-xs">No contact</span>
                                )}
                              </td>
                              {/* Contact 3 */}
                              <td className="px-4 py-3.5">
                                {row?.contact3_name ? (
                                  <div className="space-y-0.5">
                                    <div className="text-xs font-medium text-foreground">{row.contact3_name}</div>
                                    {row?.contact3_title && <div className="text-[10px] text-muted-foreground">{row.contact3_title}</div>}
                                    <div className="flex items-center gap-1">
                                      <FiMail className="w-2.5 h-2.5 text-muted-foreground flex-shrink-0" />
                                      {renderEmail(row?.contact3_email)}
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-gray-400 italic text-xs">No contact</span>
                                )}
                              </td>
                              {/* Confidence */}
                              <td className="px-4 py-3.5 text-center">
                                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-semibold border ${badge.bg} ${badge.text} ${badge.border}`}>
                                  {badge.label}
                                </span>
                                {row?.verification_notes && (
                                  <div className="mt-1 text-[9px] text-muted-foreground max-w-[140px] mx-auto leading-tight">{row.verification_notes}</div>
                                )}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </GlassCard>
              ) : (
                /* Empty state */
                !error && (
                  <GlassCard className="p-12 text-center">
                    <div className="w-16 h-16 rounded-2xl bg-emerald-100/80 flex items-center justify-center mx-auto mb-5">
                      <FiSearch className="w-8 h-8 text-emerald-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">No Results Found</h3>
                    <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
                      We could not find contacts matching your search criteria. Try broadening your filters or using different keywords.
                    </p>
                    <button onClick={handleRefineSearch} className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-medium hover:bg-emerald-700 active:scale-[0.98] transition-all duration-200 shadow-md shadow-emerald-600/20">
                      <FiArrowLeft className="w-4 h-4" />
                      Refine Search
                    </button>
                  </GlassCard>
                )
              )}

              {/* Agent Status */}
              <AgentStatusPanel isActive={activeAgent} />
            </div>
          )}
        </main>
      </div>
    </ErrorBoundary>
  )
}
