import React, { useEffect, useState } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import axios from 'axios'
import {
  CRow,
  CCol,
  CSpinner,
  CFormInput,
  CFormSelect,
  CFormFeedback,
  CModal,
  CModalHeader,
  CModalBody,
  CModalFooter,
} from '@coreui/react'
import { toast } from 'react-toastify'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import {
  BASE_URL,
  UpdateClinic,
  DeleteClinic,
  DoctorAllData,
  CLINIC_ADMIN_URL,
} from '../../baseUrl'
import { getClinicTimings } from './AddClinicAPI'
import AddBranchForm from './AddBranchForm'
import { fetchBranchById, updateBranchData } from './AddBranchAPI'
import ClinicPermissionsTab from './ClinicPermissionsTab'
import DocumentField from './DocumentField'
import { fetchSpecializationCatalog } from '../FeatureManagement/SpecializationPermissionsSection'
import {
  ArrowLeft,
  Building2,
  Phone,
  MapPin,
  Mail,
  Globe,
  Clock,
  Star,
  Stethoscope,
  BadgeDollarSign,
  FileText,
  Edit2,
  Trash2,
  Save,
  X,
  User,
  Briefcase,
  GitBranch,
  ShieldCheck,
  Check,
} from 'lucide-react'

const TABS = ['Basic Details', 'Additional Details', 'Branch Details', 'Permissions']

const REQUIRED_BASIC = ['name', 'contactNumber', 'city']
const OPTIONAL_BASIC = ['hospitalLogo', 'clinicOwner', 'specialization']

const REQUIRED_ADDITIONAL = [
  'emailAddress',
  'openingTime',
  'closingTime',
  'consultationExpiration',
  'freeFollowUps',
  'latitude',
  'longitude',
  'branch',
  'address',
]
const OPTIONAL_ADDITIONAL = [
  'city',
  'website',
  'issuingAuthority',
  'subscription',
  'branchLimit',
  'subscriptionDates',
  'subscriptionStartDate',
  'subscriptionEndDate',
  'licenseNumber',
  'gstNumber',
  'needToGenerateSSlotsByDefault',
  'walkthrough',
  'location',
  'reviewLink',
  'youtubeUrl',
  'loyaltyPoints',
  'nabhScore',
  'hospitalDocuments',
  'contractorDocuments',
  'businessRegistrationCertificate',
  'biomedicalWasteManagementAuth',
  'tradeLicense',
  'fireSafetyCertificate',
  'professionalIndemnityInsurance',
  'drugLicenseCertificate',
  'drugLicenseFormType',
  'pharmacistCertificate',
  'clinicalEstablishmentCertificate',
  'others',
]

// NOTE: `data` here is always a full copy of the previously-fetched clinic
// record (editableClinicData), so an optional key holding `undefined` means
// "field was never set" while an optional key holding an empty array/string
// means "the user deliberately cleared/deleted it". Only the former should be
// omitted from the payload — omitting the latter caused deletions (e.g.
// removing an uploaded document) to silently revert to the old value from
// baseData, since baseData is spread into payload first.
const buildPayload = (data, requiredKeys, optionalKeys, baseData = {}) => {
  const payload = { ...baseData }
  requiredKeys.forEach((k) => {
    if (data[k] !== undefined) payload[k] = data[k]
  })
  optionalKeys.forEach((k) => {
    const v = data[k]

    // Only skip keys that were never set. Empty arrays/strings are
    // intentional clears and must be sent through.
    if (v === undefined) return

    payload[k] = v
  })
  return payload
}

const hasDocValue = (v) =>
  v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0)

const toBool = (v) => v === true || v === 'true' || v === 'Yes' || v === 'yes' || v === 1

// Subscription date helpers — mirrors the calculation used in AddClinic.jsx so
// the "Edit Clinic" flow computes the same start/end dates for a given period.
const formatDate = (date) => {
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()

  return `${day}-${month}-${year}`
}

const calculateSubscriptionDates = (subscriptionType) => {
  if (!subscriptionType) {
    return {
      startDate: '',
      endDate: '',
    }
  }

  const startDate = new Date()
  startDate.setHours(0, 0, 0, 0)

  const endDate = new Date(startDate)

  switch (subscriptionType) {
    case 'Monthly':
      endDate.setMonth(endDate.getMonth() + 1)
      break

    case 'Quarterly':
      endDate.setMonth(endDate.getMonth() + 3)
      break

    case 'Half Yearly':
      endDate.setMonth(endDate.getMonth() + 6)
      break

    case 'Yearly':
    case 'First Year':
      endDate.setFullYear(endDate.getFullYear() + 1)
      break

    case 'Second Year':
      endDate.setFullYear(endDate.getFullYear() + 2)
      break

    case 'Third Year':
      endDate.setFullYear(endDate.getFullYear() + 3)
      break

    case 'Fourth Year':
      endDate.setFullYear(endDate.getFullYear() + 4)
      break

    case 'Fifth Year':
      endDate.setFullYear(endDate.getFullYear() + 5)
      break

    default:
      return {
        startDate: '',
        endDate: '',
      }
  }

  // End date is one day before the next subscription period
  endDate.setDate(endDate.getDate() - 1)

  return {
    startDate: formatDate(startDate),
    endDate: formatDate(endDate),
  }
}

const inp = (hasErr, disabled) => ({
  width: '100%',
  padding: '7px 10px',
  border: `1.5px solid ${hasErr ? '#ef4444' : '#e2e8f0'}`,
  borderRadius: '8px',
  fontSize: '12.5px',
  color: '#1e293b',
  background: disabled ? '#f8fafc' : '#fff',
  outline: 'none',
  transition: 'border-color 0.2s, box-shadow 0.2s',
  fontFamily: 'inherit',
})

const lbl = {
  fontSize: '11px',
  fontWeight: '700',
  color: '#475569',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  marginBottom: '4px',
  display: 'block',
}

const errTxt = { color: '#ef4444', fontSize: '11px', marginTop: '4px' }

const SectionBar = ({ text, accent = '#2563eb' }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      marginBottom: '12px',
      marginTop: '2px',
    }}
  >
    <span
      style={{
        width: '3.5px',
        height: '16px',
        background: accent,
        borderRadius: '3px',
        flexShrink: 0,
      }}
    />
    <span style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a' }}>{text}</span>
  </div>
)

const Divider = () => <div style={{ borderTop: '1px solid #e2e8f0', margin: '20px 0' }} />

const Field = ({ label, required, error, children }) => (
  <div>
    <label style={lbl}>
      {label} {required && <span style={{ color: '#ef4444' }}>*</span>}
    </label>
    {children}
    {error && <div style={errTxt}>{error}</div>}
  </div>
)

