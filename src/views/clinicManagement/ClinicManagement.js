import React, { useEffect, useState } from 'react'

import { ClinicAllData, BASE_URL } from '../../baseUrl'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  Eye,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  Plus,
  Building2,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  MapPin,
  Phone,
  Mail,
  Sparkles,
} from 'lucide-react'
import {
  CTable,
  CTableHead,
  CTableBody,
  CTableRow,
  CTableHeaderCell,
  CTableDataCell,
  CModal,
  CModalHeader,
  CModalTitle,
  CModalBody,
  CModalFooter,
  CButton,
  CFormSelect,
} from '@coreui/react'
import { CategoryData } from '../categoryManagement/CategoryAPI'
import { statusapi } from '../../baseUrl'
import LoadingIndicator from '../../Utils/loader'
import axios from 'axios'

/* ═══════════════════════════════════════════════════════
   STATUS MAPPING
═══════════════════════════════════════════════════════ */
const mapBackendStatusToUI = (status) => {
  switch (status) {
    case 'PENDING':
      return 'pending'
    case 'VERIFICATION_IN_PROGRESS':
      return 'start'
    case 'VERIFIED':
      return 'verified'
    case 'REJECTED':
      return 'rejected'
    default:
      return 'pending'
  }
}

const UI_TO_BACKEND = {
  pending: 'PENDING',
  start: 'VERIFICATION_IN_PROGRESS',
  verified: 'VERIFIED',
  rejected: 'REJECTED',
}

const STATUS_LABEL = {
  pending: 'Pending',
  start: 'Started',
  verified: 'Verified',
  rejected: 'Rejected',
}

const statusStyles = {
  pending: {
    backgroundColor: '#fef3c7',
    color: '#92400e',
    border: '1px solid #fde68a',
    fontWeight: '600',
  },
  start: {
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
    border: '1px solid #bae6fd',
    fontWeight: '600',
  },
  verified: {
    backgroundColor: '#dcfce7',
    color: '#166534',
    border: '1px solid #bbf7d0',
    fontWeight: '600',
  },
  rejected: {
    backgroundColor: '#fee2e2',
    color: '#b91c1c',
    border: '1px solid #fecaca',
    fontWeight: '600',
  },
}

