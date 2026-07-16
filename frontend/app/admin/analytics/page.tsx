'use client';

import { useEffect, useState } from 'react';

interface Analytics {
  total: number;
  byCountry: Record<string, number>;
  byStatus: Record<string, number>;
  byCategory: Record<string, number>;
  bySdg: Record<string, number>;
  byMonth: Record<string, number>;
}

interface SearchQuery {
  query: string;
  count: number;
}

const MONTH_NAMES = ['January','February','March','April','May','June',
'July','August','September','October','November','December'];

function formatMonthKey(key: string) {
  const [year, month] = key.split('-');
  return `${MONTH_NAMES[parseInt(month, 10) - 1]} ${year}`;
}

export default function AnalyticsPage() {
  const [data, setData] = useState<Analytics | null>(null);
  const [topQueries, setTopQueries] = useState<SearchQuery[]>([]);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/organizations`)
      .then(res => res.json())
      .then((orgs: any[]) => {
        const byCountry: Record<string, number> = {};
        const byStatus: Record<string, number> = {};
        const byCategory: Record<string, number> = {};
        const bySdg: Record<string, number> = {};
        const byMonth: Record<string, number> = {};

        orgs.forEach(org => {
          byCountry[org.country] = (byCountry[org.country] || 0) + 1;
          byStatus[org.status] = (byStatus[org.status] || 0) + 1;

          if (org.categories) {
            org.categories.forEach((cat: any) => {
              byCategory[cat.name] = (byCategory[cat.name] || 0) + 1;
            });
          }

          if (org.sdgs) {
            org.sdgs.forEach((sdg: any) => {
              bySdg[sdg.name] = (bySdg[sdg.name] || 0) + 1;
            });
          }

          if (org.createdAt) {
            const monthKey = org.createdAt.slice(0, 7);
            byMonth[monthKey] = (byMonth[monthKey] || 0) + 1;
          }
        });

        setData({ total: orgs.length, byCountry, byStatus, byCategory, bySdg, byMonth });
      });

    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/search-logs/top`)
      .then(res => res.json())
      .then(data => setTopQueries(data));
  }, []);

  if (!data) return <main className="p-8">Loading...</main>;

  return (
    <main className="min-h-screen p-8">
      <h1 className="text-2xl font-bold text-green-700 mb-6">Analytics Dashboard</h1>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="border rounded p-4 text-center">
          <p className="text-3xl font-bold text-green-700">{data.total}</p>
          <p className="text-gray-600">Total Listings</p>
        </div>
        <div className="border rounded p-4 text-center">
          <p className="text-3xl font-bold text-green-700">{Object.keys(data.byCountry).length}</p>
          <p className="text-gray-600">Countries</p>
        </div>
        <div className="border rounded p-4 text-center">
          <p className="text-3xl font-bold text-green-700">{data.byStatus['approved'] || 0}</p>
          <p className="text-gray-600">Approved</p>
        </div>
      </div>

      <h2 className="text-xl font-bold mb-4">Listings by Country</h2>
      <div className="flex flex-col gap-2 mb-8">
        {Object.entries(data.byCountry).sort((a, b) => b[1] - a[1]).map(([country, count]) => (
          <div key={country} className="flex justify-between border-b py-2">
            <span>{country}</span>
            <span className="font-bold text-green-700">{count}</span>
          </div>
        ))}
      </div>

      <h2 className="text-xl font-bold mb-4">Listings by Status</h2>
      <div className="flex flex-col gap-2 mb-8">
        {Object.entries(data.byStatus).map(([status, count]) => (
          <div key={status} className="flex justify-between border-b py-2">
            <span className="capitalize">{status}</span>
            <span className="font-bold text-green-700">{count}</span>
          </div>
        ))}
      </div>

      <h2 className="text-xl font-bold mb-4">Listings by Category</h2>
      <div className="flex flex-col gap-2 mb-8">
        {Object.keys(data.byCategory).length === 0 ? (
          <p className="text-gray-500">No categorized listings yet.</p>
        ) : (
          Object.entries(data.byCategory).sort((a, b) => b[1] - a[1]).map(([category, count]) => (
            <div key={category} className="flex justify-between border-b py-2">
              <span>{category}</span>
              <span className="font-bold text-green-700">{count}</span>
            </div>
          ))
        )}
      </div>

      <h2 className="text-xl font-bold mb-4">Listings by SDG</h2>
      <div className="flex flex-col gap-2 mb-8">
        {Object.keys(data.bySdg).length === 0 ? (
          <p className="text-gray-500">No SDG-tagged listings yet.</p>
        ) : (
          Object.entries(data.bySdg).sort((a, b) => b[1] - a[1]).map(([sdg, count]) => (
            <div key={sdg} className="flex justify-between border-b py-2">
              <span>{sdg}</span>
              <span className="font-bold text-green-700">{count}</span>
            </div>
          ))
        )}
      </div>

      <h2 className="text-xl font-bold mb-4">Monthly Growth</h2>
      <div className="flex flex-col gap-2 mb-8">
        {Object.entries(data.byMonth).sort((a, b) => a[0].localeCompare(b[0])).map(([month, count]) => (
          <div key={month} className="flex justify-between border-b py-2">
            <span>{formatMonthKey(month)}</span>
            <span className="font-bold text-green-700">+{count}</span>
          </div>
        ))}
      </div>

      <h2 className="text-xl font-bold mb-4">Top Search Queries</h2>
      <div className="flex flex-col gap-2">
        {topQueries.length === 0 ? (
          <p className="text-gray-500">No search queries logged yet.</p>
        ) : (
          topQueries.map(item => (
            <div key={item.query} className="flex justify-between border-b py-2">
              <span>{item.query}</span>
              <span className="font-bold text-green-700">{item.count}</span>
            </div>
          ))
        )}
      </div>
    </main>
  );
}