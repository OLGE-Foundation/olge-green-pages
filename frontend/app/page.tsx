'use client';

import dynamic from 'next/dynamic';

const Map = dynamic(() => import('./components/Map'), { ssr: false });

export default function Home() {
  return (
    <main className="min-h-screen">
      <div className="bg-green-700 text-white p-4">
        <h1 className="text-2xl font-bold">OLGE Green Pages</h1>
        <p className="text-sm">Global Sustainability Business Directory</p>
      </div>
      <Map />
    </main>
  );
}