const PLAN_BADGE_STYLES = {
  Basic: { bg: '#f0f9ff', color: '#0369a1', border: '#bae6fd' },
  Pro: { bg: '#eef2ff', color: '#4338ca', border: '#c7d2fe' },
  Elite: { bg: '#fffbeb', color: '#b45309', border: '#fde68a' },
  Enterprise: { bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' },
}

const badgeStyle = (uiStatus) => ({
  ...(statusStyles[uiStatus] || {}),
  padding: '3px 10px',
  borderRadius: '999px',
  fontSize: '12px',
  display: 'inline-block',
})

/* ═══════════════════════════════════════════════════════
   COMPONENT
═══════════════════════════════════════════════════════ */
const ClinicManagement = ({ service, onBack }) => {
  const navigate = useNavigate()
  const location = useLocation()

  const [clinics, setClinics] = useState([])
  const [loading, setLoading] = useState(false)
  const [statusLoading, setStatusLoading] = useState(false);
  const [updatingClinicId, setUpdatingClinicId] = useState(null)
  const [error, setError] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [cityFilter, setCityFilter] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [categories, setCategories] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)

  const [confirmModal, setConfirmModal] = useState({
    visible: false,
    clinicId: null,
    clinicName: '',
    fromStatus: '',
    toStatus: '',
  })

  const handleAddClinic = () => {
    navigate('/add-clinic', {
      state: { categoryName: service?.categoryName, categoryId: service?.id },
    })
  }

  // useEffect(() => {
  //   const fetchCategories = async () => {
  //     const res = await CategoryData()
  //     setCategories(res.data)
  //   }
  //   fetchCategories()
  // }, [])

  useEffect(() => {
    fetchClinics()
    if (location.state?.newClinic) {
      setClinics((prev) => [...prev, location.state.newClinic])
    }
  }, [location.state?.newClinic, filterCategory])

  const fetchClinics = async () => {
    setLoading(true)
    try {
      const response = await axios.get(`${BASE_URL}/${ClinicAllData}`)
      const clinicList = Array.isArray(response.data)
        ? response.data
        : response.data.hospitalCategory || response.data.data || []

      const filtered = filterCategory
        ? clinicList.filter(
            (c) =>
              Array.isArray(c.hospitalCategory) &&
              c.hospitalCategory.some((cat) => cat.categoryId === filterCategory),
          )
        : clinicList

      setClinics(filtered)
    } catch {
      setError('Failed to load clinics')
    } finally {
      setLoading(false)
    }
  }

  /* ── Status Handlers ── */
  const handleDropdownChange = (uiStatus, clinicId) => {
    const clinic = clinics.find((c) => c.hospitalId === clinicId)
    if (!clinic) return
    const currentUI = mapBackendStatusToUI(clinic.status)
    if (currentUI === uiStatus) return

    setConfirmModal({
      visible: true,
      clinicId,
      clinicName: clinic.name,
      fromStatus: currentUI,
      toStatus: uiStatus,
    })
  }

  const closeModal = () =>
    setConfirmModal({
      visible: false,
      clinicId: null,
      clinicName: '',
      fromStatus: '',
      toStatus: '',
    })

  const handleConfirmStatusChange = async () => {
    const { clinicId, toStatus, clinicName } = confirmModal
    closeModal()

    if (toStatus === 'pending') {
      alert('Cannot reset to Pending — no backend API available for this transition.')
      return
    }

    setUpdatingClinicId(clinicId)
    setStatusLoading(true)
    try {
      if (toStatus === 'start') {
        await statusapi.startClinic(clinicId)
      } else if (toStatus === 'verified') {
        await statusapi.verifyClinic(clinicId)
      } else if (toStatus === 'rejected') {
        const reason =
          window.prompt(
            `Enter rejection reason for "${clinicName}":`,
            'Invalid documents submitted',
          ) || 'Invalid documents submitted'
        await statusapi.rejectClinic(clinicId, reason)
      }
      await fetchClinics()
    } catch (err) {
      const msg = err?.response?.data?.message || err?.response?.data || err.message
      alert(
        `Failed to update status.\n\nReason: ${typeof msg === 'string' ? msg : JSON.stringify(msg)}`,
      )
      await fetchClinics()
    } finally {
      setStatusLoading(false)
      setUpdatingClinicId(null)
    }
  }

  /* ── Derived ── */
  const statusCounts = clinics.reduce(
    (acc, c) => {
      const ui = mapBackendStatusToUI(c.status)
      acc.all += 1
      acc[ui] = (acc[ui] || 0) + 1
      return acc
    },
    { all: 0, verified: 0, start: 0, pending: 0, rejected: 0 },
  )

  const uniqueCities = [...new Set(clinics.map((c) => c.city?.trim()).filter(Boolean))].sort()

  const filteredClinics = clinics.filter((c) => {
    const q = searchTerm.trim().toLowerCase()
    const matchSearch =
      !q ||
      c.name?.toLowerCase().includes(q) ||
      c.contactNumber?.toLowerCase().includes(q) ||
      c.emailAddress?.toLowerCase().includes(q) ||
      c.city?.toLowerCase().includes(q) ||
      c.clinicOwner?.toLowerCase().includes(q)
    const matchStatus = statusFilter === 'all' || mapBackendStatusToUI(c.status) === statusFilter
    const matchCity = !cityFilter || c.city?.trim() === cityFilter
    return matchSearch && matchStatus && matchCity
  })

  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, statusFilter, cityFilter, filterCategory])

  const indexOfLastItem = currentPage * itemsPerPage
  const indexOfFirstItem = indexOfLastItem - itemsPerPage
  const currentItems = filteredClinics.slice(indexOfFirstItem, indexOfLastItem)
  const totalPages = Math.ceil(filteredClinics.length / itemsPerPage)

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) setCurrentPage(page)
  }

  const getPaginationPages = () =>
    Array.from({ length: totalPages }, (_, i) => i + 1)
      .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
      .reduce((acc, p, idx, arr) => {
        if (idx > 0 && p - arr[idx - 1] > 1) acc.push('…')
        acc.push(p)
        return acc
      }, [])

  return (
    <div>
  {statusLoading && (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      backgroundColor: 'rgba(255,255,255,0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
    }}>
      <LoadingIndicator message="Updating status, please wait..." />
    </div>
  )}
      <style>{`
        .cm-kpi-card {
          background: #ffffff;
          border-radius: 10px;
          padding: 8px 12px;
          border: 1.5px solid #e2e8f0;
          cursor: pointer;
          transition: all 0.16s ease;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
        }
        .cm-kpi-card:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(15, 23, 42, 0.06);
        }
        .clinic-mgmt-table thead th {
          background: #f8fafc !important;
          color: #475569 !important;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          padding: 10px 12px;
          border-bottom: 1.5px solid #e2e8f0 !important;
          border-top: none !important;
          white-space: nowrap;
        }
        .clinic-mgmt-table tbody tr { font-size: 12.5px; transition: background 0.15s; }
        .clinic-mgmt-table tbody tr:hover { background: #f8faff !important; }
        .clinic-mgmt-table tbody td {
          padding: 8px 12px;
          vertical-align: middle;
          border-color: #f1f5f9;
          color: #334155;
        }
        .cm-manage-btn {
          height: 30px; width: 30px; padding: 0; border-radius: 8px;
          border: 1.5px solid #c7d2fe; background: #eef2ff;
          color: #3730a3;
          display: inline-flex; align-items: center; justify-content: center;
          cursor: pointer; transition: all 0.16s;
        }
        .cm-manage-btn:hover {
          background: #4338ca; color: #fff; border-color: #4338ca;
          box-shadow: 0 3px 10px rgba(67, 56, 202, 0.25);
        }
        .clinic-page-btn {
          height: 30px; min-width: 30px; padding: 0 9px;
          border-radius: 7px; border: 1.5px solid #e2e8f0;
          background: #fff; color: #334155;
          font-size: 12px; font-weight: 600;
          cursor: pointer; transition: all 0.18s;
          display: inline-flex; align-items: center;
          justify-content: center; gap: 4px; white-space: nowrap;
        }
        .clinic-page-btn:hover:not(:disabled):not(.active) {
          border-color: #2563eb; color: #2563eb; background: #eff6ff;
        }
        .clinic-page-btn.active { background: #1e3a8a; color: #fff; border-color: #1e3a8a; }
        .clinic-page-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .cm-status-select {
          border-radius: 999px !important;
          font-size: 12px !important;
          font-weight: 600 !important;
          padding: 4px 12px !important;
          cursor: pointer;
          outline: none;
          appearance: auto;
        }
        .cm-filter-select:focus,
        .cm-search-input:focus {
          outline: none;
          border-color: #2563eb !important;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
        }
      `}</style>

      {/* ── Confirmation Modal ── */}
      <CModal visible={confirmModal.visible} onClose={closeModal} alignment="center">
        <CModalHeader
          style={{
            background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
            borderBottom: 'none',
            padding: '15px 20px',
          }}
        >
          <CModalTitle style={{ color: '#fff', fontSize: '15px', fontWeight: '700' }}>
            Confirm Status Change
          </CModalTitle>
        </CModalHeader>
        <CModalBody style={{ padding: '20px 24px', fontSize: '14px', color: '#334155' }}>
          <p style={{ marginBottom: 0, lineHeight: 1.6 }}>
            Are you sure you want to change <strong>{confirmModal.clinicName}</strong>'s status from{' '}
            <span style={badgeStyle(confirmModal.fromStatus)}>
              {STATUS_LABEL[confirmModal.fromStatus]}
            </span>{' '}
            to{' '}
            <span style={badgeStyle(confirmModal.toStatus)}>
              {STATUS_LABEL[confirmModal.toStatus]}
            </span>
            ?
          </p>
          {confirmModal.toStatus === 'verified' && (
            <div
              className="mt-3"
              style={{
                fontSize: 13,
                padding: '10px 12px',
                borderRadius: '9px',
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                color: '#166534',
              }}
            >
              A verification confirmation email will be sent to the clinic's registered email.
            </div>
          )}
          {confirmModal.toStatus === 'rejected' && (
            <div
              className="mt-3"
              style={{
                fontSize: 13,
                padding: '10px 12px',
                borderRadius: '9px',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
              }}
            >
              You will be asked to enter a rejection reason. A rejection email will be sent to the
              clinic.
            </div>
          )}
          {confirmModal.toStatus === 'start' && (
            <div
              className="mt-3"
              style={{
                fontSize: 13,
                padding: '10px 12px',
                borderRadius: '9px',
                background: '#f0f9ff',
                border: '1px solid #bae6fd',
                color: '#0369a1',
              }}
            >
              A "verification in progress" notification email will be sent to the clinic.
            </div>
          )}
        </CModalBody>
        <CModalFooter style={{ borderTop: '1px solid #e2e8f0', padding: '12px 20px', gap: '8px' }}>
          <CButton
            style={{
              background: '#fff',
              color: '#334155',
              border: '1.5px solid #e2e8f0',
              fontWeight: '600',
              fontSize: '13px',
            }}
            onClick={closeModal}
          >
            No, Cancel
          </CButton>
          <CButton
            style={{
              background: 'linear-gradient(135deg, #1d4ed8 0%, #1e3a8a 100%)',
              color: '#fff',
              border: 'none',
              fontWeight: '600',
              fontSize: '13px',
            }}
            onClick={handleConfirmStatusChange}
            disabled={statusLoading}
          >
            {statusLoading ? 'Updating...' : 'Yes, Change'}
          </CButton>
        </CModalFooter>
      </CModal>

      {/* ── Hero Banner ── */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #1d4ed8 100%)',
          borderRadius: '12px',
          padding: '12px 18px',
          marginBottom: '10px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
          boxShadow: '0 4px 14px rgba(15, 23, 42, 0.12)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '9px',
              background: 'rgba(255, 255, 255, 0.14)',
              border: '1px solid rgba(255, 255, 255, 0.22)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Building2 size={17} color="#ffffff" />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h5
              style={{
                color: '#ffffff',
                fontWeight: '800',
                margin: 0,
                fontSize: '16px',
                letterSpacing: '-0.2px',
              }}
            >
              {service?.categoryName ? `${service.categoryName} Clinics` : 'Clinic Management'}
            </h5>
            <span
              style={{
                fontSize: '11px',
                fontWeight: '700',
                color: '#dbeafe',
                background: 'rgba(255, 255, 255, 0.14)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                padding: '2px 9px',
                borderRadius: '999px',
              }}
            >
              {clinics.length} Total
            </span>
          </div>
        </div>
        <button
          onClick={handleAddClinic}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 14px',
            borderRadius: '8px',
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            color: '#ffffff',
            border: 'none',
            fontWeight: '700',
            fontSize: '12.5px',
            cursor: 'pointer',
            boxShadow: '0 3px 10px rgba(16, 185, 129, 0.3)',
            transition: 'transform 0.15s',
          }}
          onMouseOver={(e) => (e.currentTarget.style.transform = 'translateY(-1px)')}
          onMouseOut={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
        >
          <Plus size={15} strokeWidth={2.5} /> Add Clinic
        </button>
      </div>

      {/* ── Status Summary KPI Cards ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: '8px',
          marginBottom: '10px',
        }}
      >
        {[
          {
            key: 'all',
            label: 'All',
            count: statusCounts.all,
            icon: Building2,
            color: '#1d4ed8',
            bg: '#eff6ff',
            border: '#bfdbfe',
          },
          {
            key: 'verified',
            label: 'Verified',
            count: statusCounts.verified,
            icon: CheckCircle2,
            color: '#059669',
            bg: '#ecfdf5',
            border: '#a7f3d0',
          },
          {
            key: 'start',
            label: 'Started',
            count: statusCounts.start,
            icon: Sparkles,
            color: '#0284c7',
            bg: '#f0f9ff',
            border: '#bae6fd',
          },
          {
            key: 'pending',
            label: 'Pending',
            count: statusCounts.pending,
            icon: Clock,
            color: '#d97706',
            bg: '#fffbeb',
            border: '#fde68a',
          },
          {
            key: 'rejected',
            label: 'Rejected',
            count: statusCounts.rejected,
            icon: XCircle,
            color: '#dc2626',
            bg: '#fef2f2',
            border: '#fecaca',
          },
        ].map((kpi) => {
          const KpiIcon = kpi.icon
          const active = statusFilter === kpi.key
          return (
            <div
              key={kpi.key}
              className="cm-kpi-card"
              onClick={() => setStatusFilter(kpi.key)}
              style={{
                borderColor: active ? kpi.color : '#e2e8f0',
                background: active ? kpi.bg : '#ffffff',
                boxShadow: active ? `0 2px 8px ${kpi.color}18` : undefined,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '7px',
                    background: active ? '#ffffff' : kpi.bg,
                    border: `1px solid ${kpi.border}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <KpiIcon size={14} color={kpi.color} />
                </div>
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: '700',
                    color: active ? kpi.color : '#475569',
                  }}
                >
                  {kpi.label}
                </span>
              </div>
              <span
                style={{
                  fontSize: '16px',
                  fontWeight: '800',
                  color: '#0f172a',
                  lineHeight: 1,
                }}
              >
                {kpi.count}
              </span>
            </div>
          )
        })}
      </div>

      {/* ── Search + Filter Bar ── */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '11px',
          padding: '9px 12px',
          marginBottom: '10px',
          boxShadow: '0 1px 4px rgba(15, 23, 42, 0.03)',
          border: '1px solid #e2e8f0',
          display: 'flex',
          gap: '8px',
          alignItems: 'center',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <Search
            size={13}
            style={{
              position: 'absolute',
              left: '10px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#94a3b8',
            }}
          />
          <input
            type="text"
            className="cm-search-input"
            placeholder="Search name, owner, city, phone, or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              padding: '6px 28px 6px 32px',
              border: '1.5px solid #e2e8f0',
              borderRadius: '8px',
              fontSize: '12.5px',
              color: '#1e293b',
              transition: 'border-color 0.2s, box-shadow 0.2s',
            }}
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              style={{
                position: 'absolute',
                right: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <X size={13} />
            </button>
          )}
        </div>

        <select
          className="cm-filter-select"
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          style={{
            padding: '6px 10px',
            border: '1.5px solid #e2e8f0',
            borderRadius: '8px',
            fontSize: '12.5px',
            color: '#334155',
            background: '#fff',
            minWidth: '135px',
          }}
        >
          <option value="">All Cities</option>
          {uniqueCities.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>

        {(searchTerm || statusFilter !== 'all' || cityFilter) && (
          <button
            type="button"
            onClick={() => {
              setSearchTerm('')
              setStatusFilter('all')
              setCityFilter('')
            }}
            style={{
              padding: '6px 10px',
              borderRadius: '8px',
              border: '1.5px solid #fecaca',
              background: '#fef2f2',
              color: '#dc2626',
              fontSize: '12px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <X size={12} /> Reset
          </button>
        )}

        <div
          style={{
            marginLeft: 'auto',
            fontSize: '11.5px',
            fontWeight: '600',
            color: '#64748b',
            padding: '3px 9px',
            background: '#f8fafc',
            borderRadius: '7px',
            border: '1px solid #e2e8f0',
          }}
        >
          {filteredClinics.length}/{clinics.length}
        </div>
      </div>

      {/* ── Table Card ── */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '14px',
          overflow: 'hidden',
          boxShadow: '0 2px 12px rgba(15, 23, 42, 0.05)',
          border: '1px solid #e2e8f0',
        }}
      >
        {loading ? (
          <div style={{ padding: '60px 20px', display: 'flex', justifyContent: 'center' }}>
            <LoadingIndicator message="Fetching clinic details, please wait..." />
          </div>
        ) : error ? (
          <div
            style={{
              padding: '60px 20px',
              textAlign: 'center',
              color: '#64748b',
              fontSize: '14px',
            }}
          >
            <AlertCircle size={32} color="#ef4444" style={{ marginBottom: '8px' }} />
            <div>{error}</div>
          </div>
        ) : filteredClinics.length === 0 ? (
          <div
            style={{
              padding: '60px 20px',
              textAlign: 'center',
              color: '#64748b',
              fontSize: '14px',
            }}
          >
            <Building2 size={34} color="#94a3b8" style={{ marginBottom: '10px' }} />
            <div style={{ fontWeight: '600', color: '#334155' }}>No matching clinics found</div>
            <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>
              Try clearing your search or status filter.
            </div>
          </div>
        ) : (
          <>
            <CTable className="clinic-mgmt-table mb-0" hover responsive>
              <CTableHead>
                <CTableRow>
                  {[
                    '#',
                    'Clinic',
                    'Contact',
                    'City',
                    'Plan',
                    'Status',
                    'Actions',
                  ].map((h) => (
                    <CTableHeaderCell key={h} className={h === 'Actions' ? 'text-center' : ''}>
                      {h}
                    </CTableHeaderCell>
                  ))}
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {currentItems.map((clinic, index) => {
                  const uiStatus = mapBackendStatusToUI(clinic.status)
                  const planStyle = PLAN_BADGE_STYLES[clinic?.subscription] || {
                    bg: '#f1f5f9',
                    color: '#475569',
                    border: '#cbd5e1',
                  }
                  const initials = (clinic?.name || 'C')
                    .split(' ')
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase())
                    .join('')
                  return (
                    <CTableRow key={clinic?.hospitalId || index}>
                      <CTableDataCell
                        style={{ color: '#94a3b8', fontWeight: '700', fontSize: '12px' }}
                      >
                        {indexOfFirstItem + index + 1}
                      </CTableDataCell>
                      <CTableDataCell>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                          {clinic?.hospitalLogo ? (
                            <img
                              src={
                                clinic.hospitalLogo.startsWith('data:')
                                  ? clinic.hospitalLogo
                                  : `data:image/jpeg;base64,${clinic.hospitalLogo}`
                              }
                              alt={clinic.name || 'Clinic'}
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '8px',
                                objectFit: 'cover',
                                border: '1px solid #e2e8f0',
                                flexShrink: 0,
                              }}
                            />
                          ) : (
                            <div
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '8px',
                                background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)',
                                color: '#fff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: '700',
                                fontSize: '11.5px',
                                flexShrink: 0,
                              }}
                            >
                              {initials}
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: '700', color: '#0f172a', fontSize: '13px' }}>
                              {clinic?.name || '—'}
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748b' }}>
                              {clinic?.clinicOwner || clinic?.branch || clinic?.hospitalId || '—'}
                            </div>
                          </div>
                        </div>
                      </CTableDataCell>
                      <CTableDataCell>
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '2px',
                            fontSize: '12px',
                          }}
                        >
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              color: '#1e293b',
                              fontWeight: '600',
                            }}
                          >
                            <Phone size={11} color="#64748b" />
                            {clinic?.contactNumber || '—'}
                          </span>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              color: '#64748b',
                            }}
                          >
                            <Mail size={11} color="#94a3b8" />
                            {clinic?.emailAddress || '—'}
                          </span>
                        </div>
                      </CTableDataCell>
                      <CTableDataCell>
                        {clinic?.city ? (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '3px 10px',
                              borderRadius: '999px',
                              fontSize: '11.5px',
                              fontWeight: '600',
                              background: '#eff6ff',
                              color: '#1d4ed8',
                              border: '1px solid #bfdbfe',
                            }}
                          >
                            <MapPin size={10} />
                            {clinic.city}
                          </span>
                        ) : (
                          '—'
                        )}
                      </CTableDataCell>
                      <CTableDataCell>
                        {clinic?.subscription ? (
                          <span
                            style={{
                              padding: '3px 10px',
                              borderRadius: '999px',
                              fontSize: '11.5px',
                              fontWeight: '700',
                              background: planStyle.bg,
                              color: planStyle.color,
                              border: `1px solid ${planStyle.border}`,
                              display: 'inline-block',
                            }}
                          >
                            {clinic.subscription}
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: '12px' }}>—</span>
                        )}
                      </CTableDataCell>

                      {/* ── Status Dropdown ── */}
                      <CTableDataCell>
                        {updatingClinicId === clinic.hospitalId && statusLoading ? (
                          <LoadingIndicator message="Updating status..." />
                        ) : (
                          <select
                            className="cm-status-select"
                            value={uiStatus}
                            onChange={(e) => handleDropdownChange(e.target.value, clinic.hospitalId)}
                            disabled={statusLoading}
                            style={{
                              ...statusStyles[uiStatus],
                              cursor: statusLoading ? 'not-allowed' : 'pointer',
                            }}
                          >
                            <option value="pending">Pending</option>
                            <option value="start">Started</option>
                            <option value="verified">Verified</option>
                            <option value="rejected">Rejected</option>
                          </select>
                        )}
                      </CTableDataCell>

                      {/* ── View Button ── */}
                      <CTableDataCell className="text-center">
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '6px' }}>
                          <button
                            type="button"
                            className="cm-manage-btn"
                            title="View"
                            aria-label="View clinic details"
                            onClick={() => navigate(`/clinic-Management/${clinic.hospitalId}`)}
                          >
                            <Eye size={14} />
                          </button>
                        </div>
                      </CTableDataCell>
                    </CTableRow>
                  )
                })}
              </CTableBody>
            </CTable>

            {/* ── Pagination ── */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '9px 14px',
                borderTop: '1px solid #f1f5f9',
                background: '#fafbfc',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12px', color: '#64748b', whiteSpace: 'nowrap' }}>
                  Rows per page:
                </span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value))
                    setCurrentPage(1)
                  }}
                  style={{
                    padding: '4px 8px',
                    border: '1.5px solid #e2e8f0',
                    borderRadius: '7px',
                    fontSize: '12px',
                    color: '#334155',
                    cursor: 'pointer',
                    outline: 'none',
                    background: '#fff',
                  }}
                >
                  {[5, 10, 25, 50].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  className="clinic-page-btn"
                  disabled={currentPage === 1}
                  onClick={() => handlePageChange(currentPage - 1)}
                >
                  <ChevronLeft size={13} /> Prev
                </button>
                {getPaginationPages().map((p, i) =>
                  p === '…' ? (
                    <span
                      key={`e${i}`}
                      style={{ fontSize: '12px', color: '#94a3b8', padding: '0 2px' }}
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={p}
                      className={`clinic-page-btn ${currentPage === p ? 'active' : ''}`}
                      onClick={() => handlePageChange(p)}
                    >
                      {p}
                    </button>
                  ),
                )}
                <button
                  className="clinic-page-btn"
                  disabled={currentPage === totalPages || totalPages === 0}
                  onClick={() => handlePageChange(currentPage + 1)}
                >
                  Next <ChevronRight size={13} />
                </button>
                <span
                  style={{
                    fontSize: '12px',
                    color: '#64748b',
                    marginLeft: '6px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Page <strong style={{ color: '#1e3a8a' }}>{currentPage}</strong> of{' '}
                  <strong style={{ color: '#1e3a8a' }}>{totalPages || 1}</strong>
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default ClinicManagement
