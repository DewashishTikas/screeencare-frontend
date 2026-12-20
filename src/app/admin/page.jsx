'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { adminFetch } from './_lib/adminApi';
import { adminHref, useIsAdminSubdomain } from './_lib/adminPaths';

const accentStyles = {
  blue: {
    bg: 'bg-blue-50',
    iconBg: 'bg-[#4361EE]/10',
    iconText: 'text-[#4361EE]',
    border: 'border-[#4361EE]/20',
  },
  green: {
    bg: 'bg-emerald-50',
    iconBg: 'bg-emerald-100',
    iconText: 'text-emerald-600',
    border: 'border-emerald-200',
  },
  indigo: {
    bg: 'bg-indigo-50',
    iconBg: 'bg-indigo-100',
    iconText: 'text-indigo-600',
    border: 'border-indigo-200',
  },
  amber: {
    bg: 'bg-amber-50',
    iconBg: 'bg-amber-100',
    iconText: 'text-amber-600',
    border: 'border-amber-200',
  },
};

const statusBadgeMap = {
  pending: 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20',
  assigned: 'bg-blue-50 text-[#4361EE] ring-1 ring-[#4361EE]/20',
  picked_up: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20',
  out_for_delivery: 'bg-purple-50 text-purple-700 ring-1 ring-purple-600/20',
  delivered: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20',
  cancelled: 'bg-red-50 text-red-700 ring-1 ring-red-600/20',
  failed: 'bg-red-50 text-red-700 ring-1 ring-red-600/20',
};

