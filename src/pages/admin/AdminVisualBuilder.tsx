import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Save,
  Monitor,
  Smartphone,
  Upload,
  Copy,
  Edit3,
  GripVertical,
  CheckCircle2,
} from 'lucide-react';
import { useAdmin } from './AdminLayout';
import { useApp } from '../../context/AppContext';
import type { PageDocument, PageSection, SectionType } from '../../types/domain';

const SECTION_TYPE_OPTIONS: Array<{ type: SectionType; label: string }> = [
  { type: 'hero', label: 'Hero Banner' },
  { type: 'intro', label: 'Business Introduction' },
  { type: 'services', label: 'Printing Services Showcase' },
  { type: 'products', label: 'Physical Products Grid' },
  { type: 'why-choose', label: 'Why Choose Us / Highlights' },
  { type: 'industries', label: 'Industries Served' },
  { type: 'clients', label: 'Clients Showcase' },
  { type: 'portfolio', label: 'Portfolio Highlights' },
  { type: 'gallery', label: 'Photo Gallery Showcase' },
  { type: 'reviews', label: 'Customer Reviews' },
  { type: 'industrial', label: 'Industrial & Corporate Printing' },
  { type: 'bulk', label: 'Bulk Printing Inquiry Banner' },
  { type: 'marketplace', label: 'Digital Store Showcase' },
  { type: 'downloads', label: 'Free Downloads Library' },
  { type: 'text-image', label: 'Text & Image Split Block' },
  { type: 'statistics', label: 'Key Statistics / Metrics' },
  { type: 'faq', label: 'FAQ Block' },
  { type: 'cta', label: 'Call To Action Banner' },
  { type: 'map', label: 'Location & Google Maps' },
  { type: 'custom', label: 'Custom Content Block' },
];

