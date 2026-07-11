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

export default function SubmitPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [formData, setFormData] = useState({
    name: '', email: '', country: '', city: '',
    description: '', website: '', organizationType: '', offeringType: '', categoryId: ''
  });
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    fetch('http://localhost:8080/api/categories')
      .then(res => res.json())
      .then(data => setCategories(data));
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
    const res = await fetch('http://localhost:8080/api/organizations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...formData, latitude, longitude }),
    });
    if (res.ok) setSubmitted(true);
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
          <input required placeholder="Organization Name" className="border p-2 rounded"
            value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          <input required type="email" placeholder="Email" className="border p-2 rounded"
            value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
          <input required placeholder="Country" className="border p-2 rounded"
            value={formData.country} onChange={e => setFormData({...formData, country: e.target.value})} />
          <input placeholder="City" className="border p-2 rounded"
            value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} />
          <input placeholder="Website" className="border p-2 rounded"
            value={formData.website} onChange={e => setFormData({...formData, website: e.target.value})} />
          <textarea required placeholder="Description" className="border p-2 rounded h-32"
            value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />

          <select className="border p-2 rounded" value={formData.organizationType}
            onChange={e => setFormData({...formData, organizationType: e.target.value})}>
            <option value="">Select Organization Type</option>
            {ORGANIZATION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>

          <select className="border p-2 rounded" value={formData.offeringType}
            onChange={e => setFormData({...formData, offeringType: e.target.value})}>
            <option value="">Select Offering Type</option>
            {OFFERING_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>

          <select className="border p-2 rounded" value={formData.categoryId}
            onChange={e => setFormData({...formData, categoryId: e.target.value})}>
            <option value="">Select Category</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.parentCategory} → {c.name}</option>
            ))}
          </select>

          <button type="submit" className="bg-green-700 text-white p-2 rounded hover:bg-green-800">
            Submit Listing
          </button>
        </form>
      </div>
    </main>
  );
}