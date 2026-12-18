'use client';

import { useState, useEffect, useCallback } from 'react';
import { adminFetch } from '../_lib/adminApi';

function getInitials(name) {
  if (!name) return 'T';
  return name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function TechniciansPage() {
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  // Profile Modal
  const [selectedTech, setSelectedTech] = useState(null);
  const [actionMsg, setActionMsg] = useState('');
  const [removingId, setRemovingId] = useState(null);

  // Technician Applications
  const [applications, setApplications] = useState([]);
  const [reviewingId, setReviewingId] = useState(null);
  const [selectedApp, setSelectedApp] = useState(null);

  const loadTechnicians = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [techRes, appsRes] = await Promise.all([
        adminFetch('/admin/technicians'),
        adminFetch('/admin/technician-applications'),
      ]);
      setTechnicians(techRes.data || []);
      setApplications(appsRes.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load technicians');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleReviewApplication = async (applicationId, decision) => {
    const prevApplications = applications;
    const prevTechnicians = technicians;
    const targetApp = applications.find((a) => a._id === applicationId);

    // Optimistic update
    setApplications((prev) =>
      prev.map((a) =>
        a._id === applicationId
          ? { ...a, status: decision, reviewedAt: new Date().toISOString() }
          : a
      )
    );
    if (decision === 'accepted' && targetApp) {
      setTechnicians((prev) => {
        const exists = prev.some(
          (t) =>
            (t.email && targetApp.email && t.email.toLowerCase() === targetApp.email.toLowerCase()) ||
            (t.phone && targetApp.phone && t.phone === targetApp.phone)
        );
        if (exists) return prev;
        return [
          {
            _id: `temp-${applicationId}`,
            name: targetApp.fullName,
            email: targetApp.email,
            phone: targetApp.phone,
            role: 'technician',
            stats: { activeTasks: 0, completedTasks: 0, totalAssigned: 0 },
            rating: { average: 0, count: 0 },
          },
          ...prev,
        ];
      });
    }
    if (selectedApp?._id === applicationId) {
      setSelectedApp(null);
    }

    try {
      setReviewingId(applicationId);
      setActionMsg('');
      const res = await adminFetch(`/admin/technician-applications/${applicationId}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ decision }),
      });
      if (decision === 'accepted' && res?.data?.technician?._id) {
        setTechnicians((prev) =>
          prev.map((t) =>
            t._id === `temp-${applicationId}`
              ? {
                  ...res.data.technician,
                  stats: t.stats || { activeTasks: 0, completedTasks: 0, totalAssigned: 0 },
                  rating: t.rating || { average: 0, count: 0 },
                }
              : t
          )
        );
      }
      setActionMsg(res.message || `Application ${decision} and WhatsApp notification sent.`);
    } catch (err) {
      setApplications(prevApplications);
      setTechnicians(prevTechnicians);
      alert(err.message || `Failed to ${decision} application`);
    } finally {
      setReviewingId(null);
    }
  };

  const handleRemoveTechnician = async (tech) => {
    if (!tech?._id) return;
    if (!confirm(`Remove ${tech.name || 'this technician'} from technicians? Their role will change to user.`)) {
      return;
    }
    const prevTechnicians = technicians;
    const prevApplications = applications;

    // Optimistic update: remove technician and matching application
    setTechnicians((prev) => prev.filter((t) => t._id !== tech._id));
    setApplications((prev) =>
      prev.filter(
        (a) =>
          a.createdTechnicianId !== tech._id &&
          (!a.email || !tech.email || a.email.toLowerCase() !== tech.email.toLowerCase())
      )
    );
    if (selectedTech?._id === tech._id) {
      setSelectedTech(null);
    }

    try {
      setRemovingId(tech._id);
      setActionMsg('');
      await adminFetch(`/admin/users/${tech._id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: 'user' }),
      });
      setActionMsg(`${tech.name || 'Technician'} removed from technicians (role changed to user).`);
    } catch (err) {
      setTechnicians(prevTechnicians);
      setApplications(prevApplications);
      alert(err.message || 'Failed to remove technician');
    } finally {
      setRemovingId(null);
    }
  };

  const handleDeleteApplication = async (app) => {
    if (!app?._id) return;
    if (!confirm(`Remove application from ${app.fullName || 'this applicant'}?`)) {
      return;
    }
    const prevApplications = applications;

    // Optimistic update
    setApplications((prev) => prev.filter((a) => a._id !== app._id));
    if (selectedApp?._id === app._id) {
      setSelectedApp(null);
    }

    try {
      setReviewingId(app._id);
      setActionMsg('');
      await adminFetch(`/admin/technician-applications/${app._id}`, {
        method: 'DELETE',
      });
      setActionMsg(`Application from ${app.fullName || 'applicant'} removed.`);
    } catch (err) {
      setApplications(prevApplications);
      alert(err.message || 'Failed to remove application');
    } finally {
      setReviewingId(null);
    }
  };

  useEffect(() => {
    const t = setTimeout(loadTechnicians, 0);
    return () => clearTimeout(t);
  }, [loadTechnicians]);

  const filtered = technicians.filter((t) => {
    const matchesSearch =
      !search.trim() ||
      t.name?.toLowerCase().includes(search.toLowerCase()) ||
      t.email?.toLowerCase().includes(search.toLowerCase()) ||
      t.phone?.includes(search.trim());
    return matchesSearch && t.role === 'technician';
  });

  const availableCount = technicians.filter((t) => (t.stats?.activeTasks || 0) === 0).length;
  const busyCount = technicians.filter((t) => (t.stats?.activeTasks || 0) > 0).length;
  const totalCompleted = technicians.reduce((s, t) => s + (t.stats?.completedTasks || 0), 0);

  const kpiCards = [
    {
      title: 'Team members',
      value: technicians.length,
      sub: `${technicians.filter((t) => t.role === 'technician').length} field technicians`,
      subColor: 'text-gray-500',
    },
    {
      title: 'Available now',
      value: availableCount,
      sub: `${busyCount} currently on active jobs`,
      subColor: 'text-green-600',
    },
    {
      title: 'Completed installations',
      value: totalCompleted,
      sub: 'Across all technicians',
      subColor: 'text-[#4361EE]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500 mb-1">
            Operations <span className="mx-1 text-gray-400">/</span> Technicians
          </p>
          <h1 className="text-2xl font-semibold text-gray-900">Technician management</h1>
          <p className="text-sm text-gray-500 mt-1">
            Monitor authorized installers, active job workload, and technician ratings.
          </p>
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
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadTechnicians}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-100 text-red-800 border-none cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {kpiCards.map((card) => (
          <div key={card.title} className="bg-white border border-gray-200 rounded-xl p-5">
            <p className="text-sm text-gray-500 mb-1">{card.title}</p>
            <p className="text-3xl font-semibold text-gray-900">{card.value}</p>
            <p className={`text-xs mt-1 ${card.subColor}`}>{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Technician Applications Section */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-gray-900 m-0">
              Technician Applications ({applications.length})
            </h2>
            <p className="text-xs text-gray-500 mt-0.5 mb-0">
              Review Tempered Glass &amp; Flip Cover technician applications. Accepting or rejecting sends an automatic WhatsApp notification.
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
            {applications.filter((a) => a.status === 'pending').length} Pending
          </span>
        </div>

        {applications.length === 0 ? (
          <p className="text-xs text-gray-400 italic m-0">
            No technician applications received yet.
          </p>
        ) : (
          <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl">
            {applications.map((app) => {
              const isBusy = reviewingId === app._id;
              return (
                <div
                  key={app._id}
                  className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-gray-900">{app.fullName}</span>
                      <span
                        className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                          app.status === 'accepted'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : app.status === 'rejected'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {app.status}
                      </span>
                      {(app.skills || []).map((sk) => (
                        <span
                          key={sk}
                          className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#4361EE] border border-blue-200"
                        >
                          {sk === 'tempered_glass' ? 'Tempered Glass' : 'Flip Cover'}
                        </span>
                      ))}
                    </div>
                    <p className="text-xs text-gray-600 m-0">
                      {app.email} · {app.phone} · {app.city}
                      {app.pincode ? ` - ${app.pincode}` : ''} · {app.experienceYears || 0} yrs exp
                    </p>
                    {(app.toolsAvailable || app.notes) && (
                      <p className="text-xs text-gray-500 m-0">
                        {[app.toolsAvailable ? `Tools: ${app.toolsAvailable}` : null, app.notes]
                          .filter(Boolean)
                          .join(' | ')}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setSelectedApp(app)}
                      className="px-3.5 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold cursor-pointer"
                    >
                      View details
                    </button>
                    {app.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleReviewApplication(app._id, 'accepted')}
                          className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold border-none cursor-pointer disabled:opacity-50"
                        >
                          {isBusy ? 'Processing...' : '✓ Accept & Notify'}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleReviewApplication(app._id, 'rejected')}
                          className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold border-none cursor-pointer disabled:opacity-50"
                        >
                          ✕ Reject &amp; Notify
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeleteApplication(app)}
                      className="px-3 py-2 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Technician List */}
      <div className="bg-white border border-gray-200 rounded-xl">
        <div className="p-5 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">Technicians ({filtered.length})</h2>
          <div className="flex items-center gap-3">
            <input
              type="text"
              placeholder="Search name, email, phone"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4361EE]/30 focus:border-[#4361EE] w-56"
            />
          </div>
        </div>

        <div className="divide-y divide-gray-100">
          {loading ? (
            <p className="p-8 text-center text-sm text-gray-400">Loading technicians...</p>
          ) : filtered.length === 0 ? (
            <p className="p-8 text-center text-sm text-gray-400">No technicians found.</p>
          ) : (
            filtered.map((tech) => {
              const active = tech.stats?.activeTasks || 0;
              const completed = tech.stats?.completedTasks || 0;
              const isBusy = active > 0;
              return (
                <div
                  key={tech._id}
                  className="flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-blue-50 text-[#4361EE] flex items-center justify-center text-sm font-bold shrink-0">
                      {getInitials(tech.name)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-sm font-medium text-gray-900">{tech.name}</span>
                        <span
                          className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                            isBusy ? 'bg-gray-800 text-white' : 'bg-green-100 text-green-700'
                          }`}
                        >
                          {isBusy ? `On job (${active})` : 'Available'}
                        </span>
                        <span className="text-[11px] uppercase font-semibold px-2 py-0.5 rounded bg-gray-100 text-gray-600">
                          {tech.role}
                        </span>
                        {(tech.rating?.count || 0) === 0 ? (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
                            No rating
                          </span>
                        ) : (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                            ★ {Number(tech.rating.average).toFixed(1)} ({tech.rating.count})
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {tech.email} {tech.phone ? `· ${tech.phone}` : ''} · {completed} completed
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedTech(tech)}
                      className="text-sm text-[#4361EE] hover:text-[#3a56d4] font-medium whitespace-nowrap bg-transparent border-none cursor-pointer"
                    >
                      View profile
                    </button>
                    <button
                      type="button"
                      disabled={removingId === tech._id}
                      onClick={() => handleRemoveTechnician(tech)}
                      className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                      {removingId === tech._id ? 'Removing...' : 'Remove'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Technician Application Details Modal */}
      {selectedApp && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
          onClick={() => setSelectedApp(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg font-bold text-gray-900 m-0">{selectedApp.fullName}</h3>
                  <span
                    className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                      selectedApp.status === 'accepted'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : selectedApp.status === 'rejected'
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {selectedApp.status}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1 mb-0">
                  Applied on{' '}
                  {selectedApp.createdAt
                    ? new Date(selectedApp.createdAt).toLocaleString('en-IN')
                    : '—'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold border-none cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-gray-400 font-semibold uppercase text-[10px] m-0">Email</p>
                <p className="text-gray-900 font-medium mt-0.5 mb-0 break-all">{selectedApp.email}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-gray-400 font-semibold uppercase text-[10px] m-0">Phone / WhatsApp</p>
                <p className="text-gray-900 font-medium mt-0.5 mb-0">{selectedApp.phone}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-gray-400 font-semibold uppercase text-[10px] m-0">City &amp; Pincode</p>
                <p className="text-gray-900 font-medium mt-0.5 mb-0">
                  {selectedApp.city}
                  {selectedApp.pincode ? ` - ${selectedApp.pincode}` : ''}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-gray-400 font-semibold uppercase text-[10px] m-0">Experience</p>
                <p className="text-gray-900 font-medium mt-0.5 mb-0">
                  {selectedApp.experienceYears || 0} year(s)
                </p>
              </div>
            </div>

            {selectedApp.address && (
              <div className="bg-gray-50 rounded-xl p-3 text-xs">
                <p className="text-gray-400 font-semibold uppercase text-[10px] m-0">Address</p>
                <p className="text-gray-900 font-medium mt-0.5 mb-0">{selectedApp.address}</p>
              </div>
            )}

            {(selectedApp.skills || []).length > 0 && (
              <div className="text-xs space-y-1.5">
                <p className="text-gray-400 font-semibold uppercase text-[10px] m-0">Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedApp.skills.map((sk) => (
                    <span
                      key={sk}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-[#4361EE] border border-blue-200"
                    >
                      {sk === 'tempered_glass' ? 'Tempered Glass' : 'Flip Cover'}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {selectedApp.toolsAvailable && (
              <div className="bg-gray-50 rounded-xl p-3 text-xs">
                <p className="text-gray-400 font-semibold uppercase text-[10px] m-0">Tools Available</p>
                <p className="text-gray-900 font-medium mt-0.5 mb-0">{selectedApp.toolsAvailable}</p>
              </div>
            )}

            {selectedApp.notes && (
              <div className="bg-gray-50 rounded-xl p-3 text-xs">
                <p className="text-gray-400 font-semibold uppercase text-[10px] m-0">Applicant Notes</p>
                <p className="text-gray-900 font-medium mt-0.5 mb-0 whitespace-pre-line">{selectedApp.notes}</p>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100 flex-wrap">
              {selectedApp.status === 'pending' ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={reviewingId === selectedApp._id}
                    onClick={() => handleReviewApplication(selectedApp._id, 'accepted')}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold border-none cursor-pointer disabled:opacity-50"
                  >
                    {reviewingId === selectedApp._id ? 'Processing...' : '✓ Accept & Notify'}
                  </button>
                  <button
                    type="button"
                    disabled={reviewingId === selectedApp._id}
                    onClick={() => handleReviewApplication(selectedApp._id, 'rejected')}
                    className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold border-none cursor-pointer disabled:opacity-50"
                  >
                    ✕ Reject &amp; Notify
                  </button>
                </div>
              ) : (
                <span className="text-xs text-gray-500">
                  Reviewed{' '}
                  {selectedApp.reviewedAt
                    ? `on ${new Date(selectedApp.reviewedAt).toLocaleDateString('en-IN')}`
                    : ''}
                </span>
              )}
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  disabled={reviewingId === selectedApp._id}
                  onClick={() => handleDeleteApplication(selectedApp)}
                  className="px-4 py-2 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Remove
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  className="px-4 py-2 rounded-lg bg-gray-900 text-white text-xs font-semibold border-none cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Profile Modal */}
      {selectedTech && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3 border-b pb-3">
              <div className="w-12 h-12 rounded-full bg-blue-50 text-[#4361EE] flex items-center justify-center font-bold">
                {getInitials(selectedTech.name)}
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">{selectedTech.name}</h3>
                <p className="text-xs text-gray-500">{selectedTech.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="bg-gray-50 p-3 rounded-xl">
                <p className="text-xs text-gray-500">Active</p>
                <p className="text-xl font-bold text-gray-900">{selectedTech.stats?.activeTasks || 0}</p>
              </div>
              <div className="bg-gray-50 p-3 rounded-xl">
                <p className="text-xs text-gray-500">Completed</p>
                <p className="text-xl font-bold text-emerald-600">{selectedTech.stats?.completedTasks || 0}</p>
              </div>
              <div className="bg-gray-50 p-3 rounded-xl">
                <p className="text-xs text-gray-500">Total</p>
                <p className="text-xl font-bold text-[#4361EE]">{selectedTech.stats?.totalAssigned || 0}</p>
              </div>
              <div className="bg-amber-50/70 p-3 rounded-xl">
                <p className="text-xs text-gray-500">Rating</p>
                {(selectedTech.rating?.count || 0) === 0 ? (
                  <p className="text-xs font-bold text-gray-500 mt-2">No rating</p>
                ) : (
                  <p className="text-lg font-bold text-amber-600 mt-0.5">
                    ★ {Number(selectedTech.rating.average).toFixed(1)}{' '}
                    <span className="text-[11px] font-medium text-gray-500">
                      ({selectedTech.rating.count})
                    </span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-between items-center gap-2 pt-2">
              <button
                type="button"
                disabled={removingId === selectedTech._id}
                onClick={() => handleRemoveTechnician(selectedTech)}
                className="px-4 py-2 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {removingId === selectedTech._id ? 'Removing...' : 'Remove Technician'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedTech(null)}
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