export function AdminPagesManager() {
  const { overview, adminFetch, reloadAdmin } = useAdmin();
  const { refreshData, showToast } = useApp();
  const navigate = useNavigate();

  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [creating, setCreating] = useState(false);
  const [confirmDeletePageId, setConfirmDeletePageId] = useState<string | null>(null);

  const pages = overview?.store.pages || [];

  async function handleCreatePage(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    const normalizedSlug = newSlug.trim()
      ? newSlug.trim().startsWith('/')
        ? newSlug.trim().toLowerCase()
        : `/${newSlug.trim().toLowerCase()}`
      : `/${newTitle
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')}`;

    const payload: Partial<PageDocument> = {
      title: newTitle.trim(),
      slug: normalizedSlug,
      status: 'draft',
      seoTitle: `${newTitle.trim()} | Lakshmi Printers`,
      metaDescription: `${newTitle.trim()} by Lakshmi Printers, Medchal, Telangana.`,
      sections: [
        {
          id: `sec-${Date.now()}`,
          type: 'hero',
          enabled: true,
          order: 1,
          heading: newTitle.trim(),
          subheading: 'Custom printing & design solutions in Medchal, Telangana.',
          ctaLabel: 'Request a Quote',
          ctaLink: '/request-quote',
        },
      ],
    };

    try {
      const res = await adminFetch('/api/admin/collection/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const json = await res.json();
        setNewTitle('');
        setNewSlug('');
        await reloadAdmin();
        await refreshData();
        showToast(`Created page "${payload.title}"`);
        navigate(`/admin/page-editor?id=${json.item.id}`);
      }
    } finally {
      setCreating(false);
    }
  }

  async function duplicatePage(page: PageDocument) {
    const copySlug = `${page.slug === '/' ? '/home' : page.slug}-copy-${Date.now().toString().slice(-4)}`;
    const res = await adminFetch('/api/admin/collection/pages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...page,
        id: undefined,
        title: `${page.title} (Copy)`,
        slug: copySlug,
        status: 'draft',
        isSystemPage: false,
      }),
    });
    if (res.ok) {
      await reloadAdmin();
      await refreshData();
      showToast(`Duplicated "${page.title}"`);
    }
  }

  async function togglePublish(page: PageDocument) {
    const nextStatus = page.status === 'published' ? 'draft' : 'published';
    const res = await adminFetch(`/api/admin/collection/pages/${page.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      await reloadAdmin();
      await refreshData();
      showToast(`"${page.title}" marked as ${nextStatus}`);
    }
  }

  async function deletePage(page: PageDocument) {
    if (page.isSystemPage) {
      showToast('System pages cannot be deleted — edit or unpublish sections instead.');
      return;
    }
    const res = await adminFetch(`/api/admin/collection/pages/${page.id}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      await reloadAdmin();
      await refreshData();
      showToast(`Deleted "${page.title}"`);
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
        <h2 className="text-base font-bold text-[#0F172A] mb-1">Create New Website Page</h2>
        <p className="text-xs text-[#64748B] mb-4">
          Build landing pages, seasonal printing campaigns, or standalone promotional pages without
          code.
        </p>
        <form onSubmit={handleCreatePage} className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Page Title (e.g. Corporate Packaging Medchal)"
            required
            className="h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm"
          />
          <input
            type="text"
            value={newSlug}
            onChange={(e) => setNewSlug(e.target.value)}
            placeholder="URL Slug (optional, e.g. /corporate-packaging)"
            className="h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm font-mono"
          />
          <button
            type="submit"
            disabled={creating}
            className="h-10 px-4 rounded-lg bg-[#D6231F] hover:bg-[#B81D1A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            {creating ? 'Creating...' : 'Create & Open Visual Editor'}
          </button>
        </form>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0F172A]">All Editable Website Pages ({pages.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="px-6 py-3 font-semibold">Page</th>
                <th className="px-6 py-3 font-semibold">Route</th>
                <th className="px-6 py-3 font-semibold">Sections</th>
                <th className="px-6 py-3 font-semibold">Status</th>
                <th className="px-6 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {pages.map((page) => (
                <tr key={page.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-6 py-3.5">
                    <div className="font-semibold text-[#0F172A]">{page.title}</div>
                    <div className="text-xs text-[#64748B] truncate max-w-xs">{page.seoTitle}</div>
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs text-[#0B4A99]">{page.slug}</td>
                  <td className="px-6 py-3.5 text-xs text-[#334155] tabular-nums">
                    {page.sections.filter((s) => s.enabled).length} enabled / {page.sections.length} total
                  </td>
                  <td className="px-6 py-3.5 text-xs font-semibold">
                    <span
                      className={
                        page.status === 'published' ? 'text-emerald-700' : 'text-amber-700'
                      }
                    >
                      {page.status === 'published' ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/page-editor?id=${page.id}`)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#1A1A5E] text-white text-xs font-medium hover:bg-[#0B4A99]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit Visual Layout
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePublish(page)}
                        className="px-2.5 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC]"
                      >
                        {page.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicatePage(page)}
                        aria-label={`Duplicate page ${page.title}`}
                        title="Duplicate page"
                        className="p-1.5 rounded-md border border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {!page.isSystemPage && (
                        confirmDeletePageId === page.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                deletePage(page);
                                setConfirmDeletePageId(null);
                              }}
                              className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePageId(null)}
                              className="px-2 py-1 rounded border border-[#CBD5E1] text-[11px] font-medium text-[#334155]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeletePageId(page.id)}
                            aria-label={`Delete page ${page.title}`}
                            title="Delete page"
                            className="p-1.5 rounded-md border border-red-200 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminVisualPageEditor() {
  const { overview, adminFetch, reloadAdmin } = useAdmin();
  const { refreshData, showToast } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const pages = overview?.store.pages || [];
  const requestedId = searchParams.get('id');
  const [selectedPageId, setSelectedPageId] = useState<string>(requestedId || pages[0]?.id || '');
  const [draft, setDraft] = useState<PageDocument | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<string>('');
  const [newSectionType, setNewSectionType] = useState<SectionType>('text-image');
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [saving, setSaving] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [confirmDeleteSectionId, setConfirmDeleteSectionId] = useState<string | null>(null);

  useEffect(() => {
    if (requestedId && requestedId !== selectedPageId) {
      setSelectedPageId(requestedId);
    } else if (!selectedPageId && pages[0]?.id) {
      setSelectedPageId(pages[0].id);
    }
  }, [requestedId, pages, selectedPageId]);

  useEffect(() => {
    const found = pages.find((p) => p.id === selectedPageId);
    if (found) {
      const cloned: PageDocument = JSON.parse(JSON.stringify(found));
      cloned.sections.sort((a, b) => a.order - b.order);
      setDraft(cloned);
      setActiveSectionId((prev) =>
        cloned.sections.some((s) => s.id === prev) ? prev : cloned.sections[0]?.id || ''
      );
    }
  }, [selectedPageId, pages]);

  if (!draft) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-sm text-[#64748B]">
        Select a page to start editing.
      </div>
    );
  }

  const activeSection = draft.sections.find((s) => s.id === activeSectionId) || draft.sections[0];

  function updateSections(nextSections: PageSection[]) {
    const normalized = nextSections.map((sec, idx) => ({ ...sec, order: idx + 1 }));
    setDraft((prev) => (prev ? { ...prev, sections: normalized } : prev));
  }

  function updateActiveSection(patch: Partial<PageSection>) {
    if (!activeSection || !draft) return;
    updateSections(
      draft.sections.map((s) => (s.id === activeSection.id ? { ...s, ...patch } : s))
    );
  }

  function addSection() {
    if (!draft) return;
    const label =
      SECTION_TYPE_OPTIONS.find((opt) => opt.type === newSectionType)?.label || 'New Section';
    const created: PageSection = {
      id: `sec-${Date.now()}`,
      type: newSectionType,
      enabled: true,
      order: draft.sections.length + 1,
      heading: label,
      subheading: 'Customize this section heading, text, and call to action from the editor.',
      body: '',
      ctaLabel: 'Request a Quote',
      ctaLink: '/request-quote',
      backgroundColor: '#FFFFFF',
      layout: 'split',
      spacing: 'normal',
    };
    updateSections([...draft.sections, created]);
    setActiveSectionId(created.id);
  }

  function moveSection(index: number, delta: number) {
    if (!draft) return;
    const target = index + delta;
    if (target < 0 || target >= draft.sections.length) return;
    const copy = [...draft.sections];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    updateSections(copy);
  }

  function removeSection(id: string) {
    if (!draft) return;
    const next = draft.sections.filter((s) => s.id !== id);
    updateSections(next);
    if (activeSectionId === id) {
      setActiveSectionId(next[0]?.id || '');
    }
  }

  async function handleImageUpload(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('purpose', 'image');
    const res = await adminFetch('/api/admin/upload', {
      method: 'POST',
      body: formData,
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || 'Image upload failed');
      return;
    }
    updateActiveSection({ imageUrl: json.publicUrl });
    showToast('Section image uploaded');
  }

  async function savePage(nextStatus?: 'draft' | 'published') {
    if (!draft) return;
    setSaving(true);
    try {
      const payload = {
        ...draft,
        status: nextStatus ?? draft.status,
      };
      const res = await adminFetch(`/api/admin/collection/pages/${draft.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        await reloadAdmin();
        await refreshData();
        showToast(
          nextStatus === 'published'
            ? `Published "${draft.title}" — live website updated.`
            : `Saved draft for "${draft.title}".`
        );
      } else {
        showToast('Unable to save page changes.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Top Editor Controls */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold text-[#475569]">Editing Page:</label>
          <select
            value={selectedPageId}
            onChange={(e) => {
              setSelectedPageId(e.target.value);
              setSearchParams({ id: e.target.value });
            }}
            className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm font-medium bg-white"
          >
            {pages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.slug})
              </option>
            ))}
          </select>
          <span className="text-xs text-[#64748B]">
            Status:{' '}
            <strong className={draft.status === 'published' ? 'text-emerald-700' : 'text-amber-700'}>
              {draft.status}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#CBD5E1] overflow-hidden">
            <button
              type="button"
              onClick={() => setPreviewMode('desktop')}
              className={`px-2.5 py-1.5 text-xs font-medium inline-flex items-center gap-1 ${
                previewMode === 'desktop' ? 'bg-[#1A1A5E] text-white' : 'bg-white text-[#334155]'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              Desktop
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('mobile')}
              className={`px-2.5 py-1.5 text-xs font-medium inline-flex items-center gap-1 ${
                previewMode === 'mobile' ? 'bg-[#1A1A5E] text-white' : 'bg-white text-[#334155]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Mobile
            </button>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => savePage('draft')}
            className="px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] inline-flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => savePage('published')}
            className="px-4 py-2 rounded-lg bg-[#D6231F] hover:bg-[#B81D1A] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {saving ? 'Publishing...' : 'Publish Updates'}
          </button>
        </div>
      </div>

      {/* 3-Column Visual Builder Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Column 1: Sections Outline + Drag & Reorder */}
        <div className="xl:col-span-4 bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-[#0F172A] mb-2">Page Sections ({draft.sections.length})</h3>
            <div className="flex gap-2">
              <select
                value={newSectionType}
                onChange={(e) => setNewSectionType(e.target.value as SectionType)}
                className="flex-1 h-9 px-2.5 rounded-lg border border-[#CBD5E1] text-xs"
              >
                {SECTION_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.type} value={opt.type}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={addSection}
                className="h-9 px-3 rounded-lg bg-[#1A1A5E] text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </div>

          <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
            {draft.sections.map((sec, idx) => {
              const selected = activeSection?.id === sec.id;
              return (
                <div
                  key={sec.id}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null && dragIndex !== idx) {
                      const copy = [...draft.sections];
                      const [item] = copy.splice(dragIndex, 1);
                      copy.splice(idx, 0, item);
                      updateSections(copy);
                    }
                    setDragIndex(null);
                  }}
                  onClick={() => setActiveSectionId(sec.id)}
                  className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                    selected
                      ? 'border-[#0B4A99] bg-[#EFF6FF]/60'
                      : 'border-[#E2E8F0] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <GripVertical className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#0F172A] truncate">
                          {sec.heading || sec.type}
                        </div>
                        <div className="text-[11px] text-[#64748B] font-mono">
                          #{idx + 1} · {sec.type} {!sec.enabled ? '· hidden' : ''}
                        </div>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => moveSection(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move section up"
                        className="p-1 rounded border border-[#E2E8F0] text-[#475569] disabled:opacity-30"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(idx, 1)}
                        disabled={idx === draft.sections.length - 1}
                        aria-label="Move section down"
                        className="p-1 rounded border border-[#E2E8F0] text-[#475569] disabled:opacity-30"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateSections(
                            draft.sections.map((s) =>
                              s.id === sec.id ? { ...s, enabled: !s.enabled } : s
                            )
                          )
                        }
                        aria-label={sec.enabled ? 'Hide section' : 'Show section'}
                        className="p-1 rounded border border-[#E2E8F0] text-[#475569]"
                      >
                        {sec.enabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </button>
                      {confirmDeleteSectionId === sec.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              removeSection(sec.id);
                              setConfirmDeleteSectionId(null);
                            }}
                            className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-semibold"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSectionId(null)}
                            className="px-1.5 py-0.5 rounded border border-[#E2E8F0] text-[10px] text-[#475569]"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSectionId(sec.id)}
                          aria-label="Delete section"
                          className="p-1 rounded border border-red-200 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Page SEO Settings */}
          <div className="pt-4 border-t border-[#E2E8F0] space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#475569]">
              Page SEO Metadata
            </h4>
            <div>
              <label className="block text-[11px] font-medium text-[#64748B] mb-1">SEO Title</label>
              <input
                type="text"
                value={draft.seoTitle}
                onChange={(e) => setDraft({ ...draft, seoTitle: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                Meta Description
              </label>
              <textarea
                rows={2}
                value={draft.metaDescription}
                onChange={(e) => setDraft({ ...draft, metaDescription: e.target.value })}
                className="w-full p-2.5 rounded-lg border border-[#CBD5E1] text-xs"
              />
            </div>
          </div>
        </div>

        {/* Column 2: Active Section Inspector */}
        <div className="xl:col-span-4 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-[#0F172A]">Section Inspector</h3>
          {activeSection ? (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between text-xs text-[#64748B] pb-2 border-b border-[#E2E8F0]">
                <span>
                  Type: <strong className="font-mono text-[#0F172A]">{activeSection.type}</strong>
                </span>
                <label className="inline-flex items-center gap-1.5 cursor-pointer text-[#0F172A] font-medium">
                  <input
                    type="checkbox"
                    checked={activeSection.enabled}
                    onChange={(e) => updateActiveSection({ enabled: e.target.checked })}
                  />
                  Visible on site
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">Heading</label>
                <input
                  type="text"
                  value={activeSection.heading}
                  onChange={(e) => updateActiveSection({ heading: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">Subheading</label>
                <textarea
                  rows={2}
                  value={activeSection.subheading || ''}
                  onChange={(e) => updateActiveSection({ subheading: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-[#CBD5E1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">Body Copy</label>
                <textarea
                  rows={4}
                  value={activeSection.body || ''}
                  onChange={(e) => updateActiveSection({ body: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-[#CBD5E1] text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Primary CTA Label
                  </label>
                  <input
                    type="text"
                    value={activeSection.ctaLabel || ''}
                    onChange={(e) => updateActiveSection({ ctaLabel: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Primary CTA Link
                  </label>
                  <input
                    type="text"
                    value={activeSection.ctaLink || ''}
                    onChange={(e) => updateActiveSection({ ctaLink: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Background Color
                  </label>
                  <div className="flex items-center gap-2 min-w-0">
                    <input
                      type="color"
                      value={activeSection.backgroundColor || '#FFFFFF'}
                      onChange={(e) => updateActiveSection({ backgroundColor: e.target.value })}
                      className="h-9 w-9 shrink-0 rounded border border-[#CBD5E1] p-0.5 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={activeSection.backgroundColor || '#FFFFFF'}
                      onChange={(e) => updateActiveSection({ backgroundColor: e.target.value })}
                      className="min-w-0 flex-1 h-9 px-2.5 rounded-lg border border-[#CBD5E1] text-xs font-mono"
                    />
                  </div>
                </div>
                <div className="min-w-0">
                  <label className="block text-xs font-semibold text-[#334155] mb-1">Spacing</label>
                  <select
                    value={activeSection.spacing || 'normal'}
                    onChange={(e) =>
                      updateActiveSection({
                        spacing: e.target.value as 'compact' | 'normal' | 'spacious',
                      })
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-[#CBD5E1] text-xs bg-white"
                  >
                    <option value="compact">Compact</option>
                    <option value="normal">Normal</option>
                    <option value="spacious">Spacious</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Section Image URL / Upload
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={activeSection.imageUrl || ''}
                    onChange={(e) => updateActiveSection({ imageUrl: e.target.value })}
                    placeholder="/uploads/... or /assets/aistudio/..."
                    className="flex-1 h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs font-mono"
                  />
                  <label className="h-9 px-3 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#F1F5F9] text-xs font-medium text-[#334155] inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleImageUpload(f);
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#64748B]">Add or select a section to edit its properties.</p>
          )}
        </div>

        {/* Column 3: Live Layout Preview */}
        <div className="xl:col-span-4 bg-white border border-[#E2E8F0] rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#0F172A]">Live Structural Preview</h3>
            <span className="text-[11px] font-mono text-[#64748B]">{previewMode}</span>
          </div>
          <div
            className={`mx-auto border border-[#CBD5E1] rounded-lg overflow-hidden bg-white transition-all ${
              previewMode === 'mobile' ? 'max-w-[320px]' : 'w-full'
            }`}
          >
            <div className="h-7 bg-[#F8FAFC] border-b border-[#E2E8F0] px-3 flex items-center justify-between text-[10px] font-mono text-[#64748B]">
              <span>lakshmiprinters.in{draft.slug}</span>
              <span>{draft.sections.filter((s) => s.enabled).length} live blocks</span>
            </div>
            <div className="divide-y divide-[#E2E8F0] max-h-[560px] overflow-y-auto">
              {draft.sections
                .filter((s) => s.enabled)
                .map((sec) => (
                  <div
                    key={sec.id}
                    onClick={() => setActiveSectionId(sec.id)}
                    style={{ backgroundColor: sec.backgroundColor || '#FFFFFF' }}
                    className={`p-4 cursor-pointer transition-all ${
                      activeSection?.id === sec.id ? 'ring-2 ring-inset ring-[#0B4A99]' : ''
                    }`}
                  >
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B] mb-1">
                      {sec.type}
                    </div>
                    <div
                      className={`font-bold leading-snug ${
                        sec.backgroundColor === '#1A1A5E' || sec.backgroundColor === '#0B4A99'
                          ? 'text-white'
                          : 'text-[#0F172A]'
                      } ${previewMode === 'mobile' ? 'text-sm' : 'text-base'}`}
                    >
                      {sec.heading}
                    </div>
                    {sec.subheading && (
                      <p
                        className={`mt-1 text-xs line-clamp-2 ${
                          sec.backgroundColor === '#1A1A5E' || sec.backgroundColor === '#0B4A99'
                            ? 'text-slate-200'
                            : 'text-[#475569]'
                        }`}
                      >
                        {sec.subheading}
                      </p>
                    )}
                    {sec.imageUrl && (
                      <img
                        src={sec.imageUrl}
                        alt={sec.heading}
                        className="mt-2.5 h-28 w-full object-contain bg-white p-1 rounded border border-[#E2E8F0]"
                      />
                    )}
                    {sec.ctaLabel && (
                      <div className="mt-2.5 inline-block px-2.5 py-1 rounded bg-[#D6231F] text-white text-[11px] font-semibold">
                        {sec.ctaLabel}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
