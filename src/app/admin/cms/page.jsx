'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Home,
  Info,
  Newspaper,
  Briefcase,
  Users,
  Handshake,
  MessageSquareQuote,
  HelpCircle,
  Phone,
  ShieldCheck,
  RotateCcw,
  Save,
  Plus,
  Trash2,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { adminFetch } from '../_lib/adminApi';

const SECTION_TABS = [
  { key: 'home', label: 'Home & Media', route: '/', icon: Home },
  { key: 'about', label: 'About Us', route: '/about', icon: Info },
  { key: 'blog', label: 'Blog / Insights', route: '/blog', icon: Newspaper },
  { key: 'careers', label: 'Careers', route: '/careers', icon: Briefcase },
  { key: 'applications', label: 'Job Applications', route: '/careers', icon: Users, isApplications: true },
  { key: 'partners', label: 'Clients & Partners', route: '/partners', icon: Handshake },
  { key: 'testimonials', label: 'Testimonials', route: '/testimonials', icon: MessageSquareQuote },
  { key: 'faqs', label: 'FAQs', route: '/faqs', icon: HelpCircle },
  { key: 'contact', label: 'Contact Us', route: '/contact', icon: Phone },
  { key: 'terms', label: 'Terms & Conditions', route: '/terms', icon: ShieldCheck },
  { key: 'privacy', label: 'Privacy Policy', route: '/privacy', icon: ShieldCheck },
  { key: 'refund-policy', label: 'Return & Refund', route: '/refund-policy', icon: FileText },
  { key: 'shipping-policy', label: 'Shipping & Delivery', route: '/shipping-policy', icon: FileText },
];

const APP_STATUSES = ['new', 'reviewing', 'shortlisted', 'rejected', 'hired'];

const STATUS_BADGE = {
  new: 'bg-blue-50 text-blue-700 border-blue-200',
  reviewing: 'bg-amber-50 text-amber-700 border-amber-200',
  shortlisted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  hired: 'bg-purple-50 text-purple-700 border-purple-200',
};

