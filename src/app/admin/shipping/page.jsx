'use client';

import { useState, useEffect, useCallback } from 'react';
import { adminFetch } from '../_lib/adminApi';

const STATUS_BADGE = {
  PENDING_CREATION: 'bg-slate-100 text-slate-700 border-slate-200',
  ORDER_CREATED: 'bg-blue-50 text-[#2563EB] border-blue-200',
  AWB_ASSIGNED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  PICKUP_SCHEDULED: 'bg-purple-50 text-purple-700 border-purple-200',
  PICKED_UP: 'bg-sky-50 text-sky-700 border-sky-200',
  IN_TRANSIT: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  REACHED_DESTINATION_HUB: 'bg-teal-50 text-teal-700 border-teal-200',
  OUT_FOR_DELIVERY: 'bg-amber-50 text-amber-700 border-amber-200',
  DELIVERED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  DELAYED: 'bg-orange-50 text-orange-700 border-orange-200',
  EXCEPTION: 'bg-red-50 text-red-700 border-red-200',
  RTO_INITIATED: 'bg-rose-50 text-rose-700 border-rose-200',
  RTO_DELIVERED: 'bg-rose-100 text-rose-800 border-rose-300',
  CANCELLED: 'bg-gray-100 text-gray-500 border-gray-200',
};

const EMPTY_PICKUP_FORM = {
  pickupLocationName: '',
  name: '',
  email: '',
  phone: '',
  address: '',
  address2: '',
  city: '',
  state: '',
  country: 'India',
  pinCode: '',
  isDefault: false,
};

