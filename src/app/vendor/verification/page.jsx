'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  FileUp,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  ArrowRight,
  FileText,
} from 'lucide-react'
import { useAuth } from '../../_context/AuthContext'
import { vendorFetch } from '../../_lib/vendorApi'
import { vendorPath } from '../../_lib/vendorRouting'
import { VERIFICATION_STATUS_META } from '../../_lib/vendorEntitlements'
import VendorOnboardingProgress from '../_components/VendorOnboardingProgress'

export default function VendorVerificationPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [vendor, setVendor] = useState(null)
  const [verification, setVerification] = useState(null)
  const [documents, setDocuments] = useState([])

  const loadStatus = async () => {
    setError('')
    try {
      const res = await vendorFetch('/api/vendor/verification')
      setVendor(res.vendor)
      setVerification(res.verification)
    } catch (err) {
      if (err.status === 404) {
        router.replace(vendorPath('/business-details'))
        return
      }
      setError(err.message || 'Failed to load verification status.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      router.replace(vendorPath('/login'))
      return
    }
    loadStatus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user])

  const handleFileAdd = (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    const oversized = files.find((f) => f.size > 5 * 1024 * 1024)
    if (oversized) {
      setError(`"${oversized.name}" exceeds 5 MB. Please upload smaller files.`)
      return
    }

    setError('')
    files.forEach((file) => {
      const reader = new FileReader()
      reader.onload = () => {
        setDocuments((prev) => {
          if (prev.length >= 5) return prev
          return [
            ...prev,
            {
              name: file.name,
              type: 'business_proof',
              urlOrData: typeof reader.result === 'string' ? reader.result : '',
            },
          ]
        })
      }
      reader.readAsDataURL(file)
    })
    e.target.value = ''
  }

  const [uploadingReqId, setUploadingReqId] = useState(null)

  const handleRequestedDocUpload = (requestId, file) => {
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      setError(`"${file.name}" exceeds 5 MB. Please upload a smaller file.`)
      return
    }
    setError('')
    setSuccess('')
    setUploadingReqId(requestId)
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const res = await vendorFetch(`/api/vendor/verification/requests/${requestId}/upload`, {
          method: 'POST',
          body: JSON.stringify({
            name: file.name,
            mimeType: file.type,
            size: file.size,
            urlOrData: typeof reader.result === 'string' ? reader.result : '',
          }),
        })
        setVendor(res.vendor)
        setVerification(res.verification)
        setSuccess(res.message || 'Requested document uploaded!')
      } catch (err) {
        setError(err.message || 'Failed to upload requested document.')
      } finally {
        setUploadingReqId(null)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (documents.length === 0) {
      setError('Please upload at least one business verification document.')
      return
    }
    setSubmitting(true)
    try {
      const res = await vendorFetch('/api/vendor/verification/submit', {
        method: 'POST',
        body: JSON.stringify({ documents }),
      })
      setVendor(res.vendor)
      setVerification(res.verification)
      setDocuments([])
      setSuccess(res.message || 'Verification documents submitted!')
    } catch (err) {
      setError(err.message || 'Failed to submit verification documents.')
    } finally {
      setSubmitting(false)
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f5f7]">
        <Loader2 className="h-5 w-5 animate-spin text-zinc-900" />
      </div>
    )
  }

  const status = vendor?.verificationStatus || 'NOT_SUBMITTED'
  const meta = VERIFICATION_STATUS_META[status] || VERIFICATION_STATUS_META.NOT_SUBMITTED
  const canUpload =
    status === 'NOT_SUBMITTED' ||
    status === 'REJECTED' ||
    status === 'RESUBMISSION_REQUIRED'

  return (
    <div className="min-h-screen bg-[#f4f5f7] py-10 px-4 sm:px-6 font-sans">
      <div className="max-w-3xl mx-auto space-y-6">
        <VendorOnboardingProgress currentStep={3} />

        {/* Status Banner */}
        <div className="rounded-3xl bg-white border border-zinc-200 p-6 sm:p-8 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Step 3 • Supplier Verification
              </span>
              <h1 className="text-2xl font-extrabold text-zinc-950 m-0 mt-1">
                Verification Status
              </h1>
            </div>
            <span
              className={`rounded-full border px-3.5 py-1 text-xs font-bold uppercase ${meta.badgeClass}`}
            >
              {meta.label}
            </span>
          </div>

          {verification?.submittedAt && (
            <p className="text-xs text-zinc-500 m-0">
              Submitted on:{' '}
              <strong>
                {new Date(verification.submittedAt).toLocaleString('en-IN')}
              </strong>
            </p>
          )}

          {(status === 'REJECTED' || status === 'RESUBMISSION_REQUIRED') && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 space-y-1">
              <div className="font-bold">Action Required</div>
              <p className="m-0 text-xs sm:text-sm">
                {verification?.rejectionReason ||
                  vendor?.rejectionReason ||
                  'Please review your business details and resubmit clear verification documents.'}
              </p>
              {verification?.requestedDocuments && (
                <p className="m-0 text-xs font-semibold">
                  Requested documents: {verification.requestedDocuments}
                </p>
              )}
            </div>
          )}

          {/* Admin Specific Document Requests */}
          {verification?.documentRequests?.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-600 m-0">
                Admin Document Requests
              </h3>
              <div className="space-y-3">
                {verification.documentRequests.map((reqItem) => {
                  const reqStatus = reqItem.status || 'PENDING_SUBMISSION'
                  const canUpload = ['PENDING_SUBMISSION', 'REJECTED'].includes(reqStatus)
                  const badgeStyle =
                    reqStatus === 'APPROVED'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : reqStatus === 'REJECTED'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : reqStatus === 'SUBMITTED' || reqStatus === 'UNDER_REVIEW'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                  return (
                    <div
                      key={reqItem._id}
                      className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-zinc-900">{reqItem.documentName}</div>
                          <div className="text-[11px] text-zinc-400">
                            Requested on {new Date(reqItem.requestedAt).toLocaleDateString('en-IN')}
                          </div>
                        </div>
                        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badgeStyle}`}>
                          {reqStatus.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-700 m-0">{reqItem.description}</p>
                      {reqItem.reviewNote && (
                        <p className="text-xs font-semibold text-rose-700 m-0">
                          Admin Note: {reqItem.reviewNote}
                        </p>
                      )}
                      {reqItem.uploadedDocument?.name && (
                        <div className="text-[11px] text-zinc-600">
                          Uploaded: <strong>{reqItem.uploadedDocument.name}</strong>
                        </div>
                      )}
                      {canUpload && (
                        <label className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer">
                          <span>
                            {uploadingReqId === reqItem._id
                              ? 'Uploading...'
                              : reqStatus === 'REJECTED'
                                ? 'Resubmit Document'
                                : 'Upload Requested Document'}
                          </span>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            disabled={uploadingReqId === reqItem._id}
                            onChange={(e) => {
                              const f = e.target.files?.[0]
                              if (f) handleRequestedDocUpload(reqItem._id, f)
                              e.target.value = ''
                            }}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {status === 'APPROVED' && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-sm text-emerald-900">
                <strong>Business Verified!</strong> Select a supplier subscription plan to activate your Vendor Dashboard.
              </div>
              <Link
                href={vendorPath('/subscription')}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#4361EE] hover:bg-[#3451de] px-5 py-2.5 text-xs font-semibold text-white no-underline shrink-0"
              >
                <span>Choose Subscription</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          {/* Submitted Business Summary */}
          <div className="rounded-2xl bg-zinc-50 border border-zinc-200/80 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-zinc-400 block">Business Name</span>
              <strong className="text-zinc-900">{vendor?.businessName}</strong>
            </div>
            <div>
              <span className="text-zinc-400 block">Owner Name</span>
              <strong className="text-zinc-900">{vendor?.ownerName}</strong>
            </div>
            <div>
              <span className="text-zinc-400 block">GSTIN / PAN</span>
              <strong className="text-zinc-900">
                {vendor?.gstNumber || 'N/A'} {vendor?.panReference ? `• ${vendor.panReference}` : ''}
              </strong>
            </div>
            <div>
              <span className="text-zinc-400 block">Location</span>
              <strong className="text-zinc-900">
                {vendor?.city}, {vendor?.state} {vendor?.pincode}
              </strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={loadStatus}
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh Status
            </button>
            <Link
              href={vendorPath('/business-details')}
              className="rounded-full border border-zinc-200 bg-zinc-50 px-4 py-2 text-xs font-semibold text-zinc-700 no-underline hover:bg-zinc-100"
            >
              Edit Business Details
            </Link>
          </div>
        </div>

        {/* Submitted Documents Preview */}
        {verification?.documents?.length > 0 && (
          <div className="rounded-3xl bg-white border border-zinc-200 p-6 space-y-3 shadow-xs">
            <h2 className="text-sm font-bold text-zinc-900 m-0">Submitted Documents</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {verification.documents.map((doc, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3 space-y-2"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-zinc-800 truncate">
                    <FileText className="h-4 w-4 text-zinc-500 shrink-0" />
                    <span className="truncate">{doc.name}</span>
                  </div>
                  {String(doc.urlOrData).startsWith('data:application/pdf') ? (
                    <iframe
                      src={doc.urlOrData}
                      title={doc.name}
                      className="w-full h-40 rounded-xl border border-zinc-200 bg-white"
                    />
                  ) : (
                    <img
                      src={doc.urlOrData}
                      alt={doc.name}
                      className="h-40 w-full rounded-xl object-contain border border-zinc-200 bg-white"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Document Upload / Resubmission Form */}
        {canUpload && (
          <form
            onSubmit={handleSubmit}
            className="rounded-3xl bg-white border border-zinc-200 p-6 sm:p-8 shadow-xs space-y-5"
          >
            <div>
              <h2 className="text-lg font-bold text-zinc-950 m-0">
                {status === 'NOT_SUBMITTED'
                  ? 'Submit Verification Documents'
                  : 'Resubmit Verification Documents'}
              </h2>
              <p className="text-xs text-zinc-500 mt-1 mb-0">
                Upload GST certificate, shop establishment license, or business identity proof (PDF/Image, max 5 MB each).
              </p>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 bg-zinc-50 p-6 text-center cursor-pointer hover:border-zinc-500 transition-colors">
              <FileUp className="h-6 w-6 text-zinc-500 mb-2" />
              <span className="text-sm font-semibold text-zinc-800">
                Click to attach verification documents (up to 5 files)
              </span>
              <span className="text-xs text-zinc-500 mt-1">Select one or multiple PDF, JPG, PNG, or WEBP files</span>
              <input type="file" multiple accept=".pdf,image/*" onChange={handleFileAdd} className="hidden" />
            </label>

            {documents.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {documents.map((doc, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-800 truncate">
                        {doc.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDocuments((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-xs font-semibold text-rose-600 bg-transparent border-none cursor-pointer shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                    {String(doc.urlOrData).startsWith('data:application/pdf') ? (
                      <iframe
                        src={doc.urlOrData}
                        title={doc.name}
                        className="w-full h-32 rounded-xl border border-zinc-200 bg-white"
                      />
                    ) : (
                      <img
                        src={doc.urlOrData}
                        alt={doc.name}
                        className="h-32 w-full rounded-xl object-contain border border-zinc-200 bg-white"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-full bg-[#4361EE] px-7 py-3 text-xs sm:text-sm font-semibold text-white hover:bg-[#3451de] border-none cursor-pointer"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>{submitting ? 'Submitting...' : 'Submit for Verification'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
