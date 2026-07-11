'use client';

import { useEffect, useState } from 'react';

interface Organization {
  id: number;
  name: string;
  email: string;
  country: string;
  city: string;
  description: string;
  status: string;
}

export default function AdminPage() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);

  const fetchPending = async () => {
    const res = await fetch('http://localhost:8080/api/organizations/pending');
    const data = await res.json();
    setOrganizations(data);
  };

  useEffect(() => { fetchPending(); }, []);

  const approve = async (id: number) => {
    await fetch(`http://localhost:8080/api/organizations/${id}/approve`, { method: 'PUT' });
    fetchPending();
  };

  const reject = async (id: number) => {
    await fetch(`http://localhost:8080/api/organizations/${id}/reject`, { method: 'PUT' });
    fetchPending();
  };

  const remove = async (id: number) => {
    await fetch(`http://localhost:8080/api/organizations/${id}`, { method: 'DELETE' });
    fetchPending();
  };

  return (
    <main className="min-h-screen p-8">
      <h1 className="text-2xl font-bold text-green-700 mb-6">Admin Dashboard</h1>
      {organizations.length === 0 ? (
        <p className="text-gray-500">No pending submissions.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {organizations.map(org => (
            <div key={org.id} className="border rounded p-4">
              <h2 className="font-bold text-lg">{org.name}</h2>
              <p className="text-gray-600 text-sm">{org.email} · {org.country} {org.city}</p>
              <p className="text-gray-700 mt-2">{org.description}</p>
              <div className="flex gap-2 mt-4">
                <button onClick={() => approve(org.id)}
                  className="bg-green-700 text-white px-4 py-1 rounded hover:bg-green-800">
                  Approve
                </button>
                <button onClick={() => reject(org.id)}
                  className="bg-yellow-600 text-white px-4 py-1 rounded hover:bg-yellow-700">
                  Reject
                </button>
                <button onClick={() => remove(org.id)}
                  className="bg-red-600 text-white px-4 py-1 rounded hover:bg-red-700">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}