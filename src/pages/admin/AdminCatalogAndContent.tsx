import React, { useState } from 'react';
import { Plus, Trash2, Upload, Check, X, Edit3 } from 'lucide-react';
import { useAdmin } from './AdminLayout';
import { useApp } from '../../context/AppContext';
import { formatINR } from '../../lib/gst';

function slugify(text: string) {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function AdminServicesPage() {
  const { overview, adminFetch, reloadAdmin } = useAdmin();
  const { refreshData, showToast } = useApp();
  const services = overview?.store.services || [];

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Commercial Printing');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const payload = {
      name: name.trim(),
      slug: slugify(name),
      category,
      shortDescription: shortDescription.trim() || `${name.trim()} by Lakshmi Printers, Medchal.`,
      description: description.trim() || shortDescription.trim(),
      features: ['High-resolution commercial output', 'Custom sizes & paper GSM', 'Bulk order discounts via quote'],
      applications: ['Business', 'Corporate', 'Local Retail'],
      relatedSlugs: [],
      seoTitle: `${name.trim()} in Medchal | Lakshmi Printers`,
      metaDescription: shortDescription.trim() || `Custom ${name.trim()} printing in Medchal, Telangana.`,
      status: 'published',
      sortOrder: services.length + 1,
    };

    const res = editingId
      ? await adminFetch(`/api/admin/collection/services/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      : await adminFetch('/api/admin/collection/services', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

    if (res.ok) {
      setName('');
      setShortDescription('');
      setDescription('');
      setEditingId(null);
      await reloadAdmin();
      await refreshData();
      showToast(editingId ? 'Service updated.' : 'Service added to catalog.');
    }
  }

  async function toggleStatus(id: string, current: string) {
    const res = await adminFetch(`/api/admin/collection/services/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: current === 'published' ? 'draft' : 'published' }),
    });
    if (res.ok) {
      await reloadAdmin();
      await refreshData();
    }
  }

  async function removeService(id: string) {
    const res = await adminFetch(`/api/admin/collection/services/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await reloadAdmin();
      await refreshData();
      showToast('Service removed.');
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSave}
        className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              {editingId ? 'Edit Printing Service' : 'Add Printing Service'}
            </h2>
            <p className="text-xs text-[#64748B]">
              Physical printing services never display public prices — customers submit a custom
              quote request.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setName('');
                setShortDescription('');
                setDescription('');
              }}
              className="text-xs font-semibold text-[#64748B]"
            >
              Cancel Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Service Name (e.g. Custom Packaging Boxes)"
            required
            className="h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm"
          />
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category"
            className="h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm"
          />
        </div>
        <input
          type="text"
          value={shortDescription}
          onChange={(e) => setShortDescription(e.target.value)}
          placeholder="Short summary for catalog cards"
          className="w-full h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm"
        />
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Detailed service specifications..."
          className="w-full p-3 rounded-lg border border-[#CBD5E1] text-sm"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#D6231F] hover:bg-[#B81D1A] text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          {editingId ? 'Update Service' : 'Add Service'}
        </button>
      </form>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-base font-bold text-[#0F172A]">
            Managed Printing Services ({services.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="px-5 py-3 font-semibold">Service</th>
                <th className="px-5 py-3 font-semibold">Category</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {services.map((s) => (
                <tr key={s.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-5 py-3">
                    <div className="font-semibold text-[#0F172A]">{s.name}</div>
                    <div className="text-xs text-[#64748B] truncate max-w-md">
                      {s.shortDescription}
                    </div>
                  </td>
                  <td className="px-5 py-3 text-xs text-[#334155]">{s.category}</td>
                  <td className="px-5 py-3 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleStatus(s.id, s.status)}
                      className={s.status === 'published' ? 'text-emerald-700' : 'text-amber-700'}
                    >
                      {s.status}
                    </button>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(s.id);
                            setName(s.name);
                            setCategory(s.category);
                            setShortDescription(s.shortDescription);
                            setDescription(s.description);
                          }}
                          className="p-1.5 rounded border border-[#CBD5E1] text-[#334155]"
                          aria-label={`Edit service ${s.name}`}
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteId === s.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                removeService(s.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded border border-[#CBD5E1] text-[11px]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(s.id)}
                            className="p-1.5 rounded border border-red-200 text-red-600"
                            aria-label={`Delete service ${s.name}`}
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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

export function AdminPhysicalProductsPage() {
  const { overview, adminFetch, reloadAdmin } = useAdmin();
  const { refreshData, showToast } = useApp();
  const products = overview?.store.physicalProducts || [];

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Stationery');
  const [description, setDescription] = useState('');
  const [materials, setMaterials] = useState('350 GSM Art Card, Matte Paper');
  const [sizes, setSizes] = useState('Standard, Custom');
  const [finishes, setFinishes] = useState('Matte Lamination, Spot UV');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const res = await adminFetch('/api/admin/collection/physicalProducts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.trim(),
        slug: slugify(name),
        category,
        description: description.trim(),
        materials: materials.split(',').map((s) => s.trim()).filter(Boolean),
        sizes: sizes.split(',').map((s) => s.trim()).filter(Boolean),
        finishes: finishes.split(',').map((s) => s.trim()).filter(Boolean),
        customizations: ['Logo & Branding', 'Custom Bulk Quantities'],
        featured: false,
        status: 'published',
      }),
    });
    if (res.ok) {
      setName('');
      setDescription('');
      await reloadAdmin();
      await refreshData();
      showToast('Physical product added (Request a Quote workflow).');
    }
  }

  async function deleteProduct(id: string) {
    const res = await adminFetch(`/api/admin/collection/physicalProducts/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await reloadAdmin();
      await refreshData();
      showToast('Physical product removed.');
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#0F172A]">Add Physical Print Product (No Public Pricing)</h2>
          <p className="text-xs text-[#64748B]">
            Physical items use Request a Quote exclusively. Specify materials, sizes, and finishes.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Product Name"
            required
            className="h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm"
          />
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category"
            className="h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm"
          />
        </div>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Product description..."
          className="w-full p-3 rounded-lg border border-[#CBD5E1] text-sm"
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            value={materials}
            onChange={(e) => setMaterials(e.target.value)}
            placeholder="Materials (comma separated)"
            className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs"
          />
          <input
            type="text"
            value={sizes}
            onChange={(e) => setSizes(e.target.value)}
            placeholder="Sizes (comma separated)"
            className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs"
          />
          <input
            type="text"
            value={finishes}
            onChange={(e) => setFinishes(e.target.value)}
            placeholder="Finishes (comma separated)"
            className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#1A1A5E] text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Physical Product
        </button>
      </form>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-base font-bold text-[#0F172A]">
            Physical Print Products ({products.length})
          </h2>
        </div>
        <div className="divide-y divide-[#E2E8F0]">
          {products.map((p) => (
            <div key={p.id} className="px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <div className="font-semibold text-sm text-[#0F172A]">{p.name}</div>
                <div className="text-xs text-[#64748B]">
                  {p.category} · Materials: {p.materials.join(', ')}
                </div>
              </div>
              {confirmDeleteId === p.id ? (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      deleteProduct(p.id);
                      setConfirmDeleteId(null);
                    }}
                    className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="px-2 py-1 rounded border border-[#CBD5E1] text-[11px]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(p.id)}
                  aria-label={`Delete product ${p.name}`}
                  className="p-1.5 rounded border border-red-200 text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminDigitalStorePage() {
  const { overview, adminFetch, reloadAdmin } = useAdmin();
  const { refreshData, showToast } = useApp();
  const products = overview?.store.digitalProducts || [];
  const productFiles = overview?.store.productFiles || [];

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Business Card Templates');
  const [description, setDescription] = useState('');
  const [priceRupees, setPriceRupees] = useState(499);
  const [gstRate, setGstRate] = useState(18);
  const [hsnSac, setHsnSac] = useState('998391');
  const [formats, setFormats] = useState('CDR, PDF, AI');
  const [downloadLimit, setDownloadLimit] = useState(5);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const res = await adminFetch('/api/admin/collection/digitalProducts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.trim(),
        slug: slugify(name),
        category,
        description: description.trim(),
        formats: formats.split(',').map((s) => s.trim()).filter(Boolean),
        pricePaise: Math.round(Number(priceRupees) * 100),
        gstRatePercent: Number(gstRate),
        hsnSac,
        downloadLimit: Number(downloadLimit) || 5,
        fileCount: 1,
        featured: false,
        status: 'published',
        seoTitle: `${name.trim()} | Lakshmi Printers Digital Store`,
        metaDescription: description.trim(),
      }),
    });
    if (res.ok) {
      setName('');
      setDescription('');
      await reloadAdmin();
      await refreshData();
      showToast('Digital store product published.');
    }
  }

  async function uploadPrivateFile(productId: string, file: File) {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('purpose', 'digitalProduct');
    fd.append('productId', productId);
    const res = await adminFetch('/api/admin/upload', { method: 'POST', body: fd });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || 'Private file upload failed.');
      return;
    }
    await reloadAdmin();
    showToast(`Attached protected paid file "${json.originalName}"`);
  }

  async function deleteDigital(id: string) {
    const res = await adminFetch(`/api/admin/collection/digitalProducts/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await reloadAdmin();
      await refreshData();
      showToast('Digital product deleted.');
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-[#0F172A]">Add Digital Marketplace Product (INR + GST)</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Template / Design Pack Title"
            required
            className="h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm"
          />
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category"
            className="h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm"
          />
          <input
            type="text"
            value={formats}
            onChange={(e) => setFormats(e.target.value)}
            placeholder="Formats (CDR, PDF, AI)"
            className="h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm"
          />
        </div>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe included files, print bleed, and customization..."
          className="w-full p-3 rounded-lg border border-[#CBD5E1] text-sm"
        />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-[#64748B] mb-1">Price (₹)</label>
            <input
              type="number"
              min={1}
              value={priceRupees}
              onChange={(e) => setPriceRupees(Number(e.target.value))}
              className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#64748B] mb-1">GST (%)</label>
            <input
              type="number"
              min={0}
              max={28}
              value={gstRate}
              onChange={(e) => setGstRate(Number(e.target.value))}
              className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#64748B] mb-1">HSN / SAC</label>
            <input
              type="text"
              value={hsnSac}
              onChange={(e) => setHsnSac(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#64748B] mb-1">Download Limit</label>
            <input
              type="number"
              min={1}
              value={downloadLimit}
              onChange={(e) => setDownloadLimit(Number(e.target.value))}
              className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm tabular-nums"
            />
          </div>
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#D6231F] text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          Publish Digital Product
        </button>
      </form>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-base font-bold text-[#0F172A]">
            Digital Store Catalog ({products.length})
          </h2>
        </div>
        <div className="divide-y divide-[#E2E8F0]">
          {products.map((p) => {
            const attached = productFiles.filter((pf) => pf.productId === p.id);
            return (
              <div key={p.id} className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-sm text-[#0F172A]">{p.name}</div>
                  <div className="text-xs text-[#64748B]">
                    {p.category} · {formatINR(p.pricePaise)} + {p.gstRatePercent}% GST · SAC{' '}
                    {p.hsnSac} · Limit {p.downloadLimit}
                  </div>
                  <div className="text-[11px] text-[#0B4A99] mt-0.5">
                    {attached.length > 0
                      ? `Private file attached: ${attached[0].fileName}`
                      : 'Uses licensed PDF pack (upload private ZIP/PDF/CDR to override)'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="px-3 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Paid File
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadPrivateFile(p.id, f);
                      }}
                    />
                  </label>
                  {confirmDeleteId === p.id ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          deleteDigital(p.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded border border-[#CBD5E1] text-[11px]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(p.id)}
                      aria-label={`Delete digital product ${p.name}`}
                      className="p-1.5 rounded border border-red-200 text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AdminFreeDownloadsPage() {
  const { overview, adminFetch, reloadAdmin } = useAdmin();
  const { refreshData, showToast } = useApp();
  const categories = overview?.store.downloadCategories || [];
  const files = overview?.store.downloadFiles || [];

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categorySlug, setCategorySlug] = useState(categories[0]?.slug || 'print-ready-templates');
  const [storageKey, setStorageKey] = useState('');
  const [format, setFormat] = useState('PDF');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function handleFileUpload(file: File) {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('purpose', 'freeDownload');
    const res = await adminFetch('/api/admin/upload', { method: 'POST', body: fd });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || 'Upload failed.');
      return;
    }
    setStorageKey(json.storageKey);
    setFormat(file.name.split('.').pop()?.toUpperCase() || 'PDF');
    showToast(`Uploaded "${json.originalName}"`);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const id = `dl-${Date.now()}`;
    const res = await adminFetch('/api/admin/collection/downloadFiles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id,
        title: title.trim(),
        description: description.trim(),
        categorySlug,
        fileUrl: `/api/downloads/${id}/file`,
        storageKey: storageKey || undefined,
        format,
        sizeLabel: 'Ready to download',
        downloadCount: 0,
        status: 'published',
        uploadedAt: new Date().toISOString(),
      }),
    });
    if (res.ok) {
      setTitle('');
      setDescription('');
      setStorageKey('');
      await reloadAdmin();
      await refreshData();
      showToast('Free download published.');
    }
  }

  async function deleteFile(id: string) {
    const res = await adminFetch(`/api/admin/collection/downloadFiles/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await reloadAdmin();
      await refreshData();
      showToast('Download removed.');
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-[#0F172A]">Publish Free Download Resource</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Resource Title"
            required
            className="h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm"
          />
          <select
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value)}
            className="h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief description of this free file..."
          className="w-full p-3 rounded-lg border border-[#CBD5E1] text-sm"
        />
        <div className="flex flex-wrap items-center gap-3">
          <label className="px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            {storageKey ? `Attached: ${storageKey}` : 'Upload File (PDF / ZIP / Image)'}
            <input
              type="file"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileUpload(f);
              }}
            />
          </label>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#1A1A5E] text-white text-xs font-semibold"
          >
            Publish Free Resource
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-base font-bold text-[#0F172A]">Public Free Library ({files.length})</h2>
        </div>
        <div className="divide-y divide-[#E2E8F0]">
          {files.map((f) => (
            <div key={f.id} className="px-6 py-3.5 flex items-center justify-between gap-4">
              <div>
                <div className="font-semibold text-sm text-[#0F172A]">{f.title}</div>
                <div className="text-xs text-[#64748B]">
                  {f.categorySlug} · {f.format} · {f.downloadCount} downloads
                </div>
              </div>
              {confirmDeleteId === f.id ? (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      deleteFile(f.id);
                      setConfirmDeleteId(null);
                    }}
                    className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="px-2 py-1 rounded border border-[#CBD5E1] text-[11px]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(f.id)}
                  aria-label={`Delete free file ${f.title}`}
                  className="p-1.5 rounded border border-red-200 text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminBrandCollectionPage({
  mode,
}: {
  mode: 'employees' | 'clients' | 'industries' | 'gallery' | 'portfolio' | 'reviews' | 'blog';
}) {
  const { overview, adminFetch, reloadAdmin } = useAdmin();
  const { refreshData, showToast } = useApp();

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [body, setBody] = useState('');
  const [extra, setExtra] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [permissionConfirmed, setPermissionConfirmed] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function uploadPublicImage(file: File) {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('purpose', 'image');
    const res = await adminFetch('/api/admin/upload', { method: 'POST', body: fd });
    const json = await res.json();
    if (res.ok) {
      setImageUrl(json.publicUrl);
      showToast('Image uploaded');
    } else {
      showToast(json.error || 'Upload failed');
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    let col = '';
    let payload: Record<string, unknown> = {};

    if (mode === 'employees') {
      col = 'employees';
      payload = {
        name: title.trim(),
        designation: subtitle.trim() || 'Print Specialist',
        department: extra.trim() || 'Production',
        biography: body.trim(),
        photoUrl: imageUrl || undefined,
        skills: [],
        responsibilities: [],
        sortOrder: (overview?.store.employees.length || 0) + 1,
        active: true,
      };
    } else if (mode === 'clients') {
      if (!permissionConfirmed) {
        showToast('Confirm client permission before publishing their name or logo.');
        return;
      }
      col = 'clients';
      payload = {
        companyName: title.trim(),
        slug: slugify(title),
        industry: subtitle.trim() || 'Corporate',
        location: extra.trim() || 'Medchal, Telangana',
        description: body.trim(),
        logoUrl: imageUrl || undefined,
        servicesSupplied: [],
        projectPhotos: [],
        permissionConfirmed: true,
        featured: true,
        status: 'published',
      };
    } else if (mode === 'industries') {
      col = 'industries';
      payload = {
        name: title.trim(),
        slug: slugify(title),
        description: body.trim(),
        commonPrintItems: subtitle.split(',').map((s) => s.trim()).filter(Boolean),
        sortOrder: (overview?.store.industries.length || 0) + 1,
      };
    } else if (mode === 'gallery') {
      col = 'galleryImages';
      payload = {
        title: title.trim(),
        description: body.trim(),
        categorySlug: subtitle.trim() || 'branding-samples',
        imageUrl: imageUrl || '/assets/aistudio/Lakshmi_Printers_Visiting_Card_ae787b40.jpeg',
        featured: false,
        sortOrder: (overview?.store.galleryImages.length || 0) + 1,
        status: 'published',
        uploadedAt: new Date().toISOString(),
      };
    } else if (mode === 'portfolio') {
      col = 'portfolioProjects';
      payload = {
        title: title.trim(),
        clientName: extra.trim() || undefined,
        category: subtitle.trim() || 'Commercial Printing',
        description: body.trim(),
        images: imageUrl ? [imageUrl] : [],
        servicesSupplied: [],
        completionDate: new Date().toISOString().slice(0, 10),
        featured: true,
        status: 'published',
      };
    } else if (mode === 'blog') {
      col = 'blogPosts';
      payload = {
        title: title.trim(),
        slug: slugify(title),
        category: subtitle.trim() || 'Printing Guides',
        tags: extra.split(',').map((s) => s.trim()).filter(Boolean),
        excerpt: body.trim().slice(0, 180),
        content: body.trim(),
        featuredImage: imageUrl || undefined,
        author: 'Lakshmi Printers Editorial',
        seoTitle: `${title.trim()} | Lakshmi Printers Medchal`,
        metaDescription: body.trim().slice(0, 155),
        status: 'published',
        publishedAt: new Date().toISOString(),
      };
    }

    const res = await adminFetch(`/api/admin/collection/${col}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setTitle('');
      setSubtitle('');
      setBody('');
      setExtra('');
      setImageUrl('');
      setPermissionConfirmed(false);
      await reloadAdmin();
      await refreshData();
      showToast('Record added.');
    }
  }

  async function deleteRecord(col: string, id: string) {
    const res = await adminFetch(`/api/admin/collection/${col}/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await reloadAdmin();
      await refreshData();
      showToast('Deleted record.');
    }
  }

  async function moderateReview(id: string, status: 'Approved' | 'Rejected') {
    const res = await adminFetch(`/api/admin/collection/reviews/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await reloadAdmin();
      await refreshData();
      showToast(`Review marked as ${status}.`);
    }
  }

  if (mode === 'reviews') {
    const reviews = overview?.store.reviews || [];
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-base font-bold text-[#0F172A]">
            Customer Reviews Moderation ({reviews.length})
          </h2>
          <p className="text-xs text-[#64748B]">
            Only real customer reviews approved here are published on the public website.
          </p>
        </div>
        <div className="divide-y divide-[#E2E8F0]">
          {reviews.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#64748B]">No submitted reviews yet.</div>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="px-6 py-4 flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <div className="text-sm font-semibold text-[#0F172A]">
                    {r.customerName} {r.company ? `· ${r.company}` : ''} · {r.rating}/5 ★
                  </div>
                  <p className="text-xs text-[#334155] mt-1">{r.review}</p>
                  <div className="text-[11px] text-[#64748B] mt-1">Status: {r.status}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => moderateReview(r.id, 'Approved')}
                    className="px-2.5 py-1.5 rounded bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => moderateReview(r.id, 'Rejected')}
                    className="px-2.5 py-1.5 rounded border border-amber-300 text-amber-800 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    Reject
                  </button>
                  {confirmDeleteId === r.id ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          deleteRecord('reviews', r.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded border border-[#CBD5E1] text-[11px]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(r.id)}
                      aria-label={`Delete review by ${r.customerName}`}
                      className="p-1.5 rounded border border-red-200 text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  const colMap = {
    employees: { col: 'employees', label: 'Team Member / Employee', list: overview?.store.employees || [] },
    clients: { col: 'clients', label: 'Client Company Showcase', list: overview?.store.clients || [] },
    industries: { col: 'industries', label: 'Industry Served', list: overview?.store.industries || [] },
    gallery: { col: 'galleryImages', label: 'Gallery Photo', list: overview?.store.galleryImages || [] },
    portfolio: { col: 'portfolioProjects', label: 'Portfolio Project', list: overview?.store.portfolioProjects || [] },
    blog: { col: 'blogPosts', label: 'Blog Article', list: overview?.store.blogPosts || [] },
  } as const;

  const current = colMap[mode];

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-[#0F172A]">Add {current.label}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              mode === 'employees'
                ? 'Full Name'
                : mode === 'clients'
                  ? 'Company Name'
                  : 'Title / Name'
            }
            required
            className="h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm"
          />
          <input
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder={
              mode === 'employees'
                ? 'Designation'
                : mode === 'industries'
                  ? 'Common Print Items (comma separated)'
                  : 'Category / Industry'
            }
            className="h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm"
          />
          <input
            type="text"
            value={extra}
            onChange={(e) => setExtra(e.target.value)}
            placeholder={
              mode === 'employees'
                ? 'Department'
                : mode === 'clients'
                  ? 'City / Location'
                  : 'Tags / Client Name (optional)'
            }
            className="h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm"
          />
        </div>
        <textarea
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Description / Article content..."
          className="w-full p-3 rounded-lg border border-[#CBD5E1] text-sm"
        />
        <div className="flex flex-wrap items-center gap-3">
          {mode !== 'industries' && (
            <label className="px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {imageUrl ? 'Image Uploaded' : 'Upload Image / Logo'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadPublicImage(f);
                }}
              />
            </label>
          )}
          {mode === 'clients' && (
            <label className="inline-flex items-center gap-2 text-xs text-[#334155]">
              <input
                type="checkbox"
                checked={permissionConfirmed}
                onChange={(e) => setPermissionConfirmed(e.target.checked)}
              />
              Client permission confirmed to showcase name & logo
            </label>
          )}
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#1A1A5E] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Save {current.label}
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-base font-bold text-[#0F172A]">
            {current.label} Records ({current.list.length})
          </h2>
        </div>
        <div className="divide-y divide-[#E2E8F0]">
          {current.list.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#64748B]">
              No entries yet. Use the form above to add authentic records.
            </div>
          ) : (
            current.list.map((item) => {
              const rec = item as unknown as Record<string, string>;
              const displayTitle = rec.name || rec.companyName || rec.title || rec.id;
              const displaySub =
                rec.designation || rec.industry || rec.category || rec.categorySlug || '';
              return (
                <div key={rec.id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-sm text-[#0F172A]">{displayTitle}</div>
                    {displaySub && <div className="text-xs text-[#64748B]">{displaySub}</div>}
                  </div>
                  {confirmDeleteId === rec.id ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          deleteRecord(current.col, rec.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded border border-[#CBD5E1] text-[11px]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(rec.id)}
                      aria-label={`Delete ${displayTitle}`}
                      className="p-1.5 rounded border border-red-200 text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
