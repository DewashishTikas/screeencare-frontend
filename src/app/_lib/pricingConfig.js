/**
 * Central Vendor Pricing Configuration for ApexGuard.
 * Update placeholder prices, discount percentage, and plan features here.
 */

export const BILLING_CONFIG = {
  currencySymbol: '₹',
  yearlyDiscountPercent: 10,
  yearlyBadgeText: 'Save 10%',
};

export const VENDOR_PLANS = [
  {
    id: 'basic',
    eyebrow: 'Basic',
    name: 'BASIC',
    displayName: 'Basic',
    description: 'For small retailers',
    monthlyPrice: 999, // Placeholder price — replace with final commercial pricing
    isCustomPricing: false,
    popular: false,
    ctaLabel: 'Buy Now',
    ctaHref: '/signup?redirect=/business&plan=basic',
    subNote: 'Flexible monthly or annual billing',
    features: [
      'Access to wholesale product catalogue',
      'Standard wholesale pricing',
      'Up to 50 units per order',
      'Order tracking and history',
      'Basic customer support',
    ],
  },
  {
    id: 'growth',
    eyebrow: 'Recommended',
    name: 'GROWTH',
    displayName: 'Growth',
    description: 'For growing retailers',
    monthlyPrice: 2499, // Placeholder price — replace with final commercial pricing
    isCustomPricing: false,
    popular: true,
    popularLabel: 'Most Popular',
    ctaLabel: 'Buy Now',
    ctaHref: '/signup?redirect=/business&plan=growth',
    subNote: 'Built for multi-model retail storefronts',
    features: [
      'Everything in Basic',
      'Up to 200 units per order',
      'Priority order processing',
      'Priority customer support',
      'Business purchase analytics',
    ],
  },
  {
    id: 'enterprise',
    eyebrow: 'Advanced',
    name: 'ENTERPRISE',
    displayName: 'Enterprise',
    description: 'For distributors and large retailers',
    monthlyPrice: 5999, // Placeholder starting price — replace with final commercial pricing
    isCustomPricing: false,
    isEnterprise: true,
    popular: false,
    ctaLabel: 'Buy Now',
    ctaHref: '#enterprise-enquiry',
    subNote: 'Custom supply & volume agreements available',
    features: [
      'Everything in Growth',
      'Dedicated account manager',
      'Custom bulk-order quotations',
      'Priority fulfilment',
      'Exclusive business offers',
      'Advanced purchase reports',
    ],
  },
];

export const WHY_PARTNER_ITEMS = [
  {
    id: 'supply',
    title: 'Reliable product supply.',
    description:
      'Consistent inventory availability for fast-moving tempered glass, flip covers, and accessories.',
  },
  {
    id: 'rates',
    title: 'Competitive wholesale rates.',
    description:
      'Structured B2B pricing tiers designed to protect retailer margins across everyday and flagship SKUs.',
  },
  {
    id: 'models',
    title: 'Multiple smartphone models.',
    description:
      'Model-matched catalog coverage across major smartphone brands so you order exact-fit stock.',
  },
  {
    id: 'ordering',
    title: 'Simplified bulk ordering.',
    description:
      'Add mixed products and multiple phone models in one streamlined business checkout flow.',
  },
  {
    id: 'support',
    title: 'Business-focused support.',
    description:
      'Responsive assistance for bulk order tracking, GST invoicing, and account onboarding.',
  },
];

export const PRICING_FAQS = [
  {
    id: 'change-plan',
    question: 'Can I change my plan later?',
    answer:
      'Yes. You can upgrade or switch your vendor partnership tier as your store volume grows from your business account.',
  },
  {
    id: 'switch-billing',
    question: 'Can I switch from monthly to yearly?',
    answer:
      'Yes. You can move from monthly billing to an annual plan at any time to lock in the 10% yearly discount.',
  },
  {
    id: 'wholesale-included',
    question: 'Are wholesale product prices included in the subscription?',
    answer:
      'Your partnership plan unlocks access to ApexGuard wholesale pricing tiers and business ordering tools. Product stock ordered is billed separately per purchase.',
  },
  {
    id: 'mixed-products',
    question: 'Can I order mixed products?',
    answer:
      'Yes. Growth and Enterprise partners can combine tempered glass, flip covers, and multiple smartphone models in a single bulk order.',
  },
  {
    id: 'enterprise-pricing',
    question: 'How does enterprise pricing work?',
    answer:
      'Enterprise plans include custom bulk-order quotations, negotiated supply terms, and dedicated account management tailored to your distribution volume.',
  },
  {
    id: 'cancel-subscription',
    question: 'Can I cancel my subscription?',
    answer:
      'Yes. You can cancel your subscription renewal anytime without hidden lock-in penalties.',
  },
];

/**
 * Compute formatted display pricing for a plan given the selected billing cycle.
 */
export function getPlanPricingDisplay(plan, billingCycle = 'monthly') {
  const { currencySymbol, yearlyDiscountPercent } = BILLING_CONFIG;
  const baseMonthly = Number(plan.monthlyPrice) || 0;

  if (billingCycle === 'yearly') {
    const annualFull = baseMonthly * 12;
    const annualDiscounted = Math.round(annualFull * (1 - yearlyDiscountPercent / 100));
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
