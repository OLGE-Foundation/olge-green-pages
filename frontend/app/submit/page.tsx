'use client';

import { useState, useEffect } from 'react';

const ORGANIZATION_TYPES = [
  'Startup', 'SME', 'Corporation', 'NGO', 'Social Enterprise',
  'Consultant', 'Research Institution', 'Government Agency',
  'Industry Association', 'Educational Institution'
];

const OFFERING_TYPES = [
  'Product', 'Service', 'Technology', 'Software', 'Consultancy',
  'Training', 'Certification', 'Funding', 'Research', 'Platform', 'Marketplace'
];

interface Category {
  id: number;
  name: string;
  parentCategory: string;
}
interface Sdg {
  id: number;
  name: string;
}

export default function SubmitPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [sdgs, setSdgs] = useState<Sdg[]>([]);
  const [selectedSdgs, setSelectedSdgs] = useState<number[]>([]);
  const [additionalCategoryIds, setAdditionalCategoryIds] = useState<number[]>([]);
  const [formData, setFormData] = useState({
    name: '', email: '', country: '', city: '',
    description: '', website: '', organizationType: '', offeringType: '', categoryId: '',
    linkedin: '', contactPerson: '', logoUrl: '', socialMedia: ''
  });
  const [submitted, setSubmitted] = useState(false);
  const [honeypot, setHoneypot] = useState(''); // ловушка для ботов — человек это поле не видит

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/categories`)
      .then(res => res.json())
      .then(data => setCategories(data));

    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/sdgs`)
      .then(res => res.json())
      .then(data => setSdgs(data));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const location = `${formData.city}, ${formData.country}`;
    const geoRes = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(location)}&format=json&limit=1`
    );
    const geoData = await geoRes.json();
    let latitude = null;
    let longitude = null;
    if (geoData.length > 0) {
      latitude = parseFloat(geoData[0].lat);
      longitude = parseFloat(geoData[0].lon);
    }
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/organizations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...formData,
        categoryId: formData.categoryId ? Number(formData.categoryId) : null,
        additionalCategoryIds: additionalCategoryIds,
        sdgIds: selectedSdgs,
        latitude,
        longitude,
        website_confirm: honeypot,
      }),
    });
    if (res.ok) setSubmitted(true);
  };

  const toggleSdg = (id: number) => {
    setSelectedSdgs(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  const toggleAdditionalCategory = (id: number) => {
    setAdditionalCategoryIds(prev =>
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    );
  };

  if (submitted) return (
    <main className="min-h-screen p-8">
      <div className="max-w-lg mx-auto text-center">
        <h1 className="text-2xl font-bold text-green-700 mb-4">Thank you!</h1>
        <p className="text-gray-600">Your listing has been submitted for review.</p>
      </div>
    </main>
  );

  return (
    <main className="min-h-screen p-8">
      <div className="max-w-lg mx-auto">
        <h1 className="text-2xl font-bold text-green-700 mb-6">Submit Your Organization</h1>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">

          {/* Honeypot — ловушка для ботов, человек её не видит и не должен трогать */}
          <input
            type="text"
            name="website_confirm"
            value={honeypot}
            onChange={e => setHoneypot(e.target.value)}
            style={{ position: 'absolute', left: '-9999px' }}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
          />

          <input required aria-label="Organization Name" placeholder="Organization Name" className="border p-2 rounded"
            value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          <input required type="email" aria-label="Email" placeholder="Email" className="border p-2 rounded"
            value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
          <input required aria-label="Country" placeholder="Country" className="border p-2 rounded"
            value={formData.country} onChange={e => setFormData({...formData, country: e.target.value})} />
          <input aria-label="City" placeholder="City" className="border p-2 rounded"
            value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} />
          <input aria-label="Website" placeholder="Website" className="border p-2 rounded"
            value={formData.website} onChange={e => setFormData({...formData, website: e.target.value})} />
          <textarea required aria-label="Description" placeholder="Description" className="border p-2 rounded h-32"
            value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />

          <select aria-label="Organization Type" className="border p-2 rounded" value={formData.organizationType}
            onChange={e => setFormData({...formData, organizationType: e.target.value})}>
            <option value="">Select Organization Type</option>
            {ORGANIZATION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>

          <select aria-label="Offering Type" className="border p-2 rounded" value={formData.offeringType}
            onChange={e => setFormData({...formData, offeringType: e.target.value})}>
            <option value="">Select Offering Type</option>
            {OFFERING_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>

          <select aria-label="Category" className="border p-2 rounded" value={formData.categoryId}
            onChange={e => setFormData({...formData, categoryId: e.target.value})}>
            <option value="">Select Category</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.parentCategory} → {c.name}</option>
            ))}
          </select>

          <div className="border rounded p-3">
            <p className="text-sm text-gray-600 mb-2">Additional Categories (optional — select any more that apply):</p>
            <div className="flex flex-col gap-1 max-h-48 overflow-y-auto">
              {categories
                .filter(c => String(c.id) !== formData.categoryId)
                .map(cat => (
                  <label key={cat.id} className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={additionalCategoryIds.includes(cat.id)}
                      onChange={() => toggleAdditionalCategory(cat.id)}
                    />
                    {cat.parentCategory} → {cat.name}
                  </label>
                ))}
            </div>
          </div>

          <input aria-label="LinkedIn URL" placeholder="LinkedIn URL (optional)" className="border p-2 rounded"
            value={formData.linkedin} onChange={e => setFormData({...formData, linkedin: e.target.value})} />

          <input aria-label="Contact Person" placeholder="Contact Person (optional)" className="border p-2 rounded"
            value={formData.contactPerson} onChange={e => setFormData({...formData, contactPerson: e.target.value})} />

          <input aria-label="Logo URL" placeholder="Logo URL (optional)" className="border p-2 rounded"
            value={formData.logoUrl} onChange={e => setFormData({...formData, logoUrl: e.target.value})} />

          <input aria-label="Social Media Links" placeholder="Social Media Links (optional)" className="border p-2 rounded"
            value={formData.socialMedia} onChange={e => setFormData({...formData, socialMedia: e.target.value})} />

          <div className="border rounded p-3">
            <p className="text-sm text-gray-600 mb-2">SDGs (optional — select all that apply):</p>
            <div className="flex flex-col gap-1">
              {sdgs.map(sdg => (
                <label key={sdg.id} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedSdgs.includes(sdg.id)}
                    onChange={() => toggleSdg(sdg.id)}
                  />
                  {sdg.id}. {sdg.name}
                </label>
              ))}
            </div>
          </div>

          <button type="submit" className="bg-green-700 text-white p-2 rounded hover:bg-green-800">
            Submit Listing
          </button>
        </form>
      </div>
    </main>
  );
}