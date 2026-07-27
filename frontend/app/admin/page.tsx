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
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/organizations/pending`);
      const data = await res.json();
      setOrganizations(data);
    } catch (error) {
      console.error('Failed to fetch pending requests:', error);
    }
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
    if (!confirm('Are you sure you want to delete this listing?')) return;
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

  const inputClass = "w-full bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#4ecb71] font-normal";

  return (
    <main className="min-h-screen bg-gray-50/50 py-10 px-4 sm:px-8">
      <div className="max-w-4xl mx-auto">
        
        {/* Шапка админки */}
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-gray-200">
          <div>
            <h1 className="text-3xl font-bold text-[#144d29] tracking-tight font-serif">
              Admin Dashboard
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Review and manage pending organization submissions
            </p>
          </div>
          <span className="bg-[#4ecb71]/15 text-[#144d29] font-semibold text-xs px-3.5 py-1.5 rounded-full border border-[#4ecb71]/30">
            Pending: {organizations.length}
          </span>
        </div>

        {/* Пустое состояние или список заявок */}
        {organizations.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center shadow-sm">
            <div className="w-12 h-12 rounded-full bg-green-50 text-[#4ecb71] flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">All caught up!</h3>
            <p className="text-sm text-gray-500">There are no pending submissions to review right now.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {organizations.map(org => (
              <div key={org.id} className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm transition-all">
                {editingId === org.id ? (
                  /* Режим редактирования */
                  <div className="flex flex-col gap-3">
                    <h3 className="text-sm font-semibold text-gray-700 mb-1">Editing Submission #{org.id}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Name</label>
                        <input aria-label="Name" className={inputClass} value={editData.name || ''}
                          onChange={e => setEditData({...editData, name: e.target.value})} placeholder="Name" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Email</label>
                        <input aria-label="Email" className={inputClass} value={editData.email || ''}
                          onChange={e => setEditData({...editData, email: e.target.value})} placeholder="Email" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Country</label>
                        <input aria-label="Country" className={inputClass} value={editData.country || ''}
                          onChange={e => setEditData({...editData, country: e.target.value})} placeholder="Country" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">City</label>
                        <input aria-label="City" className={inputClass} value={editData.city || ''}
                          onChange={e => setEditData({...editData, city: e.target.value})} placeholder="City" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
                      <textarea aria-label="Description" rows={3} className={inputClass} value={editData.description || ''}
                        onChange={e => setEditData({...editData, description: e.target.value})} placeholder="Description" />
                    </div>
                    <div className="flex gap-2 justify-end mt-2">
                      <button 
                        onClick={() => setEditingId(null)} 
                        className="px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button 
                        onClick={() => saveEdit(org.id)} 
                        className="px-4 py-2 text-sm font-medium text-white bg-[#4ecb71] hover:bg-[#42be64] rounded-lg transition-colors cursor-pointer shadow-sm"
                      >
                        Save Changes
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Обычный режим карточки */
                  <>
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <h2 className="font-bold text-xl text-gray-900">{org.name}</h2>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 mt-1">
                          <span className="font-medium text-gray-700">{org.email}</span>
                          <span>•</span>
                          <span>📍 {[org.city, org.country].filter(Boolean).join(', ')}</span>
                        </div>
                      </div>
                      <span className="bg-amber-50 text-amber-700 border border-amber-200 text-xs font-medium px-2.5 py-1 rounded-md shrink-0">
                        Pending Approval
                      </span>
                    </div>

                    <p className="text-gray-700 text-sm mt-3 bg-gray-50/80 p-3.5 rounded-xl border border-gray-100 leading-relaxed">
                      {org.description || 'No description provided.'}
                    </p>

                    <div className="flex flex-wrap items-center gap-2.5 mt-5 pt-4 border-t border-gray-100">
                      <button 
                        onClick={() => approve(org.id)} 
                        className="px-4 py-2 text-sm font-medium text-white bg-[#4ecb71] hover:bg-[#42be64] rounded-lg transition-colors cursor-pointer shadow-sm flex items-center gap-1.5"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                        </svg>
                        Approve
                      </button>
                      
                      <button 
                        onClick={() => reject(org.id)} 
                        className="px-4 py-2 text-sm font-medium text-white bg-amber-500 hover:bg-amber-600 rounded-lg transition-colors cursor-pointer shadow-sm flex items-center gap-1.5"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                        Reject
                      </button>

                      <div className="ml-auto flex items-center gap-2">
                        <button 
                          onClick={() => { setEditingId(org.id); setEditData(org); }} 
                          className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer"
                        >
                          Edit
                        </button>
                        <button 
                          onClick={() => remove(org.id)} 
                          className="px-4 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}