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
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editData, setEditData] = useState<Partial<Organization>>({});

  const fetchPending = async () => {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/organizations/pending`);
    const data = await res.json();
    setOrganizations(data);
  };

  useEffect(() => { fetchPending(); }, []);

  const approve = async (id: number) => {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/organizations/${id}/approve`, { method: 'PUT' });
    fetchPending();
  };

  const reject = async (id: number) => {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/organizations/${id}/reject`, { method: 'PUT' });
    fetchPending();
  };

  const remove = async (id: number) => {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/organizations/${id}`, { method: 'DELETE' });
    fetchPending();
  };

  const saveEdit = async (id: number) => {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/organizations/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editData),
    });
    setEditingId(null);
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
              {editingId === org.id ? (
                <div className="flex flex-col gap-2">
                  <input aria-label="Name" className="border p-2 rounded" value={editData.name || ''}
                    onChange={e => setEditData({...editData, name: e.target.value})} placeholder="Name" />
                  <input aria-label="Email" className="border p-2 rounded" value={editData.email || ''}
                    onChange={e => setEditData({...editData, email: e.target.value})} placeholder="Email" />
                  <input aria-label="Country" className="border p-2 rounded" value={editData.country || ''}
                    onChange={e => setEditData({...editData, country: e.target.value})} placeholder="Country" />
                  <textarea aria-label="Description" className="border p-2 rounded" value={editData.description || ''}
                    onChange={e => setEditData({...editData, description: e.target.value})} placeholder="Description" />
                  <div className="flex gap-2">
                    <button onClick={() => saveEdit(org.id)}
                      className="bg-green-700 text-white px-4 py-1 rounded">Save</button>
                    <button onClick={() => setEditingId(null)}
                      className="bg-gray-500 text-white px-4 py-1 rounded">Cancel</button>
                  </div>
                </div>
              ) : (
                <>
                  <h2 className="font-bold text-lg">{org.name}</h2>
                  <p className="text-gray-600 text-sm">{org.email} · {org.country} {org.city}</p>
                  <p className="text-gray-700 mt-2">{org.description}</p>
                  <div className="flex gap-2 mt-4">
                    <button onClick={() => approve(org.id)}
                      className="bg-green-700 text-white px-4 py-1 rounded">Approve</button>
                    <button onClick={() => reject(org.id)}
                      className="bg-yellow-600 text-white px-4 py-1 rounded">Reject</button>
                    <button onClick={() => { setEditingId(org.id); setEditData(org); }}
                      className="bg-blue-600 text-white px-4 py-1 rounded">Edit</button>
                    <button onClick={() => remove(org.id)}
                      className="bg-red-600 text-white px-4 py-1 rounded">Delete</button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}