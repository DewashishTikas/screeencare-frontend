'use client';

import { useEffect, useState, useCallback } from 'react';
import Image from 'next/image';
import { adminFetch } from '../_lib/adminApi';

const STATUS_STYLES = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  paused: 'bg-amber-50 text-amber-700 border-amber-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
  completed: 'bg-blue-50 text-blue-700 border-blue-200',
};

const EMPTY_STICKER = {
  name: '',
  sku: '',
  image: '',
  colour: 'Multicolour',
  theme: 'Aesthetic',
  pattern: 'Retro',
  no_of_sticker: 20,
  itemDimensions: '10 x 10 x 3 Centimeters',
  unitCount: '20.00 Count',
  numberOfItems: 5,
};

export default function AdminOffersPage() {
  const [offers, setOffers] = useState([]);
  const [phoneStickers, setPhoneStickers] = useState([]);
  const [firstTenSummary, setFirstTenSummary] = useState(null);
  const [stickerStockDraft, setStickerStockDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showStickerModal, setShowStickerModal] = useState(false);
  const [targetOfferIdForSticker, setTargetOfferIdForSticker] = useState(null);
  const [showQuickStickerForm, setShowQuickStickerForm] = useState(false);
  const [savingSticker, setSavingSticker] = useState(false);
  const [quickSticker, setQuickSticker] = useState({ ...EMPTY_STICKER, originalPrice: 99, featuresText: '' });
  const [saving, setSaving] = useState(false);
  const [newOffer, setNewOffer] = useState({
    title: 'Top 10 Buyers Free Sticker Offer',
    subtitle: 'Free Phone Stickers with Tempered Glass or Flip Cover',
    description:
      'Purchase a Tempered Glass or Flip Cover among our top 10 members and receive free phone stickers!',
    maxRedemptions: 10,
    startImmediately: true,
    selectedStickerIds: [],
  });

  const loadOffers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [res, summaryRes] = await Promise.all([
        adminFetch('/admin/offers'),
        adminFetch('/admin/offers/first-ten-summary').catch(() => null),
      ]);
      setOffers(res.data || []);
      setPhoneStickers(res.phoneStickers || []);
      if (summaryRes?.offer) {
        setFirstTenSummary(summaryRes);
        setStickerStockDraft(String(summaryRes.offer.stickerStock ?? 10));
      }
    } catch (err) {
      setError(err.message || 'Failed to load offers');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(loadOffers, 0);
    return () => clearTimeout(t);
  }, [loadOffers]);

  const handleOfferAction = async (offerId, action) => {
    const prevOffers = offers;

    // Optimistic update
    setOffers((prev) =>
      prev.map((o) => {
        if (o._id === offerId) {
          if (action === 'start') return { ...o, isActive: true, status: 'active' };
          if (action === 'pause') return { ...o, isActive: false, status: 'paused' };
          if (action === 'cancel') return { ...o, isActive: false, status: 'cancelled' };
          if (action === 'reset') {
            return { ...o, isActive: true, status: 'active', redeemedCount: 0, redeemedByUsers: [] };
          }
          return o;
        }
        if ((action === 'start' || action === 'reset') && o.isActive) {
          return { ...o, isActive: false, status: 'paused' };
        }
        return o;
      })
    );

    try {
      setBusyId(offerId);
      setActionMsg('');
      const res = await adminFetch(`/admin/offers/${offerId}/action`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      if (res?.data?._id) {
        setOffers((prev) => prev.map((o) => (o._id === offerId ? res.data : o)));
      }
      setActionMsg(res.message || `Offer ${action}ed`);
    } catch (err) {
      setOffers(prevOffers);
      alert(err.message || `Failed to ${action} offer`);
    } finally {
      setBusyId(null);
    }
  };

  const toggleStickerSelection = (stickerId) => {
    setNewOffer((prev) => {
      const exists = prev.selectedStickerIds.includes(stickerId);
      return {
        ...prev,
        selectedStickerIds: exists
          ? prev.selectedStickerIds.filter((id) => id !== stickerId)
          : [...prev.selectedStickerIds, stickerId],
      };
    });
  };

  const handleQuickCreateSticker = async () => {
    if (!quickSticker.name.trim()) {
      alert('Sticker name is required');
      return;
    }
    try {
      setSavingSticker(true);
      const featuresArr = String(quickSticker.featuresText || '')
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await adminFetch('/admin/offers/stickers', {
        method: 'POST',
        body: JSON.stringify({
          name: quickSticker.name.trim(),
          sku: quickSticker.sku.trim().toUpperCase(),
          image: quickSticker.image.trim(),
          colour: quickSticker.colour.trim(),
          theme: quickSticker.theme.trim(),
          pattern: quickSticker.pattern.trim(),
          no_of_sticker: Number(quickSticker.no_of_sticker) || 1,
          originalPrice: Number(quickSticker.originalPrice) || 0,
          features: featuresArr,
          measurements: {
            itemDimensions: quickSticker.itemDimensions.trim(),
            unitCount: quickSticker.unitCount.trim(),
            numberOfItems: Math.max(1, Number(quickSticker.numberOfItems) || 1),
          },
        }),
      });
      if (res?.data?._id) {
        setPhoneStickers((prev) => [res.data, ...prev]);
        setNewOffer((prev) => ({
          ...prev,
          selectedStickerIds: [...prev.selectedStickerIds, res.data._id],
        }));

        if (targetOfferIdForSticker) {
          const prevOffers = offers;
          setOffers((prev) =>
            prev.map((o) =>
              o._id === targetOfferIdForSticker
                ? { ...o, stickerIds: [...(o.stickerIds || []), res.data] }
                : o
            )
          );
          try {
            await adminFetch(`/admin/offers/${targetOfferIdForSticker}/stickers`, {
              method: 'PATCH',
              body: JSON.stringify({ stickerIds: [res.data._id] }),
            });
            setActionMsg(`Sticker "${res.data.name}" added to offer`);
          } catch (err) {
            setOffers(prevOffers);
            throw err;
          }
        } else if (showStickerModal) {
          setActionMsg(`Phone sticker "${res.data.name}" created`);
        }
      }
      setQuickSticker({ ...EMPTY_STICKER, originalPrice: 99, featuresText: '' });
      setShowQuickStickerForm(false);
      setShowStickerModal(false);
      setTargetOfferIdForSticker(null);
    } catch (err) {
      alert(err.message || 'Failed to create sticker');
    } finally {
      setSavingSticker(false);
    }
  };

  const handleCreateOffer = async (e) => {
    e.preventDefault();
    if (newOffer.selectedStickerIds.length === 0) {
      alert('Please pick at least one Phone Sticker for this offer.');
      return;
    }
    const prevOffers = offers;
    const tempId = `temp-offer-${Date.now()}`;
    const selectedStickers = phoneStickers.filter((s) =>
      newOffer.selectedStickerIds.includes(s._id)
    );
    const optimisticOffer = {
      _id: tempId,
      title: newOffer.title,
      subtitle: newOffer.subtitle,
      description: newOffer.description,
      maxRedemptions: Number(newOffer.maxRedemptions) || 10,
      redeemedCount: 0,
      redeemedByUsers: [],
      isActive: Boolean(newOffer.startImmediately),
      status: newOffer.startImmediately ? 'active' : 'paused',
      stickerIds: selectedStickers,
      createdAt: new Date().toISOString(),
    };

    // Optimistic update
    setOffers((prev) => [
      optimisticOffer,
      ...(newOffer.startImmediately
        ? prev.map((o) => (o.isActive ? { ...o, isActive: false, status: 'paused' } : o))
        : prev),
    ]);
    setShowCreateModal(false);

    try {
      setSaving(true);
      const res = await adminFetch('/admin/offers', {
        method: 'POST',
        body: JSON.stringify({
          title: newOffer.title,
          subtitle: newOffer.subtitle,
          description: newOffer.description,
          maxRedemptions: Number(newOffer.maxRedemptions) || 10,
          startImmediately: newOffer.startImmediately,
          stickerIds: newOffer.selectedStickerIds,
        }),
      });
      if (res?.data?._id) {
        setOffers((prev) => prev.map((o) => (o._id === tempId ? res.data : o)));
      }
      setNewOffer((prev) => ({ ...prev, selectedStickerIds: [] }));
      setActionMsg('Top-10 Sticker Offer created');
    } catch (err) {
      setOffers(prevOffers);
      alert(err.message || 'Failed to create offer');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Top-10 Free Sticker Offers</h1>
          <p className="text-sm text-gray-500 mt-1">
            Start, pause, restart, or cancel offers and track the users who won free stickers.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              setTargetOfferIdForSticker(null);
              setShowStickerModal(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-gray-50 text-gray-800 text-sm font-semibold border border-gray-300 cursor-pointer shadow-xs"
          >
            + Add Offer Sticker
          </button>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2.5 rounded-xl bg-[#4361EE] hover:bg-[#3651d4] text-white text-sm font-semibold border-none cursor-pointer shadow-sm"
          >
            + Create Top-10 Offer
          </button>
        </div>
      </div>

      {actionMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between">
          <span>{actionMsg}</span>
          <button
            type="button"
            onClick={() => setActionMsg('')}
            className="text-xs font-bold text-emerald-700 bg-transparent border-none cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* First 10 Customers Free Sticker Offer Monitor & Claims */}
      {firstTenSummary?.offer && (
        <div className="rounded-2xl border border-[#2563EB]/25 bg-white p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#DBEAFE] px-2.5 py-0.5 text-[11px] font-bold text-[#102A56]">
                  First 10 Customers Promotion
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    firstTenSummary.offer.isActive
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {firstTenSummary.offer.isActive ? 'Active' : 'Disabled / Completed'}
                </span>
              </div>
              <h2 className="text-lg font-extrabold text-[#102A56] mt-1">
                {firstTenSummary.offer.name}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={firstTenSummary.offer.claimedCount}
                  value={stickerStockDraft}
                  onChange={(e) => setStickerStockDraft(e.target.value)}
                  className="w-20 rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs font-semibold"
                  title="Total Promotional Sticker Stock"
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await adminFetch('/admin/offers/first-ten-toggle', {
                        method: 'PATCH',
                        body: JSON.stringify({ stickerStock: Number(stickerStockDraft) }),
                      });
                      setFirstTenSummary(res);
                      setActionMsg('Promotional sticker stock updated.');
                    } catch (err) {
                      setError(err.message);
                    }
                  }}
                  className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Save Stock
                </button>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await adminFetch('/admin/offers/first-ten-toggle', {
                      method: 'PATCH',
                      body: JSON.stringify({ isActive: !firstTenSummary.offer.isActive }),
                    });
                    setFirstTenSummary(res);
                    setActionMsg(
                      res.offer.isActive ? 'First-10 offer enabled.' : 'First-10 offer disabled.'
                    );
                  } catch (err) {
                    setError(err.message);
                  }
                }}
                className={`rounded-xl px-4 py-2 text-xs font-bold text-white border-none cursor-pointer ${
                  firstTenSummary.offer.isActive
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-[#2563EB] hover:bg-[#1d4ed8]'
                }`}
              >
                {firstTenSummary.offer.isActive ? 'Disable Offer' : 'Enable Offer'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
            <div className="rounded-xl bg-[#F1F5F9] p-3">
              <span className="text-gray-500 block">Total Allocation</span>
              <strong className="text-base text-[#102A56]">{firstTenSummary.offer.totalAllocation}</strong>
            </div>
            <div className="rounded-xl bg-[#F1F5F9] p-3">
              <span className="text-gray-500 block">Claimed</span>
              <strong className="text-base text-emerald-700">{firstTenSummary.offer.claimedCount}</strong>
            </div>
            <div className="rounded-xl bg-[#F1F5F9] p-3">
              <span className="text-gray-500 block">Remaining</span>
              <strong className="text-base text-[#2563EB]">{firstTenSummary.offer.remainingSlots}</strong>
            </div>
            <div className="rounded-xl bg-[#F1F5F9] p-3">
              <span className="text-gray-500 block">Reserved</span>
              <strong className="text-base text-amber-600">{firstTenSummary.offer.reservedCount}</strong>
            </div>

            <div className="rounded-xl bg-[#F1F5F9] p-3">
              <span className="text-gray-500 block">Fulfilled</span>
              <strong className="text-base text-emerald-700">{firstTenSummary.offer.fulfilledCount}</strong>
            </div>
          </div>

          {firstTenSummary.offer.insufficientInventoryWarning && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-800">
              ⚠️ Insufficient promotional sticker stock ({firstTenSummary.offer.availableStickers} available vs {firstTenSummary.offer.remainingSlots} remaining slots).
            </div>
          )}

          {/* Qualifying Orders & Claims Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500 uppercase">
                  <th className="py-2.5 pr-4">Order ID</th>
                  <th className="py-2.5 pr-4">Customer</th>
                  <th className="py-2.5 pr-4">Vendor</th>
                  <th className="py-2.5 pr-4">Order Date</th>
                  <th className="py-2.5 pr-4">Payment Status</th>
                  <th className="py-2.5 pr-4">Offer Status</th>
                  <th className="py-2.5">Sticker Fulfilment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(firstTenSummary.claims || []).length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-gray-400">
                      No qualifying claims recorded yet.
                    </td>
                  </tr>
                ) : (
                  firstTenSummary.claims.map((claim) => (
                    <tr key={claim._id}>
                      <td className="py-3 pr-4 font-mono font-bold text-[#102A56]">
                        #{claim.orderId?.orderNumber || String(claim.orderId?._id || '').slice(-6)}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-gray-900">{claim.customerId?.name || 'Customer'}</div>
                        <div className="text-gray-500">{claim.customerId?.email || ''}</div>
                      </td>
                      <td className="py-3 pr-4 text-gray-700">
                        {claim.vendorId?.businessName || 'ApexGuard Hub'}
                      </td>
                      <td className="py-3 pr-4 text-gray-600">
                        {new Date(claim.orderId?.createdAt || claim.createdAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-3 pr-4 uppercase font-semibold text-gray-700">
                        {claim.orderId?.paymentStatus || 'pending'}
                      </td>
                      <td className="py-3 pr-4 font-bold uppercase text-[#2563EB]">
                        {claim.status}
                      </td>
                      <td className="py-3 font-bold uppercase text-emerald-700">
                        {claim.fulfilmentStatus || 'PENDING'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-sm text-gray-500">
          Loading offers...
        </div>
      ) : offers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-10 text-center space-y-3">
          <p className="text-sm text-gray-600">No Top-10 sticker offers created yet.</p>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 rounded-lg bg-[#4361EE] text-white text-xs font-semibold border-none cursor-pointer"
          >
            Create First Offer
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {offers.map((offer) => {
            const status = offer.status || (offer.isActive ? 'active' : 'paused');
            const maxRedemptions = Number(offer.maxRedemptions || 10);
            const redeemedCount = Number(offer.redeemedCount || 0);
            const remaining = Math.max(0, maxRedemptions - redeemedCount);
            const pct = Math.min(100, Math.round((redeemedCount / maxRedemptions) * 100));
            const winners = Array.isArray(offer.redeemedByUsers) ? offer.redeemedByUsers : [];
            const stickers =
              Array.isArray(offer.stickerIds) && offer.stickerIds.length > 0
                ? offer.stickerIds
                : Array.isArray(offer.stickers)
                  ? offer.stickers
                  : [];
            const isBusy = busyId === offer._id;

            return (
              <div
                key={offer._id}
                className="bg-white rounded-2xl border border-gray-200 shadow-xs p-6 space-y-5"
              >
                {/* Top Row: Title + Status + Controls */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-lg font-bold text-gray-900">{offer.title}</h2>
                      <span
                        className={`text-xs font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                          STATUS_STYLES[status] || STATUS_STYLES.paused
                        }`}
                      >
                        {status}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{offer.subtitle}</p>
                  </div>

                  {/* Lifecycle Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    {status !== 'active' && (
                      <button
                        type="button"
                        disabled={isBusy || redeemedCount >= maxRedemptions}
                        onClick={() => handleOfferAction(offer._id, 'start')}
                        className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold border-none cursor-pointer disabled:opacity-50"
                      >
                        ▶ Start Offer
                      </button>
                    )}

                    {status === 'active' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleOfferAction(offer._id, 'pause')}
                        className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold border-none cursor-pointer disabled:opacity-50"
                      >
                        ⏸ Pause Offer
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleOfferAction(offer._id, 'restart')}
                      className="px-3.5 py-2 rounded-lg bg-[#4361EE] hover:bg-[#3651d4] text-white text-xs font-semibold border-none cursor-pointer disabled:opacity-50"
                    >
                      ↻ Restart Offer
                    </button>

                    {status !== 'cancelled' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleOfferAction(offer._id, 'cancel')}
                        className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold border-none cursor-pointer disabled:opacity-50"
                      >
                        ✕ Cancel Offer
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
                    <span>
                      Winners Claimed: {redeemedCount} / {maxRedemptions}
                    </span>
                    <span className="text-gray-500">{remaining} spots left</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-gray-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#4361EE] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Stickers Preview */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Offer Stickers ({stickers.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setTargetOfferIdForSticker(offer._id);
                        setShowStickerModal(true);
                      }}
                      className="text-xs font-semibold text-[#4361EE] hover:underline bg-transparent border-none cursor-pointer"
                    >
                      + Add Offer Sticker
                    </button>
                  </div>
                  {stickers.length === 0 ? (
                    <p className="text-xs text-gray-400 italic">
                      No stickers attached to this offer yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {stickers.map((st, idx) => (
                        <div
                          key={st._id || idx}
                          className="flex items-center gap-3 p-2.5 rounded-xl border border-gray-200 bg-gray-50/70"
                        >
                          {st.image ? (
                            <Image
                              src={st.image}
                              alt={st.name || 'Sticker'}
                              width={44}
                              height={44}
                              unoptimized
                              className="w-11 h-11 rounded-lg object-cover border border-gray-200 shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center text-lg shrink-0">
                              ✨
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-gray-900 truncate">{st.name}</p>
                            <p className="text-[11px] text-gray-500 truncate">
                              {[st.theme, st.colour, st.pattern].filter(Boolean).join(' • ') || st.sku}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Users Who Won the Offer */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Users Who Won the Offer ({winners.length})
                  </h3>
                  {winners.length === 0 ? (
                    <p className="text-xs text-gray-400 italic">
                      No users have claimed this offer yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-gray-200">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-gray-50 text-gray-600 uppercase font-semibold">
                          <tr>
                            <th className="px-3.5 py-2.5">#</th>
                            <th className="px-3.5 py-2.5">Name</th>
                            <th className="px-3.5 py-2.5">Email</th>
                            <th className="px-3.5 py-2.5">Phone</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {winners.map((winner, idx) => (
                            <tr key={winner._id || idx} className="hover:bg-gray-50/60">
                              <td className="px-3.5 py-2.5 font-bold text-[#4361EE]">#{idx + 1}</td>
                              <td className="px-3.5 py-2.5 font-semibold text-gray-900">
                                {winner.name || 'Customer'}
                              </td>
                              <td className="px-3.5 py-2.5 text-gray-600">{winner.email || '—'}</td>
                              <td className="px-3.5 py-2.5 text-gray-600">{winner.phone || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Offer Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Create Top-10 Free Sticker Offer</h3>
            <form onSubmit={handleCreateOffer} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Offer Title *</label>
                  <input
                    required
                    type="text"
                    value={newOffer.title}
                    onChange={(e) => setNewOffer({ ...newOffer, title: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Max Winners (Top N) *
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={newOffer.maxRedemptions}
                    onChange={(e) => setNewOffer({ ...newOffer, maxRedemptions: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Subtitle</label>
                <input
                  type="text"
                  value={newOffer.subtitle}
                  onChange={(e) => setNewOffer({ ...newOffer, subtitle: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={newOffer.description}
                  onChange={(e) => setNewOffer({ ...newOffer, description: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                <input
                  type="checkbox"
                  checked={newOffer.startImmediately}
                  onChange={(e) =>
                    setNewOffer({ ...newOffer, startImmediately: e.target.checked })
                  }
                />
                Start offer immediately
              </label>

              {/* Pick from Phone Stickers */}
              <div className="space-y-3 border-t border-gray-200 pt-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700">
                    Pick from Phone Stickers ({newOffer.selectedStickerIds.length} selected)
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowQuickStickerForm((v) => !v)}
                    className="text-xs font-semibold text-[#4361EE] hover:underline bg-transparent border-none cursor-pointer"
                  >
                    {showQuickStickerForm ? 'Close Sticker Form' : '+ New Phone Sticker'}
                  </button>
                </div>

                {showQuickStickerForm && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 space-y-2.5">
                    <p className="text-xs font-bold text-gray-800">Add New Phone Sticker to Catalog</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="Sticker Name *"
                        value={quickSticker.name}
                        onChange={(e) => setQuickSticker({ ...quickSticker, name: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 p-2 text-xs bg-white"
                      />
                      <input
                        type="text"
                        placeholder="SKU (e.g. STK-RETRO-01)"
                        value={quickSticker.sku}
                        onChange={(e) => setQuickSticker({ ...quickSticker, sku: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 p-2 text-xs font-mono bg-white"
                      />
                      <input
                        type="url"
                        placeholder="Sticker Image URL"
                        value={quickSticker.image}
                        onChange={(e) => setQuickSticker({ ...quickSticker, image: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 p-2 text-xs bg-white sm:col-span-2"
                      />
                      <input
                        type="text"
                        placeholder="Colour (e.g. Multicolour)"
                        value={quickSticker.colour}
                        onChange={(e) => setQuickSticker({ ...quickSticker, colour: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 p-2 text-xs bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Theme (e.g. Aesthetic)"
                        value={quickSticker.theme}
                        onChange={(e) => setQuickSticker({ ...quickSticker, theme: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 p-2 text-xs bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Pattern (e.g. Retro)"
                        value={quickSticker.pattern}
                        onChange={(e) => setQuickSticker({ ...quickSticker, pattern: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 p-2 text-xs bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Dimensions (e.g. 10 x 10 x 3 cm)"
                        value={quickSticker.itemDimensions}
                        onChange={(e) =>
                          setQuickSticker({ ...quickSticker, itemDimensions: e.target.value })
                        }
                        className="w-full rounded-lg border border-gray-300 p-2 text-xs bg-white"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={savingSticker}
                        onClick={handleQuickCreateSticker}
                        className="px-3.5 py-1.5 rounded-lg bg-[#4361EE] text-white text-xs font-semibold border-none cursor-pointer disabled:opacity-60"
                      >
                        {savingSticker ? 'Saving...' : 'Save & Select Sticker'}
                      </button>
                    </div>
                  </div>
                )}

                {phoneStickers.length === 0 ? (
                  <p className="text-xs text-gray-500 p-4 rounded-xl border border-dashed border-gray-300 text-center">
                    No phone stickers found in the PhoneSticker collection yet. Click &ldquo;+ New Phone Sticker&rdquo; above to add one.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
                    {phoneStickers.map((st) => {
                      const selected = newOffer.selectedStickerIds.includes(st._id);
                      return (
                        <button
                          key={st._id}
                          type="button"
                          onClick={() => toggleStickerSelection(st._id)}
                          className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                            selected
                              ? 'border-[#4361EE] bg-blue-50/70 ring-1 ring-[#4361EE]'
                              : 'border-gray-200 bg-white hover:bg-gray-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            readOnly
                            checked={selected}
                            className="shrink-0 accent-[#4361EE]"
                          />
                          {st.image ? (
                            <Image
                              src={st.image}
                              alt={st.name || 'Sticker'}
                              width={40}
                              height={40}
                              unoptimized
                              className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center text-base shrink-0">
                              ✨
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-gray-900 truncate">{st.name}</p>
                            <p className="text-[11px] text-gray-500 truncate">
                              {[st.theme, st.colour, st.pattern].filter(Boolean).join(' • ') || st.sku}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 bg-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-[#4361EE] text-white text-sm font-semibold border-none cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Creating...' : 'Create Offer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Offer Sticker Modal */}
      {showStickerModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-gray-900">
              {targetOfferIdForSticker ? 'Add Sticker to Offer' : 'Add Offer Sticker'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Sticker Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Retro Vintage Sticker Sheet"
                  value={quickSticker.name}
                  onChange={(e) => setQuickSticker({ ...quickSticker, name: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 p-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">SKU</label>
                <input
                  type="text"
                  placeholder="e.g. STK-RETRO-01"
                  value={quickSticker.sku}
                  onChange={(e) => setQuickSticker({ ...quickSticker, sku: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 p-2 text-xs font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 mb-1">Sticker Image URL</label>
                <input
                  type="url"
                  placeholder="https://res.cloudinary.com/..."
                  value={quickSticker.image}
                  onChange={(e) => setQuickSticker({ ...quickSticker, image: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 p-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Colour</label>
                <input
                  type="text"
                  value={quickSticker.colour}
                  onChange={(e) => setQuickSticker({ ...quickSticker, colour: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 p-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Theme</label>
                <input
                  type="text"
                  value={quickSticker.theme}
                  onChange={(e) => setQuickSticker({ ...quickSticker, theme: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 p-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Pattern</label>
                <input
                  type="text"
                  value={quickSticker.pattern}
                  onChange={(e) => setQuickSticker({ ...quickSticker, pattern: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 p-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">No. of Stickers</label>
                <input
                  type="number"
                  min="1"
                  value={quickSticker.no_of_sticker}
                  onChange={(e) => setQuickSticker({ ...quickSticker, no_of_sticker: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 p-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Item Dimensions</label>
                <input
                  type="text"
                  value={quickSticker.itemDimensions}
                  onChange={(e) => setQuickSticker({ ...quickSticker, itemDimensions: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 p-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Unit Count</label>
                <input
                  type="text"
                  value={quickSticker.unitCount}
                  onChange={(e) => setQuickSticker({ ...quickSticker, unitCount: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 p-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Number of Items</label>
                <input
                  type="number"
                  min="1"
                  value={quickSticker.numberOfItems}
                  onChange={(e) => setQuickSticker({ ...quickSticker, numberOfItems: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 p-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Original Price (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={quickSticker.originalPrice}
                  onChange={(e) => setQuickSticker({ ...quickSticker, originalPrice: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 p-2 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Features (comma separated)
                </label>
                <input
                  type="text"
                  placeholder="Waterproof, Matte Finish, Easy Peel"
                  value={quickSticker.featuresText || ''}
                  onChange={(e) => setQuickSticker({ ...quickSticker, featuresText: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 p-2 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowStickerModal(false);
                  setTargetOfferIdForSticker(null);
                }}
                className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 bg-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingSticker}
                onClick={handleQuickCreateSticker}
                className="px-4 py-2 rounded-lg bg-[#4361EE] text-white text-sm font-semibold border-none cursor-pointer disabled:opacity-60"
              >
                {savingSticker ? 'Saving...' : targetOfferIdForSticker ? 'Save & Attach Sticker' : 'Save Offer Sticker'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