function Field({ label, hint, children }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

const inputCls =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20';

const textareaCls = `${inputCls} min-h-[90px] resize-y`;

export default function AdminCmsPage() {
  const [activeTab, setActiveTab] = useState('home');
  const [sectionsMap, setSectionsMap] = useState({});
  const [drafts, setDrafts] = useState({});
  const [applications, setApplications] = useState([]);
  const [appStatusFilter, setAppStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [cmsRes, appsRes] = await Promise.all([
          adminFetch('/admin/cms'),
          adminFetch('/admin/career-applications'),
        ]);
        if (!mounted) return;
        const map = {};
        const draftInit = {};
        for (const sec of cmsRes.sections || []) {
          map[sec.key] = sec;
          draftInit[sec.key] = structuredClone(sec.data || {});
        }
        setSectionsMap(map);
        setDrafts(draftInit);
        setApplications(appsRes.applications || []);
      } catch (err) {
        if (mounted) showToast('error', err.message || 'Failed to load CMS data');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const currentTabMeta = SECTION_TABS.find((t) => t.key === activeTab) || SECTION_TABS[0];
  const currentDraft = drafts[activeTab] || {};

  const updateDraft = (updater) => {
    setDrafts((prev) => {
      const current = structuredClone(prev[activeTab] || {});
      const next = typeof updater === 'function' ? updater(current) : { ...current, ...updater };
      return { ...prev, [activeTab]: next };
    });
  };

  const handleSave = async () => {
    if (currentTabMeta.isApplications) return;
    setSaving(true);
    const snapshot = sectionsMap[activeTab];
    // Optimistic update
    setSectionsMap((prev) => ({
      ...prev,
      [activeTab]: {
        ...(prev[activeTab] || { key: activeTab }),
        data: structuredClone(currentDraft),
        isCustomized: true,
        updatedAt: new Date().toISOString(),
      },
    }));

    try {
      const res = await adminFetch(`/admin/cms/${activeTab}`, {
        method: 'PUT',
        body: JSON.stringify({ data: currentDraft }),
      });
      setSectionsMap((prev) => ({ ...prev, [activeTab]: res.section }));
      setDrafts((prev) => ({ ...prev, [activeTab]: structuredClone(res.section.data) }));
      showToast('success', `${currentTabMeta.label} published to live website.`);
    } catch (err) {
      if (snapshot) {
        setSectionsMap((prev) => ({ ...prev, [activeTab]: snapshot }));
      }
      showToast('error', err.message || 'Failed to save CMS section');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (currentTabMeta.isApplications) return;
    setSaving(true);
    try {
      const res = await adminFetch(`/admin/cms/${activeTab}/reset`, {
        method: 'POST',
      });
      setSectionsMap((prev) => ({ ...prev, [activeTab]: res.section }));
      setDrafts((prev) => ({ ...prev, [activeTab]: structuredClone(res.section.data) }));
      showToast('success', `${currentTabMeta.label} reset to default content.`);
    } catch (err) {
      showToast('error', err.message || 'Failed to reset CMS section');
    } finally {
      setSaving(false);
    }
  };

  const handleApplicationStatus = async (id, status) => {
    const prevApps = applications;
    setApplications((curr) => curr.map((a) => (a._id === id ? { ...a, status } : a)));
    try {
      await adminFetch(`/admin/career-applications/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast('success', `Application marked as ${status}.`);
    } catch (err) {
      setApplications(prevApps);
      showToast('error', err.message || 'Failed to update status');
    }
  };

  const handleDeleteApplication = async (id) => {
    const prevApps = applications;
    setApplications((curr) => curr.filter((a) => a._id !== id));
    try {
      await adminFetch(`/admin/career-applications/${id}`, { method: 'DELETE' });
      showToast('success', 'Application removed.');
    } catch (err) {
      setApplications(prevApps);
      showToast('error', err.message || 'Failed to delete application');
    }
  };

  const newAppsCount = applications.filter((a) => a.status === 'new').length;
  const filteredApps =
    appStatusFilter === 'all'
      ? applications
      : applications.filter((a) => a.status === appStatusFilter);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          <span className="text-sm font-medium">Loading Website CMS...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Website CMS &amp; Content Manager
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Edit copy, media URLs, blog posts, job openings, partners, testimonials, FAQs, and policy pages. Changes go live immediately.
          </p>
        </div>

        {!currentTabMeta.isApplications && (
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={currentTabMeta.route}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              View Live Page
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleReset}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Default
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Publish Changes
            </button>
          </div>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
            toast.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Section Nav */}
        <aside className="lg:col-span-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
            <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Pages &amp; Modules
            </div>
            <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
              {SECTION_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.key;
                const isCustom = sectionsMap[tab.key]?.isCustomized;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{tab.label}</span>
                    </span>
                    {tab.isApplications && newAppsCount > 0 ? (
                      <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        {newAppsCount}
                      </span>
                    ) : isCustom ? (
                      <span className="h-2 w-2 rounded-full bg-emerald-500" title="Customized" />
                    ) : null}
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Editor Canvas */}
        <section className="lg:col-span-9">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-6">
            {/* HOME & MEDIA */}
            {activeTab === 'home' && (
              <div className="space-y-5">
                <h2 className="text-lg font-bold text-slate-900">Home Hero &amp; Video Deck</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Hero Badge">
                    <input
                      className={inputCls}
                      value={currentDraft.heroBadge || ''}
                      onChange={(e) => updateDraft({ heroBadge: e.target.value })}
                    />
                  </Field>
                  <Field label="Announcement Banner (optional)" hint="Leave blank to hide">
                    <input
                      className={inputCls}
                      value={currentDraft.announcementBanner || ''}
                      onChange={(e) => updateDraft({ announcementBanner: e.target.value })}
                    />
                  </Field>
                </div>
                <Field label="Hero Title">
                  <input
                    className={inputCls}
                    value={currentDraft.heroTitle || ''}
                    onChange={(e) => updateDraft({ heroTitle: e.target.value })}
                  />
                </Field>
                <Field label="Hero Subtitle">
                  <textarea
                    className={textareaCls}
                    value={currentDraft.heroSubtitle || ''}
                    onChange={(e) => updateDraft({ heroSubtitle: e.target.value })}
                  />
                </Field>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Field label="Hero Image Path / URL">
                    <input
                      className={inputCls}
                      value={currentDraft.heroImage || ''}
                      onChange={(e) => updateDraft({ heroImage: e.target.value })}
                    />
                  </Field>
                  <Field label="Primary CTA Text">
                    <input
                      className={inputCls}
                      value={currentDraft.ctaPrimaryText || ''}
                      onChange={(e) => updateDraft({ ctaPrimaryText: e.target.value })}
                    />
                  </Field>
                  <Field label="Secondary CTA Text">
                    <input
                      className={inputCls}
                      value={currentDraft.ctaSecondaryText || ''}
                      onChange={(e) => updateDraft({ ctaSecondaryText: e.target.value })}
                    />
                  </Field>
                </div>
                <hr className="border-slate-100" />
                <h3 className="text-base font-bold text-slate-900">Customer Deck Video Player</h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Video Section Title">
                    <input
                      className={inputCls}
                      value={currentDraft.videoTitle || ''}
                      onChange={(e) => updateDraft({ videoTitle: e.target.value })}
                    />
                  </Field>
                  <Field label="Video MP4 Path / URL">
                    <input
                      className={inputCls}
                      value={currentDraft.videoSrc || ''}
                      onChange={(e) => updateDraft({ videoSrc: e.target.value })}
                    />
                  </Field>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Video Poster Image Path / URL">
                    <input
                      className={inputCls}
                      value={currentDraft.videoPoster || ''}
                      onChange={(e) => updateDraft({ videoPoster: e.target.value })}
                    />
                  </Field>
                  <Field label="Video Subtitle">
                    <input
                      className={inputCls}
                      value={currentDraft.videoSubtitle || ''}
                      onChange={(e) => updateDraft({ videoSubtitle: e.target.value })}
                    />
                  </Field>
                </div>
              </div>
            )}

            {/* ABOUT */}
            {activeTab === 'about' && (
              <div className="space-y-5">
                <h2 className="text-lg font-bold text-slate-900">About Us Page</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Badge">
                    <input
                      className={inputCls}
                      value={currentDraft.badge || ''}
                      onChange={(e) => updateDraft({ badge: e.target.value })}
                    />
                  </Field>
                  <Field label="Story Section Title">
                    <input
                      className={inputCls}
                      value={currentDraft.storyTitle || ''}
                      onChange={(e) => updateDraft({ storyTitle: e.target.value })}
                    />
                  </Field>
                </div>
                <Field label="Main Heading">
                  <input
                    className={inputCls}
                    value={currentDraft.heading || ''}
                    onChange={(e) => updateDraft({ heading: e.target.value })}
                  />
                </Field>
                <Field label="Subheading">
                  <textarea
                    className={textareaCls}
                    value={currentDraft.subheading || ''}
                    onChange={(e) => updateDraft({ subheading: e.target.value })}
                  />
                </Field>
                <Field label="Our Story Body">
                  <textarea
                    className={textareaCls}
                    value={currentDraft.storyBody || ''}
                    onChange={(e) => updateDraft({ storyBody: e.target.value })}
                  />
                </Field>

                {/* Stats */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-800">Key Metrics</h3>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((d) => {
                          d.stats = [...(d.stats || []), { label: 'New Metric', value: '100+' }];
                          return d;
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Metric
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {(currentDraft.stats || []).map((st, idx) => (
                      <div key={idx} className="flex items-center gap-2 rounded-xl border border-slate-200 p-3">
                        <input
                          className={inputCls}
                          placeholder="Value (e.g. 25,000+)"
                          value={st.value || ''}
                          onChange={(e) =>
                            updateDraft((d) => {
                              d.stats[idx].value = e.target.value;
                              return d;
                            })
                          }
                        />
                        <input
                          className={inputCls}
                          placeholder="Label"
                          value={st.label || ''}
                          onChange={(e) =>
                            updateDraft((d) => {
                              d.stats[idx].label = e.target.value;
                              return d;
                            })
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((d) => {
                              d.stats.splice(idx, 1);
                              return d;
                            })
                          }
                          className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Values */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-800">Core Values</h3>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((d) => {
                          d.values = [...(d.values || []), { title: '', description: '' }];
                          return d;
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Value
                    </button>
                  </div>
                  {(currentDraft.values || []).map((val, idx) => (
                    <div key={idx} className="space-y-2 rounded-xl border border-slate-200 p-3">
                      <div className="flex items-center gap-2">
                        <input
                          className={inputCls}
                          placeholder="Value Title"
                          value={val.title || ''}
                          onChange={(e) =>
                            updateDraft((d) => {
                              d.values[idx].title = e.target.value;
                              return d;
                            })
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((d) => {
                              d.values.splice(idx, 1);
                              return d;
                            })
                          }
                          className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <textarea
                        className={textareaCls}
                        placeholder="Value Description"
                        value={val.description || ''}
                        onChange={(e) =>
                          updateDraft((d) => {
                            d.values[idx].description = e.target.value;
                            return d;
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* BLOG */}
            {activeTab === 'blog' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">Blog &amp; Insights</h2>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((d) => {
                        d.posts = [
                          {
                            id: `post-${Date.now()}`,
                            title: 'New Article Title',
                            category: 'Protection Guide',
                            author: 'ApexGuard Team',
                            publishedAt: new Date().toISOString().slice(0, 10),
                            readTime: '3 min read',
                            coverImage: '/hero-page.webp',
                            excerpt: '',
                            content: '',
                            featured: false,
                          },
                          ...(d.posts || []),
                        ];
                        return d;
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Article
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Page Heading">
                    <input
                      className={inputCls}
                      value={currentDraft.heading || ''}
                      onChange={(e) => updateDraft({ heading: e.target.value })}
                    />
                  </Field>
                  <Field label="Page Subheading">
                    <input
                      className={inputCls}
                      value={currentDraft.subheading || ''}
                      onChange={(e) => updateDraft({ subheading: e.target.value })}
                    />
                  </Field>
                </div>

                <div className="space-y-4">
                  {(currentDraft.posts || []).map((post, idx) => (
                    <div key={post.id || idx} className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/40">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Article #{idx + 1}
                        </span>
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(post.featured)}
                              onChange={(e) =>
                                updateDraft((d) => {
                                  d.posts[idx].featured = e.target.checked;
                                  return d;
                                })
                              }
                            />
                            Featured
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((d) => {
                                d.posts.splice(idx, 1);
                                return d;
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Field label="Title">
                          <input
                            className={inputCls}
                            value={post.title || ''}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.posts[idx].title = e.target.value;
                                return d;
                              })
                            }
                          />
                        </Field>
                        <Field label="Category">
                          <input
                            className={inputCls}
                            value={post.category || ''}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.posts[idx].category = e.target.value;
                                return d;
                              })
                            }
                          />
                        </Field>
                        <Field label="Author">
                          <input
                            className={inputCls}
                            value={post.author || ''}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.posts[idx].author = e.target.value;
                                return d;
                              })
                            }
                          />
                        </Field>
                        <div className="grid grid-cols-2 gap-2">
                          <Field label="Date">
                            <input
                              className={inputCls}
                              value={post.publishedAt || ''}
                              onChange={(e) =>
                                updateDraft((d) => {
                                  d.posts[idx].publishedAt = e.target.value;
                                  return d;
                                })
                              }
                            />
                          </Field>
                          <Field label="Read Time">
                            <input
                              className={inputCls}
                              value={post.readTime || ''}
                              onChange={(e) =>
                                updateDraft((d) => {
                                  d.posts[idx].readTime = e.target.value;
                                  return d;
                                })
                              }
                            />
                          </Field>
                        </div>
                      </div>
                      <Field label="Cover Image Path / URL">
                        <input
                          className={inputCls}
                          value={post.coverImage || ''}
                          onChange={(e) =>
                            updateDraft((d) => {
                              d.posts[idx].coverImage = e.target.value;
                              return d;
                            })
                          }
                        />
                      </Field>
                      <Field label="Excerpt">
                        <textarea
                          className={textareaCls}
                          value={post.excerpt || ''}
                          onChange={(e) =>
                            updateDraft((d) => {
                              d.posts[idx].excerpt = e.target.value;
                              return d;
                            })
                          }
                        />
                      </Field>
                      <Field label="Full Content">
                        <textarea
                          className={`${textareaCls} min-h-[120px]`}
                          value={post.content || ''}
                          onChange={(e) =>
                            updateDraft((d) => {
                              d.posts[idx].content = e.target.value;
                              return d;
                            })
                          }
                        />
                      </Field>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CAREERS */}
            {activeTab === 'careers' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">Careers &amp; Open Roles</h2>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((d) => {
                        d.openings = [
                          {
                            id: `job-${Date.now()}`,
                            title: 'New Position',
                            department: 'Operations',
                            location: 'Bengaluru / Hybrid',
                            type: 'Full-Time',
                            experience: '1–2 years',
                            description: '',
                            isActive: true,
                          },
                          ...(d.openings || []),
                        ];
                        return d;
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Opening
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Page Heading">
                    <input
                      className={inputCls}
                      value={currentDraft.heading || ''}
                      onChange={(e) => updateDraft({ heading: e.target.value })}
                    />
                  </Field>
                  <Field label="Page Subheading">
                    <input
                      className={inputCls}
                      value={currentDraft.subheading || ''}
                      onChange={(e) => updateDraft({ subheading: e.target.value })}
                    />
                  </Field>
                </div>

                <div className="space-y-4">
                  {(currentDraft.openings || []).map((job, idx) => (
                    <div key={job.id || idx} className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/40">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Role #{idx + 1}
                        </span>
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={job.isActive !== false}
                              onChange={(e) =>
                                updateDraft((d) => {
                                  d.openings[idx].isActive = e.target.checked;
                                  return d;
                                })
                              }
                            />
                            Active on Website
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((d) => {
                                d.openings.splice(idx, 1);
                                return d;
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <Field label="Job Title">
                          <input
                            className={inputCls}
                            value={job.title || ''}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.openings[idx].title = e.target.value;
                                return d;
                              })
                            }
                          />
                        </Field>
                        <Field label="Department">
                          <input
                            className={inputCls}
                            value={job.department || ''}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.openings[idx].department = e.target.value;
                                return d;
                              })
                            }
                          />
                        </Field>
                        <Field label="Location">
                          <input
                            className={inputCls}
                            value={job.location || ''}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.openings[idx].location = e.target.value;
                                return d;
                              })
                            }
                          />
                        </Field>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Field label="Employment Type">
                          <input
                            className={inputCls}
                            value={job.type || ''}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.openings[idx].type = e.target.value;
                                return d;
                              })
                            }
                          />
                        </Field>
                        <Field label="Experience">
                          <input
                            className={inputCls}
                            value={job.experience || ''}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.openings[idx].experience = e.target.value;
                                return d;
                              })
                            }
                          />
                        </Field>
                      </div>
                      <Field label="Role Description">
                        <textarea
                          className={textareaCls}
                          value={job.description || ''}
                          onChange={(e) =>
                            updateDraft((d) => {
                              d.openings[idx].description = e.target.value;
                              return d;
                            })
                          }
                        />
                      </Field>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* JOB APPLICATIONS */}
            {activeTab === 'applications' && (
              <div className="space-y-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Career &amp; Internship Applications</h2>
                    <p className="text-xs text-slate-500">
                      Applications submitted from the public Careers page.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['all', ...APP_STATUSES].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setAppStatusFilter(st)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                          appStatusFilter === st
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredApps.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">
                    No job applications found for this filter.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredApps.map((app) => (
                      <div
                        key={app._id}
                        className="rounded-xl border border-slate-200 p-4 space-y-3 hover:border-slate-300 transition-colors"
                      >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-bold text-slate-900">{app.fullName}</h3>
                              <span
                                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                                  STATUS_BADGE[app.status] || STATUS_BADGE.new
                                }`}
                              >
                                {app.status}
                              </span>
                            </div>
                            <p className="text-xs font-medium text-blue-600 mt-0.5">
                              Applied for: {app.jobTitle}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                              {app.email} • {app.phone} {app.city ? `• ${app.city}` : ''}
                            </p>
                            {app.portfolioUrl && (
                              <a
                                href={app.portfolioUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-slate-700 underline"
                              >
                                Portfolio / Resume Link <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <select
                              value={app.status}
                              onChange={(e) => handleApplicationStatus(app._id, e.target.value)}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                            >
                              {APP_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s.charAt(0).toUpperCase() + s.slice(1)}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => handleDeleteApplication(app._id)}
                              className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 cursor-pointer"
                              title="Delete application"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {app.coverNote && (
                          <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600 leading-relaxed">
                            {app.coverNote}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* PARTNERS */}
            {activeTab === 'partners' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">Clients &amp; Partners</h2>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((d) => {
                        d.partners = [
                          {
                            id: `partner-${Date.now()}`,
                            name: 'New Partner',
                            category: 'Retail Chain',
                            city: 'Bengaluru',
                            logoText: 'NP',
                            logoUrl: '',
                            description: '',
                          },
                          ...(d.partners || []),
                        ];
                        return d;
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Partner
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Heading">
                    <input
                      className={inputCls}
                      value={currentDraft.heading || ''}
                      onChange={(e) => updateDraft({ heading: e.target.value })}
                    />
                  </Field>
                  <Field label="Subheading">
                    <input
                      className={inputCls}
                      value={currentDraft.subheading || ''}
                      onChange={(e) => updateDraft({ subheading: e.target.value })}
                    />
                  </Field>
                </div>

                <div className="space-y-4">
                  {(currentDraft.partners || []).map((partner, idx) => (
                    <div key={partner.id || idx} className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/40">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase text-slate-500">Partner #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((d) => {
                              d.partners.splice(idx, 1);
                              return d;
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                        <Field label="Partner Name">
                          <input
                            className={inputCls}
                            value={partner.name || ''}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.partners[idx].name = e.target.value;
                                return d;
                              })
                            }
                          />
                        </Field>
                        <Field label="Category">
                          <input
                            className={inputCls}
                            value={partner.category || ''}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.partners[idx].category = e.target.value;
                                return d;
                              })
                            }
                          />
                        </Field>
                        <Field label="City">
                          <input
                            className={inputCls}
                            value={partner.city || ''}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.partners[idx].city = e.target.value;
                                return d;
                              })
                            }
                          />
                        </Field>
                        <Field label="Monogram (2-3 chars)">
                          <input
                            className={inputCls}
                            maxLength={4}
                            value={partner.logoText || ''}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.partners[idx].logoText = e.target.value;
                                return d;
                              })
                            }
                          />
                        </Field>
                      </div>
                      <Field label="Logo Image URL (optional)">
                        <input
                          className={inputCls}
                          placeholder="https://... or /logos/partner.png"
                          value={partner.logoUrl || ''}
                          onChange={(e) =>
                            updateDraft((d) => {
                              d.partners[idx].logoUrl = e.target.value;
                              return d;
                            })
                          }
                        />
                      </Field>
                      <Field label="Description">
                        <textarea
                          className={textareaCls}
                          value={partner.description || ''}
                          onChange={(e) =>
                            updateDraft((d) => {
                              d.partners[idx].description = e.target.value;
                              return d;
                            })
                          }
                        />
                      </Field>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TESTIMONIALS */}
            {activeTab === 'testimonials' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">Testimonials &amp; Reviews</h2>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((d) => {
                        d.items = [
                          {
                            id: `test-${Date.now()}`,
                            name: 'Customer Name',
                            role: 'Device Model • City',
                            rating: 5,
                            tag: 'Doorstep Install',
                            quote: '',
                          },
                          ...(d.items || []),
                        ];
                        return d;
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Testimonial
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Heading">
                    <input
                      className={inputCls}
                      value={currentDraft.heading || ''}
                      onChange={(e) => updateDraft({ heading: e.target.value })}
                    />
                  </Field>
                  <Field label="Subheading">
                    <input
                      className={inputCls}
                      value={currentDraft.subheading || ''}
                      onChange={(e) => updateDraft({ subheading: e.target.value })}
                    />
                  </Field>
                </div>

                <div className="space-y-4">
                  {(currentDraft.items || []).map((item, idx) => (
                    <div key={item.id || idx} className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/40">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase text-slate-500">Review #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((d) => {
                              d.items.splice(idx, 1);
                              return d;
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                        <Field label="Customer Name">
                          <input
                            className={inputCls}
                            value={item.name || ''}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.items[idx].name = e.target.value;
                                return d;
                              })
                            }
                          />
                        </Field>
                        <Field label="Role / Device / City">
                          <input
                            className={inputCls}
                            value={item.role || ''}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.items[idx].role = e.target.value;
                                return d;
                              })
                            }
                          />
                        </Field>
                        <Field label="Tag">
                          <input
                            className={inputCls}
                            value={item.tag || ''}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.items[idx].tag = e.target.value;
                                return d;
                              })
                            }
                          />
                        </Field>
                        <Field label="Rating (1-5)">
                          <input
                            type="number"
                            min={1}
                            max={5}
                            className={inputCls}
                            value={item.rating || 5}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.items[idx].rating = Number(e.target.value);
                                return d;
                              })
                            }
                          />
                        </Field>
                      </div>
                      <Field label="Quote">
                        <textarea
                          className={textareaCls}
                          value={item.quote || ''}
                          onChange={(e) =>
                            updateDraft((d) => {
                              d.items[idx].quote = e.target.value;
                              return d;
                            })
                          }
                        />
                      </Field>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* FAQS */}
            {activeTab === 'faqs' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">FAQs Management</h2>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((d) => {
                        d.categories = [
                          ...(d.categories || []),
                          {
                            id: `faq-cat-${Date.now()}`,
                            title: 'New Category',
                            items: [{ id: `faq-${Date.now()}`, question: '', answer: '' }],
                          },
                        ];
                        return d;
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Category
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Heading">
                    <input
                      className={inputCls}
                      value={currentDraft.heading || ''}
                      onChange={(e) => updateDraft({ heading: e.target.value })}
                    />
                  </Field>
                  <Field label="Subheading">
                    <input
                      className={inputCls}
                      value={currentDraft.subheading || ''}
                      onChange={(e) => updateDraft({ subheading: e.target.value })}
                    />
                  </Field>
                </div>

                <div className="space-y-5">
                  {(currentDraft.categories || []).map((cat, cIdx) => (
                    <div key={cat.id || cIdx} className="rounded-xl border border-slate-200 p-4 space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <input
                          className={`${inputCls} font-semibold`}
                          placeholder="Category Title"
                          value={cat.title || ''}
                          onChange={(e) =>
                            updateDraft((d) => {
                              d.categories[cIdx].title = e.target.value;
                              return d;
                            })
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((d) => {
                              d.categories[cIdx].items = [
                                ...(d.categories[cIdx].items || []),
                                { id: `faq-${Date.now()}`, question: '', answer: '' },
                              ];
                              return d;
                            })
                          }
                          className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" /> Add Q&amp;A
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((d) => {
                              d.categories.splice(cIdx, 1);
                              return d;
                            })
                          }
                          className="shrink-0 rounded-lg p-2 text-rose-500 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="space-y-3 pl-2 border-l-2 border-slate-100">
                        {(cat.items || []).map((q, qIdx) => (
                          <div key={q.id || qIdx} className="space-y-2 rounded-lg bg-slate-50 p-3">
                            <div className="flex items-center gap-2">
                              <input
                                className={inputCls}
                                placeholder="Question"
                                value={q.question || ''}
                                onChange={(e) =>
                                  updateDraft((d) => {
                                    d.categories[cIdx].items[qIdx].question = e.target.value;
                                    return d;
                                  })
                                }
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraft((d) => {
                                    d.categories[cIdx].items.splice(qIdx, 1);
                                    return d;
                                  })
                                }
                                className="rounded-lg p-2 text-rose-500 hover:bg-rose-100 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                            <textarea
                              className={textareaCls}
                              placeholder="Answer"
                              value={q.answer || ''}
                              onChange={(e) =>
                                updateDraft((d) => {
                                  d.categories[cIdx].items[qIdx].answer = e.target.value;
                                  return d;
                                })
                              }
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CONTACT */}
            {activeTab === 'contact' && (
              <div className="space-y-5">
                <h2 className="text-lg font-bold text-slate-900">Contact Us Page</h2>
                <Field label="Heading">
                  <input
                    className={inputCls}
                    value={currentDraft.heading || ''}
                    onChange={(e) => updateDraft({ heading: e.target.value })}
                  />
                </Field>
                <Field label="Subheading">
                  <textarea
                    className={textareaCls}
                    value={currentDraft.subheading || ''}
                    onChange={(e) => updateDraft({ subheading: e.target.value })}
                  />
                </Field>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Support Email">
                    <input
                      className={inputCls}
                      value={currentDraft.email || ''}
                      onChange={(e) => updateDraft({ email: e.target.value })}
                    />
                  </Field>
                  <Field label="Support Phone">
                    <input
                      className={inputCls}
                      value={currentDraft.phone || ''}
                      onChange={(e) => updateDraft({ phone: e.target.value })}
                    />
                  </Field>
                  <Field label="Office Address">
                    <input
                      className={inputCls}
                      value={currentDraft.address || ''}
                      onChange={(e) => updateDraft({ address: e.target.value })}
                    />
                  </Field>
                  <Field label="Support Hours">
                    <input
                      className={inputCls}
                      value={currentDraft.supportHours || ''}
                      onChange={(e) => updateDraft({ supportHours: e.target.value })}
                    />
                  </Field>
                </div>
              </div>
            )}

            {/* POLICY PAGES */}
            {['terms', 'privacy', 'refund-policy', 'shipping-policy'].includes(activeTab) && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">{currentTabMeta.label}</h2>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((d) => {
                        d.sections = [...(d.sections || []), { heading: '', body: '' }];
                        return d;
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Section
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Document Title">
                    <input
                      className={inputCls}
                      value={currentDraft.title || ''}
                      onChange={(e) => updateDraft({ title: e.target.value })}
                    />
                  </Field>
                  <Field label="Last Updated">
                    <input
                      className={inputCls}
                      value={currentDraft.lastUpdated || ''}
                      onChange={(e) => updateDraft({ lastUpdated: e.target.value })}
                    />
                  </Field>
                </div>

                <Field label="Introduction">
                  <textarea
                    className={textareaCls}
                    value={currentDraft.intro || ''}
                    onChange={(e) => updateDraft({ intro: e.target.value })}
                  />
                </Field>

                <div className="space-y-3">
                  {(currentDraft.sections || []).map((sec, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-200 p-4 space-y-2 bg-slate-50/40">
                      <div className="flex items-center gap-2">
                        <input
                          className={inputCls}
                          placeholder="Section Heading"
                          value={sec.heading || ''}
                          onChange={(e) =>
                            updateDraft((d) => {
                              d.sections[idx].heading = e.target.value;
                              return d;
                            })
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((d) => {
                              d.sections.splice(idx, 1);
                              return d;
                            })
                          }
                          className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <textarea
                        className={textareaCls}
                        placeholder="Section Content"
                        value={sec.body || ''}
                        onChange={(e) =>
                          updateDraft((d) => {
                            d.sections[idx].body = e.target.value;
                            return d;
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
