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
  Shield,
  CheckCheck,
  XCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import { CTable, CTableHead, CTableRow, CTableHeaderCell, CTableBody, CTableDataCell } from '@coreui/react'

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

  const [deleteModalVisible, setDeleteModalVisible] = useState(false)
  const [featureToDelete, setFeatureToDelete] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [autoSaving, setAutoSaving] = useState(false)

  const availableActions = ['create', 'read', 'update', 'delete']
  const plans = ['Basic', 'Pro', 'Elite', 'Enterprise']

  const planMap = {
    Basic: 1,
    Pro: 2,
    Elite: 3,
    Enterprise: 4,
  }

  // Refined Color Coding for Plans
  const planColorConfig = {
    Basic: {
      color: '#0284c7',
      bgLight: '#f0f9ff',
      borderColor: '#bae6fd',
      gradient: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
      badge: 'Starter',
    },
    Pro: {
      color: '#6366f1',
      bgLight: '#eef2ff',
      borderColor: '#c7d2fe',
      gradient: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
      badge: 'Popular',
    },
    Elite: {
      color: '#d97706',
      bgLight: '#fffbeb',
      borderColor: '#fde68a',
      gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
      badge: 'Growth',
    },
    Enterprise: {
      color: '#059669',
      bgLight: '#ecfdf5',
      borderColor: '#a7f3d0',
      gradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      badge: 'Complete',
    },
  }

  // Refined Color Coding for Actions
  const actionColorConfig = {
    create: {
      label: 'Create',
      color: '#059669',
      activeBg: '#ecfdf5',
      activeBorder: '#10b981',
      inactiveBg: '#ffffff',
      inactiveBorder: '#e2e8f0',
      inactiveText: '#94a3b8',
    },
    read: {
      label: 'Read',
      color: '#2563eb',
      activeBg: '#eff6ff',
      activeBorder: '#3b82f6',
      inactiveBg: '#ffffff',
      inactiveBorder: '#e2e8f0',
      inactiveText: '#94a3b8',
    },
    update: {
      label: 'Update',
      color: '#d97706',
      activeBg: '#fffbeb',
      activeBorder: '#f59e0b',
      inactiveBg: '#ffffff',
      inactiveBorder: '#e2e8f0',
      inactiveText: '#94a3b8',
    },
    delete: {
      label: 'Delete',
      color: '#dc2626',
      activeBg: '#fef2f2',
      activeBorder: '#ef4444',
      inactiveBg: '#ffffff',
      inactiveBorder: '#e2e8f0',
      inactiveText: '#94a3b8',
    },
  }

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

  const fetchAllPermissions = async () => {
    setLoading(true)
    try {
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
  }, [])

  const ensureEditing = () => {
    if (isEditMode && !isEditing) {
      setIsEditing(true)
    }
  }

  const currentFeatures = Object.keys(fullPermissionsData[activePlanTab] || {})

  const handleAddFeature = () => {
    ensureEditing()

    const feature = newFeatureName.trim()
    if (!feature) return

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

        toast.success(`'${featureToDelete}' removed from ${activePlanTab} plan.`)
      } else {
        setFullPermissionsData((prev) => {
          const next = JSON.parse(JSON.stringify(prev))
          if (next[activePlanTab]) delete next[activePlanTab][featureToDelete]
          return next
        })
        setHasChanges(true)
        toast.success(`'${featureToDelete}' removed from ${activePlanTab} plan.`)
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

  const handleToggleGlobalAll = (grantAll) => {
    if (isEditMode && !isEditing) return

    let updatedPlanFeatures = null

    setFullPermissionsData((prev) => {
      const next = JSON.parse(JSON.stringify(prev))
      if (!next[activePlanTab]) next[activePlanTab] = {}

      Object.keys(next[activePlanTab]).forEach((feat) => {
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

  const handleSave = async () => {
    setLoading(true)
    try {
      const cleanedData = {}
      plans.forEach((plan) => {
        cleanedData[plan] = {}
        const features = fullPermissionsData[plan] || {}
        Object.keys(features).forEach((feature) => {
          if (features[feature] && features[feature].length > 0) {
            cleanedData[plan][feature] = features[feature]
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

  const filteredFeatures = currentFeatures.filter((f) =>
    f.toLowerCase().includes(searchQuery.toLowerCase().trim()),
  )

  const activeFeaturesCount = currentFeatures.filter(
    (f) => (fullPermissionsData[activePlanTab]?.[f] || []).length > 0,
  ).length

  const activePlanMeta = planColorConfig[activePlanTab]

  return (
    <div style={{ padding: '4px 0 24px', minHeight: '80vh' }}>
      <ToastContainer position="top-right" autoClose={3000} />

      <style>{`
        .perm-table thead th {
          background: #185fa5 !important;
          color: #ffffff !important;
          font-size: 11px;
          font-weight: 700;
          padding: 11px 14px;
          border: none;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }
        .perm-table tbody tr {
          transition: background-color 0.15s ease;
        }
        .perm-table tbody tr:hover {
          background-color: #f8fafc !important;
        }
        .perm-table tbody td {
          padding: 8px 14px;
          vertical-align: middle;
          border-color: #f1f5f9;
        }
        .action-toggle-pill {
          display: inline-flex;
          align-items: center;
          justifyContent: center;
          gap: 5px;
          padding: 5px 12px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
          user-select: none;
          transition: all 0.15s ease;
          min-width: 72px;
        }
        .action-toggle-pill:hover:not(.pill-disabled) {
          transform: translateY(-1px);
          box-shadow: 0 2px 4px rgba(0,0,0,0.06);
        }
        .pill-disabled {
          cursor: not-allowed !important;
          opacity: 0.65;
        }
        .plan-tab-chip {
          padding: 8px 18px;
          border-radius: 8px;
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
        .plan-tab-chip:hover:not(.active) {
          background: #f1f5f9;
        }
        .plan-tab-chip.active {
          font-weight: 700;
          box-shadow: 0 2px 6px rgba(0,0,0,0.06);
        }
        .pro-input:focus {
          border-color: #185fa5 !important;
          box-shadow: 0 0 0 3px rgba(24, 95, 165, 0.12) !important;
          outline: none;
        }
      `}</style>

      {/* ── Top Header Controls ── */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: '#185fa5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
            }}
          >
            <Shield size={18} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h5
                style={{
                  margin: 0,
                  fontSize: '17px',
                  fontWeight: '700',
                  color: '#185fa5',
                  letterSpacing: '-0.2px',
                }}
              >
                Plan Permissions Management
              </h5>
              {autoSaving && (
                <span
                  style={{
                    fontSize: '11px',
                    color: '#059669',
                    fontWeight: '600',
                    backgroundColor: '#ecfdf5',
                    padding: '2px 8px',
                    borderRadius: '12px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    border: '1px solid #a7f3d0',
                  }}
                >
                  <RefreshCw size={10} style={{ animation: 'spin 1s linear infinite' }} />
                  Auto-saving…
                </span>
              )}
            </div>
            {/* <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748b' }}>
              Configure role-based action permissions for each clinic subscription tier
            </p> */}
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {!isEditMode || hasChanges || isEditing ? (
            <>
              {isEditMode && (hasChanges || isEditing) && (
                <button
                  type="button"
                  onClick={handleCancel}
                  style={{
                    padding: '7px 16px',
                    borderRadius: '8px',
                    border: '1.5px solid #cbd5e1',
                    background: '#fff',
                    color: '#334155',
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
                  padding: '7px 20px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #185fa5 0%, #0c447c 100%)',
                  color: '#fff',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  boxShadow: '0 2px 6px rgba(24,95,165,0.25)',
                }}
              >
                {loading ? 'Saving...' : 'Save Permissions'}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleEdit}
              style={{
                padding: '7px 20px',
                borderRadius: '8px',
                border: 'none',
                background: 'linear-gradient(135deg, #185fa5 0%, #0c447c 100%)',
                color: '#fff',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(24,95,165,0.25)',
              }}
            >
              Edit Permissions
            </button>
          )}
        </div>
      </div>

      {/* ── Main Container Card ── */}
      <div
        style={{
          background: '#fff',
          borderRadius: '12px',
          overflow: 'hidden',
          boxShadow: '0 2px 10px rgba(0,0,0,0.04)',
          border: '1px solid #e2e8f0',
        }}
      >
        {/* Plan Selector Header Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #e2e8f0',
            padding: '8px 16px',
            background: '#fafbfc',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          {/* Plan Chips with Specific Colors */}
          <div style={{ display: 'flex', gap: '6px' }}>
            {plans.map((plan) => {
              const isSelected = activePlanTab === plan
              const meta = planColorConfig[plan]
              const count = Object.keys(fullPermissionsData[plan] || {}).length
              return (
                <button
                  key={plan}
                  type="button"
                  onClick={() => setActivePlanTab(plan)}
                  className={`plan-tab-chip ${isSelected ? 'active' : ''}`}
                  style={{
                    backgroundColor: isSelected ? meta.bgLight : 'transparent',
                    borderColor: isSelected ? meta.borderColor : 'transparent',
                    color: isSelected ? meta.color : '#64748b',
                  }}
                >
                  <span>{plan} Plan</span>
                  <span
                    style={{
                      fontSize: '11px',
                      padding: '1px 7px',
                      borderRadius: '10px',
                      backgroundColor: isSelected ? meta.color : '#e2e8f0',
                      color: isSelected ? '#fff' : '#64748b',
                      fontWeight: '700',
                    }}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Plan Scope Summary Tag */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                fontSize: '12px',
                fontWeight: '600',
                color: activePlanMeta.color,
                backgroundColor: activePlanMeta.bgLight,
                border: `1px solid ${activePlanMeta.borderColor}`,
                padding: '3px 10px',
                borderRadius: '6px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <Sparkles size={12} />
              {activePlanTab} Tier: {activeFeaturesCount} of {currentFeatures.length} features active
            </span>
          </div>
        </div>

        {/* Toolbar: Search, Bulk Select All, and Inline Add Feature */}
        <div
          style={{
            padding: '10px 16px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            background: '#ffffff',
          }}
        >
          {/* Search Box */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ position: 'relative', width: '220px' }}>
              <Search
                size={14}
                color="#94a3b8"
                style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="text"
                placeholder="Search feature..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pro-input"
                style={{
                  width: '100%',
                  padding: '6px 28px 6px 30px',
                  border: '1.5px solid #cbd5e1',
                  borderRadius: '7px',
                  fontSize: '12px',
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
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Bulk Grant/Revoke All Buttons */}
            <button
              type="button"
              onClick={() => handleToggleGlobalAll(true)}
              disabled={!isEditing && isEditMode}
              style={{
                padding: '5px 10px',
                borderRadius: '6px',
                border: '1px solid #a7f3d0',
                backgroundColor: '#ecfdf5',
                color: '#059669',
                fontSize: '12px',
                fontWeight: '600',
                cursor: !isEditing && isEditMode ? 'not-allowed' : 'pointer',
                opacity: !isEditing && isEditMode ? 0.6 : 1,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
              title="Grant all 4 permissions to every feature"
            >
              <CheckCheck size={13} /> Grant All
            </button>

            <button
              type="button"
              onClick={() => handleToggleGlobalAll(false)}
              disabled={!isEditing && isEditMode}
              style={{
                padding: '5px 10px',
                borderRadius: '6px',
                border: '1px solid #fecaca',
                backgroundColor: '#fef2f2',
                color: '#dc2626',
                fontSize: '12px',
                fontWeight: '600',
                cursor: !isEditing && isEditMode ? 'not-allowed' : 'pointer',
                opacity: !isEditing && isEditMode ? 0.6 : 1,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
              title="Revoke all permissions from every feature"
            >
              <XCircle size={13} /> Revoke All
            </button>
          </div>

          {/* Inline Add Feature */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <input
              type="text"
              placeholder="New feature name..."
              value={newFeatureName}
              onChange={(e) => setNewFeatureName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddFeature()
              }}
              disabled={!isEditing && isEditMode}
              className="pro-input"
              style={{
                padding: '6px 10px',
                border: '1.5px solid #cbd5e1',
                borderRadius: '7px',
                fontSize: '12px',
                color: '#1e293b',
                width: '180px',
                outline: 'none',
              }}
            />
            <button
              type="button"
              onClick={handleAddFeature}
              disabled={!isEditing && isEditMode}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '6px 12px',
                borderRadius: '7px',
                border: 'none',
                background: '#185fa5',
                color: '#fff',
                fontSize: '12px',
                fontWeight: '600',
                cursor: !isEditing && isEditMode ? 'not-allowed' : 'pointer',
                opacity: !isEditing && isEditMode ? 0.6 : 1,
              }}
            >
              <Plus size={13} /> Add
            </button>
          </div>
        </div>

        {/* ── Compact Permissions Table (Color-Coded Actions, No Vertical Bloat) ── */}
        <div style={{ maxHeight: 'calc(100vh - 270px)', overflowY: 'auto' }}>
          <CTable className="perm-table mb-0" hover responsive>
            <CTableHead>
              <CTableRow>
                <CTableHeaderCell style={{ width: '36%' }}>FEATURE / MODULE</CTableHeaderCell>
                {availableActions.map((action) => {
                  const meta = actionColorConfig[action]
                  return (
                    <CTableHeaderCell key={action} className="text-center" style={{ width: '13%' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <span
                          style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            backgroundColor: meta.color === '#059669' ? '#34d399' : meta.color === '#2563eb' ? '#60a5fa' : meta.color === '#d97706' ? '#fbbf24' : '#f87171',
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
                  <CTableDataCell colSpan={6} style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8' }}>
                    {searchQuery
                      ? `No features found matching "${searchQuery}"`
                      : `No features configured for the ${activePlanTab} Plan. Use Add Feature above.`}
                  </CTableDataCell>
                </CTableRow>
              ) : (
                filteredFeatures.map((feature) => {
                  const assignedActions = fullPermissionsData[activePlanTab]?.[feature] || []
                  const allSelected = assignedActions.length === availableActions.length
                  const anySelected = assignedActions.length > 0

                  return (
                    <CTableRow key={feature}>
                      {/* Feature Name & Delete Action */}
                      <CTableDataCell>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            type="button"
                            onClick={() => handleDeleteFeature(feature)}
                            disabled={!isEditing && isEditMode}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              color: !isEditing && isEditMode ? '#cbd5e1' : '#ef4444',
                              cursor: !isEditing && isEditMode ? 'not-allowed' : 'pointer',
                              padding: '2px',
                              display: 'inline-flex',
                              alignItems: 'center',
                            }}
                            title={`Delete feature '${feature}'`}
                          >
                            <Trash2 size={14} />
                          </button>

                          {/* Status Dot */}
                          <div
                            style={{
                              width: '7px',
                              height: '7px',
                              borderRadius: '50%',
                              backgroundColor: allSelected ? '#10b981' : anySelected ? '#f59e0b' : '#cbd5e1',
                              flexShrink: 0,
                            }}
                          />

                          <span style={{ fontWeight: '600', color: '#1e293b', fontSize: '13px' }}>
                            {feature}
                          </span>
                        </div>
                      </CTableDataCell>

                      {/* 4 Action Color-Coded Toggle Pills */}
                      {availableActions.map((action) => {
                        const isChecked = assignedActions.includes(action)
                        const meta = actionColorConfig[action]

                        return (
                          <CTableDataCell key={action} className="text-center">
                            <button
                              type="button"
                              onClick={() => togglePermission(activePlanTab, feature, action)}
                              disabled={!isEditing && isEditMode}
                              className={`action-toggle-pill ${!isEditing && isEditMode ? 'pill-disabled' : ''}`}
                              style={{
                                border: `1.5px solid ${isChecked ? meta.activeBorder : meta.inactiveBorder}`,
                                backgroundColor: isChecked ? meta.activeBg : meta.inactiveBg,
                                color: isChecked ? meta.color : meta.inactiveText,
                              }}
                            >
                              {isChecked ? <Check size={12} strokeWidth={3} /> : null}
                              <span>{meta.label}</span>
                            </button>
                          </CTableDataCell>
                        )
                      })}

                      {/* Select All Checkbox / Toggle */}
                      <CTableDataCell className="text-center">
                        <button
                          type="button"
                          onClick={() => toggleAllActionsForFeature(activePlanTab, feature)}
                          disabled={!isEditing && isEditMode}
                          className={`action-toggle-pill ${!isEditing && isEditMode ? 'pill-disabled' : ''}`}
                          style={{
                            border: `1.5px solid ${allSelected ? '#86efac' : '#e2e8f0'}`,
                            backgroundColor: allSelected ? '#f0fdf4' : '#ffffff',
                            color: allSelected ? '#16a34a' : '#64748b',
                            minWidth: '60px',
                          }}
                        >
                          {allSelected ? <Check size={12} strokeWidth={3} /> : null}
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

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isVisible={deleteModalVisible}
        message={`Are you sure you want to remove the feature '${featureToDelete}' from the ${activePlanTab} plan?`}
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
