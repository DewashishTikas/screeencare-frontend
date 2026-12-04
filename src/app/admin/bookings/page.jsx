'use client';

import { useState, useEffect, useCallback } from 'react';
import { adminFetch } from '../_lib/adminApi';

const deliveryStatusConfig = {
  pending: { label: 'Awaiting assignment', bg: 'bg-amber-100', text: 'text-amber-800' },
  assigned: { label: 'Assigned', bg: 'bg-blue-100', text: 'text-blue-800' },
  picked_up: { label: 'Picked up', bg: 'bg-indigo-100', text: 'text-indigo-800' },
  out_for_delivery: { label: 'Out for delivery', bg: 'bg-purple-100', text: 'text-purple-800' },
  delivered: { label: 'Completed', bg: 'bg-green-100', text: 'text-green-800' },
  cancelled: { label: 'Cancelled', bg: 'bg-red-100', text: 'text-red-800' },
  failed: { label: 'Failed', bg: 'bg-red-100', text: 'text-red-800' },
};

function StatusBadge({ status }) {
  const cfg = deliveryStatusConfig[status] || {
    label: status || 'Pending',
    bg: 'bg-gray-100',
    text: 'text-gray-700',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${cfg.bg} ${cfg.text}`}>
      {cfg.label}
    </span>
  );
}

export default function BookingsPage() {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [technicians, setTechnicians] = useState([]);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [deliveryStatusFilter, setDeliveryStatusFilter] = useState('');
  const [customerTypeFilter, setCustomerTypeFilter] = useState('');

  // Modals
  const [assignModalOrder, setAssignModalOrder] = useState(null);
  const [selectedTechId, setSelectedTechId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');
  const [assigning, setAssigning] = useState(false);

  const [detailOrder, setDetailOrder] = useState(null);
  const [actionMsg, setActionMsg] = useState('');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      params.set('limit', '50');
      if (search.trim()) params.set('search', search.trim());
      if (deliveryStatusFilter) params.set('deliveryStatus', deliveryStatusFilter);
      if (customerTypeFilter) params.set('customerType', customerTypeFilter);

      const [ordersRes, techRes, addrRes] = await Promise.all([
        adminFetch(`/admin/orders?${params.toString()}`),
        adminFetch('/admin/technicians'),
        adminFetch('/admin/addresses'),
      ]);

      setOrders(ordersRes.data || []);
      setTotal(ordersRes.total || 0);
      setTechnicians(techRes.data || []);
      setSavedAddresses(addrRes.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, [search, deliveryStatusFilter, customerTypeFilter]);

  useEffect(() => {
    const t = setTimeout(loadData, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  const handleAssignTechnician = async (e) => {
    e.preventDefault();
    if (!assignModalOrder || !selectedTechId) return;
    try {
      setAssigning(true);
      await adminFetch('/delivery/assign', {
        method: 'POST',
        body: JSON.stringify({
          orderId: assignModalOrder._id,
          deliveryPartnerId: selectedTechId,
          notes: assignNotes.trim(),
        }),
      });
      setActionMsg(`Assigned technician to ${assignModalOrder.orderNumber}`);
      setAssignModalOrder(null);
      setSelectedTechId('');
      setAssignNotes('');
      await loadData();
    } catch (err) {
      alert(err.message || 'Failed to assign technician');
    } finally {
      setAssigning(false);
    }
  };

  const handleMarkComplete = async (order) => {
    if (!confirm(`Mark order ${order.orderNumber} as completed/delivered?`)) return;
    try {
      await adminFetch(`/delivery/orders/${order._id}/complete`, {
        method: 'PATCH',
        body: JSON.stringify({ notes: 'Completed by admin' }),
      });
      setActionMsg(`Order ${order.orderNumber} marked completed`);
      await loadData();
    } catch (err) {
      alert(err.message || 'Failed to complete order');
    }
  };

  const handleCancelOrder = async (order) => {
    const reason = prompt(`Enter cancellation reason for ${order.orderNumber}:`, 'Cancelled by admin');
    if (!reason) return;
    try {
      await adminFetch(`/delivery/orders/${order._id}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({ reason }),
      });
      setActionMsg(`Order ${order.orderNumber} cancelled`);
      await loadData();
    } catch (err) {
      alert(err.message || 'Failed to cancel order');
    }
  };

  const formatAddress = (addr) => {
    if (!addr) return '—';
    const street = [addr.addressLine1, addr.addressLine2].filter(Boolean).join(', ');
    const region = [addr.city, addr.state].filter(Boolean).join(', ');
    const pin = addr.pincode ? ` - ${addr.pincode}` : '';
    return [street, `${region}${pin}`].filter(Boolean).join(', ') || '—';
  };

  const handleExportCsv = () => {
    const headers = ['Order Number', 'Type', 'Customer', 'Phone', 'Address', 'City', 'Items', 'Technician', 'Delivery Status', 'Amount'];
    const rows = orders.map((o) => [
      o.orderNumber,
      o.customerType || 'consumer',
      o.shippingAddress?.name || o.userId?.name || '',
      o.shippingAddress?.phone || o.userId?.phone || '',
      formatAddress(o.shippingAddress),
      o.shippingAddress?.city || '',
      (o.items || []).map((i) => `${i.productNameSnapshot} x${i.quantity}`).join(' | '),
      o.assignedDeliveryPartnerId?.name || 'Unassigned',
      o.deliveryStatus || 'pending',
      o.grandTotal || 0,
    ]);
    const csvContent =
      [headers, ...rows]
        .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `apexguard-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Booking management</h1>
          <p className="mt-1 text-sm text-gray-500">
            Live orders from MongoDB — assign technicians, inspect items, and update delivery status.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={orders.length === 0}
          className="inline-flex items-center gap-2 rounded-lg bg-[#4361EE] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#3a56d4] disabled:opacity-50 transition-colors cursor-pointer border-none"
        >
          Export filtered list ({orders.length})
        </button>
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
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadData}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-100 text-red-800 border-none cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order #, customer, phone, city"
          className="h-9 w-72 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 placeholder:text-gray-400 focus:border-[#4361EE] focus:outline-none focus:ring-1 focus:ring-[#4361EE]"
        />

        <select
          value={deliveryStatusFilter}
          onChange={(e) => setDeliveryStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-[#4361EE] focus:outline-none"
        >
          <option value="">All delivery statuses</option>
          <option value="pending">Awaiting assignment</option>
          <option value="assigned">Assigned</option>
          <option value="picked_up">Picked up</option>
          <option value="out_for_delivery">Out for delivery</option>
          <option value="delivered">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <select
          value={customerTypeFilter}
          onChange={(e) => setCustomerTypeFilter(e.target.value)}
          className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-[#4361EE] focus:outline-none"
        >
          <option value="">All customer types</option>
          <option value="consumer">Individual (Consumer)</option>
          <option value="business">Business (B2B)</option>
        </select>
      </div>

      {/* Table card */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold text-gray-900">All bookings</h2>
            <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-[#4361EE]">
              {total} records
            </span>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="text-xs font-semibold text-gray-500 hover:text-gray-900 bg-transparent border-none cursor-pointer"
          >
            Refresh
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                <th className="px-6 py-3">Booking</th>
                <th className="px-6 py-3">Customer</th>
                <th className="px-6 py-3">Address</th>
                <th className="px-6 py-3">Items</th>
                <th className="px-6 py-3">Schedule / Notes</th>
                <th className="px-6 py-3">Technician</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Amount</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-6 py-10 text-center text-gray-400">
                    Loading bookings from database...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-10 text-center text-gray-400">
                    No bookings match the selected filters.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order._id} className="transition-colors hover:bg-gray-50/70">
                    <td className="whitespace-nowrap px-6 py-4">
                      <button
                        type="button"
                        onClick={() => setDetailOrder(order)}
                        className="font-mono font-semibold text-[#4361EE] hover:underline bg-transparent border-none cursor-pointer p-0"
                      >
                        {order.orderNumber}
                      </button>
                      <div className="text-[11px] uppercase text-gray-400 mt-0.5">
                        {order.customerType || 'consumer'}
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4">
                      <div className="font-medium text-gray-900">
                        {order.shippingAddress?.name || order.userId?.name || 'Customer'}
                      </div>
                      <div className="text-xs text-gray-500">
                        {order.shippingAddress?.phone || order.userId?.phone || ''}
                      </div>
                    </td>

                    <td className="px-6 py-4 max-w-[260px]">
                      <div className="text-xs text-gray-800 leading-snug">
                        {[order.shippingAddress?.addressLine1, order.shippingAddress?.addressLine2]
                          .filter(Boolean)
                          .join(', ') || '—'}
                      </div>
                      <div className="text-[11px] text-gray-500 mt-0.5">
                        {[order.shippingAddress?.city, order.shippingAddress?.state]
                          .filter(Boolean)
                          .join(', ')}
                        {order.shippingAddress?.pincode ? ` - ${order.shippingAddress.pincode}` : ''}
                      </div>
                    </td>

                    <td className="px-6 py-4 max-w-[240px]">
                      <div className="text-gray-900 truncate">
                        {order.items?.[0]?.productNameSnapshot || 'Screen Protector'}
                      </div>
                      <div className="text-xs text-gray-500">
                        Qty: {(order.items || []).reduce((s, i) => s + (i.quantity || 1), 0)}
                        {order.items?.length > 1 ? ` (${order.items.length} SKUs)` : ''}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {order.freeSticker?.stickerId && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            🎁 {order.freeSticker.name}
                          </span>
                        )}
                        {(order.items || []).some((it) => {
                          const txt = `${it.productNameSnapshot || ''} ${it.skuSnapshot || ''} ${it.productId?.categoryId?.name || ''}`.toLowerCase();
                          return txt.includes('decorate') || txt.includes('dmk-');
                        }) ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                            ✨ Decorate Me Kit
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 text-gray-500">
                            Decorate Me Kit: Not available
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-4 max-w-[200px] text-xs text-gray-600 truncate">
                      {order.deliveryRecord?.deliveryNotes ||
                        new Date(order.createdAt).toLocaleDateString('en-IN')}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4">
                      {order.assignedDeliveryPartnerId ? (
                        <span className="font-medium text-gray-900">
                          {order.assignedDeliveryPartnerId.name}
                        </span>
                      ) : (
                        <span className="text-xs italic text-amber-600">Unassigned</span>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4">
                      <StatusBadge status={order.deliveryStatus} />
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-right font-semibold text-gray-900">
                      ₹{(order.grandTotal || 0).toLocaleString('en-IN')}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-right space-x-2">
                      {order.orderStatus !== 'delivered' && (
                        <button
                          type="button"
                          onClick={() => {
                            setAssignModalOrder(order);
                            setSelectedTechId(order.assignedDeliveryPartnerId?._id || '');
                            setAssignNotes('');
                          }}
                          className="text-xs font-semibold text-[#4361EE] hover:underline bg-transparent border-none cursor-pointer"
                        >
                          {order.assignedDeliveryPartnerId || order.orderStatus === 'cancelled' || order.deliveryStatus === 'cancelled'
                            ? 'Reassign'
                            : 'Assign'}
                        </button>
                      )}
                      {order.orderStatus !== 'cancelled' && order.orderStatus !== 'delivered' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleMarkComplete(order)}
                            className="text-xs font-semibold text-emerald-600 hover:underline bg-transparent border-none cursor-pointer"
                          >
                            Complete
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCancelOrder(order)}
                            className="text-xs font-semibold text-red-500 hover:underline bg-transparent border-none cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {(order.orderStatus === 'cancelled' || order.orderStatus === 'delivered') && (
                        <button
                          type="button"
                          onClick={() => setDetailOrder(order)}
                          className="text-xs font-semibold text-gray-600 hover:underline bg-transparent border-none cursor-pointer"
                        >
                          Details
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Saved Customer & Business Addresses from Bookings */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold text-gray-900">Saved booking addresses</h2>
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
              {savedAddresses.length} saved
            </span>
          </div>
        </div>
        {savedAddresses.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-gray-400">
            No saved addresses yet. Addresses saved after bookings will appear here.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
            {savedAddresses.map((addr) => (
              <div key={addr._id} className="p-4 rounded-xl border border-gray-200 bg-gray-50/50 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-900 text-sm">{addr.name}</span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#4361EE] font-semibold uppercase text-[10px]">
                    {addr.addressType || 'consumer'}
                  </span>
                </div>
                <p className="text-gray-600">{addr.phone} {addr.userId?.email ? `· ${addr.userId.email}` : ''}</p>
                <p className="text-gray-700">
                  {addr.addressLine1}{addr.addressLine2 ? `, ${addr.addressLine2}` : ''}
                </p>
                <p className="text-gray-600">
                  {addr.city}, {addr.state} - {addr.pincode}
                </p>
                {addr.landmark && <p className="text-gray-400">Landmark: {addr.landmark}</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Assign Technician Modal */}
      {assignModalOrder && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 mb-1">Assign technician</h3>
            <p className="text-xs text-gray-500 mb-4">
              Order <strong className="font-mono text-[#4361EE]">{assignModalOrder.orderNumber}</strong> ·{' '}
              {assignModalOrder.shippingAddress?.city}
            </p>
            <form onSubmit={handleAssignTechnician} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Select technician
                </label>
                <select
                  required
                  value={selectedTechId}
                  onChange={(e) => setSelectedTechId(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                >
                  <option value="">-- Choose technician --</option>
                  {technicians.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.name} ({t.role}) — {t.stats?.activeTasks || 0} active tasks
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Dispatch notes (optional)
                </label>
                <input
                  type="text"
                  value={assignNotes}
                  onChange={(e) => setAssignNotes(e.target.value)}
                  placeholder="e.g. Carry 2x tempered glass spares"
                  className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAssignModalOrder(null)}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 bg-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assigning}
                  className="px-4 py-2 rounded-lg bg-[#4361EE] text-white text-sm font-medium hover:bg-[#3a54d4] border-none cursor-pointer disabled:opacity-60"
                >
                  {assigning ? 'Assigning...' : 'Confirm assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Details Modal */}
      {detailOrder && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-lg font-bold text-gray-900 font-mono">{detailOrder.orderNumber}</h3>
                <p className="text-xs text-gray-500">
                  Placed {new Date(detailOrder.createdAt).toLocaleString('en-IN')}
                </p>
              </div>
              <StatusBadge status={detailOrder.deliveryStatus} />
            </div>

            <div className="text-xs space-y-1 bg-gray-50 p-3.5 rounded-xl">
              <p className="font-bold text-gray-900 text-sm">Shipping Address</p>
              <p className="text-gray-700">{detailOrder.shippingAddress?.name} · {detailOrder.shippingAddress?.phone}</p>
              <p className="text-gray-600">
                {detailOrder.shippingAddress?.addressLine1}{' '}
                {detailOrder.shippingAddress?.addressLine2}
              </p>
              <p className="text-gray-600">
                {detailOrder.shippingAddress?.city}, {detailOrder.shippingAddress?.state} - {detailOrder.shippingAddress?.pincode}
              </p>
            </div>

            <div>
              <p className="font-bold text-gray-900 text-xs uppercase tracking-wider mb-2">Items Ordered</p>
              <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl">
                {(detailOrder.items || []).map((it, i) => (
                  <div key={i} className="p-3 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-gray-900">{it.productNameSnapshot}</p>
                      <p className="text-gray-400 font-mono">{it.skuSnapshot} · Qty {it.quantity}</p>
                    </div>
                    <span className="font-bold text-gray-900">
                      ₹{(it.totalPrice || it.unitPrice * it.quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
                {detailOrder.freeSticker?.stickerId && (
                  <div className="p-3 flex items-center justify-between text-xs bg-emerald-50/50">
                    <div>
                      <p className="font-semibold text-emerald-800">
                        🎁 Free Sticker: {detailOrder.freeSticker.name}
                      </p>
                      <p className="text-emerald-600 font-mono">
                        {detailOrder.freeSticker.sku || 'STICKER-FREE'} · Qty 1
                      </p>
                    </div>
                    <span className="font-bold text-emerald-700">FREE</span>
                  </div>
                )}
                {!(detailOrder.items || []).some((it) => {
                  const txt = `${it.productNameSnapshot || ''} ${it.skuSnapshot || ''} ${it.productId?.categoryId?.name || ''}`.toLowerCase();
                  return txt.includes('decorate') || txt.includes('dmk-');
                }) && (
                  <div className="p-3 flex items-center justify-between text-xs bg-gray-50 text-gray-500">
                    <span>✨ Decorate Me Kit</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t text-sm font-bold text-gray-900">
              <span>Grand Total</span>
              <span className="text-[#4361EE] text-lg">
                ₹{(detailOrder.grandTotal || 0).toLocaleString('en-IN')}
              </span>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                className="px-4 py-2 rounded-lg bg-gray-900 text-white text-xs font-semibold border-none cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