export default function AdminShippingPage() {
  const [tab, setTab] = useState('shipments');
  const [shipments, setShipments] = useState([]);
  const [summary, setSummary] = useState({
    totalB2B: 0,
    pendingCreation: 0,
    readyForDispatch: 0,
    pickupScheduled: 0,
    inTransit: 0,
    outForDelivery: 0,
    delivered: 0,
    exceptions: 0,
    rto: 0,
  });
  const [pickupLocations, setPickupLocations] = useState([]);
  const [shiprocketConfigured, setShiprocketConfigured] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [busyId, setBusyId] = useState(null);

  // Modals
  const [createTarget, setCreateTarget] = useState(null);
  const [createForm, setCreateForm] = useState({
    pickupLocationId: '',
    packageWeight: 0.5,
    packageLength: 15,
    packageBreadth: 12,
    packageHeight: 5,
  });
  const [detailTarget, setDetailTarget] = useState(null);
  const [showAddPickup, setShowAddPickup] = useState(false);
  const [pickupForm, setPickupForm] = useState(EMPTY_PICKUP_FORM);
  const [savingPickup, setSavingPickup] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());

      const [shipRes, locRes] = await Promise.all([
        adminFetch(`/admin/shipping/shipments?${params.toString()}`),
        adminFetch('/admin/shipping/pickup-locations'),
      ]);
      setShipments(shipRes.data || []);
      if (shipRes.summary) setSummary(shipRes.summary);
      setShiprocketConfigured(Boolean(shipRes.shiprocketConfigured || locRes.shiprocketConfigured));
      setPickupLocations(locRes.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load B2B shipping data');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const t = setTimeout(loadData, 150);
    return () => clearTimeout(t);
  }, [loadData]);

  const openCreateModal = (row) => {
    const defaultLoc = pickupLocations.find((l) => l.isDefault) || pickupLocations[0];
    setCreateTarget(row);
    setCreateForm({
      pickupLocationId: defaultLoc?._id || '',
      packageWeight: row.vendorOrder?.packageWeight || 0.5,
      packageLength: row.vendorOrder?.packageLength || 15,
      packageBreadth: row.vendorOrder?.packageBreadth || 12,
      packageHeight: row.vendorOrder?.packageHeight || 5,
    });
  };

  const handleCreateShipment = async (e) => {
    e.preventDefault();
    if (!createTarget) return;
    try {
      setBusyId(createTarget.orderId);
      await adminFetch(`/admin/shipping/shipments/${createTarget.orderId}/create`, {
        method: 'POST',
        body: JSON.stringify(createForm),
      });
      setActionMsg(`Shiprocket shipment created for ${createTarget.orderNumber}`);
      setCreateTarget(null);
      await loadData();
    } catch (err) {
      alert(err.message || 'Failed to create shipment');
    } finally {
      setBusyId(null);
    }
  };

  const handleRowAction = async (row, endpoint, method = 'POST', successText) => {
    const targetId = row.shipment?._id || row.orderId;
    try {
      setBusyId(row.orderId);
      const res = await adminFetch(`/admin/shipping/shipments/${targetId}/${endpoint}`, {
        method,
        body: method === 'POST' ? JSON.stringify({}) : undefined,
      });
      if (res?.labelUrl) window.open(res.labelUrl, '_blank', 'noopener,noreferrer');
      if (res?.manifestUrl) window.open(res.manifestUrl, '_blank', 'noopener,noreferrer');
      setActionMsg(successText || `Action completed for ${row.orderNumber}`);
      await loadData();
    } catch (err) {
      alert(err.message || 'Shipping operation failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddPickupLocation = async (e) => {
    e.preventDefault();
    try {
      setSavingPickup(true);
      await adminFetch('/admin/shipping/pickup-locations', {
        method: 'POST',
        body: JSON.stringify(pickupForm),
      });
      setShowAddPickup(false);
      setPickupForm(EMPTY_PICKUP_FORM);
      setActionMsg('Pickup location registered successfully');
      await loadData();
    } catch (err) {
      alert(err.message || 'Failed to add pickup location');
    } finally {
      setSavingPickup(false);
    }
  };

  const handleSetDefaultPickup = async (id) => {
    try {
      await adminFetch(`/admin/shipping/pickup-locations/${id}/default`, { method: 'PATCH' });
      setActionMsg('Default ApexGuard pickup location updated');
      await loadData();
    } catch (err) {
      alert(err.message || 'Failed to update default pickup');
    }
  };

  const handleSyncPickups = async () => {
    try {
      setLoading(true);
      const res = await adminFetch('/admin/shipping/pickup-locations?sync=true');
      setPickupLocations(res.data || []);
      setActionMsg('Synced pickup locations from Shiprocket');
    } catch (err) {
      alert(err.message || 'Failed to sync from Shiprocket');
    } finally {
      setLoading(false);
    }
  };

  const kpiCards = [
    { label: 'Total B2B Shipments', value: summary.totalB2B, color: 'text-[#102A56]' },
    { label: 'Pending Creation', value: summary.pendingCreation, color: 'text-slate-700' },
    { label: 'Ready for Dispatch', value: summary.readyForDispatch, color: 'text-[#2563EB]' },
    { label: 'Pickup Scheduled', value: summary.pickupScheduled, color: 'text-purple-700' },
    { label: 'In Transit', value: summary.inTransit, color: 'text-cyan-700' },
    { label: 'Out for Delivery', value: summary.outForDelivery, color: 'text-amber-600' },
    { label: 'Delivered', value: summary.delivered, color: 'text-emerald-600' },
    { label: 'Exceptions / RTO', value: summary.exceptions + summary.rto, color: 'text-rose-600' },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-6 bg-[#F1F5F9] min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#DBEAFE] text-[#102A56] mb-1.5">
            Admin Only · B2B Shiprocket Control
          </span>
          <h1 className="text-2xl font-bold text-[#102A56]">B2B Shipping Management</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Manage ApexGuard pickup warehouses, Shiprocket B2B shipments, AWBs, labels, and tracking.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('shipments')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer border ${
              tab === 'shipments'
                ? 'bg-[#2563EB] text-white border-[#2563EB]'
                : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            B2B Shipments ({summary.totalB2B})
          </button>
          <button
            type="button"
            onClick={() => setTab('pickups')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer border ${
              tab === 'pickups'
                ? 'bg-[#2563EB] text-white border-[#2563EB]'
                : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            Pickup Locations ({pickupLocations.length})
          </button>
        </div>
      </div>

      {!shiprocketConfigured && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          <strong>Shiprocket credentials not configured:</strong> Set <code>SHIPROCKET_EMAIL</code>,{' '}
          <code>SHIPROCKET_PASSWORD</code>, and <code>SHIPROCKET_WEBHOOK_SECRET</code> in backend <code>.env</code> to execute live Shiprocket API calls.
        </div>
      )}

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

      {/* KPI Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {kpiCards.map((c) => (
          <div key={c.label} className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">{c.label}</p>
            <p className={`text-2xl font-bold mt-1 ${c.color}`}>{c.value}</p>
          </div>
        ))}
      </div>

      {tab === 'shipments' ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING_CREATION">Pending Creation</option>
                <option value="ORDER_CREATED">Order Created</option>
                <option value="AWB_ASSIGNED">AWB Assigned</option>
                <option value="PICKUP_SCHEDULED">Pickup Scheduled</option>
                <option value="IN_TRANSIT">In Transit</option>
                <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                <option value="DELIVERED">Delivered</option>
                <option value="EXCEPTION">Exception / Delayed</option>
                <option value="RTO_INITIATED">RTO</option>
              </select>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order #, business, or PIN..."
                className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg w-64"
              />
            </div>
            <button
              type="button"
              onClick={loadData}
              className="px-4 py-2 rounded-lg bg-[#102A56] text-white text-xs font-semibold border-none cursor-pointer"
            >
              Refresh
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-500 uppercase">
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Vendor</th>
                  <th className="px-4 py-3">Business Customer</th>
                  <th className="px-4 py-3">Pickup</th>
                  <th className="px-4 py-3">Delivery PIN</th>
                  <th className="px-4 py-3">Courier / AWB</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                      Loading B2B shipments...
                    </td>
                  </tr>
                ) : shipments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                      No B2B orders found.
                    </td>
                  </tr>
                ) : (
                  shipments.map((row) => {
                    const isBusy = busyId === row.orderId;
                    const badge = STATUS_BADGE[row.shipmentStatus] || STATUS_BADGE.PENDING_CREATION;
                    return (
                      <tr key={row.orderId} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3">
                          <div className="font-mono text-xs font-bold text-[#102A56]">{row.orderNumber}</div>
                          <div className="text-[11px] text-slate-500">
                            {new Date(row.orderDate).toLocaleDateString('en-IN')} · ₹{row.grandTotal}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-xs font-semibold text-slate-800">
                            {row.vendor?.businessName || '—'}
                          </div>
                          <span className={`inline-block mt-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full ${row.vendorReady ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                            {row.vendorReady ? 'Vendor Ready' : 'Vendor Preparing'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-xs font-semibold text-slate-800">{row.businessCustomer?.name}</div>
                          <div className="text-[11px] text-slate-500">
                            {row.businessCustomer?.city}, {row.businessCustomer?.state}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">
                          {row.pickupLocationName || 'Not assigned'}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-700">
                          {row.businessCustomer?.pincode || '—'}
                        </td>
                        <td className="px-4 py-3">
                          {row.awbCode ? (
                            <div>
                              <div className="text-xs font-semibold text-slate-800">{row.courierName}</div>
                              <div className="font-mono text-[11px] text-[#2563EB]">{row.awbCode}</div>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">Not assigned</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badge}`}>
                            {row.shipmentStatus.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                          {!row.shipment?.shiprocketOrderId && (
                            <button
                              type="button"
                              disabled={isBusy || !row.vendorReady}
                              onClick={() => openCreateModal(row)}
                              className="px-2.5 py-1 rounded-lg bg-[#2563EB] text-white text-xs font-semibold border-none cursor-pointer disabled:opacity-40"
                            >
                              Create Shipment
                            </button>
                          )}
                          {row.shipment?.shiprocketOrderId && !row.awbCode && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleRowAction(row, 'assign-awb', 'POST', `AWB assigned for ${row.orderNumber}`)}
                              className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-semibold border-none cursor-pointer disabled:opacity-40"
                            >
                              Assign AWB
                            </button>
                          )}
                          {row.awbCode && row.shipmentStatus === 'AWB_ASSIGNED' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleRowAction(row, 'request-pickup', 'POST', `Pickup scheduled for ${row.orderNumber}`)}
                              className="px-2.5 py-1 rounded-lg bg-purple-600 text-white text-xs font-semibold border-none cursor-pointer disabled:opacity-40"
                            >
                              Schedule Pickup
                            </button>
                          )}
                          {row.shipment?.shipmentId && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleRowAction(row, 'label', 'GET', `Label ready for ${row.orderNumber}`)}
                              className="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200 cursor-pointer"
                            >
                              Label
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDetailTarget(row)}
                            className="px-2 py-1 rounded-lg bg-white text-[#102A56] text-xs font-semibold border border-slate-200 cursor-pointer"
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Pickup Locations Tab */
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#102A56]">ApexGuard Registered Pickup Locations</h2>
              <p className="text-xs text-slate-500">
                Only ApexGuard Admin can register or select Shiprocket pickup warehouses.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {shiprocketConfigured && (
                <button
                  type="button"
                  onClick={handleSyncPickups}
                  className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Sync from Shiprocket
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowAddPickup(true)}
                className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold border-none cursor-pointer"
              >
                + Add Pickup Location
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pickupLocations.length === 0 ? (
              <div className="col-span-full p-8 text-center text-slate-400 border border-dashed border-slate-300 rounded-xl text-sm">
                No pickup locations registered yet. Add your primary ApexGuard warehouse.
              </div>
            ) : (
              pickupLocations.map((loc) => (
                <div
                  key={loc._id}
                  className={`p-4 rounded-xl border ${loc.isDefault ? 'border-[#2563EB] bg-blue-50/40' : 'border-slate-200 bg-white'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[#102A56]">{loc.pickupLocationName}</span>
                    {loc.isDefault && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#2563EB] text-white">
                        DEFAULT
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-700 mt-1.5 font-medium">{loc.name} · {loc.phone}</p>
                  <p className="text-xs text-slate-600 mt-1">{loc.address}{loc.address2 ? `, ${loc.address2}` : ''}</p>
                  <p className="text-xs text-slate-600">{loc.city}, {loc.state} - <strong className="font-mono">{loc.pinCode}</strong></p>
                  {!loc.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleSetDefaultPickup(loc._id)}
                      className="mt-3 text-xs font-semibold text-[#2563EB] hover:underline bg-transparent border-none cursor-pointer p-0"
                    >
                      Set as Default Warehouse
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Create Shipment Modal */}
      {createTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-[#102A56]">Create B2B Shiprocket Shipment</h3>
            <p className="text-xs text-slate-500">Order #{createTarget.orderNumber} → {createTarget.businessCustomer?.name} ({createTarget.businessCustomer?.pincode})</p>
            <form onSubmit={handleCreateShipment} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ApexGuard Pickup Location *</label>
                <select
                  required
                  value={createForm.pickupLocationId}
                  onChange={(e) => setCreateForm({ ...createForm, pickupLocationId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-sm bg-white"
                >
                  <option value="">Select warehouse</option>
                  {pickupLocations.map((l) => (
                    <option key={l._id} value={l._id}>
                      {l.pickupLocationName} ({l.city} - {l.pinCode})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Weight (kg)</label>
                  <input type="number" step="0.1" min="0.1" required value={createForm.packageWeight} onChange={(e) => setCreateForm({ ...createForm, packageWeight: e.target.value })} className="w-full rounded-lg border border-slate-300 p-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Length (cm)</label>
                  <input type="number" min="1" required value={createForm.packageLength} onChange={(e) => setCreateForm({ ...createForm, packageLength: e.target.value })} className="w-full rounded-lg border border-slate-300 p-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Breadth (cm)</label>
                  <input type="number" min="1" required value={createForm.packageBreadth} onChange={(e) => setCreateForm({ ...createForm, packageBreadth: e.target.value })} className="w-full rounded-lg border border-slate-300 p-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Height (cm)</label>
                  <input type="number" min="1" required value={createForm.packageHeight} onChange={(e) => setCreateForm({ ...createForm, packageHeight: e.target.value })} className="w-full rounded-lg border border-slate-300 p-2 text-sm" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCreateTarget(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white cursor-pointer">Cancel</button>
                <button type="submit" disabled={busyId === createTarget.orderId} className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold border-none cursor-pointer">
                  {busyId === createTarget.orderId ? 'Creating...' : 'Create Shipment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Shipment Details & Tracking Modal */}
      {detailTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setDetailTarget(null)}>
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#102A56]">Shipment Details · {detailTarget.orderNumber}</h3>
              <button type="button" onClick={() => setDetailTarget(null)} className="text-xs font-bold text-slate-500 bg-transparent border-none cursor-pointer">Close</button>
            </div>
            <div className="text-xs space-y-1.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <p><strong>Shiprocket Order ID:</strong> {detailTarget.shipment?.shiprocketOrderId || '—'}</p>
              <p><strong>Shipment ID:</strong> {detailTarget.shipment?.shipmentId || '—'}</p>
              <p><strong>AWB:</strong> {detailTarget.awbCode || '—'} ({detailTarget.courierName || '—'})</p>
              <p><strong>Pickup:</strong> {detailTarget.pickupLocationName || '—'}</p>
              <p><strong>Delivery Address:</strong> {detailTarget.shippingAddress?.addressLine1}, {detailTarget.shippingAddress?.city}, {detailTarget.shippingAddress?.state} - {detailTarget.shippingAddress?.pincode}</p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">Tracking History</h4>
              {detailTarget.shipment?.trackingHistory?.length ? (
                <div className="space-y-2">
                  {detailTarget.shipment.trackingHistory.map((ev, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg border border-slate-200 text-xs">
                      <div className="font-semibold text-[#102A56]">{ev.status} · {ev.activity}</div>
                      <div className="text-slate-500 mt-0.5">{ev.location} · {new Date(ev.timestamp).toLocaleString('en-IN')}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No tracking events recorded yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Pickup Location Modal */}
      {showAddPickup && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-[#102A56]">Register ApexGuard Pickup Location</h3>
            <form onSubmit={handleAddPickupLocation} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Location Nickname *</label>
                  <input required maxLength={36} value={pickupForm.pickupLocationName} onChange={(e) => setPickupForm({ ...pickupForm, pickupLocationName: e.target.value })} placeholder="ApexGuard-Hub-1" className="w-full rounded-lg border border-slate-300 p-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Name *</label>
                  <input required value={pickupForm.name} onChange={(e) => setPickupForm({ ...pickupForm, name: e.target.value })} className="w-full rounded-lg border border-slate-300 p-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                  <input required type="email" value={pickupForm.email} onChange={(e) => setPickupForm({ ...pickupForm, email: e.target.value })} className="w-full rounded-lg border border-slate-300 p-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone *</label>
                  <input required value={pickupForm.phone} onChange={(e) => setPickupForm({ ...pickupForm, phone: e.target.value })} className="w-full rounded-lg border border-slate-300 p-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Address Line 1 *</label>
                <input required value={pickupForm.address} onChange={(e) => setPickupForm({ ...pickupForm, address: e.target.value })} className="w-full rounded-lg border border-slate-300 p-2 text-sm" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                  <input required value={pickupForm.city} onChange={(e) => setPickupForm({ ...pickupForm, city: e.target.value })} className="w-full rounded-lg border border-slate-300 p-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
                  <input required value={pickupForm.state} onChange={(e) => setPickupForm({ ...pickupForm, state: e.target.value })} className="w-full rounded-lg border border-slate-300 p-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">PIN Code *</label>
                  <input required pattern="\d{6}" value={pickupForm.pinCode} onChange={(e) => setPickupForm({ ...pickupForm, pinCode: e.target.value })} className="w-full rounded-lg border border-slate-300 p-2 text-sm" />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input type="checkbox" checked={pickupForm.isDefault} onChange={(e) => setPickupForm({ ...pickupForm, isDefault: e.target.checked })} />
                Set as default ApexGuard warehouse
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddPickup(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white cursor-pointer">Cancel</button>
                <button type="submit" disabled={savingPickup} className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold border-none cursor-pointer">
                  {savingPickup ? 'Registering...' : 'Register Pickup'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
