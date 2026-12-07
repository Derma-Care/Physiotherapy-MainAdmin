import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { MainAdmin_URL } from '../../baseUrl'
import { ConfirmationModal } from '../../Utils/ConfirmationDelete'
import {
  Trash2,
  Search,
  Plus,
  X,
  Check,
  ShieldCheck,
  CheckCheck,
  XCircle,
  RefreshCw,
  Crown,
  Zap,
  Building2,
  Rocket,
  Unlock,
  Layers,
  ClipboardList,
} from 'lucide-react'
import {
  CTable,
  CTableHead,
  CTableRow,
  CTableHeaderCell,
  CTableBody,
  CTableDataCell,
} from '@coreui/react'
import SpecializationPermissionsSection, {
  isLegacySpecializationKey,
} from './SpecializationPermissionsSection'

const FeatureManagement = () => {
  const [loading, setLoading] = useState(false)
  const [isEditMode, setIsEditMode] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [hasChanges, setHasChanges] = useState(false)
  const [originalPermissions, setOriginalPermissions] = useState({})
  const [permissionsId, setPermissionsId] = useState('')

  const [fullPermissionsData, setFullPermissionsData] = useState({
    Basic: {},
    Pro: {},
    Elite: {},
    Enterprise: {},
  })

  const [activePlanTab, setActivePlanTab] = useState('Basic')
  const [newFeatureName, setNewFeatureName] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [activeSectionView, setActiveSectionView] = useState('all') // 'all' | 'modules' | 'specializations'

  const [deleteModalVisible, setDeleteModalVisible] = useState(false)
  const [featureToDelete, setFeatureToDelete] = useState('')
  const [deleting, setDeleting] = useState(false)

  // Tracks in-flight auto-save calls per plan so a burst of rapid
  // checkbox clicks doesn't fire an overlapping request for the same plan.
  const [autoSaving, setAutoSaving] = useState(false)

  const availableActions = ['create', 'read', 'update', 'delete']
  const plans = ['Basic', 'Pro', 'Elite', 'Enterprise']
  const planLabels = {
    Basic: 'Clinic Essentials',
    Pro: 'Pro Plan',
    Elite: 'Elite Plan',
    Enterprise: 'Enterprise Plan',
  }
  const getPlanLabel = (plan) => planLabels[plan] || `${plan} Plan`
  const [specializationKeySet, setSpecializationKeySet] = useState(new Set())

  const planColorConfig = {
    Basic: {
      icon: Rocket,
      color: '#0284c7',
      bgLight: '#f0f9ff',
      borderColor: '#bae6fd',
      gradient: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
    },
    Pro: {
      icon: Zap,
      color: '#4f46e5',
      bgLight: '#eef2ff',
      borderColor: '#c7d2fe',
      gradient: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
    },
    Elite: {
      icon: Crown,
      color: '#d97706',
      bgLight: '#fffbeb',
      borderColor: '#fde68a',
      gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
    },
    Enterprise: {
      icon: Building2,
      color: '#059669',
      bgLight: '#ecfdf5',
      borderColor: '#a7f3d0',
      gradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
    },
  }

  const actionColorConfig = {
    create: {
      label: 'Create',
      color: '#059669',
      dotColor: '#34d399',
      activeBg: '#ecfdf5',
      activeBorder: '#10b981',
    },
    read: {
      label: 'Read',
      color: '#2563eb',
      dotColor: '#60a5fa',
      activeBg: '#eff6ff',
      activeBorder: '#3b82f6',
    },
    update: {
      label: 'Update',
      color: '#d97706',
      dotColor: '#fbbf24',
      activeBg: '#fffbeb',
      activeBorder: '#f59e0b',
    },
    delete: {
      label: 'Delete',
      color: '#dc2626',
      dotColor: '#f87171',
      activeBg: '#fef2f2',
      activeBorder: '#ef4444',
    },
  }

  // Helper: pull the permissions object out of the API response
  const extractPermissions = (body) => {
    if (!body) return null
    if (body.data && typeof body.data === 'object' && body.data.permissions) {
      return body.data.permissions
    }
    if (body.permissions && typeof body.permissions === 'object') {
      return body.permissions
    }
    if (
      body.data &&
      typeof body.data === 'object' &&
      !('permissions' in body.data) &&
      Object.keys(body.data).length > 0
    ) {
      return body.data
    }
    const looksLikePermissionsMap = Object.values(body).every(
      (v) => Array.isArray(v) || typeof v === 'object',
    )
    if (looksLikePermissionsMap && Object.keys(body).length > 0) {
      return body
    }
    return null
  }

  const getResponseData = (body) => {
    if (!body) return null
    return body.data ?? body
  }

  const getPermissionsItems = (body) => {
    const data = getResponseData(body)
    if (!data) return []
    if (Array.isArray(data)) return data
    if (typeof data === 'object') return [data]
    return []
  }

  const getPermissionsId = (record) => {
    if (!record || typeof record !== 'object') return ''
    return record._id || record.id || record.permissionsId || record.permissionId || ''
  }

  const planMap = {
    Basic: 1,
    Pro: 2,
    Elite: 3,
    Enterprise: 4,
  }

  const fetchAllPermissions = async () => {
    setLoading(true)
    try {
      // Strictly uses getAllPermisssions
      const listRes = await axios.get(`${MainAdmin_URL}/getAllPermisssions`)

      const items = getPermissionsItems(listRes.data)
      const record = items.length > 0 ? items[0] : null

      if (record) {
        setPermissionsId(getPermissionsId(record))
        const perms = extractPermissions(record) || {}

        setFullPermissionsData(perms)
        setOriginalPermissions(perms)

        if (!isEditMode) {
          setIsEditMode(true)
          setIsEditing(false)
        }
      } else {
        if (!isEditMode) {
          setIsEditMode(false)
          setIsEditing(true)
        }
      }
    } catch (err) {
      console.error(`Error fetching all permissions`, err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAllPermissions()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const ensureEditing = () => {
    if (isEditMode && !isEditing) {
      setIsEditing(true)
    }
  }

  // Get only the standard flat features that belong to the current active plan
  const currentFeatures = Object.keys(fullPermissionsData[activePlanTab] || {}).filter(
    (feature) =>
      !specializationKeySet.has(feature) &&
      !isLegacySpecializationKey(feature, fullPermissionsData[activePlanTab]?.[feature]) &&
      Array.isArray(fullPermissionsData[activePlanTab]?.[feature]),
  )

  const handleAddFeature = () => {
    ensureEditing()

    const feature = newFeatureName.trim()
    if (!feature) return

    if (feature === 'Specialization' || specializationKeySet.has(feature)) {
      toast.info('Use the Specialization & SOAP Notes section below to manage specializations.')
      return
    }

    if (currentFeatures.includes(feature)) {
      toast.warning('Feature already exists in this plan!')
      return
    }

    setFullPermissionsData((prev) => {
      const next = JSON.parse(JSON.stringify(prev))
      if (!next[activePlanTab]) next[activePlanTab] = {}
      if (!next[activePlanTab][feature]) next[activePlanTab][feature] = []
      return next
    })

    setNewFeatureName('')
    setHasChanges(true)
  }

  const handleDeleteFeature = (feature) => {
    ensureEditing()
    setFeatureToDelete(feature)
    setDeleteModalVisible(true)
  }

  const confirmDeleteFeature = async () => {
    if (!featureToDelete) return
    setDeleting(true)

    try {
      if (permissionsId) {
        const planId = planMap[activePlanTab] || 1

        const updatedPlanFeatures = { ...(fullPermissionsData[activePlanTab] || {}) }
        delete updatedPlanFeatures[featureToDelete]

        const updatePayload = {
          permissions: {
            [activePlanTab]: updatedPlanFeatures,
          },
        }

        await axios.put(
          `${MainAdmin_URL}/updatePermissionsByIdAndPlaneId/${permissionsId}/${planId}`,
          updatePayload,
        )

        setFullPermissionsData((prev) => ({
          ...prev,
          [activePlanTab]: updatedPlanFeatures,
        }))
        setOriginalPermissions((prev) => ({
          ...prev,
          [activePlanTab]: updatedPlanFeatures,
        }))

        toast.success(`'${featureToDelete}' removed from ${getPlanLabel(activePlanTab)}.`)
      } else {
        setFullPermissionsData((prev) => {
          const next = JSON.parse(JSON.stringify(prev))
          if (next[activePlanTab]) delete next[activePlanTab][featureToDelete]
          return next
        })
        setHasChanges(true)
        toast.success(`'${featureToDelete}' removed from ${getPlanLabel(activePlanTab)}.`)
      }
    } catch (err) {
      console.error('Failed to delete feature', err)
      toast.error('Failed to delete feature. Please try again.')
    } finally {
      setDeleting(false)
      setDeleteModalVisible(false)
      setFeatureToDelete('')
    }
  }

  const persistPlanPermissions = async (plan, updatedPlanFeatures) => {
    if (!permissionsId) return

    const planId = planMap[plan] || 1

    const updatePayload = {
      permissions: {
        [plan]: updatedPlanFeatures,
      },
    }

    setAutoSaving(true)
    try {
      await axios.put(
        `${MainAdmin_URL}/updatePermissionsByIdAndPlaneId/${permissionsId}/${planId}`,
        updatePayload,
      )
      setOriginalPermissions((prev) => ({
        ...prev,
        [plan]: updatedPlanFeatures,
      }))
    } catch (err) {
      console.error('Failed to auto-save permission change', err)
      toast.error('Failed to save permission change. Please try again.')
    } finally {
      setAutoSaving(false)
    }
  }

  const togglePermission = (plan, feature, action) => {
    if (isEditMode && !isEditing) return

    let updatedPlanFeatures = null

    setFullPermissionsData((prev) => {
      const next = JSON.parse(JSON.stringify(prev))
      if (!next[plan]) next[plan] = {}
      if (!next[plan][feature]) next[plan][feature] = []

      const hasAction = next[plan][feature].includes(action)
      if (hasAction) {
        next[plan][feature] = next[plan][feature].filter((a) => a !== action)
      } else {
        next[plan][feature] = [...next[plan][feature], action]
      }

      updatedPlanFeatures = next[plan]
      return next
    })

    setHasChanges(true)

    if (updatedPlanFeatures) {
      persistPlanPermissions(plan, updatedPlanFeatures)
    }
  }

  const toggleAllActionsForFeature = (plan, feature) => {
    if (isEditMode && !isEditing) return

    let updatedPlanFeatures = null

    setFullPermissionsData((prev) => {
      const next = JSON.parse(JSON.stringify(prev))
      if (!next[plan]) next[plan] = {}

      const currentActions = next[plan][feature] || []
      const allSelected = currentActions.length === availableActions.length

      if (allSelected) {
        next[plan][feature] = []
      } else {
        next[plan][feature] = [...availableActions]
      }

      updatedPlanFeatures = next[plan]
      return next
    })

    setHasChanges(true)

    if (updatedPlanFeatures) {
      persistPlanPermissions(plan, updatedPlanFeatures)
    }
  }

  const toggleColumnActionForAll = (action) => {
    if (isEditMode && !isEditing) return
    if (filteredFeatures.length === 0) return

    let updatedPlanFeatures = null

    setFullPermissionsData((prev) => {
      const next = JSON.parse(JSON.stringify(prev))
      if (!next[activePlanTab]) next[activePlanTab] = {}

      const allHaveAction = filteredFeatures.every((f) =>
        (next[activePlanTab][f] || []).includes(action),
      )

      filteredFeatures.forEach((f) => {
        const cur = next[activePlanTab][f] || []
        if (allHaveAction) {
          next[activePlanTab][f] = cur.filter((a) => a !== action)
        } else if (!cur.includes(action)) {
          next[activePlanTab][f] = [...cur, action]
        }
      })

      updatedPlanFeatures = next[activePlanTab]
      return next
    })

    setHasChanges(true)
    if (updatedPlanFeatures) {
      persistPlanPermissions(activePlanTab, updatedPlanFeatures)
    }
  }

  const handleToggleGlobalAll = (grantAll) => {
    if (isEditMode && !isEditing) return
    if (currentFeatures.length === 0) return

    let updatedPlanFeatures = null

    setFullPermissionsData((prev) => {
      const next = JSON.parse(JSON.stringify(prev))
      if (!next[activePlanTab]) next[activePlanTab] = {}

      currentFeatures.forEach((feat) => {
        next[activePlanTab][feat] = grantAll ? [...availableActions] : []
      })

      updatedPlanFeatures = next[activePlanTab]
      return next
    })

    setHasChanges(true)
    if (updatedPlanFeatures) {
      persistPlanPermissions(activePlanTab, updatedPlanFeatures)
    }
  }

  const handleSpecializationChange = (nextPlanPermissions) => {
    if (isEditMode && !isEditing) return

    let updatedPlanFeatures = null
    setFullPermissionsData((prev) => {
      const next = JSON.parse(JSON.stringify(prev))
      next[activePlanTab] = nextPlanPermissions
      updatedPlanFeatures = next[activePlanTab]
      return next
    })

    setHasChanges(true)
    if (updatedPlanFeatures) {
      persistPlanPermissions(activePlanTab, updatedPlanFeatures)
    }
  }

  const handleSave = async () => {
    setLoading(true)
    try {
      const cleanedData = {}
      plans.forEach((plan) => {
        cleanedData[plan] = {}
        const features = fullPermissionsData[plan] || {}
        Object.keys(features).forEach((feature) => {
          const val = features[feature]
          if (isLegacySpecializationKey(feature, val)) return
          if (Array.isArray(val) && val.length > 0) {
            cleanedData[plan][feature] = val
          }
        })
      })

      const payload = { permissions: cleanedData }

      const hasAnyFeatures = Object.values(cleanedData).some(
        (planFeatures) => Object.keys(planFeatures).length > 0,
      )

      if (permissionsId && hasAnyFeatures) {
        const planId = planMap[activePlanTab] || 1

        const updatePayload = {
          permissions: {
            [activePlanTab]: cleanedData[activePlanTab] || {},
          },
        }

        await axios.put(
          `${MainAdmin_URL}/updatePermissionsByIdAndPlaneId/${permissionsId}/${planId}`,
          updatePayload,
        )
        toast.success(`Permissions updated successfully!`)
      } else {
        await axios.post(`${MainAdmin_URL}/createPermissions`, payload)
        toast.success(`Permissions created successfully!`)
      }

      await fetchAllPermissions()
      setIsEditing(false)
      setHasChanges(false)
    } catch (err) {
      console.error('Failed to save permissions', err)
      toast.error('Failed to save permissions. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = () => {
    setIsEditing(true)
  }

  const handleCancel = () => {
    setFullPermissionsData(originalPermissions)
    setIsEditing(false)
    setHasChanges(false)
  }

  const isLocked = isEditMode && !isEditing

  const filteredFeatures = currentFeatures.filter((feat) => {
    const matchesSearch = feat.toLowerCase().includes(searchQuery.toLowerCase().trim())
    if (!matchesSearch) return false
    if (filterStatus === 'all') return true
    const perms = fullPermissionsData[activePlanTab]?.[feat] || []
    if (filterStatus === 'full') return perms.length === availableActions.length
    if (filterStatus === 'partial') return perms.length > 0 && perms.length < availableActions.length
    if (filterStatus === 'none') return perms.length === 0
    return true
  })

  const getPlanFeatureCount = (plan) =>
    Object.keys(fullPermissionsData[plan] || {}).filter(
      (f) =>
        !specializationKeySet.has(f) &&
        !isLegacySpecializationKey(f, fullPermissionsData[plan]?.[f]) &&
        Array.isArray(fullPermissionsData[plan]?.[f]),
    ).length

  const activeFeaturesCount = currentFeatures.filter(
    (f) => (fullPermissionsData[activePlanTab]?.[f] || []).length > 0,
  ).length

  const totalActionsGranted = currentFeatures.reduce(
    (acc, f) => acc + (fullPermissionsData[activePlanTab]?.[f] || []).length,
    0,
  )
  const maxActions = currentFeatures.length * availableActions.length
  const coveragePct = maxActions > 0 ? Math.round((totalActionsGranted / maxActions) * 100) : 0

  const activeMeta = planColorConfig[activePlanTab]
  const ActivePlanIcon = activeMeta.icon

  return (
    <div style={{ padding: '4px 0 28px', fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}>
      <ToastContainer position="top-right" autoClose={3000} />

      <style>{`
        .fm-perm-table thead th {
          background: #185fa5 !important;
          color: #ffffff !important;
          font-size: 11px;
          font-weight: 700;
          padding: 11px 14px;
          border: none;
          letter-spacing: 0.5px;
          text-transform: uppercase;
          position: sticky;
          top: 0;
          z-index: 2;
        }
        .fm-perm-table tbody tr {
          transition: background-color 0.15s ease;
        }
        .fm-perm-table tbody tr:hover {
          background-color: #f8fafc !important;
        }
        .fm-perm-table tbody td {
          padding: 9px 14px;
          vertical-align: middle;
          border-color: #f1f5f9;
        }
        .fm-action-pill {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          padding: 5px 12px;
          border-radius: 7px;
          font-size: 11.5px;
          font-weight: 700;
          cursor: pointer;
          user-select: none;
          transition: all 0.15s ease;
          min-width: 76px;
        }
        .fm-action-pill:hover:not(.fm-pill-disabled) {
          transform: translateY(-1px);
          box-shadow: 0 2px 5px rgba(0, 0, 0, 0.08);
        }
        .fm-action-pill:active:not(.fm-pill-disabled) {
          transform: scale(0.97);
        }
        .fm-pill-disabled {
          cursor: not-allowed !important;
          opacity: 0.72;
        }
        .fm-plan-chip {
          padding: 9px 16px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          border: 1.5px solid transparent;
          background: transparent;
          transition: all 0.2s ease;
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }
        .fm-plan-chip:hover:not(.active) {
          background: #f1f5f9;
        }
        .fm-plan-chip.active {
          font-weight: 700;
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.07);
        }
        .fm-input:focus {
          border-color: #185fa5 !important;
          box-shadow: 0 0 0 3px rgba(24, 95, 165, 0.12) !important;
          outline: none;
        }
        .fm-view-pill {
          padding: 5px 12px;
          border-radius: 7px;
          border: none;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }
        .fm-hdr-toggle {
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 3px 8px;
          border-radius: 5px;
          transition: background-color 0.15s ease;
        }
        .fm-hdr-toggle:hover:not(.fm-pill-disabled) {
          background-color: rgba(255, 255, 255, 0.15);
        }
      `}</style>

      {/* ── Top Header Bar ── */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 65%, #185fa5 100%)',
          borderRadius: '14px',
          padding: '18px 24px',
          marginBottom: '16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
          boxShadow: '0 6px 18px rgba(24, 95, 165, 0.18)',
          color: '#ffffff',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '11px',
              background: 'rgba(255, 255, 255, 0.14)',
              border: '1px solid rgba(255, 255, 255, 0.22)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <ShieldCheck size={22} color="#7dd3fc" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h5
                style={{
                  margin: 0,
                  fontSize: '18px',
                  fontWeight: '800',
                  color: '#ffffff',
                  letterSpacing: '-0.2px',
                }}
              >
                Subscription &amp; Permissions Management
              </h5>
              {autoSaving && (
                <span
                  style={{
                    fontSize: '11px',
                    color: '#a7f3d0',
                    fontWeight: '700',
                    backgroundColor: 'rgba(16, 185, 129, 0.22)',
                    border: '1px solid rgba(52, 211, 153, 0.45)',
                    padding: '2px 10px',
                    borderRadius: '20px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  <RefreshCw size={10} style={{ animation: 'spin 1s linear infinite' }} />
                  Saving…
                </span>
              )}
              {isLocked && !autoSaving && (
                <span
                  style={{
                    fontSize: '11px',
                    color: '#cbd5e1',
                    fontWeight: '600',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.18)',
                    padding: '2px 9px',
                    borderRadius: '20px',
                  }}
                >
                  Read-only
                </span>
              )}
            </div>
            <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#cbd5e1' }}>
              Configure module CRUD rights and specialization SOAP questions per subscription tier
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {!isEditMode || hasChanges || isEditing ? (
            <>
              {isEditMode && (hasChanges || isEditing) && (
                <button
                  type="button"
                  onClick={handleCancel}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '9px',
                    border: '1px solid rgba(255, 255, 255, 0.28)',
                    background: 'rgba(255, 255, 255, 0.1)',
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
              )}
              <button
                type="button"
                onClick={handleSave}
                disabled={loading}
                style={{
                  padding: '8px 20px',
                  borderRadius: '9px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: '700',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Check size={15} strokeWidth={2.8} />
                {loading ? 'Saving...' : 'Save Permissions'}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleEdit}
              style={{
                padding: '8px 20px',
                borderRadius: '9px',
                border: 'none',
                background: '#ffffff',
                color: '#0f172a',
                fontSize: '13px',
                fontWeight: '700',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Unlock size={14} color="#185fa5" />
              Edit Permissions
            </button>
          )}
        </div>
      </div>

      {/* ── Main Workspace Card ── */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '14px',
          overflow: 'hidden',
          boxShadow: '0 2px 12px rgba(15, 23, 42, 0.05)',
          border: '1px solid #e2e8f0',
        }}
      >
        {/* Top Plan Selector Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #e2e8f0',
            padding: '10px 18px',
            background: '#f8fafc',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {plans.map((plan) => {
              const isSelected = activePlanTab === plan
              const meta = planColorConfig[plan]
              const PlanIcon = meta.icon
              const count = getPlanFeatureCount(plan)
              return (
                <button
                  key={plan}
                  type="button"
                  onClick={() => setActivePlanTab(plan)}
                  className={`fm-plan-chip ${isSelected ? 'active' : ''}`}
                  style={{
                    backgroundColor: isSelected ? meta.bgLight : 'transparent',
                    borderColor: isSelected ? meta.borderColor : 'transparent',
                    color: isSelected ? meta.color : '#64748b',
                  }}
                >
                  <span
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '6px',
                      background: isSelected ? meta.gradient : '#e2e8f0',
                      color: isSelected ? '#ffffff' : '#64748b',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <PlanIcon size={13} />
                  </span>
                  <span>{getPlanLabel(plan)}</span>
                  <span
                    style={{
                      fontSize: '11px',
                      padding: '1px 7px',
                      borderRadius: '999px',
                      backgroundColor: isSelected ? meta.color : '#e2e8f0',
                      color: isSelected ? '#ffffff' : '#64748b',
                      fontWeight: '700',
                    }}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Live Plan Metrics & Section View Switcher */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '5px 12px',
                borderRadius: '8px',
                backgroundColor: activeMeta.bgLight,
                border: `1px solid ${activeMeta.borderColor}`,
                fontSize: '12px',
                fontWeight: '700',
                color: activeMeta.color,
              }}
            >
              <ActivePlanIcon size={13} />
              <span>
                {activeFeaturesCount}/{currentFeatures.length} Active · {coveragePct}% Coverage
              </span>
            </div>

            <div
              style={{
                display: 'inline-flex',
                backgroundColor: '#e2e8f0',
                padding: '3px',
                borderRadius: '8px',
                gap: '3px',
              }}
            >
              {[
                { id: 'all', label: 'All', icon: Layers },
                { id: 'modules', label: 'Modules', icon: ShieldCheck },
                { id: 'specializations', label: 'Specializations', icon: ClipboardList },
              ].map((view) => {
                const active = activeSectionView === view.id
                const ViewIcon = view.icon
                return (
                  <button
                    key={view.id}
                    type="button"
                    onClick={() => setActiveSectionView(view.id)}
                    className="fm-view-pill"
                    style={{
                      backgroundColor: active ? '#ffffff' : 'transparent',
                      color: active ? '#0f172a' : '#475569',
                      boxShadow: active ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                    }}
                  >
                    <ViewIcon size={12} />
                    {view.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* ── Section 1: Module Feature Permissions Matrix ── */}
        {(activeSectionView === 'all' || activeSectionView === 'modules') && (
          <div>
            {/* Module Toolbar */}
            <div
              style={{
                padding: '12px 18px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                background: '#ffffff',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', width: '220px' }}>
                  <Search
                    size={14}
                    color="#94a3b8"
                    style={{
                      position: 'absolute',
                      left: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Search modules..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="fm-input"
                    style={{
                      width: '100%',
                      padding: '6px 28px 6px 30px',
                      border: '1.5px solid #cbd5e1',
                      borderRadius: '8px',
                      fontSize: '12.5px',
                      color: '#1e293b',
                      outline: 'none',
                    }}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      style={{
                        position: 'absolute',
                        right: '8px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#94a3b8',
                        padding: 0,
                        display: 'flex',
                      }}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="fm-input"
                  style={{
                    padding: '6px 10px',
                    border: '1.5px solid #cbd5e1',
                    borderRadius: '8px',
                    fontSize: '12.5px',
                    color: '#334155',
                    backgroundColor: '#ffffff',
                    cursor: 'pointer',
                  }}
                >
                  <option value="all">All Modules</option>
                  <option value="full">Full Access</option>
                  <option value="partial">Partial Access</option>
                  <option value="none">No Access</option>
                </select>

                <button
                  type="button"
                  onClick={() => handleToggleGlobalAll(true)}
                  disabled={isLocked}
                  className={isLocked ? 'fm-pill-disabled' : ''}
                  style={{
                    padding: '6px 11px',
                    borderRadius: '7px',
                    border: '1px solid #a7f3d0',
                    backgroundColor: '#ecfdf5',
                    color: '#059669',
                    fontSize: '12px',
                    fontWeight: '600',
                    cursor: isLocked ? 'not-allowed' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                  title="Grant all 4 actions to every module in this plan"
                >
                  <CheckCheck size={13} /> Grant All
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleGlobalAll(false)}
                  disabled={isLocked}
                  className={isLocked ? 'fm-pill-disabled' : ''}
                  style={{
                    padding: '6px 11px',
                    borderRadius: '7px',
                    border: '1px solid #fecaca',
                    backgroundColor: '#fef2f2',
                    color: '#dc2626',
                    fontSize: '12px',
                    fontWeight: '600',
                    cursor: isLocked ? 'not-allowed' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                  title="Revoke all actions from every module in this plan"
                >
                  <XCircle size={13} /> Revoke All
                </button>
              </div>

              {/* Add Feature */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <input
                  type="text"
                  placeholder="New Feature (e.g. Settings)"
                  value={newFeatureName}
                  onChange={(e) => setNewFeatureName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddFeature()
                  }}
                  disabled={isLocked}
                  className="fm-input"
                  style={{
                    padding: '6px 12px',
                    border: '1.5px solid #cbd5e1',
                    borderRadius: '8px',
                    fontSize: '12.5px',
                    color: '#1e293b',
                    width: '210px',
                    outline: 'none',
                  }}
                />
                <button
                  type="button"
                  onClick={handleAddFeature}
                  disabled={isLocked}
                  className={isLocked ? 'fm-pill-disabled' : ''}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '6px 14px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                    color: '#ffffff',
                    fontSize: '12.5px',
                    fontWeight: '700',
                    cursor: isLocked ? 'not-allowed' : 'pointer',
                    boxShadow: '0 2px 6px rgba(79, 70, 229, 0.25)',
                  }}
                >
                  <Plus size={14} /> Add
                </button>
              </div>
            </div>

            {/* Compact Permissions Table */}
            <div
              style={{
                maxHeight: activeSectionView === 'all' ? '420px' : 'calc(100vh - 300px)',
                overflowY: 'auto',
              }}
            >
              <CTable className="fm-perm-table mb-0" hover responsive>
                <CTableHead>
                  <CTableRow>
                    <CTableHeaderCell style={{ width: '36%' }}>
                      MODULE / FEATURE ({filteredFeatures.length})
                    </CTableHeaderCell>
                    {availableActions.map((action) => {
                      const meta = actionColorConfig[action]
                      return (
                        <CTableHeaderCell key={action} className="text-center" style={{ width: '13%' }}>
                          <span
                            onClick={() => toggleColumnActionForAll(action)}
                            className={`fm-hdr-toggle ${isLocked ? 'fm-pill-disabled' : ''}`}
                            title={
                              isLocked
                                ? 'Enable Edit Permissions to toggle column'
                                : `Click to toggle '${meta.label}' for all visible modules`
                            }
                          >
                            <span
                              style={{
                                width: '7px',
                                height: '7px',
                                borderRadius: '50%',
                                backgroundColor: meta.dotColor,
                              }}
                            />
                            {meta.label}
                          </span>
                        </CTableHeaderCell>
                      )
                    })}
                    <CTableHeaderCell className="text-center" style={{ width: '12%' }}>
                      ALL ACTIONS
                    </CTableHeaderCell>
                  </CTableRow>
                </CTableHead>

                <CTableBody>
                  {filteredFeatures.length === 0 ? (
                    <CTableRow>
                      <CTableDataCell
                        colSpan={6}
                        style={{ textAlign: 'center', padding: '36px 20px', color: '#94a3b8' }}
                      >
                        {searchQuery || filterStatus !== 'all'
                          ? 'No modules match the current search or filter.'
                          : 'No features defined yet. Add a new feature above.'}
                      </CTableDataCell>
                    </CTableRow>
                  ) : (
                    filteredFeatures.map((feature, idx) => {
                      const planPermissions = fullPermissionsData[activePlanTab]?.[feature] || []
                      const allSelected = planPermissions.length === availableActions.length
                      const anySelected = planPermissions.length > 0

                      return (
                        <CTableRow
                          key={feature}
                          style={{ backgroundColor: idx % 2 === 0 ? '#ffffff' : '#fafbfc' }}
                        >
                          <CTableDataCell>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <button
                                type="button"
                                onClick={() => handleDeleteFeature(feature)}
                                disabled={isLocked}
                                style={{
                                  border: 'none',
                                  background: 'transparent',
                                  color: isLocked ? '#cbd5e1' : '#ef4444',
                                  cursor: isLocked ? 'not-allowed' : 'pointer',
                                  padding: '3px',
                                  borderRadius: '5px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                }}
                                title="Delete Feature from this plan"
                              >
                                <Trash2 size={14} />
                              </button>
                              <span
                                style={{
                                  width: '8px',
                                  height: '8px',
                                  borderRadius: '50%',
                                  backgroundColor: allSelected
                                    ? '#10b981'
                                    : anySelected
                                      ? '#f59e0b'
                                      : '#cbd5e1',
                                  flexShrink: 0,
                                }}
                              />
                              <span style={{ fontWeight: '700', color: '#0f172a', fontSize: '13px' }}>
                                {feature}
                              </span>
                            </div>
                          </CTableDataCell>

                          {availableActions.map((action) => {
                            const isChecked = planPermissions.includes(action)
                            const meta = actionColorConfig[action]

                            return (
                              <CTableDataCell key={action} className="text-center">
                                <button
                                  type="button"
                                  onClick={() => togglePermission(activePlanTab, feature, action)}
                                  disabled={isLocked}
                                  className={`fm-action-pill ${isLocked ? 'fm-pill-disabled' : ''}`}
                                  style={{
                                    border: `1.5px solid ${isChecked ? meta.activeBorder : '#e2e8f0'}`,
                                    backgroundColor: isChecked ? meta.activeBg : '#ffffff',
                                    color: isChecked ? meta.color : '#94a3b8',
                                  }}
                                >
                                  {isChecked && <Check size={12} strokeWidth={3} />}
                                  <span>{meta.label}</span>
                                </button>
                              </CTableDataCell>
                            )
                          })}

                          <CTableDataCell className="text-center">
                            <button
                              type="button"
                              onClick={() => toggleAllActionsForFeature(activePlanTab, feature)}
                              disabled={isLocked}
                              className={`fm-action-pill ${isLocked ? 'fm-pill-disabled' : ''}`}
                              style={{
                                border: `1.5px solid ${allSelected ? '#86efac' : '#e2e8f0'}`,
                                backgroundColor: allSelected ? '#f0fdf4' : '#f8fafc',
                                color: allSelected ? '#16a34a' : '#64748b',
                                minWidth: '68px',
                              }}
                            >
                              {allSelected && <Check size={12} strokeWidth={3} />}
                              <span>{allSelected ? 'Full' : 'Select'}</span>
                            </button>
                          </CTableDataCell>
                        </CTableRow>
                      )
                    })
                  )}
                </CTableBody>
              </CTable>
            </div>
          </div>
        )}

        {/* ── Section 2: Specialization & SOAP Notes Permissions ── */}
        {(activeSectionView === 'all' || activeSectionView === 'specializations') && (
          <div
            style={{
              padding: '4px 24px 24px',
              backgroundColor: '#ffffff',
              borderTop: activeSectionView === 'all' ? '1px solid #e2e8f0' : 'none',
            }}
          >
            <SpecializationPermissionsSection
              value={fullPermissionsData[activePlanTab] || {}}
              onChange={handleSpecializationChange}
              onCatalogLoaded={(keys) => setSpecializationKeySet(keys)}
              disabled={isLocked}
              title="Specialization & SOAP Notes Permissions"
              subtitle={`Configure specializations and individual SOAP assessment questions for ${getPlanLabel(activePlanTab)}.`}
            />
          </div>
        )}
      </div>

      <ConfirmationModal
        isVisible={deleteModalVisible}
        message={`Are you sure you want to delete the feature '${featureToDelete}' from the ${getPlanLabel(activePlanTab)}?`}
        onConfirm={confirmDeleteFeature}
        onCancel={() => {
          setDeleteModalVisible(false)
          setFeatureToDelete('')
        }}
        confirmDisabled={deleting}
      />
    </div>
  )
}

export default FeatureManagement
