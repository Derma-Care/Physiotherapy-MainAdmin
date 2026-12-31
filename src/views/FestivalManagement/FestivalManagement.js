import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  BarChart3,
  Bell,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  CreditCard,
  Download,
  Edit2,
  FileText,
  Headphones,
  HeartPulse,
  HelpCircle,
  Home,
  Hourglass,
  Lock,
  Maximize2,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  Stethoscope,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import PhysioEliteLogo from '../../assets/images/PhysioEliteLogo.png'
import PhysiotherapyBg from '../../assets/images/login_bg.jpg'
import { http } from '../../Utils/Interceptors'

const STORAGE_KEY = 'physioelite_festival_themes_v1'

const createDefaultConfig = () => ({
  id: 'default-new-year-2027',
  festivalName: 'New Year 2027',
  category: 'NEW_YEAR',
  headerGreeting: 'Happy New Year 2027',
  startDate: '2026-12-31',
  startTime: '00:00:00',
  endDate: '2027-01-02',
  endTime: '23:59:00',
  priority: 1,
  status: 'DRAFT',
  enabled: true,
  autoActivate: true,
  showGreeting: true,
  timezone: 'Asia/Kolkata',
  media: {
    login: { type: 'IMAGE', url: null, originalName: null, active: true },
    home: { type: 'IMAGE', url: null, originalName: null, active: true },
    appointments: { type: 'IMAGE', url: null, originalName: null, active: true },
    header: { type: 'IMAGE', url: null, originalName: null, active: true },
  },
})

const CATEGORIES = [
  'NEW_YEAR',
  'DIWALI',
  'CHRISTMAS',
  'EID',
  'SANKRANTI',
  'INDEPENDENCE_DAY',
  'CUSTOM',
]

const STATUSES = ['DRAFT', 'SCHEDULED', 'ACTIVE', 'EXPIRED']

const MEDIA_TABS = [
  { key: 'header', label: 'Header' },
  { key: 'login', label: 'Login' },
  { key: 'home', label: 'Home' },
  { key: 'appointments', label: 'Appointments' },
]

const PREVIEW_TABS = [
  { key: 'header', label: 'Header' },
  { key: 'login', label: 'Login' },
  { key: 'home', label: 'Home' },
  { key: 'appointments', label: 'Appointments' },
  { key: 'json', label: 'JSON Output' },
]

const HOME_MODULES = [
  {
    title: 'Book Appointment',
    desc: 'Schedule a new appointment for a patient.',
    Icon: CalendarPlus,
    iconBg: '#fef3c7',
    iconColor: '#b45309',
  },
  {
    title: 'Appointments Dashboard',
    desc: "View and manage today's patient appointments.",
    Icon: Calendar,
    iconBg: '#ccfbf1',
    iconColor: '#0f766e',
  },
  {
    title: 'Patient Management',
    desc: 'Access patient profiles, records and history.',
    Icon: Users,
    iconBg: '#dcfce7',
    iconColor: '#15803d',
  },
  {
    title: 'Home Visit',
    desc: 'Manage at-home patient visits and schedules.',
    Icon: HeartPulse,
    iconBg: '#cffafe',
    iconColor: '#0e7490',
  },
  {
    title: 'Staff Management',
    desc: 'Manage doctors, therapists and clinic staff.',
    Icon: Stethoscope,
    iconBg: '#e0e7ff',
    iconColor: '#4338ca',
  },
  {
    title: 'Attendance Tracker',
    desc: 'Track staff attendance, clock-in, and daily logs.',
    Icon: ClipboardCheck,
    iconBg: '#fee2e2',
    iconColor: '#b91c1c',
  },
  {
    title: 'Manual Billing',
    desc: 'Generate bills, manage invoices, and payments.',
    Icon: CreditCard,
    iconBg: '#ffedd5',
    iconColor: '#c2410c',
  },
  {
    title: 'Push Notification',
    desc: 'Send important alerts and updates to users.',
    Icon: Bell,
    iconBg: '#fef9c3',
    iconColor: '#a16207',
  },
  {
    title: 'Analytics',
    desc: 'Track clinic performance and key insights.',
    Icon: BarChart3,
    iconBg: '#f3e8ff',
    iconColor: '#7e22ce',
  },
  {
    title: 'Official Letterhead',
    desc: 'Generate and print official clinic documents.',
    Icon: FileText,
    iconBg: '#dbeafe',
    iconColor: '#1d4ed8',
  },
  {
    title: 'Help & Support',
    desc: 'Find support resources and documentation.',
    Icon: HelpCircle,
    iconBg: '#f1f5f9',
    iconColor: '#475569',
  },
]

const APPT_SIDEBAR_ITEMS = [
  { label: 'Home', Icon: Home },
  { label: 'Appointments', Icon: Calendar, active: true },
  { label: 'Book Appointments', Icon: CalendarPlus },
  { label: 'Patient Management', Icon: Users },
  { label: 'Home Visit', Icon: HeartPulse },
  { label: 'Staff Management', Icon: Stethoscope },
  { label: 'Manual Billing', Icon: CreditCard },
  { label: 'Push Notification', Icon: Bell },
  { label: 'Attendance Tracker', Icon: ClipboardCheck },
  { label: 'Analytics', Icon: BarChart3 },
  { label: 'Official Letterhead', Icon: FileText },
  { label: 'Help', Icon: HelpCircle },
]

const STATUS_BADGE_STYLES = {
  ACTIVE: { backgroundColor: '#d1fae5', color: '#065f46' },
  INACTIVE: { backgroundColor: '#fee2e2', color: '#991b1b' },
  SCHEDULED: { backgroundColor: '#dbeafe', color: '#1e40af' },
  EXPIRED: { backgroundColor: '#e2e8f0', color: '#334155' },
  DRAFT: { backgroundColor: '#fef3c7', color: '#92400e' },
}

const formatStatusLabel = (status) => {
  if (status === true) return 'ACTIVE'
  if (status === false) return 'INACTIVE'
  return status || 'ACTIVE'
}

const stripInternalFields = (cfg) => {
  const { id: _id, textColor: _textColor, status: _status, ...rest } = cfg
  return rest
}

const normalizeThemeMedia = (theme) => {
  const defaults = createDefaultConfig().media
  const normalizedMedia = {}
  Object.keys(defaults).forEach((key) => {
    const item = theme?.media?.[key] || {}
    normalizedMedia[key] = {
      type: item.type || 'IMAGE',
      url: item.url || null,
      originalName: item.originalName || null,
      active: item.active !== false,
    }
  })
  return {
    ...theme,
    id: theme?.id || theme?._id || `festival-${Date.now()}`,
    media: normalizedMedia,
  }
}

const loadSavedThemes = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed.map(normalizeThemeMedia)
    }
  } catch {
    // ignore corrupted localStorage
  }
  return [createDefaultConfig()]
}

const MediaBackgroundLayer = ({ mediaObj }) => {
  if (!mediaObj?.url || mediaObj?.active === false) return null
  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        overflow: 'hidden',
        zIndex: 0,
        pointerEvents: 'none',
      }}
    >
      {mediaObj.type === 'VIDEO' ? (
        <video
          src={mediaObj.url}
          autoPlay
          loop
          muted
          playsInline
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'fill',
            display: 'block',
            opacity: 1,
          }}
        />
      ) : (
        <img
          src={mediaObj.url}
          alt="Festival background"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'fill',
            display: 'block',
            opacity: 1,
          }}
        />
      )}
    </div>
  )
}