const ClinicDetails = () => {
  const { hospitalId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()

  const [formErrors, setFormErrors] = useState({})
  const [clinicData, setClinicData] = useState(null)
  const [editableClinicData, setEditableClinicData] = useState({ consultationExpiration: '' })
  const [timings, setTimings] = useState([])
  const [isEditing, setIsEditing] = useState(false)
  const [isEditingAdditional, setIsEditingAdditional] = useState(false)
  const [activeTab, setActiveTab] = useState(0)
  const [loading, setLoading] = useState(true)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [selectedDoctor, setSelectedDoctor] = useState(null)
  const [showDoctorModal, setShowDoctorModal] = useState(false)
  const [allDoctors, setAllDoctors] = useState([])
  const [modalVisible, setModalVisible] = useState(false)
  const [specializationCatalog, setSpecializationCatalog] = useState([])

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    setActiveTab(params.get('tab') ? Number(params.get('tab')) : 0)
  }, [location.search])

  const handleTabChange = (idx) => {
    setActiveTab(idx)
    navigate(`/clinic-management/${hospitalId}?tab=${idx}`)
  }

  const fetchClinicDetails = async () => {
    setLoading(true)
    try {
      const res = await axios.get(`${BASE_URL}/admin/getClinicById/${hospitalId}`)
      const data = res.data.data
      const local = localStorage.getItem(`clinic-${hospitalId}-consultation-expiration`)
      if (local) data.consultationExpiration = local
      if (data.needToGenerateSSlotsByDefault !== undefined) {
        data.needToGenerateSSlotsByDefault = toBool(data.needToGenerateSSlotsByDefault)
      }
      setClinicData(data)
      setEditableClinicData(data)
    } catch (err) {
      console.error(err)
    }
    setLoading(false)
  }

  // const fetchAllDoctors = async () => {
  //   try {
  //     const res = await axios.get(`${CLINIC_ADMIN_URL}${DoctorAllData}/${hospitalId}`)
  //     setAllDoctors(res.data.data)
  //   } catch (err) { console.error(err) }
  // }

  const syncBranchRecord = async (prevClinic, newClinic) => {
    try {
      const res = await fetchBranchById(hospitalId)
      const branches = Array.isArray(res?.data) ? res.data : []
      if (branches.length === 0) return

      const oldBranch = prevClinic?.branch?.trim()
      const match =
        branches.find((b) => b.branchId === prevClinic?.branchId) ||
        branches.find((b) => oldBranch && b.branchName?.trim() === oldBranch) ||
        branches[0]

      console.log(
        '[syncBranchRecord] branches:',
        branches.map((b) => ({ id: b.branchId, name: b.branchName })),
      )
      console.log('[syncBranchRecord] matched branch:', match?.branchId, match?.branchName)

      const payload = {
        ...match,
        branchName: newClinic.branch ?? match.branchName,
        address: newClinic.address ?? match.address,
        city: newClinic.city ?? match.city,
        contactNumber: newClinic.contactNumber ?? match.contactNumber,
        email: newClinic.emailAddress ?? match.email,
        latitude: newClinic.latitude ?? match.latitude,
        longitude: newClinic.longitude ?? match.longitude,

        virtualClinicTour:
          newClinic.walkthrough !== undefined
            ? newClinic.walkthrough === null
              ? ''
              : newClinic.walkthrough
            : match.virtualClinicTour,

        location:
          newClinic.location !== undefined
            ? newClinic.location === null
              ? ''
              : newClinic.location
            : match.location,
      }

      console.log('[syncBranchRecord] outgoing payload.location:', JSON.stringify(payload.location))
      await updateBranchData(match.branchId, payload)
    } catch (e) {
      console.error('Failed to sync branch record:', e)
    }
  }

  useEffect(() => {
    if (hospitalId) {
      fetchClinicDetails()
      // fetchAllDoctors()
    }
  }, [hospitalId])

  useEffect(() => {
    const fetchTimings = async () => {
      const result = await getClinicTimings()
      if (result.success) setTimings(result.data)
    }
    fetchTimings()
  }, [])

  useEffect(() => {
    fetchSpecializationCatalog(false)
      .then((data) => setSpecializationCatalog(Array.isArray(data) ? data : []))
      .catch((err) => console.warn('Failed to load specialization catalog:', err))
  }, [])

  const normalizeSpecializationList = (list = []) =>
    (Array.isArray(list) ? list : []).map((s) => {
      if (typeof s === 'string') return s
      return {
        id: s?.id || s?._id || s?.specializationId || '',
        specializationName: s?.specializationName || '',
      }
    })

  const isClinicSpecSelected = (selectedSpecs, spec) =>
    (Array.isArray(selectedSpecs) ? selectedSpecs : []).some(
      (s) =>
        s?._id === spec.specializationId ||
        s?.specializationId === spec.specializationId ||
        s?.id === spec.specializationId ||
        (typeof s === 'string' &&
          (s === spec.specializationId ||
            s.toLowerCase() === spec.specializationName?.toLowerCase())) ||
        (s?.specializationName &&
          spec.specializationName &&
          s.specializationName.toLowerCase() === spec.specializationName.toLowerCase()),
    )

  const toggleClinicSpecialization = (spec) => {
    if (!isEditing) return
    setEditableClinicData((prev) => {
      const currentSpecs = Array.isArray(prev.specialization) ? prev.specialization : []
      const exists = isClinicSpecSelected(currentSpecs, spec)
      const nextSpecs = exists
        ? currentSpecs.filter(
          (s) =>
            s?._id !== spec.specializationId &&
            s?.specializationId !== spec.specializationId &&
            s?.id !== spec.specializationId &&
            !(
              typeof s === 'string' &&
              (s === spec.specializationId ||
                s.toLowerCase() === spec.specializationName?.toLowerCase())
            ) &&
            !(
              s?.specializationName &&
              spec.specializationName &&
              s.specializationName.toLowerCase() === spec.specializationName.toLowerCase()
            ),
        )
        : [
          ...currentSpecs,
          {
            id: spec.specializationId,
            specializationName: spec.specializationName,
          },
        ]
      return { ...prev, specialization: nextSpecs }
    })
  }

  const set = (key, val) => setEditableClinicData((p) => ({ ...p, [key]: val }))
  const clearErr = (key) =>
    setFormErrors((p) => {
      const u = { ...p }
      delete u[key]
      return u
    })
  const setErr = (key, msg) => setFormErrors((p) => ({ ...p, [key]: msg }))

  const openPdfPreview = (base64) => {
    const bytes = atob(base64)
    const arr = new Uint8Array(bytes.length).map((_, i) => bytes.charCodeAt(i))
    const url = URL.createObjectURL(new Blob([arr], { type: 'application/pdf' }))
    window.open(url)
  }

  const validateForm = () => {
    const errs = {}
    if (activeTab === 0) {
      const name = editableClinicData.name?.trim() || ''
      if (!name) errs.name = 'Clinic Name is required'
      else if (name.length < 3) errs.name = 'At least 3 characters'

      const num = editableClinicData.contactNumber?.trim() || ''
      if (!num) errs.contactNumber = 'Contact Number is required'
      else if (!/^[6-9]\d{9}$/.test(num))
        errs.contactNumber = 'Must start with 6-9 and be 10 digits'

      if (!editableClinicData.city?.trim()) errs.city = 'City is required'
    }
    if (activeTab === 1) {
      if (!editableClinicData.emailAddress?.includes('@'))
        errs.emailAddress = 'Email must contain "@"'
      if (!editableClinicData.openingTime) errs.openingTime = 'Opening time required'
      if (!editableClinicData.closingTime) errs.closingTime = 'Closing time required'
      if (!editableClinicData.consultationExpiration) errs.consultationExpiration = 'Required'
      if (
        !editableClinicData.freeFollowUps ||
        isNaN(editableClinicData.freeFollowUps) ||
        editableClinicData.freeFollowUps < 1
      )
        errs.freeFollowUps = 'Must be a positive number'
      if (
        editableClinicData.latitude === null ||
        editableClinicData.latitude === undefined ||
        editableClinicData.latitude === ''
      )
        errs.latitude = 'Latitude required'
      if (
        editableClinicData.longitude === null ||
        editableClinicData.longitude === undefined ||
        editableClinicData.longitude === ''
      )
        errs.longitude = 'Longitude required'
      if (!editableClinicData.branch?.trim()) errs.branch = 'Branch name required'
      if (!editableClinicData.address?.trim()) errs.address = 'Address required'

      if (
        editableClinicData.website?.trim() &&
        !/^https?:\/\/[^\s]+$/.test(editableClinicData.website.trim())
      ) {
        errs.website = 'Enter a valid URL'
      }
      if (
        editableClinicData.issuingAuthority?.trim() &&
        !/^[A-Za-z\s]*$/.test(editableClinicData.issuingAuthority)
      ) {
        errs.issuingAuthority = 'Only alphabets and spaces'
      }
      if (
        editableClinicData.walkthrough?.trim() &&
        !/^https?:\/\/[^\s]+$/.test(editableClinicData.walkthrough.trim())
      ) {
        errs.walkthrough = 'Must start with http(s)://'
      }
      if (
        editableClinicData.location?.trim() &&
        !/^https?:\/\/[^\s]+$/.test(editableClinicData.location.trim())
      ) {
        errs.location = 'Must start with http(s)://'
      }
      if (
        editableClinicData.reviewLink?.trim() &&
        !/^https?:\/\/[^\s]+$/.test(editableClinicData.reviewLink.trim())
      ) {
        errs.reviewLink = 'Must start with http(s)://'
      }
      if (
        editableClinicData.youtubeUrl?.trim() &&
        !/^https?:\/\/[^\s]+$/.test(editableClinicData.youtubeUrl.trim())
      ) {
        errs.youtubeUrl = 'Must start with http(s)://'
      }
      if (
        editableClinicData.subscription !== 'Enterprise' &&
        hasDocValue(editableClinicData.branchLimit)
      ) {
        const limit = Number(editableClinicData.branchLimit)
        if (
          !Number.isInteger(limit) ||
          (editableClinicData.subscription === 'Basic' ? limit < 2 : limit < 1)
        ) {
          errs.branchLimit =
            editableClinicData.subscription === 'Basic'
              ? 'Basic plan branch limit must be at least 2'
              : 'Branch limit must be a positive integer'
        }
      }
    }
    setFormErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSaveBasic = async () => {
    if (!validateForm()) return
    try {
      const payload = buildPayload(
        editableClinicData,
        REQUIRED_BASIC,
        OPTIONAL_BASIC,
        clinicData || {},
      )
      if (Array.isArray(payload.specialization)) {
        payload.specialization = normalizeSpecializationList(payload.specialization)
      }

      // Sync added/removed specializations into clinic permissions so Permissions tab stays updated
      const prevSpecs = Array.isArray(clinicData?.specialization) ? clinicData.specialization : []
      const nextSpecs = Array.isArray(payload.specialization) ? payload.specialization : []
      const addedSpecs = specializationCatalog.filter(
        (spec) => isClinicSpecSelected(nextSpecs, spec) && !isClinicSpecSelected(prevSpecs, spec),
      )
      const removedSpecs = specializationCatalog.filter(
        (spec) => !isClinicSpecSelected(nextSpecs, spec) && isClinicSpecSelected(prevSpecs, spec),
      )
      const specsChanged = addedSpecs.length > 0 || removedSpecs.length > 0

      if (specsChanged) {
        const ALL_ACTIONS = ['create', 'read', 'update', 'delete']
        const nextPermissions = {
          ...(clinicData?.permissions && typeof clinicData.permissions === 'object'
            ? clinicData.permissions
            : {}),
        }
        addedSpecs.forEach((spec) => {
          nextPermissions[spec.specializationId] = [...ALL_ACTIONS]
            ; (spec.fields || []).forEach((f) => {
              nextPermissions[f.fieldId] = [...ALL_ACTIONS]
            })
        })
        removedSpecs.forEach((spec) => {
          delete nextPermissions[spec.specializationId]
            ; (spec.fields || []).forEach((f) => {
              delete nextPermissions[f.fieldId]
            })
        })
        payload.permissions = nextPermissions
      }

      // Track fields the user explicitly cleared this save (e.g. removed the
      // hospital logo), so we can force them to stay cleared in the UI even if
      // the backend response still comes back with the old value.
      const clearedFields = {}
      OPTIONAL_BASIC.forEach((k) => {
        const wasSet = hasDocValue(clinicData?.[k])
        const newVal = payload[k]
        const isNowEmpty = newVal === '' || (Array.isArray(newVal) && newVal.length === 0)
        if (wasSet && isNowEmpty) {
          clearedFields[k] = Array.isArray(newVal) ? [] : ''
        }
      })

      await axios.put(`${BASE_URL}/${UpdateClinic}/${hospitalId}`, payload)

      if (specsChanged && payload.permissions) {
        try {
          const clinicIdToUse = clinicData?.clinicId || hospitalId
          let branchIdToUse = clinicData?.branchId
          if (!branchIdToUse) {
            const branchRes = await fetchBranchById(hospitalId)
            const branchList = Array.isArray(branchRes?.data) ? branchRes.data : []
            const matchedBranch =
              branchList.find(
                (b) => clinicData?.branch && b.branchName?.trim() === clinicData.branch.trim(),
              ) || branchList[0]
            branchIdToUse = matchedBranch?.branchId
          }
          if (clinicIdToUse && branchIdToUse) {
            await axios.put(
              `${BASE_URL}/admin/updatePermissions/${clinicIdToUse}/${branchIdToUse}`,
              { permissions: payload.permissions },
            )
          }
        } catch (permErr) {
          console.error('Failed to sync specialization permissions:', permErr)
        }
      }

      setClinicData(payload)
      setEditableClinicData(payload)
      await syncBranchRecord(clinicData, payload)
      await fetchClinicDetails()
      toast.success('Basic details updated successfully!')

      // Re-apply cleared fields on top of whatever fetchClinicDetails() just
      // loaded, in case the backend silently kept the old value instead of
      // actually clearing it.
      if (Object.keys(clearedFields).length > 0) {
        setClinicData((prev) => ({ ...prev, ...clearedFields }))
        setEditableClinicData((prev) => ({ ...prev, ...clearedFields }))
      }

      try {
        window.dispatchEvent(new Event('clinic:branches:refresh'))
      } catch (e) {
        /* ignore */
      }
      setIsEditing(false)
    } catch (err) {
      console.error(err)
    }
  }

  const handleSaveAdditional = async () => {
    if (!validateForm()) {
      toast.error('Please fix the errors before saving!')
      return
    }
    try {
      localStorage.setItem(
        `clinic-${hospitalId}-consultation-expiration`,
        editableClinicData.consultationExpiration,
      )
      const payload = buildPayload(
        editableClinicData,
        REQUIRED_ADDITIONAL,
        OPTIONAL_ADDITIONAL,
        clinicData || {},
      )
      if (payload.subscription === 'Enterprise') {
        payload.branchLimit = -1
      } else if (hasDocValue(payload.branchLimit)) {
        payload.branchLimit = parseInt(payload.branchLimit, 10)
      }
      payload.needToGenerateSSlotsByDefault = toBool(editableClinicData.needToGenerateSSlotsByDefault)
      if (Array.isArray(payload.specialization)) {
        payload.specialization = normalizeSpecializationList(payload.specialization)
      }

      // Same idea as handleSaveBasic — remember which document/optional fields
      // were explicitly cleared this save so we can re-force them empty after
      // the refetch, regardless of what the backend echoes back.
      const clearedFields = {}
      OPTIONAL_ADDITIONAL.forEach((k) => {
        const wasSet = hasDocValue(clinicData?.[k])
        const newVal = payload[k]
        const isNowEmpty = newVal === '' || (Array.isArray(newVal) && newVal.length === 0)
        if (wasSet && isNowEmpty) {
          clearedFields[k] = Array.isArray(newVal) ? [] : ''
        }
      })

      await axios.put(`${BASE_URL}/${UpdateClinic}/${hospitalId}`, payload)
      setClinicData(payload)
      setEditableClinicData(payload)
      await syncBranchRecord(clinicData, payload)
      await fetchClinicDetails()

      if (Object.keys(clearedFields).length > 0) {
        setClinicData((prev) => ({ ...prev, ...clearedFields }))
        setEditableClinicData((prev) => ({ ...prev, ...clearedFields }))
      }

      try {
        window.dispatchEvent(new Event('clinic:branches:refresh'))
      } catch (e) {
        /* ignore */
      }
      setIsEditingAdditional(false)
    } catch (err) {
      console.error(err)
    }
  }

  const handleDeleteClinic = async () => {
    try {
      const res = await axios.delete(`${BASE_URL}/${DeleteClinic}/${hospitalId}`)
      toast.success(res.data.message)
      setShowDeleteModal(false)
      navigate('/clinic-Management')
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div style={{ fontFamily: 'inherit' }}>
      <style>{`
        .cd-tab {
          padding: 9px 14px; border: none; background: transparent;
          font-size: 12.5px; font-weight: 600; color: #64748b;
          cursor: pointer; border-bottom: 2.5px solid transparent;
          transition: all 0.16s; white-space: nowrap;
          display: inline-flex; align-items: center; gap: 6px;
        }
        .cd-tab:hover { color: #1e3a8a; background: #f8fafc; }
        .cd-tab.active {
          color: #1e3a8a; font-weight: 700;
          border-bottom: 2.5px solid #2563eb;
          background: #eff6ff;
        }
        .cd-input:focus { border-color: #2563eb !important; box-shadow: 0 0 0 3px rgba(37,99,235,0.12); }
        .cd-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 11px;
          padding: 13px 16px;
          margin-bottom: 12px;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.03);
        }
        .cd-btn-primary {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 7px 15px; border-radius: 8px;
          background: linear-gradient(135deg, #1d4ed8 0%, #1e3a8a 100%);
          color: #fff; border: none;
          font-weight: 600; font-size: 12.5px; cursor: pointer;
          box-shadow: 0 2px 8px rgba(30, 58, 138, 0.2);
          transition: transform 0.15s;
        }
        .cd-btn-primary:hover { transform: translateY(-1px); }
        .cd-btn-secondary {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 7px 14px; border-radius: 8px;
          background: #fff; color: #334155;
          border: 1.5px solid #e2e8f0;
          font-weight: 600; font-size: 12.5px; cursor: pointer;
          transition: background 0.15s, border-color 0.15s;
        }
        .cd-btn-secondary:hover { background: #f8fafc; border-color: #cbd5e1; }
        .cd-btn-danger {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 7px 14px; border-radius: 8px;
          background: #fef2f2; color: #dc2626;
          border: 1.5px solid #fecaca;
          font-weight: 600; font-size: 12.5px; cursor: pointer;
          transition: all 0.15s;
        }
        .cd-btn-danger:hover { background: #dc2626; color: #fff; border-color: #dc2626; }
      `}</style>

      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #1d4ed8 100%)',
          borderRadius: '12px 12px 0 0',
          padding: '12px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {clinicData?.hospitalLogo ? (
            <img
              src={
                clinicData.hospitalLogo.startsWith('data:')
                  ? clinicData.hospitalLogo
                  : `data:image/jpeg;base64,${clinicData.hospitalLogo}`
              }
              alt={clinicData.name || 'Clinic'}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '9px',
                objectFit: 'cover',
                border: '1.5px solid rgba(255,255,255,0.3)',
                background: '#fff',
              }}
            />
          ) : (
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '9px',
                background: 'rgba(255,255,255,0.16)',
                border: '1px solid rgba(255,255,255,0.22)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Building2 size={18} color="#fff" />
            </div>
          )}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h5 style={{ margin: 0, color: '#fff', fontWeight: '800', fontSize: '16px' }}>
                {clinicData?.name || 'Clinic Details'}
              </h5>
              {clinicData?.subscription && (
                <span
                  style={{
                    fontSize: '10.5px',
                    fontWeight: '700',
                    color: '#bfdbfe',
                    background: 'rgba(255,255,255,0.14)',
                    border: '1px solid rgba(255,255,255,0.22)',
                    padding: '1px 8px',
                    borderRadius: '999px',
                  }}
                >
                  {clinicData.subscription}
                </span>
              )}
              {clinicData?.status && (
                <span
                  style={{
                    fontSize: '10.5px',
                    fontWeight: '700',
                    color: clinicData.status === 'VERIFIED' ? '#bbf7d0' : '#fde68a',
                    background:
                      clinicData.status === 'VERIFIED'
                        ? 'rgba(16,185,129,0.22)'
                        : 'rgba(245,158,11,0.22)',
                    border:
                      clinicData.status === 'VERIFIED'
                        ? '1px solid rgba(52,211,153,0.45)'
                        : '1px solid rgba(251,191,36,0.45)',
                    padding: '1px 8px',
                    borderRadius: '999px',
                  }}
                >
                  {clinicData.status}
                </span>
              )}
            </div>
            {(clinicData?.city || clinicData?.branch || clinicData?.clinicOwner) && (
              <div style={{ fontSize: '11.5px', color: '#cbd5e1', marginTop: '2px' }}>
                {[clinicData?.city, clinicData?.branch, clinicData?.clinicOwner]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            )}
          </div>
        </div>
        <button
          onClick={() => navigate(-1)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 12px',
            borderRadius: '8px',
            background: 'rgba(255,255,255,0.14)',
            color: '#fff',
            border: '1px solid rgba(255,255,255,0.25)',
            fontWeight: '600',
            fontSize: '12.5px',
            cursor: 'pointer',
          }}
        >
          <ArrowLeft size={13} /> Back
        </button>
      </div>

      <div
        style={{
          background: '#fff',
          borderLeft: '1px solid #e2e8f0',
          borderRight: '1px solid #e2e8f0',
          display: 'flex',
          gap: '2px',
          overflowX: 'auto',
          borderBottom: '1px solid #e2e8f0',
          padding: '0 12px',
        }}
      >
        {[
          { label: 'Basic Details', icon: Building2 },
          { label: 'Additional Details', icon: FileText },
          { label: 'Branch Details', icon: GitBranch },
          { label: 'Permissions', icon: ShieldCheck },
        ].map(({ label, icon: TabIcon }, idx) => (
          <button
            key={idx}
            className={`cd-tab ${activeTab === idx ? 'active' : ''}`}
            onClick={() => handleTabChange(idx)}
          >
            <TabIcon size={13} />
            {label}
          </button>
        ))}
      </div>

      <div
        style={{
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderTop: 'none',
          borderRadius: '0 0 12px 12px',
          padding: '14px 16px 18px',
        }}
      >
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
            <CSpinner color="primary" />
          </div>
        ) : (
          <>
            {activeTab === 0 && (
              <div>
                <div className="cd-card">
                  <SectionBar text="Basic Information" accent="#2563eb" />
                  <CRow className="g-3 mb-2">
                  <CCol md={6}>
                    <Field label="Clinic Name" required error={formErrors.name}>
                      <input
                        className="cd-input"
                        style={inp(!!formErrors.name, !isEditing)}
                        value={editableClinicData.name || ''}
                        disabled={!isEditing}
                        placeholder="Clinic name"
                        onChange={(e) => {
                          const v = e.target.value
                          set('name', v)
                          if (!v.trim()) setErr('name', 'Required')
                          else if (v.trim().length < 3) setErr('name', 'At least 3 characters')
                          else clearErr('name')
                        }}
                      />
                    </Field>
                  </CCol>
                  <CCol md={6}>
                    <Field label="Clinic Owner" error={formErrors.clinicOwner}>
                      <input
                        className="cd-input"
                        style={inp(!!formErrors.clinicOwner, !isEditing)}
                        value={editableClinicData.clinicOwner || ''}
                        disabled={!isEditing}
                        placeholder="Clinic owner name"
                        onChange={(e) => set('clinicOwner', e.target.value)}
                      />
                    </Field>
                  </CCol>
                  <CCol md={6}>
                    <Field label="Contact Number" required error={formErrors.contactNumber}>
                      <input
                        className="cd-input"
                        style={inp(!!formErrors.contactNumber, !isEditing)}
                        value={editableClinicData.contactNumber || ''}
                        disabled={!isEditing}
                        maxLength={10}
                        placeholder="10-digit number"
                        onChange={(e) => {
                          const v = e.target.value
                          set('contactNumber', v)
                          if (v === '') {
                            setErr('contactNumber', 'Required')
                          } else if (!/^\d*$/.test(v)) {
                            setErr('contactNumber', 'Only digits allowed')
                          } else if (v.length > 0 && v.length < 10) {
                            setErr('contactNumber', 'Must be 10 digits')
                          } else if (v.length === 10 && !/^[6-9]\d{9}$/.test(v)) {
                            setErr('contactNumber', 'Must start with 6-9')
                          } else {
                            clearErr('contactNumber')
                          }
                        }}
                      />
                    </Field>
                  </CCol>
                  <CCol md={6}>
                    <Field label="City / Location" required error={formErrors.city}>
                      <input
                        className="cd-input"
                        style={inp(!!formErrors.city, !isEditing)}
                        value={editableClinicData.city || ''}
                        disabled={!isEditing}
                        placeholder="City"
                        onChange={(e) => {
                          const v = e.target.value
                          set('city', v)
                          if (v === '') setErr('city', 'Required')
                          else clearErr('city')
                        }}
                      />
                    </Field>
                  </CCol>
                  <CCol md={6}>
                    <label style={lbl}>Hospital Logo</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      {editableClinicData.hospitalLogo && (
                        <img
                          src={
                            editableClinicData.hospitalLogo.startsWith('data:')
                              ? editableClinicData.hospitalLogo
                              : `data:image/jpeg;base64,${editableClinicData.hospitalLogo}`
                          }
                          alt="Logo"
                          style={{
                            width: '64px',
                            height: '64px',
                            borderRadius: '8px',
                            objectFit: 'cover',
                            border: '1.5px solid #e5e7eb',
                          }}
                        />
                      )}
                      {isEditing && (
                        <input
                          type="file"
                          accept="image/*"
                          style={inp(false, false)}
                          onChange={(e) => {
                            const file = e.target.files[0]
                            if (!file) return
                            const r = new FileReader()
                            r.onloadend = () => set('hospitalLogo', r.result.split(',')[1])
                            r.readAsDataURL(file)
                          }}
                        />
                      )}
                    </div>
                  </CCol>
                  <CCol md={12}>
                    <div style={{ marginTop: '6px' }}>
                      <label style={lbl}>Specializations</label>
                      <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '10px' }}>
                        {isEditing
                          ? 'Select or update specializations for this clinic (automatically syncs permissions).'
                          : 'Specializations currently assigned to this clinic.'}
                      </div>
                      {specializationCatalog.length === 0 ? (
                        <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                          No specializations available.
                        </div>
                      ) : (
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
                            gap: '10px',
                          }}
                        >
                          {specializationCatalog.map((spec) => {
                            const selected = isClinicSpecSelected(
                              editableClinicData.specialization,
                              spec,
                            )
                            return (
                              <label
                                key={spec.specializationId}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '10px',
                                  padding: '10px 12px',
                                  borderRadius: '10px',
                                  border: `1.5px solid ${selected ? '#2563eb' : '#e2e8f0'}`,
                                  backgroundColor: selected
                                    ? '#eff6ff'
                                    : isEditing
                                      ? '#ffffff'
                                      : '#f8fafc',
                                  cursor: isEditing ? 'pointer' : 'not-allowed',
                                  fontSize: '13px',
                                  fontWeight: selected ? '600' : '500',
                                  color: selected ? '#1e3a8a' : '#475569',
                                  opacity: !isEditing && !selected ? 0.65 : 1,
                                  margin: 0,
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={selected}
                                  disabled={!isEditing}
                                  onChange={() => toggleClinicSpecialization(spec)}
                                  style={{
                                    accentColor: '#2563eb',
                                    width: '16px',
                                    height: '16px',
                                    flexShrink: 0,
                                    cursor: isEditing ? 'pointer' : 'not-allowed',
                                  }}
                                />
                                <span>{spec.specializationName}</span>
                              </label>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  </CCol>
                </CRow>
                </div>

                <div
                  style={{
                    display: 'flex',
                    gap: '10px',
                    flexWrap: 'wrap',
                    background: '#fff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    padding: '14px 18px',
                  }}
                >
                  {isEditing ? (
                    <>
                      <button className="cd-btn-primary" onClick={handleSaveBasic}>
                        <Save size={14} /> Save Changes
                      </button>
                      <button
                        className="cd-btn-secondary"
                        onClick={() => {
                          setIsEditing(false)
                          setEditableClinicData(clinicData)
                          setFormErrors({})
                        }}
                      >
                        <X size={14} /> Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button className="cd-btn-primary" onClick={() => setIsEditing(true)}>
                        <Edit2 size={14} /> Edit Basic Details
                      </button>
                      <button className="cd-btn-danger" onClick={() => setShowDeleteModal(true)}>
                        <Trash2 size={14} /> Delete Clinic
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {activeTab === 1 && (
              <div>
                <div className="cd-card">
                  <SectionBar text="Clinic Settings & Configuration" accent="#4f46e5" />
                  <CRow className="g-3 mb-2">
                  <CCol md={6}>
                    <Field label="Email" required error={formErrors.emailAddress}>
                      <input
                        className="cd-input"
                        style={inp(!!formErrors.emailAddress, !isEditingAdditional)}
                        type="email"
                        value={editableClinicData.emailAddress || ''}
                        disabled={!isEditingAdditional}
                        placeholder="clinic@email.com"
                        onChange={(e) => {
                          const v = e.target.value
                          set('emailAddress', v)
                          if (!v.includes('@')) setErr('emailAddress', 'Must contain "@"')
                          else clearErr('emailAddress')
                        }}
                      />
                    </Field>
                  </CCol>
                  <CCol md={6}>
                    <Field label="City" error={formErrors.city}>
                      <input
                        className="cd-input"
                        style={inp(false, !isEditingAdditional)}
                        value={editableClinicData.city || ''}
                        disabled={!isEditingAdditional}
                        onChange={(e) => {
                          const v = e.target.value
                          set('city', v)
                          if (v === '') setErr('city', 'Required')
                          else clearErr('city')
                        }}
                      />
                    </Field>
                  </CCol>
                  {(isEditingAdditional || hasDocValue(editableClinicData.website)) && (
                    <CCol md={6}>
                      <Field label="Website" error={formErrors.website}>
                        <input
                          className="cd-input"
                          style={inp(!!formErrors.website, !isEditingAdditional)}
                          value={editableClinicData.website || ''}
                          disabled={!isEditingAdditional}
                          placeholder="https://..."
                          onChange={(e) => {
                            const v = e.target.value
                            set('website', v)
                            if (v.trim() && !/^https?:\/\/[^\s]+$/.test(v.trim()))
                              setErr('website', 'Enter a valid URL')
                            else clearErr('website')
                          }}
                        />
                      </Field>
                    </CCol>
                  )}
                  {(isEditingAdditional || hasDocValue(editableClinicData.issuingAuthority)) && (
                    <CCol md={6}>
                      <Field label="Issuing Authority" error={formErrors.issuingAuthority}>
                        <input
                          className="cd-input"
                          style={inp(!!formErrors.issuingAuthority, !isEditingAdditional)}
                          value={editableClinicData.issuingAuthority || ''}
                          disabled={!isEditingAdditional}
                          placeholder="Issuing authority"
                          onChange={(e) => {
                            const v = e.target.value
                            set('issuingAuthority', v)
                            if (v.trim() && !/^[A-Za-z\s]*$/.test(v))
                              setErr('issuingAuthority', 'Only alphabets and spaces')
                            else clearErr('issuingAuthority')
                          }}
                        />
                      </Field>
                    </CCol>
                  )}
                  <CCol md={6}>
                    <Field label="Opening Time" required error={formErrors.openingTime}>
                      <select
                        className="cd-input"
                        style={inp(!!formErrors.openingTime, !isEditingAdditional)}
                        value={editableClinicData.openingTime || ''}
                        disabled={!isEditingAdditional}
                        onChange={(e) => {
                          set('openingTime', e.target.value)
                          clearErr('openingTime')
                        }}
                      >
                        <option value="">Select opening time</option>
                        {timings.map((s, i) => (
                          <option key={i} value={s.openingTime}>
                            {s.openingTime}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </CCol>
                  <CCol md={6}>
                    <Field label="Closing Time" required error={formErrors.closingTime}>
                      <select
                        className="cd-input"
                        style={inp(!!formErrors.closingTime, !isEditingAdditional)}
                        value={editableClinicData.closingTime || ''}
                        disabled={!isEditingAdditional}
                        onChange={(e) => {
                          set('closingTime', e.target.value)
                          clearErr('closingTime')
                        }}
                      >
                        <option value="">Select closing time</option>
                        {timings.map((s, i) => (
                          <option key={i} value={s.closingTime}>
                            {s.closingTime}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </CCol>
                  <CCol md={6}>
                    <Field
                      label="Consultation Expiration (days)"
                      required
                      error={formErrors.consultationExpiration}
                    >
                      <input
                        className="cd-input"
                        style={inp(!!formErrors.consultationExpiration, !isEditingAdditional)}
                        value={editableClinicData.consultationExpiration || ''}
                        disabled={!isEditingAdditional}
                        placeholder="Number of days"
                        onChange={(e) => {
                          set('consultationExpiration', e.target.value)
                          clearErr('consultationExpiration')
                        }}
                      />
                    </Field>
                  </CCol>
                  <CCol md={6}>
                    <Field
                      label="Free Follow-Ups (count)"
                      required
                      error={formErrors.freeFollowUps}
                    >
                      <input
                        className="cd-input"
                        type="number"
                        min={0}
                        style={inp(!!formErrors.freeFollowUps, !isEditingAdditional)}
                        value={editableClinicData.freeFollowUps || ''}
                        disabled={!isEditingAdditional}
                        placeholder="e.g. 2"
                        onChange={(e) => {
                          const v = e.target.value
                          set('freeFollowUps', v)
                          if (!/^\d+$/.test(v)) setErr('freeFollowUps', 'Only positive numbers')
                          else clearErr('freeFollowUps')
                        }}
                      />
                    </Field>
                  </CCol>
                  {(isEditingAdditional ||
                    hasDocValue(editableClinicData.needToGenerateSSlotsByDefault)) && (
                    <CCol md={6}>
                      <Field label="Default Slots [Auto Generate]">
                        <select
                          className="cd-input"
                          style={inp(false, !isEditingAdditional)}
                          value={String(toBool(editableClinicData.needToGenerateSSlotsByDefault))}
                          disabled={!isEditingAdditional}
                          onChange={(e) =>
                            set('needToGenerateSSlotsByDefault', e.target.value === 'true')
                          }
                        >
                          <option value="true">Yes</option>
                          <option value="false">No</option>
                        </select>
                      </Field>
                    </CCol>
                  )}
                  {(isEditingAdditional || hasDocValue(editableClinicData.subscription)) && (
                    <CCol md={6}>
                      <Field label="Subscription" error={formErrors.subscription}>
                        <select
                          className="cd-input"
                          style={inp(!!formErrors.subscription, !isEditingAdditional)}
                          value={editableClinicData.subscription || ''}
                          disabled={!isEditingAdditional}
                          onChange={(e) => {
                            const sub = e.target.value
                            setEditableClinicData((p) => {
                              let nextBranchLimit = p.branchLimit
                              if (sub === 'Basic') {
                                nextBranchLimit = 2
                              } else if (sub === 'Enterprise') {
                                nextBranchLimit = -1
                              } else if (sub === '') {
                                nextBranchLimit = ''
                              } else if (
                                p.branchLimit === -1 ||
                                p.branchLimit === '' ||
                                p.branchLimit === undefined ||
                                p.branchLimit === null ||
                                p.subscription === 'Basic'
                              ) {
                                nextBranchLimit = ''
                              }
                              return {
                                ...p,
                                subscription: sub,
                                branchLimit: nextBranchLimit,
                              }
                            })
                            clearErr('subscription')
                            clearErr('branchLimit')
                          }}
                        >
                          <option value="">Select subscription</option>
                          {['Basic', 'Enterprise', 'Pro', 'Elite'].map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </CCol>
                  )}
                  {(isEditingAdditional ||
                    editableClinicData.subscription === 'Enterprise' ||
                    hasDocValue(editableClinicData.branchLimit)) && (
                      <CCol md={6}>
                        <Field label="Branch Limit" error={formErrors.branchLimit}>
                          <input
                            className="cd-input"
                            type="number"
                            step="1"
                            min={
                              editableClinicData.subscription === 'Enterprise'
                                ? -1
                                : editableClinicData.subscription === 'Basic'
                                  ? 2
                                  : 1
                            }
                            style={inp(
                              !!formErrors.branchLimit,
                              !isEditingAdditional || editableClinicData.subscription === 'Enterprise',
                            )}
                            value={
                              editableClinicData.subscription === 'Enterprise'
                                ? -1
                                : editableClinicData.branchLimit ?? ''
                            }
                            disabled={
                              !isEditingAdditional || editableClinicData.subscription === 'Enterprise'
                            }
                            placeholder={
                              editableClinicData.subscription === 'Enterprise' ? '-1' : 'e.g. 2'
                            }
                            onChange={(e) => {
                              if (editableClinicData.subscription === 'Enterprise') return
                              const raw = e.target.value
                              if (raw === '') {
                                set('branchLimit', '')
                                clearErr('branchLimit')
                                return
                              }
                              const cleaned = raw.replace(/[^0-9]/g, '')
                              const parsed = cleaned === '' ? '' : parseInt(cleaned, 10)
                              set('branchLimit', parsed)
                              if (
                                parsed !== '' &&
                                editableClinicData.subscription === 'Basic' &&
                                parsed < 2
                              ) {
                                setErr('branchLimit', 'Basic plan branch limit must be at least 2')
                              } else {
                                clearErr('branchLimit')
                              }
                            }}
                          />
                          {editableClinicData.subscription === 'Enterprise' && (
                            <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '4px' }}>
                              Fixed at -1 (Unlimited branches) for Enterprise plan.
                            </div>
                          )}
                        </Field>
                      </CCol>
                    )}
                  {(isEditingAdditional || hasDocValue(editableClinicData.subscriptionDates)) && (
                    <CCol md={6}>
                      <Field label="Subscription Period" error={formErrors.subscriptionDates}>
                        <select
                          className="cd-input"
                          style={inp(!!formErrors.subscriptionDates, !isEditingAdditional)}
                          value={editableClinicData.subscriptionDates || ''}
                          disabled={!isEditingAdditional}
                          onChange={(e) => {
                            const subscriptionType = e.target.value

                            const { startDate, endDate } =
                              calculateSubscriptionDates(subscriptionType)

                            setEditableClinicData((p) => ({
                              ...p,
                              subscriptionDates: subscriptionType,
                              subscriptionStartDate: startDate,
                              subscriptionEndDate: endDate,
                            }))

                            clearErr('subscriptionDates')
                          }}
                        >
                          <option value="">Select Subscription Period</option>
                          <option value="Monthly">Monthly</option>
                          <option value="Quarterly">Quarterly</option>
                          <option value="Half Yearly">Half Yearly</option>
                          <option value="Yearly">Yearly</option>
                          <option value="First Year">First Year</option>
                          <option value="Second Year">Second Year</option>
                          <option value="Third Year">Third Year</option>
                          <option value="Fourth Year">Fourth Year</option>
                          <option value="Fifth Year">Fifth Year</option>
                        </select>

                        {editableClinicData.subscriptionStartDate &&
                          editableClinicData.subscriptionEndDate && (
                            <div
                              style={{
                                marginTop: '8px',
                                padding: '8px 10px',
                                borderRadius: '8px',
                                backgroundColor: '#f0f4ff',
                                border: '1px solid #e5e7eb',
                                fontSize: '12px',
                                color: '#1a3a6b',
                                fontWeight: '600',
                              }}
                            >
                              📅 Start Date: {editableClinicData.subscriptionStartDate}
                              <br />
                              📅 End Date: {editableClinicData.subscriptionEndDate}
                            </div>
                          )}
                      </Field>
                    </CCol>
                  )}
                  {(isEditingAdditional || hasDocValue(editableClinicData.licenseNumber)) && (
                    <CCol md={6}>
                      <Field label="License Number">
                        <input
                          className="cd-input"
                          style={inp(false, !isEditingAdditional)}
                          value={editableClinicData.licenseNumber || ''}
                          disabled={!isEditingAdditional}
                          placeholder="License number"
                          onChange={(e) => set('licenseNumber', e.target.value)}
                        />
                      </Field>
                    </CCol>
                  )}
                  {(isEditingAdditional || hasDocValue(editableClinicData.gstNumber)) && (
                    <CCol md={6}>
                      <Field label="GST Number">
                        <input
                          className="cd-input"
                          style={inp(false, !isEditingAdditional)}
                          value={editableClinicData.gstNumber || ''}
                          disabled={!isEditingAdditional}
                          placeholder="e.g. 29ABCDE1234F1Z5"
                          onChange={(e) => set('gstNumber', e.target.value)}
                        />
                      </Field>
                    </CCol>
                  )}
                  <CCol md={6}>
                    <Field label="Latitude" required error={formErrors.latitude}>
                      <input
                        className="cd-input"
                        type="number"
                        step="any"
                        style={inp(!!formErrors.latitude, !isEditingAdditional)}
                        value={editableClinicData.latitude ?? ''}
                        disabled={!isEditingAdditional}
                        onChange={(e) => {
                          const v = e.target.value
                          const n = parseFloat(v)
                          set('latitude', v === '' ? null : n)
                          if (!v) setErr('latitude', 'Required')
                          else if (n < -90 || n > 90) setErr('latitude', 'Must be -90 to 90')
                          else clearErr('latitude')
                        }}
                      />
                    </Field>
                  </CCol>
                  <CCol md={6}>
                    <Field label="Longitude" required error={formErrors.longitude}>
                      <input
                        className="cd-input"
                        type="number"
                        step="any"
                        style={inp(!!formErrors.longitude, !isEditingAdditional)}
                        value={editableClinicData.longitude ?? ''}
                        disabled={!isEditingAdditional}
                        onChange={(e) => {
                          const v = e.target.value
                          const n = parseFloat(v)
                          set('longitude', v === '' ? null : n)
                          if (!v) setErr('longitude', 'Required')
                          else if (n < -180 || n > 180) setErr('longitude', 'Must be -180 to 180')
                          else clearErr('longitude')
                        }}
                      />
                    </Field>
                  </CCol>
                  {(isEditingAdditional || hasDocValue(editableClinicData.walkthrough)) && (
                    <CCol md={6}>
                      <Field label="Walkthrough URL" error={formErrors.walkthrough}>
                        <input
                          className="cd-input"
                          style={inp(!!formErrors.walkthrough, !isEditingAdditional)}
                          value={editableClinicData.walkthrough ?? ''}
                          disabled={!isEditingAdditional}
                          placeholder="https://..."
                          onChange={(e) => {
                            const v = e.target.value
                            set('walkthrough', v)
                            if (v.trim() && !/^https?:\/\/[^\s]+$/.test(v.trim()))
                              setErr('walkthrough', 'Must start with http(s)://')
                            else clearErr('walkthrough')
                          }}
                        />
                        {!isEditingAdditional &&
                          editableClinicData.walkthrough &&
                          !formErrors.walkthrough && (
                            <a
                              href={editableClinicData.walkthrough}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                fontSize: '12px',
                                color: '#1a3a6b',
                                marginTop: '4px',
                                display: 'block',
                              }}
                            >
                              Open Walkthrough ↗
                            </a>
                          )}
                      </Field>
                    </CCol>
                  )}
                  {(isEditingAdditional || hasDocValue(editableClinicData.location)) && (
                    <CCol md={6}>
                      <Field label="Clinic Location URL" error={formErrors.location}>
                        <input
                          className="cd-input"
                          style={inp(!!formErrors.location, !isEditingAdditional)}
                          value={editableClinicData.location ?? ''}
                          disabled={!isEditingAdditional}
                          placeholder="https://maps.google.com/..."
                          onChange={(e) => {
                            const v = e.target.value
                            set('location', v)
                            if (v.trim() && !/^https?:\/\/[^\s]+$/.test(v.trim()))
                              setErr('location', 'Must start with http(s)://')
                            else clearErr('location')
                          }}
                        />
                        {!isEditingAdditional &&
                          editableClinicData.location &&
                          !formErrors.location && (
                            <a
                              href={editableClinicData.location}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                fontSize: '12px',
                                color: '#1a3a6b',
                                marginTop: '4px',
                                display: 'block',
                              }}
                            >
                              Open Location ↗
                            </a>
                          )}
                      </Field>
                    </CCol>
                  )}
                  {(isEditingAdditional || hasDocValue(editableClinicData.reviewLink)) && (
                    <CCol md={6}>
                      <Field label="Review Link" error={formErrors.reviewLink}>
                        <input
                          className="cd-input"
                          style={inp(!!formErrors.reviewLink, !isEditingAdditional)}
                          value={editableClinicData.reviewLink ?? ''}
                          disabled={!isEditingAdditional}
                          placeholder="https://g.page/r/..."
                          onChange={(e) => {
                            const v = e.target.value
                            set('reviewLink', v)
                            if (v.trim() && !/^https?:\/\/[^\s]+$/.test(v.trim()))
                              setErr('reviewLink', 'Must start with http(s)://')
                            else clearErr('reviewLink')
                          }}
                        />
                        {!isEditingAdditional &&
                          editableClinicData.reviewLink &&
                          !formErrors.reviewLink && (
                            <a
                              href={editableClinicData.reviewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                fontSize: '12px',
                                color: '#1a3a6b',
                                marginTop: '4px',
                                display: 'block',
                              }}
                            >
                              Open Review Link ↗
                            </a>
                          )}
                      </Field>
                    </CCol>
                  )}
                  {(isEditingAdditional || hasDocValue(editableClinicData.youtubeUrl)) && (
                    <CCol md={6}>
                      <Field label="YouTube URL" error={formErrors.youtubeUrl}>
                        <input
                          className="cd-input"
                          style={inp(!!formErrors.youtubeUrl, !isEditingAdditional)}
                          value={editableClinicData.youtubeUrl ?? ''}
                          disabled={!isEditingAdditional}
                          placeholder="https://youtube.com/@clinic"
                          onChange={(e) => {
                            const v = e.target.value
                            set('youtubeUrl', v)
                            if (v.trim() && !/^https?:\/\/[^\s]+$/.test(v.trim()))
                              setErr('youtubeUrl', 'Must start with http(s)://')
                            else clearErr('youtubeUrl')
                          }}
                        />
                        {!isEditingAdditional &&
                          editableClinicData.youtubeUrl &&
                          !formErrors.youtubeUrl && (
                            <a
                              href={editableClinicData.youtubeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                fontSize: '12px',
                                color: '#1a3a6b',
                                marginTop: '4px',
                                display: 'block',
                              }}
                            >
                              Open YouTube ↗
                            </a>
                          )}
                      </Field>
                    </CCol>
                  )}
                  {(isEditingAdditional || hasDocValue(editableClinicData.loyaltyPoints)) && (
                    <CCol md={6}>
                      <Field label="💎 Loyalty Points (% per ₹100 Spent)">
                        <input
                          className="cd-input"
                          type="number"
                          min={0}
                          style={inp(false, !isEditingAdditional)}
                          value={editableClinicData.loyaltyPoints ?? ''}
                          disabled={!isEditingAdditional}
                          placeholder="e.g. 2.5% per ₹100 spent"
                          onChange={(e) => set('loyaltyPoints', e.target.value)}
                        />
                      </Field>
                    </CCol>
                  )}
                  {hasDocValue(editableClinicData.nabhScore) && (
                    <CCol md={6}>
                      <Field label="NABH Score">
                        <input
                          className="cd-input"
                          type="number"
                          style={inp(false, true)}
                          value={editableClinicData.nabhScore ?? ''}
                          disabled
                        />
                      </Field>
                    </CCol>
                  )}
                  <CCol md={6}>
                    <Field label="Branch" required error={formErrors.branch}>
                      <input
                        className="cd-input"
                        style={inp(!!formErrors.branch, !isEditingAdditional)}
                        value={editableClinicData.branch ?? ''}
                        disabled={!isEditingAdditional}
                        onChange={(e) => {
                          const v = e.target.value
                          set('branch', v)
                          if (!v.trim()) setErr('branch', 'Required')
                          else clearErr('branch')
                        }}
                      />
                    </Field>
                  </CCol>
                  <CCol md={6}>
                    <Field label="Address" required error={formErrors.address}>
                      <input
                        className="cd-input"
                        style={inp(!!formErrors.address, !isEditingAdditional)}
                        value={editableClinicData.address ?? ''}
                        disabled={!isEditingAdditional}
                        onChange={(e) => {
                          const v = e.target.value
                          set('address', v)
                          if (!v.trim()) setErr('address', 'Required')
                          else clearErr('address')
                        }}
                      />
                    </Field>
                  </CCol>
                </CRow>
                </div>

                {(() => {
                  const DOC_FIELDS = [
                    ['Letter at Logo', 'hospitalDocuments'],
                    ['Hospital Contract Documents', 'contractorDocuments'],
                    ['Offer at LOGO', 'businessRegistrationCertificate'],
                    ['Biomedical Waste Management Auth', 'biomedicalWasteManagementAuth'],
                    ['Trade License', 'tradeLicense'],
                    ['Fire Safety Certificate', 'fireSafetyCertificate'],
                    ['Professional Indemnity Insurance', 'professionalIndemnityInsurance'],
                    ['Drug License Certificate', 'drugLicenseCertificate'],
                    ['Drug License Form Type', 'drugLicenseFormType'],
                    ['Pharmacist Certificate', 'pharmacistCertificate'],
                    ['Clinical Establishment Certificate', 'clinicalEstablishmentCertificate'],
                  ]

                  const visibleDocFields = isEditingAdditional
                    ? DOC_FIELDS
                    : DOC_FIELDS.filter(([, key]) => hasDocValue(editableClinicData[key]))

                  const showOthers = isEditingAdditional || hasDocValue(editableClinicData.others)
                  const hasAnyDoc = visibleDocFields.length > 0 || showOthers

                  if (!hasAnyDoc) return null

                  return (
                    <div className="cd-card">
                      <SectionBar text="Compliance & Documents" accent="#059669" />
                      <CRow className="g-3">
                        {visibleDocFields.map(([label, key]) => (
                          <CCol md={6} key={key}>
                            <label style={lbl}>{label}</label>
                            <DocumentField
                              label={label}
                              base64Data={editableClinicData[key]}
                              clinicName={editableClinicData.name || 'Clinic'}
                              isEditing={isEditingAdditional}
                              openPdfPreview={openPdfPreview}
                              onFileChange={(val) => set(key, val)}
                            />
                          </CCol>
                        ))}
                        {showOthers && (
                          <CCol md={6}>
                            <label style={lbl}>Other Documents</label>
                            <DocumentField
                              label="OtherDocuments"
                              base64Data={editableClinicData.others}
                              clinicName={editableClinicData.name || 'Clinic'}
                              isEditing={isEditingAdditional}
                              uploadType="multiple"
                              openPdfPreview={openPdfPreview}
                              onFileChange={(files) => set('others', files)}
                            />
                          </CCol>
                        )}
                      </CRow>
                    </div>
                  )
                })()}

                <div
                  style={{
                    display: 'flex',
                    gap: '10px',
                    flexWrap: 'wrap',
                    background: '#fff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    padding: '14px 18px',
                  }}
                >
                  {isEditingAdditional ? (
                    <>
                      <button className="cd-btn-primary" onClick={handleSaveAdditional}>
                        <Save size={14} /> Save Additional Details
                      </button>
                      <button
                        className="cd-btn-secondary"
                        onClick={() => {
                          setIsEditingAdditional(false)
                          setEditableClinicData(clinicData)
                          setFormErrors({})
                        }}
                      >
                        <X size={14} /> Cancel
                      </button>
                    </>
                  ) : (
                    <button className="cd-btn-primary" onClick={() => setIsEditingAdditional(true)}>
                      <Edit2 size={14} /> Edit Additional Details
                    </button>
                  )}
                </div>
              </div>
            )}

            {activeTab === 2 && (
              <AddBranchForm
                clinicId={hospitalId}
                branchLimit={clinicData?.branchLimit}
                subscription={clinicData?.subscription}
                isbranchReachedLimit={clinicData?.isbranchReachedLimit}
              />
            )}

            {activeTab === 3 && (
              <ClinicPermissionsTab
                clinicData={clinicData}
                // Live, unsaved subscription selection from the Additional Details tab.
                // Lets the Permissions tab preview the new plan's feature template
                // immediately, without waiting for Save.
                selectedPlan={editableClinicData?.subscription ?? clinicData?.subscription}
                fetchClinicDetails={fetchClinicDetails}
              />
            )}
          </>
        )}
      </div>

      <CModal visible={showDeleteModal} onClose={() => setShowDeleteModal(false)} backdrop="static">
        <CModalHeader
          style={{
            background: 'linear-gradient(135deg, #7f1d1d 0%, #dc2626 100%)',
            borderBottom: 'none',
            padding: '15px 20px',
          }}
        >
          <strong style={{ color: '#fff', fontSize: '15px' }}>Delete Clinic</strong>
        </CModalHeader>
        <CModalBody style={{ padding: '20px 24px', fontSize: '14px', color: '#374151' }}>
          Are you sure you want to delete{' '}
          <strong style={{ color: '#0c447c' }}>{clinicData?.name}</strong>? This action cannot be
          undone.
        </CModalBody>
        <CModalFooter
          style={{
            background: '#fff',
            borderTop: '0.5px solid #d0dce9',
            padding: '12px 20px',
            gap: '8px',
          }}
        >
          <button className="cd-btn-secondary" onClick={() => setShowDeleteModal(false)}>
            Cancel
          </button>
          <button
            style={{
              padding: '8px 18px',
              borderRadius: '8px',
              border: 'none',
              background: '#dc2626',
              color: '#fff',
              fontWeight: '600',
              fontSize: '13px',
              cursor: 'pointer',
            }}
            onClick={handleDeleteClinic}
          >
            Delete
          </button>
        </CModalFooter>
      </CModal>

      <CModal
        visible={showDoctorModal}
        onClose={() => setShowDoctorModal(false)}
        size="lg"
        backdrop="static"
      >
        <CModalHeader style={{ background: '#1a3a6b', borderBottom: 'none', padding: '14px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: 'rgba(255,255,255,0.18)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Stethoscope size={16} color="#fff" />
            </div>
            <strong style={{ color: '#fff', fontSize: '15px' }}>Doctor Profile</strong>
          </div>
        </CModalHeader>
        <CModalBody style={{ padding: '20px 24px', background: '#f7fafd' }}>
          {selectedDoctor && (
            <div>
              <div
                style={{
                  display: 'flex',
                  gap: '20px',
                  alignItems: 'flex-start',
                  marginBottom: '20px',
                  flexWrap: 'wrap',
                }}
              >
                <img
                  src={selectedDoctor.doctorPicture}
                  alt="Doctor"
                  style={{
                    width: '90px',
                    height: '90px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '3px solid #e6f1fb',
                    flexShrink: 0,
                  }}
                />
                <div>
                  <h5 style={{ margin: '0 0 4px', color: '#0c447c', fontWeight: '700' }}>
                    {selectedDoctor.doctorName}
                  </h5>
                  <p style={{ margin: '0 0 6px', fontSize: '13px', color: '#6b7280' }}>
                    {selectedDoctor.specialization}
                  </p>
                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: '20px',
                      background: '#e6f1fb',
                      color: '#0c447c',
                      fontSize: '12px',
                      fontWeight: '600',
                    }}
                  >
                    {selectedDoctor.experience} yrs experience
                  </span>
                </div>
              </div>

              {[
                {
                  title: 'Personal Information',
                  fields: [
                    { label: 'Contact', value: selectedDoctor.doctorMobileNumber },
                    { label: 'Qualification', value: selectedDoctor.qualification },
                  ],
                },
                {
                  title: 'Availability',
                  fields: [
                    { label: 'Available Days', value: selectedDoctor.availableDays },
                    { label: 'Available Times', value: selectedDoctor.availableTimes },
                  ],
                },
                {
                  title: 'Expertise',
                  fields: [
                    { label: 'Languages', value: selectedDoctor.languages?.join(', ') || '—' },
                    { label: 'Focus Areas', value: selectedDoctor.focusAreas?.join(', ') || '—' },
                    { label: 'Highlights', value: selectedDoctor.highlights?.join(', ') || '—' },
                  ],
                },
                {
                  title: 'Consultation Fees',
                  fields: [
                    {
                      label: 'In-Clinic Fee',
                      value: `₹${selectedDoctor.doctorFees?.inClinicFee || 0}`,
                    },
                    {
                      label: 'Video Fee',
                      value: `₹${selectedDoctor.doctorFees?.vedioConsultationFee || 0}`,
                    },
                  ],
                },
              ].map(({ title, fields }) => (
                <div key={title} style={{ marginBottom: '16px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      marginBottom: '10px',
                    }}
                  >
                    <span
                      style={{
                        width: '3px',
                        height: '16px',
                        background: '#1a3a6b',
                        borderRadius: '2px',
                      }}
                    />
                    <span style={{ fontSize: '13px', fontWeight: '700', color: '#0c447c' }}>
                      {title}
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                      gap: '10px',
                    }}
                  >
                    {fields.map(({ label, value }) => (
                      <div
                        key={label}
                        style={{
                          background: '#fff',
                          border: '0.5px solid #e2ecf7',
                          borderRadius: '8px',
                          padding: '10px 12px',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '11px',
                            fontWeight: '600',
                            color: '#7a90a8',
                            textTransform: 'uppercase',
                            letterSpacing: '0.4px',
                            marginBottom: '3px',
                          }}
                        >
                          {label}
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: '500', color: '#1e293b' }}>
                          {value || '—'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              <div style={{ marginBottom: '16px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '10px',
                  }}
                >
                  <span
                    style={{
                      width: '3px',
                      height: '16px',
                      background: '#1a3a6b',
                      borderRadius: '2px',
                    }}
                  />
                  <span style={{ fontSize: '13px', fontWeight: '700', color: '#0c447c' }}>
                    Services Offered
                  </span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {selectedDoctor.service?.length > 0 ? (
                    selectedDoctor.service.map((s) => (
                      <span
                        key={s.serviceId}
                        style={{
                          padding: '4px 12px',
                          borderRadius: '20px',
                          fontSize: '12px',
                          fontWeight: '500',
                          background: '#e6f1fb',
                          color: '#0c447c',
                          border: '0.5px solid #b5d4f4',
                        }}
                      >
                        {s.serviceName}
                      </span>
                    ))
                  ) : (
                    <span style={{ color: '#9ca3af', fontSize: '13px' }}>No services listed</span>
                  )}
                </div>
              </div>

              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '10px',
                  }}
                >
                  <span
                    style={{
                      width: '3px',
                      height: '16px',
                      background: '#1a3a6b',
                      borderRadius: '2px',
                    }}
                  />
                  <span style={{ fontSize: '13px', fontWeight: '700', color: '#0c447c' }}>
                    Profile Summary
                  </span>
                </div>
                <div
                  style={{
                    background: '#fff',
                    border: '0.5px solid #e2ecf7',
                    borderRadius: '8px',
                    padding: '12px 14px',
                    fontSize: '13px',
                    color: '#374151',
                    lineHeight: '1.6',
                  }}
                >
                  {selectedDoctor.profileDescription || 'No description available.'}
                </div>
              </div>
            </div>
          )}
        </CModalBody>
        <CModalFooter
          style={{ background: '#fff', borderTop: '0.5px solid #d0dce9', padding: '12px 20px' }}
        >
          <button className="cd-btn-secondary" onClick={() => setShowDoctorModal(false)}>
            Close
          </button>
        </CModalFooter>
      </CModal>
    </div>
  )
}

export default ClinicDetails