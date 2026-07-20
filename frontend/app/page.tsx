'use client';

import dynamic from 'next/dynamic';
import { useState, useEffect } from 'react';
import { REGIONS } from './lib/regions';

const Map = dynamic(() => import('./components/Map'), { ssr: false });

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

const fieldStyle = "field";
export default function Home() {
  const [search, setSearch] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [organizationType, setOrganizationType] = useState('');
  const [offeringType, setOfferingType] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [sdgId, setSdgId] = useState('');
  const [region, setRegion] = useState('');

  const [categories, setCategories] = useState<Category[]>([]);
  const [sdgs, setSdgs] = useState<Sdg[]>([]);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/categories`)
      .then(res => res.json())
      .then(data => setCategories(data));

    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/sdgs`)
      .then(res => res.json())
      .then(data => setSdgs(data));
  }, []);

  return (
    <main className="flex-1 flex flex-col">
      <div className="bg-[#f0fdf4] p-4 flex flex-wrap gap-3 shadow-sm border-b border-green-100">
        <input placeholder="Search organizations..." className={`${fieldStyle} flex-1 min-w-48`}
          value={search} onChange={e => setSearch(e.target.value)} />
        <input placeholder="Filter by country..." className={`${fieldStyle} w-48`}
          value={country} onChange={e => setCountry(e.target.value)} />
        <input placeholder="Filter by city..." className={`${fieldStyle} w-48`}
          value={city} onChange={e => setCity(e.target.value)} />
        <select className={`${fieldStyle} w-48`} value={organizationType}
          onChange={e => setOrganizationType(e.target.value)}>
          <option value="">All Types</option>
          {ORGANIZATION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className={`${fieldStyle} w-48`} value={offeringType}
          onChange={e => setOfferingType(e.target.value)}>
          <option value="">All Offerings</option>
          {OFFERING_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className={`${fieldStyle} w-48`} value={categoryId}
          onChange={e => setCategoryId(e.target.value)}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.parentCategory} → {c.name}</option>)}
        </select>
        <select className={`${fieldStyle} w-48`} value={sdgId}
          onChange={e => setSdgId(e.target.value)}>
          <option value="">All SDGs</option>
          {sdgs.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className={`${fieldStyle} w-48`} value={region}
          onChange={e => setRegion(e.target.value)}>
          <option value="">All Regions</option>
          {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
<div style={{ height: 'calc(100vh - 160px)' }}>        <Map search={search} country={country} city={city} organizationType={organizationType}
          offeringType={offeringType} categoryId={categoryId} sdgId={sdgId} region={region} />
      </div>
    </main>
  );
}