const PreviewAppHeader = ({ headerMedia, showGreeting, greetingText, sectionLabel }) => (
  <div
    style={{
      position: 'relative',
      overflow: 'hidden',
      backgroundColor: headerMedia?.url ? 'transparent' : '#124578',
      color: '#ffffff',
    }}
  >
    <MediaBackgroundLayer mediaObj={headerMedia} />
    {/* Top Row */}
    <div
      style={{
        position: 'relative',
        zIndex: 1,
        padding: '10px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px',
        flexWrap: 'wrap',
      }}
    >
      <span style={{ fontSize: '18px', color: '#ffffff', lineHeight: 1 }}>☰</span>

      {showGreeting && (
        <div
          style={{
            padding: '4px 14px',
            borderRadius: '999px',
            backgroundColor: '#fbbf24',
            color: '#0f172a',
            fontSize: '12px',
            fontWeight: '700',
            boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
          }}
        >
          {greetingText}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ffffff' }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            backgroundColor: 'rgba(255,255,255,0.12)',
            border: '1px solid rgba(255,255,255,0.28)',
            color: '#ffffff',
            padding: '5px 11px',
            borderRadius: '8px',
            fontSize: '11.5px',
            fontWeight: '600',
          }}
        >
          <Download size={12} color="#ffffff" />
          Install
        </span>
        {[Maximize2, QrCode, Bell].map((IconComp, idx) => (
          <span
            key={idx}
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '8px',
              backgroundColor: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.22)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <IconComp size={13} color="#ffffff" />
          </span>
        ))}
        <div style={{ textAlign: 'right', lineHeight: 1.2, marginLeft: '4px' }}>
          <div style={{ fontSize: '11.5px', fontWeight: '700', color: '#ffffff' }}>
            Welcome, PhysioElite
          </div>
          <div style={{ fontSize: '9.5px', color: '#bfdbfe' }}>Main Admin</div>
        </div>
        <div
          style={{
            width: '30px',
            height: '30px',
            borderRadius: '50%',
            backgroundColor: '#ffffff',
            padding: '2px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            border: '1.5px solid rgba(255,255,255,0.6)',
            flexShrink: 0,
          }}
        >
          <img
            src={PhysioEliteLogo}
            alt="PhysioElite"
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>
      </div>
    </div>

    {/* Bottom Breadcrumb Row */}
    <div
      style={{
        position: 'relative',
        zIndex: 1,
        padding: '8px 20px',
        borderTop: '1px solid rgba(255,255,255,0.14)',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        fontSize: '11.5px',
      }}
    >
      <span style={{ color: '#e2e8f0', fontWeight: '600' }}>&lt;</span>
      <span style={{ color: '#ffffff', fontWeight: '700' }}>Home</span>
      <span style={{ color: '#93c5fd' }}>/</span>
      <span style={{ color: '#cbd5e1', fontWeight: '500' }}>{sectionLabel}</span>
    </div>
  </div>
)

const renderHighlightedJson = (jsonStr) => {
  const tokenRegex =
    /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g
  const parts = []
  let lastIndex = 0
  let match

  while ((match = tokenRegex.exec(jsonStr)) !== null) {
    if (match.index > lastIndex) {
      parts.push(jsonStr.slice(lastIndex, match.index))
    }
    const token = match[0]
    let color = '#fcd34d' // number
    if (/^"/.test(token)) {
      color = /:$/.test(token) ? '#93c5fd' : '#86efac'
    } else if (/true|false/.test(token)) {
      color = '#f9a8d4'
    } else if (/null/.test(token)) {
      color = '#94a3b8'
    }
    parts.push(
      <span key={match.index} style={{ color }}>
        {token}
      </span>,
    )
    lastIndex = tokenRegex.lastIndex
  }
  if (lastIndex < jsonStr.length) {
    parts.push(jsonStr.slice(lastIndex))
  }
  return parts
}

