/**
 * Centralized frontend entitlement configuration mirroring backend vendorEntitlements.js.
 */

export const GST_RATE = 0.18

export const PLAN_ENTITLEMENTS = {
  starter: {
    slug: 'starter',
    name: 'Starter',
    productLimit: 50,
    imagesPerProduct: 5,
    inventoryTier: 'basic',
    analyticsTier: 'basic',
    supplyReports: 'Monthly',
    priorityApproval: false,
    supportTier: 'Standard',
    accountManager: false,
    apiIntegration: 'No',
    earlyAccess: false,
  },
  growth: {
    slug: 'growth',
    name: 'Growth',
    productLimit: 200,
    imagesPerProduct: 10,
    inventoryTier: 'advanced',
    analyticsTier: 'advanced',
    supplyReports: 'Weekly',
    priorityApproval: true,
    supportTier: 'Priority',
    accountManager: false,
    apiIntegration: 'No',
    earlyAccess: false,
  },
  premium: {
    slug: 'premium',
    name: 'Premium',
    productLimit: 500,
    imagesPerProduct: 15,
    inventoryTier: 'advanced',
    analyticsTier: 'detailed',
    supplyReports: 'Detailed',
    priorityApproval: true,
    supportTier: 'Dedicated',
    accountManager: true,
    apiIntegration: 'Optional',
    earlyAccess: true,
  },
}

export function getVendorEntitlements(planSlug) {
  const slug = String(planSlug || 'starter').toLowerCase().trim()
  return PLAN_ENTITLEMENTS[slug] || PLAN_ENTITLEMENTS.starter
}

export function getGstBreakdown(baseAmount) {
  const base = Number(baseAmount) || 0
  const gst = Math.round(base * GST_RATE)
  return {
    baseAmount: base,
    gstAmount: gst,
    totalAmount: base + gst,
  }
}

export const VERIFICATION_STATUS_META = {
  NOT_SUBMITTED: {
    label: 'Not Submitted',
    badgeClass: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  },
  PENDING: {
    label: 'Pending Review',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  UNDER_REVIEW: {
    label: 'Under Review',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  APPROVED: {
    label: 'Approved',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  REJECTED: {
    label: 'Rejected',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  RESUBMISSION_REQUIRED: {
    label: 'Resubmission Required',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
  },
}
