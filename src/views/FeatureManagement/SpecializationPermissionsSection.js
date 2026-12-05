import React, { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import { ChevronDown, ChevronRight, ClipboardList, RefreshCw, Search } from 'lucide-react'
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
 * `key: ["create", "read", "update", "delete"]` entry in the permissions map:
 *  - Specialization: `"Orthopedic Physiotherapy": ["create", "read", "update", "delete"]`
 *  - Field: `"Orthopedic Physiotherapy - S - Chief Complaint": ["create", "read", "update", "delete"]`
 */
const SpecializationPermissionsSection = ({
  value = {},
  onChange,
  onCatalogLoaded,
  disabled = false,
  title = 'Specialization & SOAP Notes Permissions',
  subtitle = 'Select specializations and individual SOAP assessment questions permitted for this plan/clinic.',
}) => {
  const [catalog, setCatalog] = useState(cachedCatalogData || [])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [expandedSpecs, setExpandedSpecs] = useState({})
  const [expandedGroups, setExpandedGroups] = useState({})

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

  const filteredCatalog = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    if (!q) return catalog
    return catalog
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
  }, [catalog, searchTerm])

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

    const anyFieldChecked = spec.fields.some((f) =>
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

  return (
    <div
      style={{
        marginTop: '28px',
        paddingTop: '24px',
        borderTop: '2px solid #f1f5f9',
      }}
    >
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
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '18px',
              fontWeight: '700',
              color: '#0f172a',
            }}
          >
            <ClipboardList size={20} color="#1e3a8a" />
            <span>{title}</span>
          </div>
          <div style={{ fontSize: '13px', color: '#64748b', marginTop: '2px' }}>{subtitle}</div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={15}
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
              style={{
                padding: '7px 12px 7px 32px',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                fontSize: '13px',
                width: '250px',
                outline: 'none',
              }}
            />
          </div>
          <button
            type="button"
            onClick={() => loadCatalog(true)}
            disabled={loading}
            title="Refresh Specializations"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '7px 12px',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              backgroundColor: '#fff',
              color: '#334155',
              fontSize: '12px',
              fontWeight: '600',
              cursor: loading ? 'wait' : 'pointer',
            }}
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <div
          style={{
            padding: '28px',
            textAlign: 'center',
            color: '#64748b',
            border: '1px dashed #cbd5e1',
            borderRadius: '10px',
            backgroundColor: '#f8fafc',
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
          No specializations match your search.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filteredCatalog.map((spec) => {
            const specKey = getSpecPermissionKey(spec)
            const isSpecEnabled = isKeyChecked(specKey)
            const isExpanded = Boolean(expandedSpecs[spec.specializationId])
            const totalFields = spec.fields.length
            const selectedCount = spec.fields.filter((f) =>
              isKeyChecked(getFieldPermissionKey(spec, f)),
            ).length
            const allSelected = isSpecEnabled && totalFields > 0 && selectedCount === totalFields

            const groupedFields = SOAP_GROUP_ORDER.reduce((acc, group) => {
              const items = spec.fields.filter((f) => getSoapGroup(f.label) === group)
              if (items.length > 0) acc[group] = items
              return acc
            }, {})

            return (
              <div
                key={spec.specializationId}
                style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  backgroundColor: '#ffffff',
                  overflow: 'hidden',
                }}
              >
                {/* Specialization Header */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 16px',
                    backgroundColor: isExpanded ? '#f8fafc' : '#ffffff',
                    borderBottom: isExpanded ? '1px solid #e2e8f0' : 'none',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSpecs((prev) => ({
                          ...prev,
                          [spec.specializationId]: !prev[spec.specializationId],
                        }))
                      }
                      style={{
                        border: 'none',
                        background: 'transparent',
                        padding: '4px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        color: '#64748b',
                      }}
                      title={isExpanded ? 'Collapse' : 'Expand SOAP questions'}
                    >
                      {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                    </button>

                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        margin: 0,
                        cursor: disabled ? 'not-allowed' : 'pointer',
                        fontWeight: '700',
                        fontSize: '14px',
                        color: isSpecEnabled ? '#0f172a' : '#64748b',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isSpecEnabled}
                        onChange={() => toggleSpecialization(spec)}
                        disabled={disabled}
                        style={{
                          width: '17px',
                          height: '17px',
                          accentColor: '#1e3a8a',
                          cursor: disabled ? 'not-allowed' : 'pointer',
                        }}
                      />
                      <span>{spec.specializationName}</span>
                    </label>

                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: '600',
                        color: '#1e3a8a',
                        backgroundColor: '#eff6ff',
                        padding: '2px 9px',
                        borderRadius: '999px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {selectedCount}/{totalFields} Questions
                    </span>
                  </div>

                  <label
                    style={{
                      fontSize: '12px',
                      color: '#64748b',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: disabled ? 'not-allowed' : 'pointer',
                      margin: 0,
                      fontWeight: '600',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={() => toggleAllFieldsInSpec(spec)}
                      disabled={disabled}
                      style={{
                        width: '15px',
                        height: '15px',
                        accentColor: '#1e3a8a',
                        cursor: disabled ? 'not-allowed' : 'pointer',
                      }}
                    />
                    Select All
                  </label>
                </div>

                {/* Expanded SOAP Groups & Fields */}
                {isExpanded && (
                  <div
                    style={{
                      padding: '14px 18px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    {Object.entries(groupedFields).map(([group, groupFields]) => {
                      const groupKey = `${spec.specializationId}::${group}`
                      const isGroupExpanded =
                        expandedGroups[groupKey] !== undefined
                          ? expandedGroups[groupKey]
                          : group === 'Assessment'
                      const groupSelectedCount = groupFields.filter((f) =>
                        isKeyChecked(getFieldPermissionKey(spec, f)),
                      ).length
                      const allGroupChecked =
                        groupFields.length > 0 && groupSelectedCount === groupFields.length

                      return (
                        <div
                          key={group}
                          style={{
                            border: '1px solid #e2e8f0',
                            borderRadius: '8px',
                            backgroundColor: '#f8fafc',
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: '9px 12px',
                              backgroundColor: '#f1f5f9',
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
                                  color: '#64748b',
                                }}
                              >
                                {isGroupExpanded ? (
                                  <ChevronDown size={16} />
                                ) : (
                                  <ChevronRight size={16} />
                                )}
                              </button>

                              <label
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '8px',
                                  margin: 0,
                                  cursor: disabled ? 'not-allowed' : 'pointer',
                                  fontWeight: '700',
                                  fontSize: '13px',
                                  color: '#1e293b',
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={allGroupChecked}
                                  onChange={() => toggleSoapGroup(spec, groupFields)}
                                  disabled={disabled}
                                  style={{
                                    width: '15px',
                                    height: '15px',
                                    accentColor: '#1e3a8a',
                                    cursor: disabled ? 'not-allowed' : 'pointer',
                                  }}
                                />
                                <span>{SOAP_GROUP_LABELS[group] || group}</span>
                              </label>
                            </div>

                            <span
                              style={{
                                fontSize: '11px',
                                fontWeight: '600',
                                color: '#64748b',
                                backgroundColor: '#ffffff',
                                padding: '2px 8px',
                                borderRadius: '999px',
                                border: '1px solid #e2e8f0',
                              }}
                            >
                              {groupSelectedCount}/{groupFields.length}
                            </span>
                          </div>

                          {isGroupExpanded && (
                            <div
                              style={{
                                padding: '12px',
                                backgroundColor: '#ffffff',
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                                gap: '8px',
                              }}
                            >
                              {groupFields.map((field) => {
                                const isChecked = isKeyChecked(getFieldPermissionKey(spec, field))
                                return (
                                  <label
                                    key={field.fieldId}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'flex-start',
                                      justifyContent: 'space-between',
                                      gap: '8px',
                                      padding: '8px 10px',
                                      borderRadius: '6px',
                                      border: `1px solid ${isChecked ? '#cbd5e1' : '#f1f5f9'}`,
                                      backgroundColor: isChecked ? '#f8fafc' : '#ffffff',
                                      cursor: disabled ? 'not-allowed' : 'pointer',
                                      margin: 0,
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
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => toggleField(spec, field)}
                                        disabled={disabled}
                                        style={{
                                          width: '15px',
                                          height: '15px',
                                          marginTop: '2px',
                                          accentColor: '#1e3a8a',
                                          flexShrink: 0,
                                          cursor: disabled ? 'not-allowed' : 'pointer',
                                        }}
                                      />
                                      <span
                                        style={{
                                          wordBreak: 'break-word',
                                        }}
                                        title={field.label}
                                      >
                                        {field.label}
                                      </span>
                                    </span>

                                    {field.type && field.type !== 'text' && (
                                      <span
                                        style={{
                                          fontSize: '10px',
                                          color: '#64748b',
                                          backgroundColor: '#f1f5f9',
                                          padding: '1px 6px',
                                          borderRadius: '4px',
                                          textTransform: 'uppercase',
                                          flexShrink: 0,
                                        }}
                                      >
                                        {field.type}
                                      </span>
                                    )}
                                  </label>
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