export default function AdminOverviewPage() {
  const isAdminSub = useIsAdminSubdomain();
  const [overview, setOverview] = useState(null);
  const [firstTenSummary, setFirstTenSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);

  const loadOverview = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [res, offerRes] = await Promise.all([
        adminFetch('/admin/overview'),
        adminFetch('/admin/offers/first-ten-summary').catch(() => null),
      ]);
      setOverview(res.data);
      if (offerRes?.offer) setFirstTenSummary(offerRes);
      setTimeout(() => setMounted(true), 60);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard overview');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(loadOverview, 0);
    return () => clearTimeout(t);
  }, [loadOverview]);

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div>
          <div className="h-7 w-52 bg-gray-200 rounded mb-2" />
          <div className="h-4 w-80 bg-gray-100 rounded" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-32 bg-white rounded-xl border border-gray-200 p-5" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-72 bg-white rounded-xl border border-gray-200" />
          <div className="h-72 bg-white rounded-xl border border-gray-200" />
        </div>
      </div>
    );
  }

  const kpis = overview?.kpis || {
    todayBookings: 0,
    yesterdayBookings: 0,
    totalOrders: 0,
    revenueMTD: 0,
    activeTechnicians: 0,
    lowStockCount: 0,
    unassignedCount: 0,
  };

  const bookingDiff = kpis.todayBookings - kpis.yesterdayBookings;
  const kpiCards = [
    {
      title: "Today's Bookings",
      value: String(kpis.todayBookings),
      change:
        bookingDiff >= 0
          ? `+${bookingDiff} from yesterday`
          : `${bookingDiff} from yesterday`,
      changeType: bookingDiff >= 0 ? 'positive' : 'neutral',
      accent: 'blue',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      ),
    },
    {
      title: 'Revenue (MTD)',
      value: `₹${(kpis.revenueMTD || 0).toLocaleString('en-IN')}`,
      change: `${kpis.totalOrders} total orders`,
      changeType: 'positive',
      accent: 'green',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    },
    {
      title: 'Active Technicians',
      value: String(kpis.activeTechnicians),
      change: `${kpis.unassignedCount} awaiting assignment`,
      changeType: 'neutral',
      accent: 'indigo',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
    },
    {
      title: 'Low-Stock SKUs',
      value: String(kpis.lowStockCount),
      change: kpis.lowStockCount > 0 ? 'Needs restocking' : 'All SKUs healthy',
      changeType: 'neutral',
      accent: 'amber',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      ),
    },
  ];

  const bookingTrends = overview?.bookingTrends || [];
  const maxBooking = Math.max(1, ...bookingTrends.map((b) => b.value));
  const revenueByProduct = overview?.revenueByProduct || [];
  const recentOrders = overview?.recentOrders || [];

  const quickActions = [
    {
      title: 'Assign technicians',
      description: `${kpis.unassignedCount} bookings awaiting`,
      href: adminHref('/bookings', isAdminSub),
      color: 'text-[#4361EE]',
      bg: 'bg-[#4361EE]/10',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
        </svg>
      ),
    },
    {
      title: 'Low stock alert',
      description: `${kpis.lowStockCount} SKUs below threshold`,
      href: adminHref('/inventory', isAdminSub),
      color: 'text-red-600',
      bg: 'bg-red-50',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      ),
    },
    {
      title: 'Manage catalog',
      description: 'Add phones & protector SKUs',
      href: adminHref('/catalog', isAdminSub),
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard overview</h1>
          <p className="text-sm text-gray-500 mt-1">
            Real-time snapshot of installations, revenue, and team performance.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer self-start"
        >
          Refresh data
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadOverview}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-800 border-none cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {kpiCards.map((card) => {
          const style = accentStyles[card.accent];
          return (
            <div
              key={card.title}
              className={`rounded-xl border ${style.border} ${style.bg} p-5 transition-shadow hover:shadow-md`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-gray-600">{card.title}</span>
                <span className={`flex items-center justify-center w-9 h-9 rounded-lg ${style.iconBg} ${style.iconText}`}>
                  {card.icon}
                </span>
              </div>
              <p className="text-2xl font-bold text-gray-900">{card.value}</p>
              <p className={`text-xs mt-1 ${card.changeType === 'positive' ? 'text-emerald-600' : 'text-gray-500'}`}>
                {card.change}
              </p>
            </div>
          );
        })}
      </div>

      {/* First 10 Customers Free Sticker Offer Monitor */}
      {firstTenSummary?.offer && (
        <div className="rounded-xl border border-[#2563EB]/25 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-block rounded-full bg-[#DBEAFE] px-2.5 py-0.5 text-[11px] font-bold text-[#102A56]">
                  First 10 Customers Offer
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    firstTenSummary.offer.isActive
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {firstTenSummary.offer.isActive ? 'ACTIVE' : 'PAUSED / COMPLETED'}
                </span>
              </div>
              <h2 className="text-base font-bold text-[#102A56] mt-1">
                {firstTenSummary.offer.name}
              </h2>
            </div>
            <Link
              href={adminHref('/offers', isAdminSub)}
              className="text-xs font-bold text-[#2563EB] hover:underline no-underline"
            >
              Manage Offer &amp; Claims →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
            <div className="rounded-lg bg-[#F1F5F9] p-3">
              <span className="text-gray-500 block">Total Allocation</span>
              <strong className="text-base text-[#102A56]">{firstTenSummary.offer.totalAllocation}</strong>
            </div>
            <div className="rounded-lg bg-[#F1F5F9] p-3">
              <span className="text-gray-500 block">Successfully Claimed</span>
              <strong className="text-base text-emerald-700">{firstTenSummary.offer.claimedCount}</strong>
            </div>
            <div className="rounded-lg bg-[#F1F5F9] p-3">
              <span className="text-gray-500 block">Remaining Slots</span>
              <strong className="text-base text-[#2563EB]">{firstTenSummary.offer.remainingSlots}</strong>
            </div>
            <div className="rounded-lg bg-[#F1F5F9] p-3">
              <span className="text-gray-500 block">Pending Reservations</span>
              <strong className="text-base text-amber-600">{firstTenSummary.offer.reservedCount}</strong>
            </div>

            <div className="rounded-lg bg-[#F1F5F9] p-3">
              <span className="text-gray-500 block">Stickers Fulfilled</span>
              <strong className="text-base text-emerald-700">{firstTenSummary.offer.fulfilledCount}</strong>
            </div>
          </div>

          {firstTenSummary.offer.insufficientInventoryWarning && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800">
              ⚠️ Sticker inventory is lower than remaining offer slots. Replenish promotional sticker stock in Offers.
            </div>
          )}
        </div>
      )}

      {/* Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Booking Trends */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-1">Booking trends</h2>
          <p className="text-xs text-gray-500 mb-5">Last 7 days</p>

          <div className="space-y-3">
            {bookingTrends.map((item) => (
              <div key={item.date} className="flex items-center gap-3">
                <span className="w-8 text-xs font-medium text-gray-500 text-right shrink-0">
                  {item.day}
                </span>
                <div className="flex-1 h-7 bg-gray-100 rounded-md overflow-hidden">
                  <div
                    className="h-full bg-[#4361EE] rounded-md transition-all duration-700 ease-out flex items-center justify-end pr-2"
                    style={{
                      width: mounted ? `${Math.max(item.value > 0 ? 8 : 0, (item.value / maxBooking) * 100)}%` : '0%',
                    }}
                  >
                    {item.value > 0 && (
                      <span className="text-[11px] font-semibold text-white">{item.value}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Revenue by Product */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-1">Revenue by product</h2>
          <p className="text-xs text-gray-500 mb-5">Month to date</p>

          <div className="space-y-5">
            {revenueByProduct.map((product) => (
              <div key={product.name}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-medium text-gray-700">{product.name}</span>
                  <span className="text-sm font-semibold text-gray-900">
                    ₹{(product.amount || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${product.color} transition-all duration-700 ease-out`}
                    style={{
                      width: mounted ? `${product.percent}%` : '0%',
                    }}
                  />
                </div>
                <p className="text-[11px] text-gray-400 mt-1">{product.percent}% of total</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Section: Recent Bookings & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Bookings */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-gray-900">Recent bookings</h2>
            <Link href={adminHref('/bookings', isAdminSub)} className="text-xs font-medium text-[#4361EE] hover:underline no-underline">
              View all
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="text-sm text-gray-400 py-8 text-center">No bookings recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-gray-100 text-xs text-gray-500 uppercase">
                    <th className="pb-2.5 font-medium">Order</th>
                    <th className="pb-2.5 font-medium">Customer</th>
                    <th className="pb-2.5 font-medium">Address</th>
                    <th className="pb-2.5 font-medium">Product</th>
                    <th className="pb-2.5 font-medium">Status</th>
                    <th className="pb-2.5 font-medium text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {recentOrders.map((order) => {
                    const statusKey = order.deliveryStatus || 'pending';
                    const firstItem = order.items?.[0]?.productNameSnapshot || 'Screen Protector';
                    return (
                      <tr key={order._id} className="hover:bg-gray-50/70">
                        <td className="py-3 font-mono text-xs font-semibold text-[#4361EE]">
                          {order.orderNumber}
                        </td>
                        <td className="py-3 text-gray-900 font-medium">
                          {order.shippingAddress?.name || order.userId?.name || 'Customer'}
                        </td>
                        <td className="py-3 text-xs text-gray-600 max-w-[220px] truncate">
                          {[
                            order.shippingAddress?.addressLine1,
                            order.shippingAddress?.city,
                            order.shippingAddress?.state,
                            order.shippingAddress?.pincode,
                          ]
                            .filter(Boolean)
                            .join(', ') || '—'}
                        </td>
                        <td className="py-3 text-gray-600 truncate max-w-[180px]">
                          {firstItem}
                          {order.items?.length > 1 ? ` +${order.items.length - 1}` : ''}
                        </td>
                        <td className="py-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
                              statusBadgeMap[statusKey] || 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {statusKey.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 text-right font-semibold text-gray-900">
                          ₹{(order.grandTotal || 0).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Quick actions</h2>
          <div className="space-y-3">
            {quickActions.map((act) => (
              <Link
                key={act.title}
                href={act.href}
                className="flex items-center gap-3.5 p-3.5 rounded-xl border border-gray-100 hover:border-gray-200 hover:bg-gray-50 transition-all no-underline"
              >
                <div className={`w-10 h-10 rounded-lg ${act.bg} ${act.color} flex items-center justify-center shrink-0`}>
                  {act.icon}
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">{act.title}</p>
                  <p className="text-xs text-gray-500">{act.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
