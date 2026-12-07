import React, { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import {
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  ClipboardList,
  RefreshCw,
  Search,
  X,
  XCircle,
} from 'lucide-react'
import { MainAdmin_URL } from '../../baseUrl'

const SOAP_GROUP_ORDER = ['Subjective', 'Objective', 'Assessment', 'Plan', 'General']
const ALL_ACTIONS = ['create', 'read', 'update', 'delete']

const SOAP_GROUP_LABELS = {
  Subjective: 'Subjective (S)',
  Objective: 'Objective (O)',
  Assessment: 'Assessment (A)',
  Plan: 'Plan (P)',
  General: 'General / Other',
}

const SOAP_GROUP_STYLE = {
  Subjective: {
    badge: 'S',
    color: '#0284c7',
    bg: '#f0f9ff',
    headerBg: '#e0f2fe',
    border: '#bae6fd',
    activeBorder: '#38bdf8',
  },
  Objective: {
    badge: 'O',
    color: '#4f46e5',
    bg: '#eef2ff',
    headerBg: '#e0e7ff',
    border: '#c7d2fe',
    activeBorder: '#818cf8',
  },
  Assessment: {
    badge: 'A',
    color: '#d97706',
    bg: '#fffbeb',
    headerBg: '#fef3c7',
    border: '#fde68a',
    activeBorder: '#fbbf24',
  },
  Plan: {
    badge: 'P',
    color: '#059669',
    bg: '#ecfdf5',
    headerBg: '#d1fae5',
    border: '#a7f3d0',
    activeBorder: '#34d399',
  },
  General: {
    badge: 'G',
    color: '#475569',
    bg: '#f8fafc',
    headerBg: '#f1f5f9',
    border: '#cbd5e1',
    activeBorder: '#94a3b8',
  },
}

const getSoapGroup = (label = '') => {
  const trimmed = String(label).trim()
  if (/^S\s*[-–]/i.test(trimmed)) return 'Subjective'
  if (/^O\s*[-–]/i.test(trimmed)) return 'Objective'
  if (/^A\s*[-–]/i.test(trimmed)) return 'Assessment'
  if (/^P\s*[-–]/i.test(trimmed)) return 'Plan'
  return 'General'
}

export const getSpecPermissionKey = (spec) => spec.specializationId

export const getFieldPermissionKey = (_spec, field) => field.fieldId

export const buildSpecializationKeySet = (catalog = []) => {
  const keys = new Set()
  catalog.forEach((spec) => {
    keys.add(getSpecPermissionKey(spec))
    spec.fields.forEach((field) => {
      keys.add(getFieldPermissionKey(spec, field))
    })
  })
  return keys
}

export const isLegacySpecializationKey = (key, val) =>
  key === 'Specialization' || Boolean(val && typeof val === 'object' && !Array.isArray(val))

let cachedCatalogPromise = null
let cachedCatalogData = null

export const fetchSpecializationCatalog = async (force = false) => {
  if (!force && cachedCatalogData) return cachedCatalogData
  if (!force && cachedCatalogPromise) return cachedCatalogPromise

  cachedCatalogPromise = Promise.all([
    axios.get(`${MainAdmin_URL}/getAllSpecializations`),
    axios.get(`${MainAdmin_URL}/getSpecializationFields`),
  ])
    .then(([specsRes, fieldsRes]) => {
      const specsList = Array.isArray(specsRes.data?.data) ? specsRes.data.data : []

      const fieldsData = fieldsRes.data?.data
      let fieldsSpecs = []
      if (Array.isArray(fieldsData)) {
        fieldsData.forEach((doc) => {
          if (Array.isArray(doc?.specializations)) {
            fieldsSpecs.push(...doc.specializations)
          } else if (doc?.specializationId) {
            fieldsSpecs.push(doc)
          }
        })
      } else if (Array.isArray(fieldsData?.specializations)) {
        fieldsSpecs = fieldsData.specializations
      }

      const fieldsMap = new Map()
      fieldsSpecs.forEach((item) => {
        if (item?.specializationId) {
          fieldsMap.set(item.specializationId, item)
        }
      })

      const mergedCatalog = specsList.map((spec) => {
        const fieldEntry = fieldsMap.get(spec.id)
        return {
          specializationId: spec.id,
          specializationName: spec.heading || fieldEntry?.specializationName || spec.id,
          subheading: spec.subheading || '',
          image: spec.image || '',
          fields: Array.isArray(fieldEntry?.fields) ? fieldEntry.fields : [],
        }
      })

      const seenIds = new Set(mergedCatalog.map((s) => s.specializationId))
      fieldsSpecs.forEach((item) => {
        if (item?.specializationId && !seenIds.has(item.specializationId)) {
          mergedCatalog.push({
            specializationId: item.specializationId,
            specializationName: item.specializationName || item.specializationId,
            subheading: '',
            image: '',
            fields: Array.isArray(item.fields) ? item.fields : [],
          })
        }
      })

      cachedCatalogData = mergedCatalog
      return mergedCatalog
    })
    .finally(() => {
      cachedCatalogPromise = null
    })

  return cachedCatalogPromise
}

/**
 * Shared permission picker for Specializations and their SOAP Notes fields/questions.
 * Stores every checked specialization and every checked field as a standard
 * `key: ["create", "read", "update", "delete"]` entry in the permissions map.
 */
const SpecializationPermissionsSection = ({
  value = {},
  onChange,
  onCatalogLoaded,
  disabled = false,
  visibleSpecializationIds = null,
  emptySelectedMessage = 'No specializations selected. Select specializations in Basic Info to configure their SOAP assessment permissions.',
  title = 'Specialization & SOAP Notes Permissions',
  subtitle = 'Select specializations and individual SOAP assessment questions permitted for this plan/clinic.',
}) => {
  const [catalog, setCatalog] = useState(cachedCatalogData || [])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [expandedSpecs, setExpandedSpecs] = useState({})
  const [expandedGroups, setExpandedGroups] = useState({})
  const [activeSoapFilter, setActiveSoapFilter] = useState({})

  const loadCatalog = async (force = false) => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchSpecializationCatalog(force)
      setCatalog(data)
      if (onCatalogLoaded) {
        onCatalogLoaded(buildSpecializationKeySet(data), data)
      }
    } catch (err) {
      console.error('Failed to fetch specializations / fields:', err)
      setError('Failed to load specializations and SOAP fields from server.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCatalog(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const safePermissions = value && typeof value === 'object' && !Array.isArray(value) ? value : {}

  const isKeyChecked = (key) =>
    Array.isArray(safePermissions[key]) && safePermissions[key].length > 0

  const visibleCatalog = useMemo(() => {
    if (!Array.isArray(visibleSpecializationIds)) return catalog
    const allowed = new Set(visibleSpecializationIds.map((id) => String(id)))
    return catalog.filter(
      (spec) =>
        allowed.has(String(spec.specializationId)) ||
        allowed.has(String(spec.specializationName)),
    )
  }, [catalog, visibleSpecializationIds])

  const filteredCatalog = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    if (!q) return visibleCatalog
    return visibleCatalog
      .map((spec) => {
        const specMatches =
          spec.specializationName.toLowerCase().includes(q) ||
          spec.specializationId.toLowerCase().includes(q)
        if (specMatches) return spec
        const matchingFields = spec.fields.filter((f) =>
          String(f.label || '').toLowerCase().includes(q),
        )
        if (matchingFields.length > 0) {
          return { ...spec, fields: matchingFields }
        }
        return null
      })
      .filter(Boolean)
  }, [visibleCatalog, searchTerm])

  const emitChange = (nextMap) => {
    if (disabled || !onChange) return
    onChange(nextMap)
  }

  const setKeyPermission = (nextMap, key, checked) => {
    if (checked) {
      nextMap[key] = [...ALL_ACTIONS]
    } else {
      delete nextMap[key]
    }
  }

  const toggleSpecialization = (spec) => {
    if (disabled) return
    const specKey = getSpecPermissionKey(spec)
    const nextEnabled = !isKeyChecked(specKey)
    const next = { ...safePermissions }
    setKeyPermission(next, specKey, nextEnabled)
    spec.fields.forEach((field) => {
      setKeyPermission(next, getFieldPermissionKey(spec, field), nextEnabled)
    })
    emitChange(next)
  }

  const toggleAllFieldsInSpec = (spec) => {
    if (disabled) return
    const specKey = getSpecPermissionKey(spec)
    const allSelected =
      isKeyChecked(specKey) &&
      spec.fields.length > 0 &&
      spec.fields.every((f) => isKeyChecked(getFieldPermissionKey(spec, f)))

    const target = !allSelected
    const next = { ...safePermissions }
    setKeyPermission(next, specKey, target)
    spec.fields.forEach((field) => {
      setKeyPermission(next, getFieldPermissionKey(spec, field), target)
    })
    emitChange(next)
  }

  const toggleSoapGroup = (spec, groupFields) => {
    if (disabled) return
    const specKey = getSpecPermissionKey(spec)
    const allGroupSelected =
      groupFields.length > 0 &&
      groupFields.every((f) => isKeyChecked(getFieldPermissionKey(spec, f)))

    const target = !allGroupSelected
    const next = { ...safePermissions }
    groupFields.forEach((field) => {
      setKeyPermission(next, getFieldPermissionKey(spec, field), target)
    })

    const anyFieldChecked = spec.fields.some(
      (f) =>
        Array.isArray(next[getFieldPermissionKey(spec, f)]) &&
        next[getFieldPermissionKey(spec, f)].length > 0,
    )
    if (anyFieldChecked) {
      setKeyPermission(next, specKey, true)
    }
    emitChange(next)
  }

  const toggleField = (spec, field) => {
    if (disabled) return
    const specKey = getSpecPermissionKey(spec)
    const fieldKey = getFieldPermissionKey(spec, field)
    const nextChecked = !isKeyChecked(fieldKey)
    const next = { ...safePermissions }
    setKeyPermission(next, fieldKey, nextChecked)

    if (nextChecked) {
      setKeyPermission(next, specKey, true)
    }
    emitChange(next)
  }

  const toggleAllCatalog = (enableAll) => {
    if (disabled || filteredCatalog.length === 0) return
    const next = { ...safePermissions }
    filteredCatalog.forEach((spec) => {
      setKeyPermission(next, getSpecPermissionKey(spec), enableAll)
      spec.fields.forEach((field) => {
        setKeyPermission(next, getFieldPermissionKey(spec, field), enableAll)
      })
    })
    emitChange(next)
  }

  const anyExpanded = filteredCatalog.some((s) => Boolean(expandedSpecs[s.specializationId]))

  const handleToggleExpandAll = () => {
    if (anyExpanded) {
      setExpandedSpecs({})
    } else {
      const next = {}
      filteredCatalog.forEach((s) => {
        next[s.specializationId] = true
      })
      setExpandedSpecs(next)
    }
  }

  // Summary counts across visible catalog
  const enabledSpecsCount = visibleCatalog.filter((s) =>
    isKeyChecked(getSpecPermissionKey(s)),
  ).length
  const totalQuestionsCount = visibleCatalog.reduce((acc, s) => acc + s.fields.length, 0)
  const enabledQuestionsCount = visibleCatalog.reduce(
    (acc, s) =>
      acc + s.fields.filter((f) => isKeyChecked(getFieldPermissionKey(s, f))).length,
    0,
  )

  return (
    <div style={{ marginTop: '14px' }}>
      <style>{`
        .sps-spec-card {
          border: 1.5px solid #e2e8f0;
          border-radius: 12px;
          background: #ffffff;
          overflow: hidden;
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }
        .sps-spec-card:hover {
          border-color: #cbd5e1;
          box-shadow: 0 3px 10px rgba(15, 23, 42, 0.04);
        }
        .sps-field-chip {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 8px;
          padding: 8px 11px;
          border-radius: 8px;
          transition: all 0.15s ease;
          user-select: none;
        }
        .sps-field-chip:hover:not(.sps-disabled) {
          transform: translateY(-1px);
          box-shadow: 0 2px 5px rgba(15, 23, 42, 0.05);
        }
        .sps-disabled {
          cursor: not-allowed !important;
          opacity: 0.75;
        }
        .sps-search:focus {
          border-color: #185fa5 !important;
          box-shadow: 0 0 0 3px rgba(24, 95, 165, 0.12) !important;
          outline: none;
        }
      `}</style>

      {/* ── Section Header & Summary ── */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '14px',
          padding: '14px 16px',
          borderRadius: '12px',
          background: 'linear-gradient(to right, #f8fafc, #f0f9ff)',
          border: '1px solid #e2e8f0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #185fa5 0%, #1e3a8a 100%)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 3px 8px rgba(24, 95, 165, 0.22)',
            }}
          >
            <ClipboardList size={19} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a' }}>{title}</span>
              {!loading && visibleCatalog.length > 0 && (
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: '700',
                    color: '#0369a1',
                    backgroundColor: '#e0f2fe',
                    border: '1px solid #bae6fd',
                    padding: '2px 9px',
                    borderRadius: '999px',
                  }}
                >
                  {enabledSpecsCount}/{visibleCatalog.length} Specializations ·{' '}
                  {enabledQuestionsCount}/{totalQuestionsCount} Questions
                </span>
              )}
            </div>
            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>{subtitle}</div>
          </div>
        </div>

        {/* Toolbar Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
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
              placeholder="Search specialization or question..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="sps-search"
              style={{
                padding: '6px 28px 6px 30px',
                borderRadius: '8px',
                border: '1.5px solid #cbd5e1',
                fontSize: '12.5px',
                width: '235px',
                backgroundColor: '#ffffff',
                color: '#0f172a',
              }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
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

          {!disabled && filteredCatalog.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => toggleAllCatalog(true)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '6px 10px',
                  borderRadius: '7px',
                  border: '1px solid #a7f3d0',
                  backgroundColor: '#ecfdf5',
                  color: '#059669',
                  fontSize: '12px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
                title="Enable all specializations and SOAP questions"
              >
                <CheckCheck size={13} /> Grant All
              </button>
              <button
                type="button"
                onClick={() => toggleAllCatalog(false)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '6px 10px',
                  borderRadius: '7px',
                  border: '1px solid #fecaca',
                  backgroundColor: '#fef2f2',
                  color: '#dc2626',
                  fontSize: '12px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
                title="Clear all specialization and SOAP permissions"
              >
                <XCircle size={13} /> Clear
              </button>
            </>
          )}

          {filteredCatalog.length > 0 && (
            <button
              type="button"
              onClick={handleToggleExpandAll}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 11px',
                borderRadius: '7px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#334155',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
              title={anyExpanded ? 'Collapse all specializations' : 'Expand all specializations'}
            >
              {anyExpanded ? <ChevronsDownUp size={13} /> : <ChevronsUpDown size={13} />}
              {anyExpanded ? 'Collapse' : 'Expand All'}
            </button>
          )}

          <button
            type="button"
            onClick={() => loadCatalog(true)}
            disabled={loading}
            title="Refresh Specializations"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 11px',
              borderRadius: '7px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#334155',
              fontSize: '12px',
              fontWeight: '600',
              cursor: loading ? 'wait' : 'pointer',
            }}
          >
            <RefreshCw size={13} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
            Refresh
          </button>
        </div>
      </div>

      {/* ── Content Body ── */}
      {loading ? (
        <div
          style={{
            padding: '28px',
            textAlign: 'center',
            color: '#64748b',
            border: '1px dashed #cbd5e1',
            borderRadius: '10px',
            backgroundColor: '#f8fafc',
            fontSize: '13px',
          }}
        >
          Loading specializations and SOAP fields...
        </div>
      ) : error ? (
        <div
          style={{
            padding: '20px',
            textAlign: 'center',
            color: '#dc2626',
            border: '1px solid #fecaca',
            borderRadius: '10px',
            backgroundColor: '#fef2f2',
            fontSize: '13px',
          }}
        >
          {error}
        </div>
      ) : filteredCatalog.length === 0 ? (
        <div
          style={{
            padding: '28px',
            textAlign: 'center',
            color: '#64748b',
            border: '1px dashed #cbd5e1',
            borderRadius: '10px',
            backgroundColor: '#f8fafc',
            fontSize: '13px',
          }}
        >
          {Array.isArray(visibleSpecializationIds) && visibleCatalog.length === 0
            ? emptySelectedMessage
            : 'No specializations match your search.'}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredCatalog.map((spec) => {
            const specKey = getSpecPermissionKey(spec)
            const isSpecEnabled = isKeyChecked(specKey)
            const isSearching = Boolean(searchTerm.trim())
            const isExpanded = isSearching || Boolean(expandedSpecs[spec.specializationId])
            const totalFields = spec.fields.length
            const selectedCount = spec.fields.filter((f) =>
              isKeyChecked(getFieldPermissionKey(spec, f)),
            ).length
            const allSelected = isSpecEnabled && totalFields > 0 && selectedCount === totalFields
            const pct = totalFields > 0 ? Math.round((selectedCount / totalFields) * 100) : 0

            const groupedFields = SOAP_GROUP_ORDER.reduce((acc, group) => {
              const items = spec.fields.filter((f) => getSoapGroup(f.label) === group)
              if (items.length > 0) acc[group] = items
              return acc
            }, {})

            const availableGroups = Object.keys(groupedFields)
            const selectedSoapTab = activeSoapFilter[spec.specializationId] || 'ALL'
            const groupsToRender =
              selectedSoapTab === 'ALL'
                ? Object.entries(groupedFields)
                : Object.entries(groupedFields).filter(([g]) => g === selectedSoapTab)

            return (
              <div
                key={spec.specializationId}
                className="sps-spec-card"
                style={{
                  borderColor: isSpecEnabled ? '#bfdbfe' : '#e2e8f0',
                }}
              >
                {/* Specialization Header Row */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '10px',
                    padding: '10px 14px',
                    backgroundColor: isExpanded ? '#f8fafc' : '#ffffff',
                    borderBottom: isExpanded ? '1px solid #e2e8f0' : 'none',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      minWidth: 0,
                      flex: '1 1 260px',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSpecs((prev) => ({
                          ...prev,
                          [spec.specializationId]: !isExpanded,
                        }))
                      }
                      style={{
                        border: '1px solid #e2e8f0',
                        borderRadius: '6px',
                        background: '#ffffff',
                        width: '26px',
                        height: '26px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#475569',
                        flexShrink: 0,
                      }}
                      title={isExpanded ? 'Collapse' : 'Expand SOAP questions'}
                    >
                      {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                    </button>

                    {/* Enable / Disable Specialization Pill */}
                    <button
                      type="button"
                      onClick={() => toggleSpecialization(spec)}
                      disabled={disabled}
                      className={disabled ? 'sps-disabled' : ''}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '7px',
                        padding: '4px 10px',
                        borderRadius: '7px',
                        border: `1.5px solid ${isSpecEnabled ? '#3b82f6' : '#cbd5e1'}`,
                        backgroundColor: isSpecEnabled ? '#eff6ff' : '#ffffff',
                        color: isSpecEnabled ? '#1d4ed8' : '#64748b',
                        fontWeight: '700',
                        fontSize: '13px',
                        cursor: disabled ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <span
                        style={{
                          width: '15px',
                          height: '15px',
                          borderRadius: '4px',
                          border: `1.5px solid ${isSpecEnabled ? '#2563eb' : '#cbd5e1'}`,
                          backgroundColor: isSpecEnabled ? '#2563eb' : '#ffffff',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#ffffff',
                          flexShrink: 0,
                        }}
                      >
                        {isSpecEnabled && <Check size={11} strokeWidth={3} />}
                      </span>
                      <span>{spec.specializationName}</span>
                    </button>

                    {/* Mini progress + pill */}
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <div
                        style={{
                          width: '56px',
                          height: '6px',
                          borderRadius: '999px',
                          backgroundColor: '#e2e8f0',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${pct}%`,
                            height: '100%',
                            backgroundColor: allSelected
                              ? '#10b981'
                              : selectedCount > 0
                                ? '#3b82f6'
                                : 'transparent',
                            transition: 'width 0.2s ease',
                          }}
                        />
                      </div>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: '700',
                          color: allSelected
                            ? '#059669'
                            : selectedCount > 0
                              ? '#1d4ed8'
                              : '#64748b',
                          backgroundColor: allSelected
                            ? '#ecfdf5'
                            : selectedCount > 0
                              ? '#eff6ff'
                              : '#f1f5f9',
                          border: `1px solid ${
                            allSelected
                              ? '#a7f3d0'
                              : selectedCount > 0
                                ? '#bfdbfe'
                                : '#e2e8f0'
                          }`,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {selectedCount}/{totalFields} Questions
                      </span>
                    </div>
                  </div>

                  {/* Per-Specialization Quick Toggle */}
                  <button
                    type="button"
                    onClick={() => toggleAllFieldsInSpec(spec)}
                    disabled={disabled}
                    className={disabled ? 'sps-disabled' : ''}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '5px 11px',
                      borderRadius: '7px',
                      border: `1.5px solid ${allSelected ? '#86efac' : '#cbd5e1'}`,
                      backgroundColor: allSelected ? '#f0fdf4' : '#ffffff',
                      color: allSelected ? '#16a34a' : '#475569',
                      fontSize: '11.5px',
                      fontWeight: '700',
                      cursor: disabled ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {allSelected && <Check size={12} strokeWidth={3} />}
                    <span>{allSelected ? 'All Selected' : 'Select All'}</span>
                  </button>
                </div>

                {/* Expanded SOAP Groups & Questions */}
                {isExpanded && (
                  <div
                    style={{
                      padding: '12px 14px 14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      backgroundColor: '#ffffff',
                    }}
                  >
                    {/* SOAP Section Filter Pills */}
                    {availableGroups.length > 1 && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          flexWrap: 'wrap',
                          paddingBottom: '4px',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setActiveSoapFilter((p) => ({
                              ...p,
                              [spec.specializationId]: 'ALL',
                            }))
                          }
                          style={{
                            padding: '3px 10px',
                            borderRadius: '999px',
                            fontSize: '11px',
                            fontWeight: '700',
                            cursor: 'pointer',
                            border: `1px solid ${selectedSoapTab === 'ALL' ? '#185fa5' : '#e2e8f0'}`,
                            backgroundColor: selectedSoapTab === 'ALL' ? '#185fa5' : '#f8fafc',
                            color: selectedSoapTab === 'ALL' ? '#ffffff' : '#475569',
                          }}
                        >
                          All ({totalFields})
                        </button>
                        {availableGroups.map((g) => {
                          const gStyle = SOAP_GROUP_STYLE[g] || SOAP_GROUP_STYLE.General
                          const gCount = groupedFields[g].length
                          const gChecked = groupedFields[g].filter((f) =>
                            isKeyChecked(getFieldPermissionKey(spec, f)),
                          ).length
                          const active = selectedSoapTab === g
                          return (
                            <button
                              key={g}
                              type="button"
                              onClick={() =>
                                setActiveSoapFilter((p) => ({
                                  ...p,
                                  [spec.specializationId]: g,
                                }))
                              }
                              style={{
                                padding: '3px 10px',
                                borderRadius: '999px',
                                fontSize: '11px',
                                fontWeight: '700',
                                cursor: 'pointer',
                                border: `1px solid ${active ? gStyle.color : gStyle.border}`,
                                backgroundColor: active ? gStyle.color : gStyle.bg,
                                color: active ? '#ffffff' : gStyle.color,
                              }}
                            >
                              {SOAP_GROUP_LABELS[g] || g} ({gChecked}/{gCount})
                            </button>
                          )
                        })}
                      </div>
                    )}

                    {groupsToRender.map(([group, groupFields]) => {
                      const gStyle = SOAP_GROUP_STYLE[group] || SOAP_GROUP_STYLE.General
                      const groupKey = `${spec.specializationId}::${group}`
                      const isGroupExpanded =
                        isSearching ||
                        selectedSoapTab !== 'ALL' ||
                        (expandedGroups[groupKey] !== undefined
                          ? expandedGroups[groupKey]
                          : group === 'Assessment')
                      const groupSelectedCount = groupFields.filter((f) =>
                        isKeyChecked(getFieldPermissionKey(spec, f)),
                      ).length
                      const allGroupChecked =
                        groupFields.length > 0 && groupSelectedCount === groupFields.length

                      return (
                        <div
                          key={group}
                          style={{
                            border: `1px solid ${gStyle.border}`,
                            borderRadius: '10px',
                            backgroundColor: '#ffffff',
                            overflow: 'hidden',
                          }}
                        >
                          {/* SOAP Group Header */}
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: '8px 12px',
                              backgroundColor: gStyle.bg,
                              borderBottom: isGroupExpanded ? `1px solid ${gStyle.border}` : 'none',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedGroups((prev) => ({
                                    ...prev,
                                    [groupKey]: !isGroupExpanded,
                                  }))
                                }
                                style={{
                                  border: 'none',
                                  background: 'transparent',
                                  padding: '2px',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  color: gStyle.color,
                                }}
                              >
                                {isGroupExpanded ? (
                                  <ChevronDown size={15} />
                                ) : (
                                  <ChevronRight size={15} />
                                )}
                              </button>

                              <span
                                style={{
                                  width: '22px',
                                  height: '22px',
                                  borderRadius: '6px',
                                  backgroundColor: gStyle.color,
                                  color: '#ffffff',
                                  fontSize: '11px',
                                  fontWeight: '800',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                {gStyle.badge}
                              </span>

                              <span
                                style={{
                                  fontWeight: '700',
                                  fontSize: '13px',
                                  color: '#0f172a',
                                }}
                              >
                                {SOAP_GROUP_LABELS[group] || group}
                              </span>

                              <span
                                style={{
                                  fontSize: '11px',
                                  fontWeight: '700',
                                  color: gStyle.color,
                                  backgroundColor: '#ffffff',
                                  padding: '1px 8px',
                                  borderRadius: '999px',
                                  border: `1px solid ${gStyle.border}`,
                                }}
                              >
                                {groupSelectedCount}/{groupFields.length}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => toggleSoapGroup(spec, groupFields)}
                              disabled={disabled}
                              className={disabled ? 'sps-disabled' : ''}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '3px 9px',
                                borderRadius: '6px',
                                border: `1px solid ${allGroupChecked ? gStyle.color : gStyle.border}`,
                                backgroundColor: allGroupChecked ? gStyle.color : '#ffffff',
                                color: allGroupChecked ? '#ffffff' : gStyle.color,
                                fontSize: '11px',
                                fontWeight: '700',
                                cursor: disabled ? 'not-allowed' : 'pointer',
                              }}
                            >
                              {allGroupChecked && <Check size={11} strokeWidth={3} />}
                              <span>{allGroupChecked ? 'Full' : 'Select All'}</span>
                            </button>
                          </div>

                          {/* Questions Grid */}
                          {isGroupExpanded && (
                            <div
                              style={{
                                padding: '10px 12px',
                                backgroundColor: '#ffffff',
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                                gap: '8px',
                              }}
                            >
                              {groupFields.map((field) => {
                                const isChecked = isKeyChecked(getFieldPermissionKey(spec, field))
                                return (
                                  <div
                                    key={field.fieldId}
                                    onClick={() => toggleField(spec, field)}
                                    className={`sps-field-chip ${disabled ? 'sps-disabled' : ''}`}
                                    style={{
                                      border: `1.5px solid ${
                                        isChecked ? gStyle.activeBorder : '#e2e8f0'
                                      }`,
                                      backgroundColor: isChecked ? gStyle.bg : '#ffffff',
                                      cursor: disabled ? 'not-allowed' : 'pointer',
                                      fontSize: '12.5px',
                                      fontWeight: isChecked ? '600' : '500',
                                      color: isChecked ? '#0f172a' : '#64748b',
                                      lineHeight: '1.35',
                                    }}
                                  >
                                    <span
                                      style={{
                                        display: 'flex',
                                        alignItems: 'flex-start',
                                        gap: '8px',
                                        minWidth: 0,
                                        flex: 1,
                                      }}
                                    >
                                      <span
                                        style={{
                                          width: '15px',
                                          height: '15px',
                                          marginTop: '1px',
                                          borderRadius: '4px',
                                          border: `1.5px solid ${
                                            isChecked ? gStyle.color : '#cbd5e1'
                                          }`,
                                          backgroundColor: isChecked ? gStyle.color : '#ffffff',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          color: '#ffffff',
                                          flexShrink: 0,
                                        }}
                                      >
                                        {isChecked && <Check size={11} strokeWidth={3} />}
                                      </span>
                                      <span
                                        style={{ wordBreak: 'break-word' }}
                                        title={field.label}
                                      >
                                        {field.label}
                                      </span>
                                    </span>

                                    {field.type && field.type !== 'text' && (
                                      <span
                                        style={{
                                          fontSize: '10px',
                                          fontWeight: '700',
                                          color: isChecked ? gStyle.color : '#64748b',
                                          backgroundColor: isChecked ? '#ffffff' : '#f1f5f9',
                                          border: `1px solid ${
                                            isChecked ? gStyle.border : '#e2e8f0'
                                          }`,
                                          padding: '1px 6px',
                                          borderRadius: '5px',
                                          textTransform: 'uppercase',
                                          flexShrink: 0,
                                        }}
                                      >
                                        {field.type}
                                      </span>
                                    )}
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default SpecializationPermissionsSection