const FestivalManagement = () => {
  const [savedThemes, setSavedThemes] = useState([])
  const [loadingThemes, setLoadingThemes] = useState(false)
  const [config, setConfig] = useState(() => createDefaultConfig())
  const [activeMediaKey, setActiveMediaKey] = useState('header')
  const [activePreview, setActivePreview] = useState('header')
  const [showFormModal, setShowFormModal] = useState(false)
  const [savingTheme, setSavingTheme] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [updatingMediaStatus, setUpdatingMediaStatus] = useState(false)
  const fileInputRef = useRef(null)

  const persistThemesList = (nextList) => {
    setSavedThemes(nextList)
  }

  const fetchFestivalThemes = async (selectFirstIfDefault = false) => {
    setLoadingThemes(true)
    try {
      const res = await http.get('/admin/getAllFestivalThemes', { silent: true })
      const rawList = res?.data?.data ?? res?.data
      if (Array.isArray(rawList)) {
        const normalizedList = rawList.map(normalizeThemeMedia)
        setSavedThemes(normalizedList)
        if (selectFirstIfDefault && normalizedList.length > 0) {
          setConfig((prev) =>
            prev.id === 'default-new-year-2027' ? normalizedList[0] : prev,
          )
        }
      }
    } catch (err) {
      console.error('Failed to fetch festival themes:', err)
    } finally {
      setLoadingThemes(false)
    }
  }

  useEffect(() => {
    fetchFestivalThemes(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const updateField = (field, value) => {
    setConfig((prev) => ({ ...prev, [field]: value }))
  }

  const currentMedia = config.media?.[activeMediaKey] || {
    type: 'IMAGE',
    url: null,
    originalName: null,
    active: true,
  }

  const updateCurrentMedia = (patch) => {
    setConfig((prev) => ({
      ...prev,
      media: {
        ...prev.media,
        [activeMediaKey]: {
          ...prev.media[activeMediaKey],
          ...patch,
        },
      },
    }))
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      updateCurrentMedia({
        url: ev.target.result,
        originalName: file.name,
        type: file.type.startsWith('video/') ? 'VIDEO' : 'IMAGE',
        active: true,
      })
    }
    reader.readAsDataURL(file)
  }

  const handleClearMedia = () => {
    updateCurrentMedia({ url: null, originalName: null })
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleToggleMediaStatus = async () => {
    const prevMedia = config.media
    const nextActive = currentMedia.active === false
    const nextMedia = {
      ...prevMedia,
      [activeMediaKey]: {
        ...prevMedia?.[activeMediaKey],
        active: nextActive,
      },
    }
    setConfig((prev) => ({ ...prev, media: nextMedia }))

    if (!isPersistedBackendId(config.id)) return

    setUpdatingMediaStatus(true)
    try {
      const payload = {
        login: { active: nextMedia.login?.active !== false },
        home: { active: nextMedia.home?.active !== false },
        appointments: { active: nextMedia.appointments?.active !== false },
        header: { active: nextMedia.header?.active !== false },
      }
      const res = await http.put(`/admin/updateMediaStatusById/${config.id}`, payload, {
        skipToast: true,
      })
      await fetchFestivalThemes(false)
      toast.success(
        res?.data?.message ||
          `${activeMediaKey.charAt(0).toUpperCase() + activeMediaKey.slice(1)} media marked ${nextActive ? 'active' : 'inactive'}.`,
      )
    } catch (err) {
      console.error('Failed to update media status:', err)
      setConfig((prev) => ({ ...prev, media: prevMedia }))
      toast.error(err?.response?.data?.message || err?.message || 'Failed to update media status.')
    } finally {
      setUpdatingMediaStatus(false)
    }
  }

  const handleApplyMediaToAll = () => {
    if (!currentMedia.url) {
      toast.warning('Please upload a file or enter a Media URL first.')
      return
    }
    const copy = {
      type: currentMedia.type || 'IMAGE',
      url: currentMedia.url,
      originalName: currentMedia.originalName || null,
      active: currentMedia.active !== false,
    }
    setConfig((prev) => ({
      ...prev,
      media: {
        login: { ...copy },
        home: { ...copy },
        appointments: { ...copy },
        header: { ...copy },
      },
    }))
    toast.success('Media applied to all tabs (Login, Home, Appointments, Header).')
  }

  const isPersistedBackendId = (id) =>
    Boolean(id) && id !== 'default-new-year-2027' && !String(id).startsWith('festival-')

  const isExistingTheme =
    savedThemes.some((t) => t.id === config.id) && isPersistedBackendId(config.id)

  const handleSaveTheme = async () => {
    const name = (config.festivalName || '').trim()
    if (!name) {
      toast.warning('Please enter a Festival Name before saving.')
      return
    }
    setSavingTheme(true)
    try {
      const payload = stripInternalFields(config)
      const isUpdate = isPersistedBackendId(config.id)
      const res = isUpdate
        ? await http.put(`/admin/updateFestivalThemeById/${config.id}`, payload, { skipToast: true })
        : await http.post('/admin/createFestivalTheme', payload, { skipToast: true })
      const returnedTheme = res?.data?.data ?? res?.data
      const savedItem =
        returnedTheme && typeof returnedTheme === 'object' && !Array.isArray(returnedTheme)
          ? normalizeThemeMedia({ ...config, ...returnedTheme })
          : config
      setConfig(savedItem)
      await fetchFestivalThemes(false)
      setShowFormModal(false)
      toast.success(
        res?.data?.message ||
          (isUpdate ? `Festival theme "${name}" updated.` : `Festival theme "${name}" saved.`),
      )
    } catch (err) {
      console.error('Failed to save festival theme:', err)
      toast.error(err?.response?.data?.message || err?.message || 'Failed to save festival theme.')
    } finally {
      setSavingTheme(false)
    }
  }

  const handleNewTheme = () => {
    const fresh = {
      ...createDefaultConfig(),
      id: `festival-${Date.now()}`,
      festivalName: 'New Festival Theme',
      headerGreeting: 'Happy Festival!',
      category: 'CUSTOM',
      status: 'DRAFT',
    }
    setConfig(fresh)
    if (fileInputRef.current) fileInputRef.current.value = ''
    setShowFormModal(true)
  }

  const handleDeleteTheme = async (id) => {
    if (isPersistedBackendId(id)) {
      setDeletingId(id)
      try {
        const res = await http.delete(`/admin/deleteFestivalThemeById/${id}`, { skipToast: true })
        const remaining = savedThemes.filter((t) => t.id !== id)
        setSavedThemes(remaining)
        if (config.id === id) {
          setConfig(remaining.length > 0 ? remaining[0] : createDefaultConfig())
        }
        await fetchFestivalThemes(false)
        toast.success(res?.data?.message || 'Festival theme deleted.')
      } catch (err) {
        console.error('Failed to delete festival theme:', err)
        toast.error(err?.response?.data?.message || err?.message || 'Failed to delete festival theme.')
      } finally {
        setDeletingId(null)
        setDeleteTarget(null)
      }
      return
    }
    const nextList = savedThemes.filter((t) => t.id !== id)
    setSavedThemes(nextList)
    if (config.id === id) {
      setConfig(nextList.length > 0 ? nextList[0] : createDefaultConfig())
    }
    setDeleteTarget(null)
    toast.info('Festival theme removed.')
  }

  const exportPayload = useMemo(() => stripInternalFields(config), [config])
  const prettyJson = useMemo(() => JSON.stringify(exportPayload, null, 2), [exportPayload])

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(prettyJson)
      toast.success('JSON copied to clipboard!')
    } catch {
      toast.error('Failed to copy JSON.')
    }
  }

  const handleDownloadJson = () => {
    const blob = new Blob([prettyJson], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(config.festivalName || 'festival_theme').toLowerCase().replace(/\s+/g, '_')}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const badgeStyle = STATUS_BADGE_STYLES[config.status] || STATUS_BADGE_STYLES.DRAFT
  const greetingText = config.headerGreeting || config.festivalName

  return (
    <>
      <ToastContainer position="top-right" autoClose={2500} />
      <style>{`
        .fm-page {
          font-family: 'Inter', sans-serif;
          color: #0f172a;
        }
        .fm-grid-bg {
          background-image:
            linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px);
          background-size: 24px 24px;
        }
        .fm-input, .fm-select {
          width: 100%;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 7px 11px;
          font-size: 13px;
          background-color: #ffffff;
          color: #0f172a;
          outline: none;
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }
        .fm-input:focus, .fm-select:focus {
          border-color: #124578;
          box-shadow: 0 0 0 3px rgba(18, 69, 120, 0.12);
        }
        .fm-label {
          display: block;
          font-size: 12px;
          font-weight: 500;
          color: #475569;
          margin-bottom: 4px;
        }
        .fm-section-title {
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #64748b;
          margin-bottom: 10px;
        }
        .fm-layout {
          display: grid;
          grid-template-columns: 1fr;
          gap: 20px;
          margin-top: 16px;
        }
        .fm-login-grid {
          display: grid;
          grid-template-columns: 1fr;
          min-height: 460px;
        }
        @media (min-width: 768px) {
          .fm-login-grid {
            grid-template-columns: 1fr 1fr;
          }
        }
      `}</style>

      <div className="fm-page">
        {/* Top App Bar */}
        <div
          style={{
            backgroundColor: '#124578',
            color: '#ffffff',
            padding: '14px 22px',
            borderRadius: '14px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            boxShadow: '0 4px 12px rgba(18, 69, 120, 0.18)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                backgroundColor: '#ffffff',
                color: '#124578',
                fontWeight: '800',
                fontSize: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
              }}
            >
              PE
            </div>
            <div>
              <div style={{ fontSize: '17px', fontWeight: '700', lineHeight: 1.2, color: '#ffffff' }}>
                Festival Theme Configurator
              </div>
              <div style={{ fontSize: '12px', color: '#bfdbfe' }}>
                PhysioElite / Chiselon Wellness Care
              </div>
            </div>

          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => fetchFestivalThemes(false)}
              disabled={loadingThemes}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: 'rgba(255,255,255,0.14)',
                color: '#ffffff',
                border: '1px solid rgba(255,255,255,0.28)',
                fontWeight: '600',
                fontSize: '13px',
                padding: '7px 14px',
                borderRadius: '8px',
                cursor: loadingThemes ? 'not-allowed' : 'pointer',
              }}
            >
              <RefreshCw size={14} />
              {loadingThemes ? 'Refreshing...' : 'Refresh'}
            </button>
            <button
              type="button"
              onClick={handleNewTheme}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: '#fbbf24',
                color: '#0f172a',
                border: 'none',
                fontWeight: '700',
                fontSize: '13px',
                padding: '8px 16px',
                borderRadius: '8px',
                cursor: 'pointer',
              }}
            >
              <Plus size={15} />
              Add Festival
            </button>
          </div>
        </div>

        {/* Scheduled Festivals Table (Main View) */}
        <div
          style={{
            marginTop: '16px',
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '14px',
            overflow: 'hidden',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 20px',
              borderBottom: '1px solid #e2e8f0',
              backgroundColor: '#f8fafc',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Calendar size={17} color="#124578" />
              <span style={{ fontSize: '15px', fontWeight: '700', color: '#0f172a' }}>
                Scheduled Festivals ({savedThemes.length})
              </span>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '12.5px',
                textAlign: 'left',
              }}
            >
              <thead style={{ backgroundColor: '#124578', color: '#ffffff' }}>
                <tr>
                  {[
                    'S.No',
                    'Festival Name',
                    'Category',
                    'Header Greeting',
                    'Schedule',
                    'Priority',
                    'Status',
                    'Flags',
                    'Actions',
                  ].map((col) => (
                    <th
                      key={col}
                      style={{
                        padding: '10px 12px',
                        fontWeight: '600',
                        color: '#ffffff',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loadingThemes ? (
                  <tr>
                    <td colSpan={9} style={{ padding: '36px', textAlign: 'center', color: '#64748b' }}>
                      Loading festival themes...
                    </td>
                  </tr>
                ) : savedThemes.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ padding: '36px', textAlign: 'center', color: '#64748b' }}>
                      No festival themes found. Click &ldquo;+ Add Festival&rdquo; to create one.
                    </td>
                  </tr>
                ) : (
                  savedThemes.map((item, idx) => {
                    const statusLabel = formatStatusLabel(item.status)
                    const rowBadge = STATUS_BADGE_STYLES[statusLabel] || STATUS_BADGE_STYLES.DRAFT
                    const isCurrent = item.id === config.id
                    const isDeleting = deletingId === item.id
                    return (
                      <tr
                        key={item.id}
                        style={{
                          borderBottom: '1px solid #f1f5f9',
                          backgroundColor: isCurrent ? '#eff6ff' : '#ffffff',
                        }}
                      >
                        <td style={{ padding: '10px 12px', color: '#475569', fontWeight: '600' }}>
                          {idx + 1}
                        </td>
                        <td style={{ padding: '10px 12px', fontWeight: '700', color: '#0f172a' }}>
                          {item.festivalName || 'Untitled'}
                        </td>
                        <td style={{ padding: '10px 12px', color: '#334155' }}>{item.category}</td>
                        <td style={{ padding: '10px 12px', color: '#334155' }}>
                          {item.headerGreeting || '-'}
                        </td>
                        <td style={{ padding: '10px 12px', color: '#475569', whiteSpace: 'nowrap' }}>
                          <div>
                            {item.startDate} {item.startTime} → {item.endDate} {item.endTime}
                          </div>
                          <div style={{ fontSize: '11px', color: '#64748b' }}>{item.timezone}</div>
                        </td>
                        <td style={{ padding: '10px 12px', color: '#334155', fontWeight: '600' }}>
                          {item.priority}
                        </td>
                        <td style={{ padding: '10px 12px' }}>
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: '700',
                              padding: '2px 8px',
                              borderRadius: '999px',
                              ...rowBadge,
                            }}
                          >
                            {statusLabel}
                          </span>
                        </td>
                        <td style={{ padding: '10px 12px', fontSize: '11px', color: '#475569' }}>
                          {[
                            item.enabled ? 'Enabled' : 'Disabled',
                            item.autoActivate ? 'Auto' : null,
                            item.showGreeting ? 'Greeting' : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </td>
                        <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <button
                              type="button"
                              onClick={() => {
                                setConfig(item)
                                setShowFormModal(true)
                              }}
                              title="Edit in Configurator"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '4px 9px',
                                borderRadius: '6px',
                                border: '1px solid #cbd5e1',
                                backgroundColor: '#ffffff',
                                color: '#124578',
                                fontSize: '11.5px',
                                fontWeight: '600',
                                cursor: 'pointer',
                              }}
                            >
                              <Edit2 size={12} />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const json = JSON.stringify(stripInternalFields(item), null, 2)
                                const blob = new Blob([json], { type: 'application/json' })
                                const url = URL.createObjectURL(blob)
                                const a = document.createElement('a')
                                a.href = url
                                a.download = `${(item.festivalName || 'festival_theme').toLowerCase().replace(/\s+/g, '_')}.json`
                                a.click()
                                URL.revokeObjectURL(url)
                              }}
                              title="Download JSON"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                padding: '5px',
                                borderRadius: '6px',
                                border: '1px solid #cbd5e1',
                                backgroundColor: '#ffffff',
                                color: '#334155',
                                cursor: 'pointer',
                              }}
                            >
                              <Download size={13} />
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => setDeleteTarget(item)}
                              title="Delete theme"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '4px 9px',
                                borderRadius: '6px',
                                border: '1px solid #fecaca',
                                backgroundColor: '#fef2f2',
                                color: '#dc2626',
                                fontSize: '11.5px',
                                fontWeight: '600',
                                cursor: isDeleting ? 'not-allowed' : 'pointer',
                                opacity: isDeleting ? 0.6 : 1,
                              }}
                            >
                              <Trash2 size={12} />
                              {isDeleting ? 'Deleting...' : 'Delete'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add / Edit Festival Form & Preview Modal */}
        {showFormModal && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(15, 23, 42, 0.6)',
              backdropFilter: 'blur(2px)',
              zIndex: 1050,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: '1280px',
                maxHeight: '92vh',
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: '#f8fafc',
                borderRadius: '16px',
                overflow: 'hidden',
                boxShadow: '0 24px 60px rgba(15, 23, 42, 0.35)',
              }}
            >
              {/* Modal Header */}
              <div
                style={{
                  backgroundColor: '#124578',
                  color: '#ffffff',
                  padding: '12px 20px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Sliders size={18} color="#fbbf24" />
                  <span style={{ fontSize: '15px', fontWeight: '700', color: '#ffffff' }}>
                    {isExistingTheme ? 'Edit Festival Theme' : 'Add Festival Theme'}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={handleSaveTheme}
                    disabled={savingTheme}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      backgroundColor: savingTheme ? '#6ee7b7' : '#10b981',
                      color: '#ffffff',
                      border: 'none',
                      fontWeight: '600',
                      fontSize: '13px',
                      padding: '7px 14px',
                      borderRadius: '8px',
                      cursor: savingTheme ? 'not-allowed' : 'pointer',
                      opacity: savingTheme ? 0.85 : 1,
                    }}
                  >
                    <Save size={15} />
                    {savingTheme ? 'Saving...' : isExistingTheme ? 'Update Theme' : 'Save Theme'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      backgroundColor: '#fbbf24',
                      color: '#0f172a',
                      border: 'none',
                      fontWeight: '700',
                      fontSize: '13px',
                      padding: '7px 14px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    <Download size={15} />
                    Download JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFormModal(false)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      backgroundColor: 'rgba(255,255,255,0.16)',
                      color: '#ffffff',
                      border: '1px solid rgba(255,255,255,0.28)',
                      fontWeight: '600',
                      fontSize: '13px',
                      padding: '7px 12px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    <X size={15} />
                    Close
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div style={{ overflowY: 'auto', padding: '18px', flex: 1 }}>
                {/* Main 2-Column Layout */}
                <div className="fm-layout" style={{ marginTop: 0 }}>
          {/* Left Column: Configuration Form */}
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              border: '1px solid #e2e8f0',
              padding: '20px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: '1px solid #f1f5f9',
                paddingBottom: '12px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '15px',
                  fontWeight: '700',
                  color: '#1e293b',
                }}
              >
                <Sliders size={16} color="#124578" />
                <span>Configuration Form</span>
              </div>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: '700',
                  padding: '3px 10px',
                  borderRadius: '999px',
                  ...badgeStyle,
                }}
              >
                {config.status}
              </span>
            </div>

            {/* Basic Info */}
            <div>
              <div className="fm-section-title">Basic Information</div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: '12px',
                  marginBottom: '12px',
                }}
              >
                <div>
                  <label className="fm-label">Festival Name</label>
                  <input
                    type="text"
                    className="fm-input"
                    value={config.festivalName}
                    onChange={(e) => updateField('festivalName', e.target.value)}
                  />
                </div>
                <div>
                  <label className="fm-label">Category</label>
                  <select
                    className="fm-select"
                    value={config.category}
                    onChange={(e) => updateField('category', e.target.value)}
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label className="fm-label">Header Greeting</label>
                <input
                  type="text"
                  className="fm-input"
                  value={config.headerGreeting}
                  onChange={(e) => updateField('headerGreeting', e.target.value)}
                />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: '10px',
                }}
              >
                <div>
                  <label className="fm-label">Status</label>
                  <select
                    className="fm-select"
                    value={config.status}
                    onChange={(e) => updateField('status', e.target.value)}
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="fm-label">Priority</label>
                  <input
                    type="number"
                    min="1"
                    className="fm-input"
                    value={config.priority}
                    onChange={(e) => updateField('priority', parseInt(e.target.value, 10) || 1)}
                  />
                </div>
                <div>
                  <label className="fm-label">Timezone</label>
                  <input
                    type="text"
                    className="fm-input"
                    value={config.timezone}
                    onChange={(e) => updateField('timezone', e.target.value)}
                  />
                </div>
              </div>
            </div>


            {/* Schedule */}
            <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '14px' }}>
              <div className="fm-section-title">Schedule</div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: '12px',
                }}
              >
                <div>
                  <label className="fm-label">Start Date</label>
                  <input
                    type="date"
                    className="fm-input"
                    value={config.startDate}
                    onChange={(e) => updateField('startDate', e.target.value)}
                  />
                </div>
                <div>
                  <label className="fm-label">Start Time</label>
                  <input
                    type="time"
                    step="1"
                    className="fm-input"
                    value={config.startTime}
                    onChange={(e) => updateField('startTime', e.target.value)}
                  />
                </div>
                <div>
                  <label className="fm-label">End Date</label>
                  <input
                    type="date"
                    className="fm-input"
                    value={config.endDate}
                    onChange={(e) => updateField('endDate', e.target.value)}
                  />
                </div>
                <div>
                  <label className="fm-label">End Time</label>
                  <input
                    type="time"
                    step="1"
                    className="fm-input"
                    value={config.endTime}
                    onChange={(e) => updateField('endTime', e.target.value)}
                  />
                </div>
              </div>
            </div>


            {/* Behavior Flags */}
            <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '14px' }}>
              <div className="fm-section-title">Behavior Flags</div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: '8px',
                }}
              >
                {[
                  { key: 'enabled', label: 'Enabled' },
                  { key: 'autoActivate', label: 'Auto Activate' },
                  { key: 'showGreeting', label: 'Show Greeting' },
                ].map((flag) => (
                  <label
                    key={flag.key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      backgroundColor: '#f8fafc',
                      padding: '9px 10px',
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      margin: 0,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(config[flag.key])}
                      onChange={(e) => updateField(flag.key, e.target.checked)}
                      style={{ accentColor: '#124578', width: '15px', height: '15px' }}
                    />
                    <span>{flag.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Media Assets */}
            <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '14px' }}>
              <div className="fm-section-title">Media Assets (Full Opacity BG)</div>

              <div
                style={{
                  display: 'flex',
                  gap: '4px',
                  backgroundColor: '#f1f5f9',
                  padding: '4px',
                  borderRadius: '10px',
                  marginBottom: '12px',
                }}
              >
                {MEDIA_TABS.map((tab) => {
                  const isActive = activeMediaKey === tab.key
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setActiveMediaKey(tab.key)
                        setActivePreview(tab.key)
                      }}
                      style={{
                        flex: 1,
                        fontSize: '12px',
                        fontWeight: '600',
                        padding: '6px 8px',
                        borderRadius: '7px',
                        border: 'none',
                        cursor: 'pointer',
                        backgroundColor: isActive ? '#ffffff' : 'transparent',
                        color: isActive ? '#124578' : '#475569',
                        boxShadow: isActive ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                      }}
                    >
                      {tab.label}
                    </button>
                  )
                })}
              </div>

              <div
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <label className="fm-label">Media Type</label>
                    <select
                      className="fm-select"
                      value={currentMedia.type}
                      onChange={(e) => updateCurrentMedia({ type: e.target.value })}
                    >
                      <option value="IMAGE">IMAGE</option>
                      <option value="VIDEO">VIDEO</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    disabled={updatingMediaStatus}
                    onClick={handleToggleMediaStatus}
                    style={{
                      fontSize: '12px',
                      fontWeight: '600',
                      color: currentMedia.active !== false ? '#065f46' : '#475569',
                      backgroundColor: currentMedia.active !== false ? '#d1fae5' : '#e2e8f0',
                      border: `1px solid ${currentMedia.active !== false ? '#6ee7b7' : '#cbd5e1'}`,
                      padding: '7px 14px',
                      borderRadius: '8px',
                      cursor: updatingMediaStatus ? 'not-allowed' : 'pointer',
                      opacity: updatingMediaStatus ? 0.7 : 1,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {updatingMediaStatus
                      ? 'Updating...'
                      : currentMedia.active !== false
                        ? 'Active'
                        : 'Inactive'}
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyMediaToAll}
                    style={{
                      fontSize: '12px',
                      fontWeight: '600',
                      color: '#124578',
                      backgroundColor: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      padding: '7px 14px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Apply to All Tabs
                  </button>
                  <button
                    type="button"
                    onClick={handleClearMedia}
                    style={{
                      fontSize: '12px',
                      fontWeight: '600',
                      color: '#dc2626',
                      backgroundColor: '#fef2f2',
                      border: '1px solid #fecaca',
                      padding: '7px 14px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    Clear
                  </button>
                </div>

                <div>
                  <label className="fm-label">Media URL</label>
                  <input
                    type="url"
                    className="fm-input"
                    placeholder="https://example.com/banner.jpg"
                    value={
                      currentMedia.url && !currentMedia.url.startsWith('data:')
                        ? currentMedia.url
                        : ''
                    }
                    onChange={(e) => {
                      const val = e.target.value.trim()
                      updateCurrentMedia({
                        url: val || null,
                        originalName: val ? val.split('/').pop() : null,
                      })
                    }}
                  />
                </div>

                <div>
                  <label className="fm-label">Or Upload Local File (Image / Video)</label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleFileChange}
                    style={{ fontSize: '12px', color: '#475569', width: '100%' }}
                  />
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                    Original file: {currentMedia.originalName || 'None'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Live Preview & JSON Output */}
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              border: '1px solid #e2e8f0',
              overflow: 'hidden',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            }}
          >
            {/* Preview Tabs Bar */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                padding: '12px 16px',
                borderBottom: '1px solid #e2e8f0',
                backgroundColor: '#f8fafc',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {PREVIEW_TABS.map((tab) => {
                  const isActive = activePreview === tab.key
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setActivePreview(tab.key)
                        if (tab.key !== 'json') {
                          setActiveMediaKey(tab.key)
                        }
                      }}
                      style={{
                        fontSize: '12px',
                        fontWeight: '600',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        border: isActive ? 'none' : '1px solid #e2e8f0',
                        backgroundColor: isActive ? '#124578' : '#ffffff',
                        color: isActive ? '#ffffff' : '#334155',
                      }}
                    >
                      {tab.label}
                    </button>
                  )
                })}
              </div>
              <span style={{ fontSize: '11px', fontWeight: '500', color: '#64748b' }}>
                {config.startDate} → {config.endDate} ({config.timezone})
              </span>
            </div>

            {/* HEADER PREVIEW */}
            {activePreview === 'header' && (
              <PreviewAppHeader
                headerMedia={config.media.header}
                showGreeting={config.showGreeting}
                greetingText={greetingText}
                sectionLabel="Staff Management"
              />
            )}

            {/* LOGIN PREVIEW */}
            {activePreview === 'login' && (
              <div>
                <div
                  className="fm-login-grid"
                  style={{
                    position: 'relative',
                    overflow: 'hidden',
                    backgroundColor: '#e0f2fe',
                    minHeight: '520px',
                  }}
                >
                  {config.media.login?.url && config.media.login?.active !== false ? (
                    <MediaBackgroundLayer mediaObj={config.media.login} />
                  ) : (
                    <img
                      src={PhysiotherapyBg}
                      alt="PhysioElite background"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'fill',
                        display: 'block',
                        zIndex: 0,
                      }}
                    />
                  )}

                  {/* Top-Center Logo Badge */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '16px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      zIndex: 3,
                      width: '44px',
                      height: '44px',
                      borderRadius: '10px',
                      backgroundColor: '#ffffff',
                      padding: '4px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 4px 12px rgba(15,23,42,0.16)',
                    }}
                  >
                    <img
                      src={PhysioEliteLogo}
                      alt="PhysioElite"
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  </div>

                  {/* Left Panel */}
                  {(() => {
                    const leftTextColor = '#ffffff'
                    const ccmsColor = '#fcd34d'
                    const shadow = '0 1px 4px rgba(0,0,0,0.55)'

                    return (
                      <div
                        style={{
                          position: 'relative',
                          zIndex: 1,
                          padding: '54px 28px 20px',
                          color: leftTextColor,
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '16px',
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          <div>
                            <div
                              style={{
                                fontSize: '11px',
                                textTransform: 'uppercase',
                                letterSpacing: '0.18em',
                                color: ccmsColor,
                                fontWeight: '800',
                                textShadow: shadow,
                                marginBottom: '4px',
                              }}
                            >
                              CCMS
                            </div>
                            <div
                              style={{
                                fontSize: '34px',
                                fontWeight: '800',
                                lineHeight: 1.1,
                                color: '#124578',
                              }}
                            >
                              PhysioElite
                            </div>
                            <div
                              style={{
                                fontSize: '13px',
                                fontStyle: 'italic',
                                color: '#124578',
                                marginTop: '6px',
                              }}
                            >
                              Every patient, appointment and outcome — all in one place.
                            </div>
                          </div>

                          {/* Light Frosted Live System Status Card */}
                          <div
                            style={{
                              border: '1px solid rgba(255,255,255,0.7)',
                              borderRadius: '12px',
                              padding: '12px 14px',
                              backgroundColor: 'rgba(255,255,255,0.84)',
                              boxShadow: '0 4px 14px rgba(15,23,42,0.06)',
                            }}
                          >
                            <div
                              style={{
                                fontSize: '10px',
                                letterSpacing: '0.12em',
                                textTransform: 'uppercase',
                                color: '#475569',
                                fontWeight: '700',
                                marginBottom: '6px',
                              }}
                            >
                              Live System Status
                            </div>
                            <svg viewBox="0 0 300 40" style={{ width: '100%', height: '36px' }}>
                              <polyline
                                fill="none"
                                stroke="#d97706"
                                strokeWidth="2.5"
                                points="0,25 70,25 85,8 100,36 115,15 130,25 180,25 195,12 210,32 225,25 300,25"
                              />
                              <circle cx="94" cy="24" r="4" fill="#124578" />
                            </svg>
                          </div>

                          {/* Light Frosted 4-Bullet Card */}
                          <div
                            style={{
                              border: '1px solid rgba(255,255,255,0.7)',
                              borderRadius: '12px',
                              padding: '14px',
                              backgroundColor: 'rgba(255,255,255,0.84)',
                              boxShadow: '0 4px 14px rgba(15,23,42,0.06)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '10px',
                              fontSize: '12px',
                              color: '#1e293b',
                              fontWeight: '500',
                            }}
                          >
                            {[
                              'Clinic & branch management',
                              'Patient records & appointments',
                              'Billing, payments & analytics',
                              'Role-based secure access',
                            ].map((bullet) => (
                              <div
                                key={bullet}
                                style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#1e293b' }}
                              >
                                <span
                                  style={{
                                    width: '14px',
                                    height: '14px',
                                    borderRadius: '50%',
                                    border: '1.5px solid #d97706',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                  }}
                                >
                                  <span
                                    style={{
                                      width: '4px',
                                      height: '4px',
                                      borderRadius: '50%',
                                      backgroundColor: '#d97706',
                                    }}
                                  />
                                </span>
                                <span style={{ color: '#1e293b' }}>{bullet}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Bottom Footer */}
                        <div
                          style={{
                            borderTop: '1px solid rgba(255,255,255,0.35)',
                            paddingTop: '10px',
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: '12px',
                            fontSize: '10.5px',
                            color: '#ffffff',
                            textShadow: '0 1px 3px rgba(0,0,0,0.45)',
                          }}
                        >
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#ffffff' }}>
                            <ShieldCheck size={12} color="#ffffff" />
                            Secure by design
                          </span>
                          <span style={{ color: '#ffffff' }}>© 2026 Chiselon Technologies</span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#ffffff' }}>
                            <Headphones size={12} color="#ffffff" />
                            Support
                          </span>
                          <span style={{ color: '#ffffff', fontWeight: '600' }}>About us</span>
                        </div>
                      </div>
                    )
                  })()}

                  {/* Right Panel */}
                  <div
                    style={{
                      position: 'relative',
                      zIndex: 1,
                      padding: '54px 24px 24px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <div
                      style={{
                        maxWidth: '330px',
                        width: '100%',
                        backgroundColor: 'rgba(255,255,255,0.97)',
                        borderRadius: '14px',
                        padding: '26px 24px',
                        boxShadow: '0 10px 28px rgba(15,23,42,0.12)',
                        border: '1px solid #e2e8f0',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '15px',
                      }}
                    >
                      <div style={{ textAlign: 'center' }}>
                        {config.showGreeting && (
                          <div
                            style={{
                              display: 'inline-block',
                              marginBottom: '8px',
                              padding: '4px 12px',
                              borderRadius: '999px',
                              backgroundColor: '#fef3c7',
                              color: '#92400e',
                              fontSize: '11px',
                              fontWeight: '700',
                            }}
                          >
                            {greetingText}
                          </div>
                        )}
                        <div style={{ fontSize: '21px', fontWeight: '700', color: '#0f172a' }}>
                          PhysioElite Portal
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                          Select your workspace to sign in
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          backgroundColor: '#f1f5f9',
                          padding: '4px',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: '600',
                        }}
                      >
                        <button
                          type="button"
                          style={{
                            backgroundColor: '#ffffff',
                            color: '#0f172a',
                            border: 'none',
                            borderRadius: '6px',
                            padding: '7px',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
                          }}
                        >
                          • Super Admin
                        </button>
                        <button
                          type="button"
                          style={{
                            backgroundColor: 'transparent',
                            color: '#64748b',
                            border: 'none',
                            padding: '7px',
                          }}
                        >
                          • Staff
                        </button>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        <div>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontSize: '10px',
                              fontWeight: '700',
                              textTransform: 'uppercase',
                              color: '#64748b',
                              marginBottom: '4px',
                            }}
                          >
                            <span>Username</span>
                            <span style={{ textTransform: 'none', fontWeight: '500', color: '#94a3b8' }}>
                              Required
                            </span>
                          </div>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              borderBottom: '1px solid #cbd5e1',
                              paddingBottom: '6px',
                            }}
                          >
                            <User size={14} color="#94a3b8" />
                            <span style={{ fontSize: '13px', color: '#94a3b8' }}>
                              Enter User Name/ID
                            </span>
                          </div>
                        </div>

                        <div>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontSize: '10px',
                              fontWeight: '700',
                              textTransform: 'uppercase',
                              color: '#64748b',
                              marginBottom: '4px',
                            }}
                          >
                            <span>Password</span>
                            <span style={{ textTransform: 'none', fontWeight: '500', color: '#64748b' }}>
                              Show
                            </span>
                          </div>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              borderBottom: '1px solid #cbd5e1',
                              paddingBottom: '6px',
                            }}
                          >
                            <Lock size={14} color="#94a3b8" />
                            <span style={{ fontSize: '13px', color: '#475569', letterSpacing: '2px' }}>
                              ••••••••
                            </span>
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '11.5px',
                          fontWeight: '600',
                          color: '#334155',
                        }}
                      >
                        <span>Forgot password?</span>
                        <span>Reset password?</span>
                      </div>

                      <button
                        type="button"
                        style={{
                          width: '100%',
                          backgroundColor: '#102a43',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '10px',
                          fontSize: '13px',
                          fontWeight: '700',
                          cursor: 'default',
                        }}
                      >
                        Sign in
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* HOME PREVIEW */}
            {activePreview === 'home' && (
              <div>
                <div
                  style={{
                    position: 'relative',
                    overflow: 'hidden',
                    backgroundColor: '#ffffff',
                    minHeight: '500px',
                  }}
                >
                  <MediaBackgroundLayer mediaObj={config.media.home} />
                  <div style={{ position: 'relative', zIndex: 1 }}>
                    <PreviewAppHeader
                      headerMedia={config.media.header}
                      showGreeting={config.showGreeting}
                      greetingText={greetingText}
                      sectionLabel="Dashboard"
                    />

                    <div style={{ padding: '22px 24px', textAlign: 'center' }}>
                      {(() => {
                        const hasHomeMedia = Boolean(
                          config.media.home?.url && config.media.home?.active !== false,
                        )
                        return (
                          <>
                            <div
                              style={{
                                fontSize: '10px',
                                fontWeight: '700',
                                letterSpacing: '0.12em',
                                textTransform: 'uppercase',
                                color: hasHomeMedia ? '#ffffff' : '#64748b',
                                textShadow: hasHomeMedia ? '0 1px 4px rgba(0,0,0,0.55)' : 'none',
                              }}
                            >
                              Front Desk · Friday, 25 December 2026
                            </div>
                            <div
                              style={{
                                fontSize: '21px',
                                fontWeight: '800',
                                color: hasHomeMedia ? '#ffffff' : '#124578',
                                textShadow: hasHomeMedia ? '0 2px 6px rgba(0,0,0,0.55)' : 'none',
                                marginTop: '4px',
                                marginBottom: '20px',
                              }}
                            >
                              What are we doing today?
                            </div>
                          </>
                        )
                      })()}
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'center',
                          gap: '12px',
                        }}
                      >
                        {HOME_MODULES.map(({ title, desc, Icon, iconBg, iconColor }) => (
                          <div
                            key={title}
                            style={{
                              flex: '0 0 calc(25% - 9px)',
                              minWidth: '175px',
                              backgroundColor: 'rgba(255,255,255,0.95)',
                              border: '1px solid #e2e8f0',
                              borderRadius: '12px',
                              padding: '14px 10px',
                              textAlign: 'center',
                              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: '8px',
                            }}
                          >
                            <div
                              style={{
                                width: '34px',
                                height: '34px',
                                borderRadius: '10px',
                                backgroundColor: iconBg,
                                color: iconColor,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <Icon size={17} />
                            </div>
                            <div style={{ fontSize: '11.5px', fontWeight: '700', color: '#124578' }}>
                              {title}
                            </div>
                            <div style={{ fontSize: '10px', color: '#64748b', lineHeight: 1.35 }}>
                              {desc}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* APPOINTMENTS PREVIEW */}
            {activePreview === 'appointments' && (
              <div>
                <div
                  style={{
                    position: 'relative',
                    overflow: 'hidden',
                    backgroundColor: '#ffffff',
                    display: 'flex',
                    minHeight: '500px',
                  }}
                >
                  <MediaBackgroundLayer mediaObj={config.media.appointments} />

                  {/* Sidebar */}
                  <div
                    style={{
                      position: 'relative',
                      zIndex: 1,
                      width: '175px',
                      backgroundColor: '#124578',
                      color: '#ffffff',
                      padding: '12px 10px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      fontSize: '11px',
                      flexShrink: 0,
                    }}
                  >
                    <div>
                      <div
                        style={{
                          textAlign: 'center',
                          padding: '8px 0 12px',
                          borderBottom: '1px solid rgba(255,255,255,0.12)',
                          marginBottom: '8px',
                        }}
                      >
                        <div
                          style={{
                            width: '44px',
                            height: '44px',
                            margin: '0 auto 6px',
                            borderRadius: '50%',
                            backgroundColor: '#ffffff',
                            padding: '3px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            overflow: 'hidden',
                            border: '2px solid rgba(255,255,255,0.6)',
                          }}
                        >
                          <img
                            src={PhysioEliteLogo}
                            alt="PhysioElite"
                            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                          />
                        </div>
                        <div style={{ fontWeight: '700', fontSize: '11.5px', color: '#ffffff' }}>
                          PhysioElite
                        </div>
                        <div style={{ fontSize: '9.5px', color: '#bfdbfe' }}>Healthcare</div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                        {APPT_SIDEBAR_ITEMS.map(({ label, Icon, active }) => (
                          <div
                            key={label}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              padding: '6px 9px',
                              borderRadius: '7px',
                              backgroundColor: active ? '#fbbf24' : 'transparent',
                              color: active ? '#0f172a' : '#ffffff',
                              fontWeight: active ? '700' : '500',
                            }}
                          >
                            <Icon size={13} color={active ? '#0f172a' : '#ffffff'} />
                            <span
                              style={{
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                color: active ? '#0f172a' : '#ffffff',
                              }}
                            >
                              {label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div
                      style={{
                        fontSize: '8.5px',
                        color: '#93c5fd',
                        textAlign: 'center',
                        paddingTop: '10px',
                        borderTop: '1px solid rgba(255,255,255,0.1)',
                      }}
                    >
                      Powered by Chiselon Technologies Pvt Ltd.
                    </div>
                  </div>

                  {/* Content */}
                  <div
                    style={{
                      position: 'relative',
                      zIndex: 1,
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      minWidth: 0,
                    }}
                  >
                    <PreviewAppHeader
                      headerMedia={config.media.header}
                      showGreeting={config.showGreeting}
                      greetingText={greetingText}
                      sectionLabel="Appointments"
                    />

                    <div
                      style={{
                        padding: '14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                      }}
                    >
                      {/* KPI Cards */}
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                          gap: '10px',
                        }}
                      >
                        {[
                          { label: 'TODAY', Icon: Calendar, bg: '#dbeafe', color: '#1d4ed8', active: true },
                          { label: '1 WEEK', Icon: CalendarPlus, bg: '#e0e7ff', color: '#4338ca' },
                          { label: 'CONFIRMED', Icon: CheckCircle2, bg: '#dcfce7', color: '#15803d' },
                          { label: 'PENDING', Icon: Hourglass, bg: '#fef3c7', color: '#b45309' },
                        ].map(({ label, Icon, bg, color, active }) => (
                          <div
                            key={label}
                            style={{
                              backgroundColor: 'rgba(255,255,255,0.95)',
                              border: active ? '2px solid #124578' : '1px solid #e2e8f0',
                              borderRadius: '10px',
                              padding: '10px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                            }}
                          >
                            <div
                              style={{
                                width: '28px',
                                height: '28px',
                                borderRadius: '8px',
                                backgroundColor: bg,
                                color,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              <Icon size={14} />
                            </div>
                            <div>
                              <div style={{ fontSize: '9.5px', fontWeight: '700', color: '#64748b' }}>
                                {label}
                              </div>
                              <div style={{ fontSize: '16px', fontWeight: '800', color: '#1e293b' }}>
                                0
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Filter Row */}
                      <div
                        style={{
                          backgroundColor: 'rgba(255,255,255,0.95)',
                          borderRadius: '10px',
                          border: '1px solid #e2e8f0',
                          padding: '10px 12px',
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '50%',
                              backgroundColor: '#eff6ff',
                              color: '#124578',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <RefreshCw size={13} />
                          </div>
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: '700', color: '#1e293b' }}>
                              Follow-up Appointments
                            </div>
                            <div style={{ fontSize: '10px', color: '#64748b' }}>
                              0 appointments found
                            </div>
                          </div>
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: '6px',
                            fontSize: '10px',
                            color: '#475569',
                          }}
                        >
                          <span
                            style={{
                              border: '1px solid #e2e8f0',
                              borderRadius: '6px',
                              padding: '4px 8px',
                              backgroundColor: '#f8fafc',
                            }}
                          >
                            BRANCH: Jubilee Hills ▾
                          </span>
                          <span
                            style={{
                              border: '1px solid #e2e8f0',
                              borderRadius: '6px',
                              padding: '4px 8px',
                              backgroundColor: '#f8fafc',
                            }}
                          >
                            DATE: 25-12-2026
                          </span>
                          <span
                            style={{
                              border: '1px solid #e2e8f0',
                              borderRadius: '6px',
                              padding: '4px 8px',
                              backgroundColor: '#f8fafc',
                            }}
                          >
                            STATUS: All ▾
                          </span>
                          <span
                            style={{
                              border: '1px solid #e2e8f0',
                              borderRadius: '6px',
                              padding: '4px 8px',
                              backgroundColor: '#ffffff',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <Search size={11} /> Search bookings...
                          </span>
                        </div>
                      </div>

                      {/* Sub-tabs All / New / Sittings */}
                      <div style={{ display: 'flex', gap: '6px', fontSize: '11px' }}>
                        <span
                          style={{
                            backgroundColor: '#124578',
                            color: '#ffffff',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            fontWeight: '700',
                          }}
                        >
                          All 0
                        </span>
                        <span
                          style={{
                            backgroundColor: '#ffffff',
                            color: '#475569',
                            border: '1px solid #e2e8f0',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            fontWeight: '600',
                          }}
                        >
                          New 0
                        </span>
                        <span
                          style={{
                            backgroundColor: '#ffffff',
                            color: '#475569',
                            border: '1px solid #e2e8f0',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            fontWeight: '600',
                          }}
                        >
                          Sittings 0
                        </span>
                      </div>

                      {/* Appointments Table */}
                      <div
                        style={{
                          backgroundColor: 'rgba(255,255,255,0.96)',
                          borderRadius: '10px',
                          border: '1px solid #e2e8f0',
                          overflowX: 'auto',
                        }}
                      >
                        <table
                          style={{
                            width: '100%',
                            fontSize: '10px',
                            textAlign: 'left',
                            borderCollapse: 'collapse',
                          }}
                        >
                          <thead style={{ backgroundColor: '#124578', color: '#ffffff' }}>
                            <tr>
                              {[
                                'S.No',
                                'Booking Id',
                                'Date',
                                'Time',
                                'Patient Name',
                                'Mobile',
                                'Doctor',
                                'Payment',
                                'Visit Type',
                                'Status',
                                'Update',
                                'Action',
                              ].map((col) => (
                                <th key={col} style={{ padding: '7px 6px', whiteSpace: 'nowrap' }}>
                                  {col}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td
                                colSpan={12}
                                style={{ padding: '28px', textAlign: 'center', color: '#94a3b8' }}
                              >
                                No appointments found
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* JSON OUTPUT */}
            {activePreview === 'json' && (
              <div style={{ backgroundColor: '#020617', color: '#f1f5f9', padding: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '10px' }}>
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '12px',
                      fontWeight: '600',
                      backgroundColor: '#1e293b',
                      color: '#ffffff',
                      border: '1px solid #334155',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    <Copy size={14} />
                    Copy JSON
                  </button>
                </div>
                <pre
                  style={{
                    fontSize: '12px',
                    fontFamily: 'monospace',
                    overflowX: 'auto',
                    lineHeight: 1.6,
                    margin: 0,
                  }}
                >
                  {renderHighlightedJson(prettyJson)}
                </pre>
              </div>
            )}
          </div>
                </div>
              </div>
            </div>
          </div>
        )}
        {/* Delete Confirmation Modal */}
        {deleteTarget && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(15, 23, 42, 0.55)',
              backdropFilter: 'blur(2px)',
              zIndex: 1100,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: '420px',
                backgroundColor: '#ffffff',
                borderRadius: '14px',
                overflow: 'hidden',
                boxShadow: '0 20px 50px rgba(15, 23, 42, 0.3)',
                border: '1px solid #e2e8f0',
              }}
            >
              <div
                style={{
                  padding: '16px 20px',
                  borderBottom: '1px solid #f1f5f9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      backgroundColor: '#fef2f2',
                      color: '#dc2626',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Trash2 size={16} />
                  </div>
                  <span style={{ fontSize: '15px', fontWeight: '700', color: '#0f172a' }}>
                    Delete Festival Theme
                  </span>
                </div>
                <button
                  type="button"
                  disabled={Boolean(deletingId)}
                  onClick={() => setDeleteTarget(null)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#64748b',
                    cursor: deletingId ? 'not-allowed' : 'pointer',
                    padding: '4px',
                  }}
                >
                  <X size={16} />
                </button>
              </div>
              <div style={{ padding: '18px 20px', fontSize: '13.5px', color: '#334155', lineHeight: 1.5 }}>
                Are you sure you want to delete{' '}
                <strong style={{ color: '#0f172a' }}>
                  {deleteTarget.festivalName || 'Untitled'}
                </strong>
                ? This action cannot be undone.
              </div>
              <div
                style={{
                  padding: '12px 20px',
                  backgroundColor: '#f8fafc',
                  borderTop: '1px solid #f1f5f9',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '8px',
                }}
              >
                <button
                  type="button"
                  disabled={Boolean(deletingId)}
                  onClick={() => setDeleteTarget(null)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#334155',
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: deletingId ? 'not-allowed' : 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={Boolean(deletingId)}
                  onClick={() => handleDeleteTheme(deleteTarget.id)}
                  style={{
                    padding: '7px 16px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#dc2626',
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: deletingId ? 'not-allowed' : 'pointer',
                    opacity: deletingId ? 0.7 : 1,
                  }}
                >
                  {deletingId ? 'Deleting...' : 'Yes, Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}

export default FestivalManagement

