import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Upload, CheckCircle2, Trash2, Phone, Mail, MapPin, Clock, Search, Calendar } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { auth } from '../lib/firebase';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { DeliveryAddressAutocomplete } from '../components/maps/DeliveryAddressAutocomplete';
import { LakshmiStudioMap } from '../components/maps/LakshmiStudioMap';
import { formatINR } from '../lib/gst';

export function RequestQuotePage() {
  const { data, user, showToast } = useApp();
  const [params] = useSearchParams();
  const preselected = params.get('product') || params.get('service') || '';

  const [form, setForm] = useState({
    customerName: user?.displayName || '',
    companyName: '',
    email: user?.email || '',
    mobile: '',
    productName: preselected || 'Visiting Cards',
    quantity: 500,
    dimensions: '',
    material: '',
    printingType: 'Multi-Colour Offset / Digital',
    colorRequirements: 'Full Colour (CMYK)',
    finishingRequirements: '',
    designRequirements: 'I have print-ready artwork',
    deliveryAddress: '',
    city: 'Medchal',
    pinCode: '501401',
    mapLocation: '',
    preferredDeliveryDate: '',
    instructions: '',
  });
  const [artworkFiles, setArtworkFiles] = useState<
    Array<{ id: string; originalName: string; sizeBytes: number; mimeType: string }>
  >([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<{ referenceNumber: string; productName: string } | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setError('');
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append('file', file);
        const res = await fetch('/api/files/upload-artwork', { method: 'POST', body: fd });
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || `Could not upload ${file.name}`);
        } else {
          setArtworkFiles((prev) => [...prev, json.file]);
        }
      }
    } catch {
      setError('Upload failed due to a network error.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const idToken = await auth.currentUser?.getIdToken().catch(() => undefined);
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (idToken) headers.Authorization = `Bearer ${idToken}`;
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...form,
          customerId: user?.uid,
          artworkFiles,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Please check all required fields.');
      } else {
        setConfirmation({
          referenceNumber: json.enquiry.referenceNumber,
          productName: json.enquiry.productName,
        });
        showToast(`Quote request ${json.enquiry.referenceNumber} submitted!`);
      }
    } catch {
      setError('Unable to submit quote request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const productOptions = [
    ...data.services.map((s) => s.name),
    ...data.physicalProducts.map((p) => p.name),
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title="Request a Printing Quote | Lakshmi Printers Medchal"
        description="Submit your custom commercial, offset, digital, or industrial printing specifications and upload artwork for a fast GST quotation from Lakshmi Printers."
      />
      <Breadcrumbs items={[{ label: 'Request a Quote' }]} />

      <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 font-display">
        Request a Custom Printing Quote
      </h1>
      <p className="mt-3 text-slate-600">
        Tell us your product, quantity, paper stock, and finishing preferences. Upload your artwork (PDF, CDR, PSD, AI, JPG, PNG up to 25 MB) and our Medchal studio will prepare a formal quotation.
      </p>

      {confirmation ? (
        <div className="mt-8 border border-emerald-200 bg-emerald-50 rounded-lg p-8">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-xl font-bold text-emerald-950 font-display">
                Printing Enquiry Received
              </h2>
              <p className="mt-2 text-sm text-emerald-900">
                Your quote request for <strong>{confirmation.productName}</strong> has been logged with reference number:
              </p>
              <div className="mt-3 inline-block px-4 py-2 bg-white border border-emerald-300 rounded font-mono font-bold text-lg text-[#1A1A5E]">
                {confirmation.referenceNumber}
              </div>
              <p className="mt-3 text-xs text-emerald-800">
                Save this reference number to track quotation progress or call us at +91 {data.settings.phone}.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link to="/track-order" className="px-4 py-2 text-xs font-semibold text-white bg-[#0B4A99] rounded-md">
                  Track This Enquiry
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmation(null);
                    setArtworkFiles([]);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-md"
                >
                  Submit Another Request
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-8 border border-slate-200 rounded-lg p-6 sm:p-8 bg-white">
          {/* Contact Info */}
          <div>
            <h2 className="text-base font-bold text-[#1A1A5E] font-display pb-2 border-b border-slate-100">
              1. Contact &amp; Company Details
            </h2>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="q-name" className="block text-xs font-semibold text-slate-700">Full Name *</label>
                <input id="q-name" required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
              </div>
              <div>
                <label htmlFor="q-company" className="block text-xs font-semibold text-slate-700">Company / Institution</label>
                <input id="q-company" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
              </div>
              <div>
                <label htmlFor="q-email" className="block text-xs font-semibold text-slate-700">Email Address *</label>
                <input id="q-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
              </div>
              <div>
                <label htmlFor="q-mobile" className="block text-xs font-semibold text-slate-700">Mobile / WhatsApp Number *</label>
                <input id="q-mobile" required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} placeholder="10-digit mobile number" className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
              </div>
            </div>
          </div>

          {/* Print Specs */}
          <div>
            <h2 className="text-base font-bold text-[#1A1A5E] font-display pb-2 border-b border-slate-100">
              2. Print Specifications
            </h2>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label htmlFor="q-product" className="block text-xs font-semibold text-slate-700">Service / Product *</label>
                <select id="q-product" value={form.productName} onChange={(e) => setForm({ ...form, productName: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white">
                  {Array.from(new Set([form.productName, ...productOptions])).filter(Boolean).map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="q-qty" className="block text-xs font-semibold text-slate-700">Quantity *</label>
                <input id="q-qty" type="number" min={1} required value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono tabular-nums" />
              </div>
              <div>
                <label htmlFor="q-dim" className="block text-xs font-semibold text-slate-700">Dimensions / Size</label>
                <input id="q-dim" value={form.dimensions} onChange={(e) => setForm({ ...form, dimensions: e.target.value })} placeholder="e.g. A4, 90x54mm, 6x3 ft" className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
              </div>
              <div>
                <label htmlFor="q-mat" className="block text-xs font-semibold text-slate-700">Paper / Material</label>
                <input id="q-mat" value={form.material} onChange={(e) => setForm({ ...form, material: e.target.value })} placeholder="e.g. 350 GSM Art Card, Vinyl" className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
              </div>
              <div>
                <label htmlFor="q-type" className="block text-xs font-semibold text-slate-700">Printing Type</label>
                <select id="q-type" value={form.printingType} onChange={(e) => setForm({ ...form, printingType: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white">
                  <option>Multi-Colour Offset / Digital</option>
                  <option>Offset Printing (Bulk)</option>
                  <option>Digital Printing (Short Run)</option>
                  <option>Large-Format Flex / Vinyl</option>
                  <option>Sublimation / Merchandise</option>
                  <option>Black &amp; White</option>
                </select>
              </div>
              <div>
                <label htmlFor="q-color" className="block text-xs font-semibold text-slate-700">Colour Requirements</label>
                <input id="q-color" value={form.colorRequirements} onChange={(e) => setForm({ ...form, colorRequirements: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
              </div>
              <div>
                <label htmlFor="q-finish" className="block text-xs font-semibold text-slate-700">Finishing Requirements</label>
                <input id="q-finish" value={form.finishingRequirements} onChange={(e) => setForm({ ...form, finishingRequirements: e.target.value })} placeholder="Matte lamination, folding, numbering..." className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
              </div>
              <div>
                <label htmlFor="q-design" className="block text-xs font-semibold text-slate-700">Design Requirement</label>
                <select id="q-design" value={form.designRequirements} onChange={(e) => setForm({ ...form, designRequirements: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white">
                  <option>I have print-ready artwork</option>
                  <option>I need Lakshmi Printers graphic design</option>
                  <option>Minor edits to existing file</option>
                </select>
              </div>
              <div>
                <label htmlFor="q-date" className="block text-xs font-semibold text-slate-700">Preferred Delivery Date</label>
                <input id="q-date" type="date" value={form.preferredDeliveryDate} onChange={(e) => setForm({ ...form, preferredDeliveryDate: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
              </div>
            </div>
          </div>

          {/* Artwork File Uploads */}
          <div>
            <h2 className="text-base font-bold text-[#1A1A5E] font-display pb-2 border-b border-slate-100">
              3. Artwork Uploads (PDF, CDR, PSD, AI, JPG, PNG — max 25 MB)
            </h2>
            <div className="mt-4">
              <label className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0B4A99] border border-[#0B4A99] rounded-md cursor-pointer hover:bg-[#0B4A99]/5">
                <Upload className="w-4 h-4" />
                <span>{uploading ? 'Uploading artwork...' : 'Upload Artwork Files'}</span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.cdr,.psd,.ai,.jpg,.jpeg,.png"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
              {artworkFiles.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {artworkFiles.map((f) => (
                    <li key={f.id} className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded px-3 py-2">
                      <span className="font-medium text-slate-800">{f.originalName} ({Math.round(f.sizeBytes / 1024)} KB)</span>
                      <button
                        type="button"
                        onClick={() => setArtworkFiles((prev) => prev.filter((x) => x.id !== f.id))}
                        aria-label={`Remove ${f.originalName}`}
                        className="text-slate-500 hover:text-[#D6231F]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Delivery & Notes */}
          <div>
            <h2 className="text-base font-bold text-[#1A1A5E] font-display pb-2 border-b border-slate-100">
              4. Delivery Address &amp; Additional Instructions
            </h2>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-3">
                <label htmlFor="q-addr" className="block text-xs font-semibold text-slate-700">Delivery Address</label>
                <DeliveryAddressAutocomplete
                  id="q-addr"
                  value={form.deliveryAddress}
                  onChange={(val) => setForm((prev) => ({ ...prev, deliveryAddress: val }))}
                  onAddressSelect={(addr) =>
                    setForm((prev) => ({
                      ...prev,
                      deliveryAddress: addr.streetAddress || addr.formattedAddress,
                      city: addr.city || prev.city,
                      pinCode: addr.pinCode || prev.pinCode,
                      mapLocation: addr.googleMapsURI || prev.mapLocation,
                    }))
                  }
                  placeholder="Start typing delivery street, landmark, or area in Telangana / India..."
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="q-city" className="block text-xs font-semibold text-slate-700">City</label>
                <input id="q-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
              </div>
              <div>
                <label htmlFor="q-pin" className="block text-xs font-semibold text-slate-700">PIN Code</label>
                <input id="q-pin" value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono" />
              </div>
              <div>
                <label htmlFor="q-map" className="block text-xs font-semibold text-slate-700">Google Maps Link / Landmark</label>
                <input id="q-map" value={form.mapLocation} onChange={(e) => setForm({ ...form, mapLocation: e.target.value })} placeholder="Optional location link" className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="q-notes" className="block text-xs font-semibold text-slate-700">Additional Instructions</label>
                <textarea id="q-notes" rows={3} value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
              </div>
            </div>
          </div>

          {error && <div className="p-3 bg-red-50 border border-red-200 rounded text-sm text-[#D6231F]">{error}</div>}

          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3.5 text-sm font-semibold text-white bg-[#D6231F] rounded-md hover:bg-[#B11B18] disabled:opacity-60"
          >
            {submitting ? 'Submitting Quote Request...' : 'Submit Printing Quote Request'}
          </button>
        </form>
      )}
    </div>
  );
}

const APPOINTMENT_TYPES = [
  'Bulk / Corporate Printing Consultation',
  'Industrial & Factory Signage Review',
  'Wedding & Invitation Card Selection',
  'Artwork & Pre-Press Proof Inspection',
  'School / College ID Card & Stationery Planning',
];

const TIME_SLOTS = [
  '09:30 AM – 10:30 AM',
  '11:00 AM – 12:00 PM',
  '12:30 PM – 01:30 PM',
  '03:00 PM – 04:00 PM',
  '05:00 PM – 06:00 PM',
  '07:00 PM – 08:00 PM',
];

export function AppointmentsPage() {
  const { user, showToast } = useApp();
  const tomorrow = new Date(Date.now() + 86400_000).toISOString().slice(0, 10);
  const [date, setDate] = useState(tomorrow);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [appointmentType, setAppointmentType] = useState(APPOINTMENT_TYPES[0]);
  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [mobile, setMobile] = useState('');
  const [requirements, setRequirements] = useState('');
  const [error, setError] = useState('');
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/appointments/availability?date=${encodeURIComponent(date)}`)
      .then((r) => r.json())
      .then((j) => setBookedSlots(j.bookedSlots || []))
      .catch(() => {});
  }, [date]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const idToken = await auth.currentUser?.getIdToken().catch(() => undefined);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (idToken) headers.Authorization = `Bearer ${idToken}`;
    const res = await fetch('/api/appointments', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        customerId: user?.uid,
        customerName,
        email,
        mobile,
        appointmentType,
        date,
        timeSlot,
        requirements,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Unable to book appointment.');
    } else {
      setConfirmedRef(json.appointment.bookingRef);
      showToast(`Appointment ${json.appointment.bookingRef} requested!`);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title="Book a Print Consultation Appointment | Lakshmi Printers Medchal"
        description="Book a dedicated consultation slot at Lakshmi Printers, Medchal Checkpost for bulk orders, paper samples, and artwork proof reviews."
      />
      <Breadcrumbs items={[{ label: 'Appointments' }]} />
      <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 font-display">
        Book a Printing Consultation
      </h1>
      <p className="mt-3 text-slate-600">
        Visit our Medchal studio (open 8:30 AM to 10:00 PM, 7 days a week) for paper swatch selection, bulk print quotations, or pre-press artwork review.
      </p>

      {confirmedRef ? (
        <div className="mt-8 border border-emerald-200 bg-emerald-50 rounded-lg p-8">
          <div className="flex items-start gap-3">
            <Calendar className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-xl font-bold text-emerald-950 font-display">Appointment Request Submitted</h2>
              <p className="mt-2 text-sm text-emerald-900">
                Reference: <strong className="font-mono">{confirmedRef}</strong> · {date} ({timeSlot})
              </p>
              <p className="mt-2 text-xs text-emerald-800">
                Our team will review and confirm your slot shortly.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 border border-slate-200 rounded-lg p-6 sm:p-8 bg-white space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="apt-type" className="block text-xs font-semibold text-slate-700">Appointment Type *</label>
              <select id="apt-type" value={appointmentType} onChange={(e) => setAppointmentType(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white">
                {APPOINTMENT_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="apt-date" className="block text-xs font-semibold text-slate-700">Preferred Date *</label>
              <input id="apt-date" type="date" min={new Date().toISOString().slice(0, 10)} required value={date} onChange={(e) => setDate(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">Available Time Slots *</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {TIME_SLOTS.map((slot) => {
                const taken = bookedSlots.includes(slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={taken}
                    onClick={() => setTimeSlot(slot)}
                    className={`px-3 py-2.5 text-xs font-semibold rounded-md border transition-colors ${
                      taken
                        ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through'
                        : timeSlot === slot
                          ? 'bg-[#0B4A99] text-white border-[#0B4A99]'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-[#0B4A99]'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="apt-name" className="block text-xs font-semibold text-slate-700">Your Name *</label>
              <input id="apt-name" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
            </div>
            <div>
              <label htmlFor="apt-email" className="block text-xs font-semibold text-slate-700">Email *</label>
              <input id="apt-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
            </div>
            <div>
              <label htmlFor="apt-mobile" className="block text-xs font-semibold text-slate-700">Mobile Number *</label>
              <input id="apt-mobile" required value={mobile} onChange={(e) => setMobile(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
            </div>
          </div>

          <div>
            <label htmlFor="apt-req" className="block text-xs font-semibold text-slate-700">Printing Requirements</label>
            <textarea id="apt-req" rows={3} value={requirements} onChange={(e) => setRequirements(e.target.value)} placeholder="Describe what you plan to print or review during the meeting..." className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
          </div>

          {error && <div className="p-3 bg-red-50 border border-red-200 rounded text-sm text-[#D6231F]">{error}</div>}
          <button type="submit" className="px-6 py-3 text-sm font-semibold text-white bg-[#D6231F] rounded-md hover:bg-[#B11B18]">
            Confirm Appointment Request
          </button>
        </form>
      )}
    </div>
  );
}

export function ContactPage() {
  const { data, showToast } = useApp();
  const { settings } = data;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const idToken = await auth.currentUser?.getIdToken().catch(() => undefined);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (idToken) headers.Authorization = `Bearer ${idToken}`;
    const res = await fetch('/api/enquiries', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        customerName: name,
        email,
        mobile,
        productName: 'General Contact Enquiry',
        quantity: 1,
        instructions: message,
      }),
    });
    if (res.ok) {
      setSent(true);
      setName('');
      setEmail('');
      setMobile('');
      setMessage('');
      showToast('Message received by Lakshmi Printers!');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title="Contact Lakshmi Printers | Medchal Checkpost, Telangana"
        description="Contact Lakshmi Printers at Medchal Checkpost, Kistapur Road, Near NH-44. Call 8985827977 or email lakshmiprinters7977@gmail.com."
      />
      <Breadcrumbs items={[{ label: 'Contact Us' }]} />
      <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 font-display">Contact Lakshmi Printers</h1>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <div className="border border-slate-200 rounded-lg p-6 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 mt-0.5 text-[#D6231F] shrink-0" />
              <div>
                <div className="font-semibold text-slate-900">Business Address</div>
                <p className="text-slate-600 mt-0.5">{settings.address}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 mt-0.5 text-[#0B4A99] shrink-0" />
              <div>
                <div className="font-semibold text-slate-900">Phone &amp; WhatsApp</div>
                <a href={`tel:${settings.phone}`} className="font-mono text-slate-700 hover:text-[#D6231F]">+91 {settings.phone}</a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 mt-0.5 text-[#0B4A99] shrink-0" />
              <div>
                <div className="font-semibold text-slate-900">Official Email</div>
                <a href={`mailto:${settings.email}`} className="text-slate-700 hover:text-[#0B4A99]">{settings.email}</a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 mt-0.5 text-[#0B4A99] shrink-0" />
              <div>
                <div className="font-semibold text-slate-900">Working Hours</div>
                <div className="text-slate-600">{settings.workingHours}</div>
              </div>
            </div>
            <div className="pt-3 border-t border-slate-100 text-xs font-mono text-slate-600">
              GSTIN: {settings.gstin} · Proprietor: {settings.proprietor}
            </div>
          </div>

          <LakshmiStudioMap settings={settings} heightClass="h-[280px] sm:h-[320px]" />
        </div>

        <div className="lg:col-span-7 border border-slate-200 rounded-lg p-6 sm:p-8 bg-white">
          <h2 className="text-xl font-bold text-slate-950 font-display">Send Us a Message</h2>
          {sent ? (
            <div className="mt-6 p-4 bg-emerald-50 border border-emerald-200 rounded text-sm text-emerald-900">
              Thank you for contacting Lakshmi Printers. Our desk will reply shortly.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="c-name" className="block text-xs font-semibold text-slate-700">Name *</label>
                <input id="c-name" required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c-email" className="block text-xs font-semibold text-slate-700">Email *</label>
                  <input id="c-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
                </div>
                <div>
                  <label htmlFor="c-mobile" className="block text-xs font-semibold text-slate-700">Mobile Number *</label>
                  <input id="c-mobile" required value={mobile} onChange={(e) => setMobile(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
                </div>
              </div>
              <div>
                <label htmlFor="c-msg" className="block text-xs font-semibold text-slate-700">Message *</label>
                <textarea id="c-msg" required rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
              </div>
              <button type="submit" className="px-6 py-3 text-sm font-semibold text-white bg-[#D6231F] rounded-md hover:bg-[#B11B18]">
                Send Message
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function TrackOrderPage() {
  const [reference, setReference] = useState('');
  const [contact, setContact] = useState('');
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);
    const res = await fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference, contact }),
    });
    const json = await res.json();
    if (!res.ok) setError(json.error || 'Record not found.');
    else setResult(json);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title="Track Order or Quotation | Lakshmi Printers"
        description="Check real-time production status for your Lakshmi Printers order or printing quote request."
      />
      <Breadcrumbs items={[{ label: 'Track Order' }]} />
      <h1 className="text-3xl font-extrabold text-slate-950 font-display">Track Order or Quotation</h1>
      <p className="mt-2 text-slate-600">
        Enter your Order Number (e.g. LP-ORD-...) or Quote Reference (LPQ-...) along with the email or mobile used during submission.
      </p>

      <form onSubmit={handleTrack} className="mt-6 border border-slate-200 rounded-lg p-6 bg-white space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="t-ref" className="block text-xs font-semibold text-slate-700">Order / Quote Reference *</label>
            <input id="t-ref" required value={reference} onChange={(e) => setReference(e.target.value)} placeholder="LP-ORD-... or LPQ-..." className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono" />
          </div>
          <div>
            <label htmlFor="t-contact" className="block text-xs font-semibold text-slate-700">Registered Email or Mobile *</label>
            <input id="t-contact" required value={contact} onChange={(e) => setContact(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
          </div>
        </div>
        {error && <p className="text-sm text-[#D6231F]">{error}</p>}
        <button type="submit" className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B4A99] rounded-md hover:bg-[#1A1A5E]">
          <Search className="w-4 h-4" />
          <span>Check Status</span>
        </button>
      </form>

      {result && (
        <div className="mt-6 border border-slate-200 rounded-lg p-6 bg-[#F8F9FB]">
          <div className="text-xs font-mono text-slate-500 uppercase">{String(result.type)} Status</div>
          <div className="mt-1 text-xl font-bold text-[#1A1A5E] font-mono">{String(result.reference)}</div>
          <div className="mt-3 text-sm text-slate-700 space-y-1">
            <div>Current Status: <strong className="text-[#D6231F] uppercase">{String(result.status)}</strong></div>
            {Boolean(result.productName) && <div>Product: <strong>{String(result.productName)}</strong> (Qty: {String(result.quantity)})</div>}
            {typeof result.totalPaise === 'number' && <div>Total: <strong className="font-mono">{formatINR(result.totalPaise)}</strong></div>}
            {Boolean(result.invoiceNumber) && <div>Tax Invoice: <strong className="font-mono">{String(result.invoiceNumber)}</strong></div>}
            {Boolean(result.trackingNotes) && <div>Update Note: {String(result.trackingNotes)}</div>}
          </div>
        </div>
      )}
    </div>
  );
}
