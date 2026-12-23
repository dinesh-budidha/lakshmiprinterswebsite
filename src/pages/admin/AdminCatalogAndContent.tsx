import React, { useState } from 'react';
import { Plus, Trash2, Upload, Check, X, Edit3 } from 'lucide-react';
import { useAdmin } from './AdminLayout';
import { useApp } from '../../context/AppContext';
import { formatINR } from '../../lib/gst';
import { formatFileSize } from '../../lib/whatsapp';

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

const PHOTO_ACCEPT = 'image/*,.png,.jpg,.jpeg,.jfif,.webp,.gif,.bmp,.tif,.tiff,.avif,.heic,.heif,.ico,.apng';

const IMAGE_DIMENSION_GUIDES: Record<string, { recommended: string; supported: string; ratio: string }> = {
  physicalProducts: {
    recommended: '1200 × 900 px',
    supported: 'Min 600 × 450 px · Max 4000 × 4000 px',
    ratio: '4:3 landscape',
  },
  digitalProducts: {
    recommended: '1200 × 900 px',
    supported: 'Min 600 × 450 px · Max 4000 × 4000 px',
    ratio: '4:3 landscape',
  },
  clients: {
    recommended: '400 × 200 px (transparent PNG/WebP preferred)',
    supported: 'Min 120 × 60 px · Max 2000 × 2000 px',
    ratio: '2:1 horizontal logo',
  },
  gallery: {
    recommended: '1200 × 900 px',
    supported: 'Min 600 × 450 px · Max 4000 × 4000 px',
    ratio: '4:3 landscape',
  },
  employees: {
    recommended: '600 × 600 px (or 600 × 750 px portrait)',
    supported: 'Min 300 × 300 px · Max 2500 × 2500 px',
    ratio: '1:1 square',
  },
  portfolio: {
    recommended: '1200 × 900 px',
    supported: 'Min 600 × 450 px · Max 4000 × 4000 px',
    ratio: '4:3 landscape',
  },
  blog: {
    recommended: '1200 × 630 px',
    supported: 'Min 600 × 315 px · Max 4000 × 4000 px',
    ratio: '16:9 / OG wide',
  },
};

function ImageSizeNote({ kind }: { kind: keyof typeof IMAGE_DIMENSION_GUIDES }) {
  const guide = IMAGE_DIMENSION_GUIDES[kind];
  if (!guide) return null;
  return (
    <p className="text-[11px] text-[#64748B] leading-relaxed">
      Supported: PNG, JPG, JPEG, WebP, GIF, BMP, TIFF, AVIF, HEIC, ICO · Recommended:{' '}
      <span className="font-semibold text-[#334155]">{guide.recommended}</span> ({guide.ratio}) ·{' '}
      {guide.supported} · Max 25 MB.
    </p>
  );
}

