/**
 * Central Supplier Subscription Configuration for ApexGuard.
 * Proposed launch prices — GST and applicable taxes handled separately.
 * Platform subscription is separate from wholesale procurement pricing.
 */

export const BILLING_CONFIG = {
  currencySymbol: '₹',
  yearlyDiscountPercent: 20,
  yearlyBadgeText: 'Save 20%',
};

export const VENDOR_PLANS = [
  {
    id: 'starter',
    slug: 'starter',
    eyebrow: 'Entry level',
    name: 'STARTER',
    displayName: 'Starter',
    description: 'For small suppliers getting started.',
    monthlyPrice: 499,
    yearlyPrice: 4790,
    isCustomPricing: false,
    popular: false,
    ctaLabel: 'Buy Now',
    ctaHref: '/signup?redirect=vendor&plan=starter',
    subNote: 'Proposed launch price • GST extra',
    features: [
      'Up to 50 product listings',
      'Standard product approval',
      'Basic inventory dashboard',
      'Supply order notifications',
      'Basic sales and supply reports',
      'Standard supplier support',
    ],
  },
  {
    id: 'growth',
    slug: 'growth',
    eyebrow: 'Recommended',
    name: 'GROWTH',
    displayName: 'Growth',
    description: 'For growing suppliers with larger catalogues.',
    monthlyPrice: 999,
    yearlyPrice: 9590,
    isCustomPricing: false,
    popular: true,
    popularLabel: 'Recommended',
    ctaLabel: 'Buy Now',
    ctaHref: '/signup?redirect=vendor&plan=growth',
    subNote: 'Proposed launch price • GST extra',
    features: [
      'Up to 200 product listings',
      'Priority product approval',
      'Advanced inventory management',
      'Supply order tracking',
      'Advanced business analytics',
      'Product performance reports',
      'Priority supplier support',
    ],
  },
  {
    id: 'premium',
    slug: 'premium',
    eyebrow: 'Advanced',
    name: 'PREMIUM',
    displayName: 'Premium',
    description: 'For large-scale suppliers and distributors.',
    monthlyPrice: 1999,
    yearlyPrice: 19190,
    isCustomPricing: false,
    isEnterprise: false,
    popular: false,
    ctaLabel: 'Buy Now',
    ctaHref: '/signup?redirect=vendor&plan=premium',
    subNote: 'Proposed launch price • GST extra',
    features: [
      'Up to 500 product listings',
      'Priority product approval',
      'Advanced inventory and supply management',
      'Detailed procurement analytics',
      'Dedicated account manager',
      'Priority support',
      'Business performance reports',
      'Early access to new supplier features',
    ],
  },
];

export const FEATURE_COMPARISON_ROWS = [
  { feature: 'Product listings', starter: '50', growth: '200', premium: '500' },
  { feature: 'Product images', starter: '5/product', growth: '10/product', premium: '15/product' },
  { feature: 'Inventory management', starter: 'Basic', growth: 'Advanced', premium: 'Advanced' },
  { feature: 'Order management', starter: 'Yes', growth: 'Yes', premium: 'Yes' },
  { feature: 'Analytics', starter: 'Basic', growth: 'Advanced', premium: 'Detailed' },
  { feature: 'Supply reports', starter: 'Monthly', growth: 'Weekly', premium: 'Detailed' },
  { feature: 'Product approval', starter: 'Standard', growth: 'Priority', premium: 'Priority' },
  { feature: 'Support', starter: 'Standard', growth: 'Priority', premium: 'Dedicated' },
  { feature: 'Account manager', starter: 'No', growth: 'No', premium: 'Yes' },
];

export const SUBSCRIPTION_STEPS = [
  {
    step: '01',
    title: 'Select plan',
    description: 'Choose Starter, Growth, or Premium with monthly or 20% off annual billing.',
  },
  {
    step: '02',
    title: 'Pay',
    description: 'Complete secure Razorpay checkout with backend signature verification.',
  },
  {
    step: '03',
    title: 'Activate',
    description: 'Unlock your supplier catalogue limits, analytics, and procurement tools.',
  },
];

export const PRICING_FAQS = [
  {
    id: 'renewal',
    question: 'How does subscription renewal work?',
    answer:
      'Subscriptions renew automatically at the end of your monthly or annual billing cycle via Razorpay. If a renewal payment fails, your account enters a grace state (past_due) until payment is completed.',
  },
  {
    id: 'cancellation',
    question: 'Can I cancel my subscription anytime?',
    answer:
      'Yes. When you cancel, your subscription stays active until the end of your current paid-through period (cancelAtPeriodEnd), after which paid supplier features are restricted.',
  },
  {
    id: 'upgrades',
    question: 'Can I upgrade my plan as my catalogue grows?',
    answer:
      'Yes. You can upgrade from Starter to Growth or Premium anytime to unlock higher product listing limits, more images per product, and priority product approval.',
  },
  {
    id: 'refunds',
    question: 'What is the refund policy for subscriptions?',
    answer:
      'Subscription fees cover platform tools and supplier capacity for the active billing period. Unused periods are not automatically refunded unless eligible under our Return & Refund Policy.',
  },
  {
    id: 'procurement-vs-sub',
    question: 'How is this different from wholesale procurement pricing?',
    answer:
      'Your subscription pays for ApexGuard platform tools, catalogue capacity, analytics, and support. Wholesale procurement pricing (including bulk-order unit tiers) is negotiated and billed separately.',
  },
];

/**
 * Compute formatted display pricing for a plan given the selected billing cycle.
 */
export function getPlanPricingDisplay(plan, billingCycle = 'monthly') {
  const { currencySymbol, yearlyDiscountPercent } = BILLING_CONFIG;
  const baseMonthly = Number(plan.monthlyPrice) || 0;
  const explicitYearly = Number(plan.yearlyPrice);

  if (billingCycle === 'yearly') {
    const annualDiscounted =
      explicitYearly > 0
        ? explicitYearly
        : Math.round(baseMonthly * 12 * (1 - yearlyDiscountPercent / 100));
    const monthlyEquivalent = Math.round(annualDiscounted / 12);
    return {
      primaryPrice: `${currencySymbol}${annualDiscounted.toLocaleString('en-IN')}`,
      unit: '/year',
      billingNote: `Billed annually (${currencySymbol}${monthlyEquivalent.toLocaleString('en-IN')}/mo • ${yearlyDiscountPercent}% off)`,
    };
  }

  return {
    primaryPrice: `${currencySymbol}${baseMonthly.toLocaleString('en-IN')}`,
    unit: '/month',
    billingNote: 'Billed monthly',
  };
}
