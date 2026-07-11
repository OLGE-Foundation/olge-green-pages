'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';

const Map = dynamic(() => import('./components/Map'), { ssr: false });

export default function Home() {
  const [search, setSearch] = useState('');
  const [country, setCountry] = useState('');

  return (
    <main className="min-h-screen">
      <div className="bg-white p-4 flex gap-4 shadow-sm">
        <input
          placeholder="Search organizations..."
          className="border rounded p-2 flex-1"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <input
          placeholder="Filter by country..."
          className="border rounded p-2 w-48"
          value={country}
          onChange={e => setCountry(e.target.value)}
        />
      </div>
      <Map search={search} country={country} />
    </main>
  );
}