export function AdminPhysicalProductsPage() {
  const { overview, adminFetch, reloadAdmin } = useAdmin();
  const { refreshData, showToast } = useApp();
  const products = overview?.store.physicalProducts || [];

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Stationery');
  const [description, setDescription] = useState('');
  const [materials, setMaterials] = useState('350 GSM Art Card, Matte Paper');
  const [sizes, setSizes] = useState('Standard, Custom');
  const [finishes, setFinishes] = useState('Matte Lamination, Spot UV');
  const [mainImage, setMainImage] = useState('');
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setName('');
    setCategory('Stationery');
    setDescription('');
    setMaterials('350 GSM Art Card, Matte Paper');
    setSizes('Standard, Custom');
    setFinishes('Matte Lamination, Spot UV');
    setMainImage('');
    setStatus('published');
  }

  function startEdit(p: (typeof products)[number]) {
    setEditingId(p.id);
    setName(p.name);
    setCategory(p.category);
    setDescription(p.description || '');
    setMaterials((p.materials || []).join(', '));
    setSizes((p.sizes || []).join(', '));
    setFinishes((p.finishes || []).join(', '));
    setMainImage(p.mainImage || '');
    setStatus(p.status === 'draft' ? 'draft' : 'published');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function uploadProductImage(file: File, targetProductId?: string) {
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('purpose', 'image');
      const res = await adminFetch('/api/admin/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Image upload failed.');
        return;
      }
      if (targetProductId) {
        const updateRes = await adminFetch(`/api/admin/collection/physicalProducts/${targetProductId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mainImage: json.publicUrl }),
        });
        if (updateRes.ok) {
          if (editingId === targetProductId) setMainImage(json.publicUrl);
          await reloadAdmin();
          await refreshData();
          showToast('Product image updated.');
        }
      } else {
        setMainImage(json.publicUrl);
        showToast(`Uploaded "${json.originalName}"`);
      }
    } finally {
      setUploadingImg(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const payload = {
      name: name.trim(),
      slug: slugify(name),
      category: category.trim() || 'Stationery',
      description: description.trim(),
      mainImage: mainImage || undefined,
      materials: materials.split(',').map((s) => s.trim()).filter(Boolean),
      sizes: sizes.split(',').map((s) => s.trim()).filter(Boolean),
      finishes: finishes.split(',').map((s) => s.trim()).filter(Boolean),
      customizations: ['Logo & Branding', 'Custom Bulk Quantities'],
      featured: false,
      status,
    };

    const res = editingId
      ? await adminFetch(`/api/admin/collection/physicalProducts/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      : await adminFetch('/api/admin/collection/physicalProducts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

    if (res.ok) {
      resetForm();
      await reloadAdmin();
      await refreshData();
      showToast(editingId ? 'Physical product updated.' : 'Physical product added (Request a Quote workflow).');
    } else {
      const json = await res.json().catch(() => ({}));
      showToast(json.error || 'Could not save physical product.');
    }
  }

  async function deleteProduct(id: string) {
    const res = await adminFetch(`/api/admin/collection/physicalProducts/${id}`, { method: 'DELETE' });
    if (res.ok) {
      if (editingId === id) resetForm();
      await reloadAdmin();
      await refreshData();
      showToast('Physical product removed.');
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSave} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              {editingId ? 'Edit Physical Print Product' : 'Add Physical Print Product (No Public Pricing)'}
            </h2>
            <p className="text-xs text-[#64748B]">
              Physical items use Request a Quote exclusively. Specify materials, sizes, finishes, and product photo.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC]"
            >
              Cancel Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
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
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as 'published' | 'draft')}
            aria-label="Product status"
            className="h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white"
          >
            <option value="published">Published</option>
            <option value="draft">Draft (Hidden)</option>
          </select>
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
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <label className="px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {uploadingImg ? 'Uploading...' : mainImage ? 'Re-upload Product Photo' : 'Upload Product Photo'}
              <input
                type="file"
                accept={PHOTO_ACCEPT}
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadProductImage(f);
                  e.target.value = '';
                }}
              />
            </label>
            {mainImage && (
              <div className="inline-flex items-center gap-2 text-xs text-[#475569]">
                <img src={mainImage} alt="Preview" className="w-10 h-10 object-cover rounded border border-[#CBD5E1]" />
                <button type="button" onClick={() => setMainImage('')} className="text-red-600 hover:underline">
                  Remove
                </button>
              </div>
            )}
          </div>
          <ImageSizeNote kind="physicalProducts" />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#1A1A5E] text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          {editingId ? 'Update Physical Product' : 'Add Physical Product'}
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
            <div key={p.id} className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                {p.mainImage && (
                  <img
                    src={p.mainImage}
                    alt={p.name}
                    className="w-12 h-9 object-cover rounded border border-[#E2E8F0] shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-[#0F172A]">
                    {p.name}{' '}
                    {p.status === 'draft' && (
                      <span className="text-[11px] font-medium text-amber-700 ml-1">(Draft)</span>
                    )}
                  </div>
                  <div className="text-xs text-[#64748B]">
                    {p.category} · Materials: {p.materials.join(', ')}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <label className="px-2.5 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] inline-flex items-center gap-1 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {p.mainImage ? 'Re-upload Photo' : 'Upload Photo'}
                  <input
                    type="file"
                    accept={PHOTO_ACCEPT}
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadProductImage(f, p.id);
                      e.target.value = '';
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => startEdit(p)}
                  aria-label={`Edit product ${p.name}`}
                  title="Edit"
                  className="p-1.5 rounded border border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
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
  const paymentsEnabled = Boolean(overview?.store.settings?.paymentsEnabled);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Business Card Templates');
  const [description, setDescription] = useState('');
  const [priceRupees, setPriceRupees] = useState(0);
  const [gstRate, setGstRate] = useState(18);
  const [hsnSac, setHsnSac] = useState('998391');
  const [formats, setFormats] = useState('CDR, PDF, AI');
  const [downloadLimit, setDownloadLimit] = useState(5);
  const [previewImage, setPreviewImage] = useState('');
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [pendingUploadFile, setPendingUploadFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setName('');
    setCategory('Business Card Templates');
    setDescription('');
    setPriceRupees(0);
    setGstRate(18);
    setHsnSac('998391');
    setFormats('CDR, PDF, AI');
    setDownloadLimit(5);
    setPreviewImage('');
    setStatus('published');
    setPendingUploadFile(null);
  }

  function startEdit(p: (typeof products)[number]) {
    setEditingId(p.id);
    setName(p.name);
    setCategory(p.category);
    setDescription(p.description || '');
    setPriceRupees(Math.round((p.pricePaise || 0) / 100));
    setGstRate(p.gstRatePercent ?? 18);
    setHsnSac(p.hsnSac || '998391');
    setFormats((p.formats || []).join(', '));
    setDownloadLimit(p.downloadLimit || 5);
    setPreviewImage(p.previewImage || '');
    setStatus(p.status === 'draft' ? 'draft' : 'published');
    setPendingUploadFile(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function uploadPreviewImage(file: File) {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('purpose', 'image');
    const res = await adminFetch('/api/admin/upload', { method: 'POST', body: fd });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || 'Preview image upload failed.');
      return;
    }
    setPreviewImage(json.publicUrl);
    showToast(`Preview image uploaded: ${json.originalName}`);
  }

  async function uploadPrivateFile(productId: string, file: File) {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('purpose', 'digitalProduct');
    fd.append('productId', productId);
    const res = await adminFetch('/api/admin/upload', { method: 'POST', body: fd });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || 'File upload failed.');
      return false;
    }
    await reloadAdmin();
    await refreshData();
    showToast(`Uploaded file "${json.originalName}" (${json.sizeLabel || formatFileSize(json.sizeBytes)})`);
    return true;
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const normalizedPrice = Math.max(0, Number(priceRupees) || 0);
      const payload = {
        name: name.trim(),
        slug: slugify(name),
        category: category.trim() || 'Digital Templates',
        description: description.trim(),
        previewImage: previewImage || undefined,
        formats: formats.split(',').map((s) => s.trim()).filter(Boolean),
        pricePaise: Math.round(normalizedPrice * 100),
        discountPricePaise: normalizedPrice === 0 ? 0 : undefined,
        gstRatePercent: normalizedPrice === 0 ? 0 : Math.min(28, Math.max(0, Number(gstRate) || 0)),
        hsnSac,
        downloadLimit: Number(downloadLimit) || 5,
        fileCount: 1,
        featured: false,
        status,
        seoTitle: `${name.trim()} | Lakshmi Printers Digital Store`,
        metaDescription: description.trim(),
      };

      const res = editingId
        ? await adminFetch(`/api/admin/collection/digitalProducts/${editingId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          })
        : await adminFetch('/api/admin/collection/digitalProducts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(json.error || 'Could not save digital product.');
        return;
      }
      const savedId = editingId || json.item?.id;
      if (savedId && pendingUploadFile) {
        await uploadPrivateFile(savedId, pendingUploadFile);
      } else {
        await reloadAdmin();
        await refreshData();
      }
      resetForm();
      showToast(editingId ? 'Digital product updated.' : 'Digital store product published.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteDigital(id: string) {
    const res = await adminFetch(`/api/admin/collection/digitalProducts/${id}`, { method: 'DELETE' });
    if (res.ok) {
      if (editingId === id) resetForm();
      await reloadAdmin();
      await refreshData();
      showToast('Digital product deleted.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-3 text-xs text-[#334155]">
        {paymentsEnabled ? (
          <span>Online payments are currently <strong>enabled</strong>. Priced products use checkout and ₹0 items download directly.</span>
        ) : (
          <span>
            Online payments are currently <strong>paused</strong>. Products priced at <strong>₹0</strong> offer instant Free Download. Products priced above <strong>₹0</strong> automatically direct customers to <strong>WhatsApp</strong> with the product details pre-filled for quoting. You can enable online payments later in <strong>Business Settings</strong>.
          </span>
        )}
      </div>

      <form onSubmit={handleSave} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#0F172A]">
            {editingId ? 'Edit Digital Store Product' : 'Add Digital Store Product (₹0 Free or WhatsApp Quote)'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC]"
            >
              Cancel Edit
            </button>
          )}
        </div>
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
            placeholder="Formats (PDF, DOCX, CDR, ZIP, PNG...)"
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
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-[#64748B] mb-1">Price (₹) — 0 = Free</label>
            <input
              type="number"
              min={0}
              step="1"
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
          <div>
            <label className="block text-[11px] font-medium text-[#64748B] mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'published' | 'draft')}
              className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white"
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {previewImage ? 'Re-upload Preview Image' : 'Upload Preview Image'}
                <input
                  type="file"
                  accept={PHOTO_ACCEPT}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadPreviewImage(f);
                    e.target.value = '';
                  }}
                />
              </label>
              {previewImage && (
                <div className="inline-flex items-center gap-2 text-xs text-[#475569]">
                  <img src={previewImage} alt="Preview" className="w-10 h-8 object-cover rounded border border-[#CBD5E1]" />
                  <button type="button" onClick={() => setPreviewImage('')} className="text-red-600 hover:underline">
                    Remove
                  </button>
                </div>
              )}
            </div>
            <ImageSizeNote kind="digitalProducts" />
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {pendingUploadFile
                  ? `Selected: ${pendingUploadFile.name}`
                  : editingId
                    ? 'Replace Deliverable File (Any Type)'
                    : 'Attach Deliverable File (Optional, Any Type)'}
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setPendingUploadFile(f);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            <p className="text-[11px] text-[#64748B]">
              Accepts PDF, DOCX, XLSX, PPTX, PNG, JPG, CDR, PSD, AI, ZIP, RAR, 7Z, TXT, CSV, or any other non-executable file (max 25 MB).
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="px-4 py-2 rounded-lg bg-[#D6231F] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
        >
          <Plus className="w-3.5 h-3.5" />
          {busy ? 'Saving...' : editingId ? 'Update Digital Product' : 'Publish Digital Product'}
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
            const isFree = p.pricePaise <= 0;
            return (
              <div key={p.id} className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  {p.previewImage && (
                    <img
                      src={p.previewImage}
                      alt={p.name}
                      className="w-12 h-9 object-cover rounded border border-[#E2E8F0] shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[#0F172A]">
                      {p.name}{' '}
                      {p.status === 'draft' && (
                        <span className="text-[11px] font-medium text-amber-700 ml-1">(Draft)</span>
                      )}
                    </div>
                    <div className="text-xs text-[#64748B]">
                      {p.category} ·{' '}
                      {isFree ? (
                        <span className="font-semibold text-emerald-700">FREE (₹0 — Instant Download)</span>
                      ) : (
                        <>
                          {formatINR(p.pricePaise)}
                          {paymentsEnabled ? ` + ${p.gstRatePercent}% GST` : ' · WhatsApp Quote'}
                        </>
                      )}{' '}
                      · Formats: {p.formats.join(', ')}
                    </div>
                    <div className="text-[11px] text-[#0B4A99] mt-0.5">
                      {attached.length > 0
                        ? `Attached file: ${attached[0].fileName} (${formatFileSize(attached[0].sizeBytes)})`
                        : 'No custom file uploaded yet (uses starter PDF pack until you upload)'}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <label className="px-3 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {attached.length > 0 ? 'Re-upload File' : 'Upload File'}
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadPrivateFile(p.id, f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => startEdit(p)}
                    aria-label={`Edit digital product ${p.name}`}
                    title="Edit"
                    className="p-1.5 rounded border border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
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

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categorySlug, setCategorySlug] = useState(categories[0]?.slug || 'print-ready-templates');
  const [storageKey, setStorageKey] = useState('');
  const [format, setFormat] = useState('PDF');
  const [sizeLabel, setSizeLabel] = useState('Ready to download');
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setCategorySlug(categories[0]?.slug || 'print-ready-templates');
    setStorageKey('');
    setFormat('PDF');
    setSizeLabel('Ready to download');
    setStatus('published');
  }

  function startEdit(f: (typeof files)[number]) {
    setEditingId(f.id);
    setTitle(f.title);
    setDescription(f.description || '');
    setCategorySlug(f.categorySlug);
    setStorageKey(f.storageKey || '');
    setFormat(f.format || 'FILE');
    setSizeLabel(f.sizeLabel || 'Ready to download');
    setStatus(f.status === 'draft' ? 'draft' : 'published');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleFileUpload(file: File, targetDownloadId?: string) {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('purpose', 'freeDownload');
    if (targetDownloadId) {
      fd.append('downloadFileId', targetDownloadId);
    }
    const res = await adminFetch('/api/admin/upload', { method: 'POST', body: fd });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || 'Upload failed.');
      return;
    }
    if (targetDownloadId) {
      if (editingId === targetDownloadId) {
        setStorageKey(json.storageKey);
        setFormat(json.format || file.name.split('.').pop()?.toUpperCase() || 'FILE');
        setSizeLabel(json.sizeLabel || 'Ready to download');
      }
      await reloadAdmin();
      await refreshData();
      showToast(`Re-uploaded file "${json.originalName}"`);
    } else {
      setStorageKey(json.storageKey);
      setFormat(json.format || file.name.split('.').pop()?.toUpperCase() || 'FILE');
      setSizeLabel(json.sizeLabel || 'Ready to download');
      showToast(`Uploaded "${json.originalName}"`);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    if (editingId) {
      const res = await adminFetch(`/api/admin/collection/downloadFiles/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          categorySlug,
          storageKey: storageKey || undefined,
          format,
          sizeLabel,
          status,
        }),
      });
      if (res.ok) {
        resetForm();
        await reloadAdmin();
        await refreshData();
        showToast('Download resource updated.');
      }
      return;
    }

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
        sizeLabel,
        downloadCount: 0,
        status,
        uploadedAt: new Date().toISOString(),
      }),
    });
    if (res.ok) {
      resetForm();
      await reloadAdmin();
      await refreshData();
      showToast('Free download published.');
    }
  }

  async function deleteFile(id: string) {
    const res = await adminFetch(`/api/admin/collection/downloadFiles/${id}`, { method: 'DELETE' });
    if (res.ok) {
      if (editingId === id) resetForm();
      await reloadAdmin();
      await refreshData();
      showToast('Download removed.');
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSave} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#0F172A]">
            {editingId ? 'Edit Free Download Resource' : 'Publish Free Download Resource'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC]"
            >
              Cancel Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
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
            className="h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as 'published' | 'draft')}
            aria-label="Download status"
            className="h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm bg-white"
          >
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief description of this free file..."
          className="w-full p-3 rounded-lg border border-[#CBD5E1] text-sm"
        />
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <label className="px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {storageKey ? `Re-upload File (${format})` : 'Upload File (Any Type)'}
              <input
                type="file"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFileUpload(f);
                  e.target.value = '';
                }}
              />
            </label>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#1A1A5E] text-white text-xs font-semibold"
            >
              {editingId ? 'Update Resource' : 'Publish Free Resource'}
            </button>
          </div>
          <p className="text-[11px] text-[#64748B]">
            Supports PDF, DOCX, XLSX, PPTX, PNG, JPG, CDR, PSD, AI, ZIP, RAR, 7Z, TXT, CSV, or any other non-executable file (max 25 MB).
          </p>
        </div>
      </form>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-base font-bold text-[#0F172A]">Public Free Library ({files.length})</h2>
        </div>
        <div className="divide-y divide-[#E2E8F0]">
          {files.map((f) => (
            <div key={f.id} className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="font-semibold text-sm text-[#0F172A]">
                  {f.title}{' '}
                  {f.status === 'draft' && (
                    <span className="text-[11px] font-medium text-amber-700 ml-1">(Draft)</span>
                  )}
                </div>
                <div className="text-xs text-[#64748B]">
                  {f.categorySlug} · {f.format} · {f.sizeLabel} · {f.downloadCount} downloads
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <label className="px-2.5 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] inline-flex items-center gap-1 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {f.storageKey ? 'Re-upload' : 'Upload File'}
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file, f.id);
                      e.target.value = '';
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => startEdit(f)}
                  aria-label={`Edit free file ${f.title}`}
                  title="Edit"
                  className="p-1.5 rounded border border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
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

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [body, setBody] = useState('');
  const [extra, setExtra] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [permissionConfirmed, setPermissionConfirmed] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setSubtitle('');
    setBody('');
    setExtra('');
    setImageUrl('');
    setPermissionConfirmed(false);
  }

  function startEdit(rec: Record<string, unknown>) {
    setEditingId(String(rec.id || ''));
    if (mode === 'employees') {
      setTitle(String(rec.name || ''));
      setSubtitle(String(rec.designation || ''));
      setExtra(String(rec.department || ''));
      setBody(String(rec.biography || ''));
      setImageUrl(String(rec.photoUrl || ''));
    } else if (mode === 'clients') {
      setTitle(String(rec.companyName || ''));
      setSubtitle(String(rec.industry || ''));
      setExtra(String(rec.location || ''));
      setBody(String(rec.description || ''));
      setImageUrl(String(rec.logoUrl || ''));
      setPermissionConfirmed(Boolean(rec.permissionConfirmed));
    } else if (mode === 'industries') {
      setTitle(String(rec.name || ''));
      const items = Array.isArray(rec.commonPrintItems) ? rec.commonPrintItems.join(', ') : '';
      setSubtitle(items);
      setBody(String(rec.description || ''));
      setExtra('');
      setImageUrl('');
    } else if (mode === 'gallery') {
      setTitle(String(rec.title || ''));
      setSubtitle(String(rec.categorySlug || ''));
      setBody(String(rec.description || ''));
      setExtra('');
      setImageUrl(String(rec.imageUrl || ''));
    } else if (mode === 'portfolio') {
      setTitle(String(rec.title || ''));
      setSubtitle(String(rec.category || ''));
      setExtra(String(rec.clientName || ''));
      setBody(String(rec.description || ''));
      const imgs = Array.isArray(rec.images) ? rec.images : [];
      setImageUrl(String(imgs[0] || ''));
    } else if (mode === 'blog') {
      setTitle(String(rec.title || ''));
      setSubtitle(String(rec.category || ''));
      const tags = Array.isArray(rec.tags) ? rec.tags.join(', ') : '';
      setExtra(tags);
      setBody(String(rec.content || ''));
      setImageUrl(String(rec.featuredImage || ''));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function uploadPublicImage(file: File) {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('purpose', 'image');
    const res = await adminFetch('/api/admin/upload', { method: 'POST', body: fd });
    const json = await res.json();
    if (res.ok) {
      setImageUrl(json.publicUrl);
      showToast(`Uploaded "${json.originalName}"`);
    } else {
      showToast(json.error || 'Upload failed');
    }
  }

  async function handleSave(e: React.FormEvent) {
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
        ...(editingId ? {} : { skills: [], responsibilities: [], sortOrder: (overview?.store.employees.length || 0) + 1, active: true }),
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
        permissionConfirmed: true,
        ...(editingId ? {} : { servicesSupplied: [], projectPhotos: [], featured: true, status: 'published' }),
      };
    } else if (mode === 'industries') {
      col = 'industries';
      payload = {
        name: title.trim(),
        slug: slugify(title),
        description: body.trim(),
        commonPrintItems: subtitle.split(',').map((s) => s.trim()).filter(Boolean),
        ...(editingId ? {} : { sortOrder: (overview?.store.industries.length || 0) + 1 }),
      };
    } else if (mode === 'gallery') {
      col = 'galleryImages';
      payload = {
        title: title.trim(),
        description: body.trim(),
        categorySlug: subtitle.trim() || 'branding-samples',
        imageUrl: imageUrl || '/assets/aistudio/Lakshmi_Printers_Visiting_Card_ae787b40.jpeg',
        ...(editingId ? {} : { featured: false, sortOrder: (overview?.store.galleryImages.length || 0) + 1, status: 'published', uploadedAt: new Date().toISOString() }),
      };
    } else if (mode === 'portfolio') {
      col = 'portfolioProjects';
      payload = {
        title: title.trim(),
        clientName: extra.trim() || undefined,
        category: subtitle.trim() || 'Commercial Printing',
        description: body.trim(),
        images: imageUrl ? [imageUrl] : [],
        ...(editingId ? {} : { servicesSupplied: [], completionDate: new Date().toISOString().slice(0, 10), featured: true, status: 'published' }),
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
        seoTitle: `${title.trim()} | Lakshmi Printers Medchal`,
        metaDescription: body.trim().slice(0, 155),
        ...(editingId ? {} : { author: 'Lakshmi Printers Editorial', status: 'published', publishedAt: new Date().toISOString() }),
      };
    }

    const res = editingId
      ? await adminFetch(`/api/admin/collection/${col}/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      : await adminFetch(`/api/admin/collection/${col}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
    if (res.ok) {
      resetForm();
      await reloadAdmin();
      await refreshData();
      showToast(editingId ? 'Record updated.' : 'Record added.');
    }
  }

  async function deleteRecord(col: string, id: string) {
    const res = await adminFetch(`/api/admin/collection/${col}/${id}`, { method: 'DELETE' });
    if (res.ok) {
      if (editingId === id) resetForm();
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
      <form onSubmit={handleSave} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#0F172A]">
            {editingId ? `Edit ${current.label}` : `Add ${current.label}`}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC]"
            >
              Cancel Edit
            </button>
          )}
        </div>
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
        {mode !== 'industries' && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <label className="px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {imageUrl
                  ? 'Re-upload Photo / Logo'
                  : mode === 'clients'
                    ? 'Upload Client Logo'
                    : mode === 'employees'
                      ? 'Upload Employee Photo'
                      : 'Upload Photo / Image'}
                <input
                  type="file"
                  accept={PHOTO_ACCEPT}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadPublicImage(f);
                    e.target.value = '';
                  }}
                />
              </label>
              {imageUrl && (
                <div className="inline-flex items-center gap-2 text-xs text-[#475569]">
                  <img
                    src={imageUrl}
                    alt="Preview"
                    className="h-10 w-10 object-contain rounded border border-[#CBD5E1] bg-white p-0.5"
                  />
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
            <ImageSizeNote kind={mode} />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          {mode === 'clients' && (
            <label className="inline-flex items-center gap-2 text-xs text-[#334155]">
              <input
                type="checkbox"
                checked={permissionConfirmed}
                onChange={(e) => setPermissionConfirmed(e.target.checked)}
              />
              Client permission confirmed to showcase name &amp; logo
            </label>
          )}
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#1A1A5E] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            {editingId ? `Update ${current.label}` : `Save ${current.label}`}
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
              const rec = item as unknown as Record<string, unknown>;
              const id = String(rec.id || '');
              const displayTitle = String(rec.name || rec.companyName || rec.title || id);
              const displaySub = String(
                rec.designation || rec.industry || rec.category || rec.categorySlug || ''
              );
              const thumb = String(
                rec.photoUrl ||
                  rec.logoUrl ||
                  rec.imageUrl ||
                  rec.featuredImage ||
                  (Array.isArray(rec.images) ? rec.images[0] : '') ||
                  ''
              );
              return (
                <div key={id} className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {thumb && (
                      <img
                        src={thumb}
                        alt={displayTitle}
                        className="w-10 h-10 object-contain rounded border border-[#E2E8F0] bg-white p-0.5 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#0F172A] truncate">{displayTitle}</div>
                      {displaySub && <div className="text-xs text-[#64748B] truncate">{displaySub}</div>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEdit(rec)}
                      aria-label={`Edit ${displayTitle}`}
                      title="Edit"
                      className="p-1.5 rounded border border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteId === id ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            deleteRecord(current.col, id);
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
                        onClick={() => setConfirmDeleteId(id)}
                        aria-label={`Delete ${displayTitle}`}
                        className="p-1.5 rounded border border-red-200 text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
