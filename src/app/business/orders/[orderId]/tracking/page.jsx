'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

function BusinessOrderTrackingContent() {
  const params = useParams();
  const orderId = params?.orderId;
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!orderId) return;
    let active = true;
    const backendUrl = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000';
    fetch(`${backendUrl}/business/orders/${orderId}/tracking`, {
      credentials: 'include',
    })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json?.error || 'Failed to load tracking');
        return json;
      })
      .then((json) => {
        if (active) setTracking(json.data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load B2B shipment tracking');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F1F5F9] py-12 px-4">
        <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Loading B2B shipment tracking...
        </div>
      </div>
    );
  }

  if (error || !tracking) {
    return (
      <div className="min-h-screen bg-[#F1F5F9] py-12 px-4">
        <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-red-200 p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-red-700">{error || 'Tracking unavailable'}</p>
          <Link href="/track" className="inline-block text-xs font-semibold text-[#2563EB] hover:underline">
            Back to Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F1F5F9] py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-[#DBEAFE] text-[#102A56]">
                B2B Shipment Tracking
              </span>
              <h1 className="text-xl font-bold text-[#102A56] mt-1">
                Order #{tracking.orderNumber}
              </h1>
            </div>
            <span className="inline-flex px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-[#2563EB] border border-blue-200">
              {String(tracking.shipmentStatus || 'PENDING').replace(/_/g, ' ')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5 pt-5 border-t border-slate-100 text-xs">
            <div>
              <p className="text-slate-500 font-semibold uppercase">Courier Partner</p>
              <p className="text-sm font-bold text-[#102A56] mt-0.5">{tracking.courierName || 'Awaiting Assignment'}</p>
            </div>
            <div>
              <p className="text-slate-500 font-semibold uppercase">AWB Number</p>
              <p className="text-sm font-mono font-bold text-[#2563EB] mt-0.5">{tracking.awbCode || 'Pending'}</p>
            </div>
            <div>
              <p className="text-slate-500 font-semibold uppercase">Estimated Delivery</p>
              <p className="text-sm font-bold text-[#102A56] mt-0.5">
                {tracking.estimatedDeliveryDate
                  ? new Date(tracking.estimatedDeliveryDate).toLocaleDateString('en-IN')
                  : 'Will update after pickup'}
              </p>
            </div>
          </div>

          {tracking.trackingUrl && (
            <div className="mt-4">
              <a
                href={tracking.trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold no-underline hover:bg-[#1d4ed8]"
              >
                Track on Courier Portal →
              </a>
            </div>
          )}
        </div>

        {/* 10-Stage Timeline */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs">
          <h2 className="text-sm font-bold text-[#102A56] uppercase tracking-wider mb-4">
            Fulfilment &amp; Delivery Progress
          </h2>
          <div className="space-y-3">
            {(tracking.timeline || []).map((step) => (
              <div key={step.key} className="flex items-center gap-3">
                <span
                  className={`w-3.5 h-3.5 rounded-full shrink-0 border-2 ${
                    step.completed
                      ? 'bg-[#2563EB] border-[#2563EB]'
                      : 'bg-white border-slate-300'
                  }`}
                />
                <span
                  className={`text-sm ${
                    step.completed ? 'font-semibold text-[#102A56]' : 'text-slate-400'
                  }`}
                >
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Tracking History */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs">
          <h2 className="text-sm font-bold text-[#102A56] uppercase tracking-wider mb-4">
            Tracking Updates
          </h2>
          {tracking.trackingHistory?.length ? (
            <div className="space-y-3">
              {tracking.trackingHistory.map((ev, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="font-bold text-[#102A56]">{ev.activity || ev.status}</div>
                  <div className="text-slate-500 mt-0.5">
                    {ev.location ? `${ev.location} · ` : ''}
                    {new Date(ev.timestamp).toLocaleString('en-IN')}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              No carrier scan events yet. Updates will appear once the shipment is picked up.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function BusinessOrderTrackingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F1F5F9] py-12 px-4">
          <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            Loading B2B shipment tracking...
          </div>
        </div>
      }
    >
      <BusinessOrderTrackingContent />
    </Suspense>
  );
}
