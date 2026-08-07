'use client';

import { useEffect, useState, useMemo } from 'react';
import SearchableDropdown from '../components/SearchableDropdown';
import MultiSelectDropdown from '../components/MultiSelectDropdown';
import { getCountryNames, getCitiesForCountry } from '../lib/locations';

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

interface Organization {
  id: number;
  name: string;
  email: string;
  website: string;
  country: string;
  city: string;
  phone: string;
  organizationType: string;
  offeringType: string;
  contactPerson: string;
  logoUrl: string;
  linkedin: string;
  socialMedia: string;
  description: string;
  status: string;
  latitude?: number;
  longitude?: number;
  categories?: Category[];
  sdgs?: Sdg[];
  categoryId?: number;
  additionalCategoryIds?: number[];
  sdgIds?: number[];
}

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<'pending' | 'approved'>('pending');
  const [pendingOrgs, setPendingOrgs] = useState<Organization[]>([]);
  const [approvedOrgs, setApprovedOrgs] = useState<Organization[]>([]);
  
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editData, setEditData] = useState<Partial<Organization>>({});

  const [categories, setCategories] = useState<Category[]>([]);
  const [sdgs, setSdgs] = useState<Sdg[]>([]);

  const fetchOrganizations = async () => {
    try {
      const [pendingRes, approvedRes] = await Promise.all([
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/organizations/pending`),
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/organizations`)
      ]);
      const pendingData = await pendingRes.json();
      const approvedData = await approvedRes.json();
      
      setPendingOrgs(pendingData);
      setApprovedOrgs(approvedData);
    } catch (error) {
      console.error('Failed to fetch organizations:', error);
    }
  };

  useEffect(() => { 
    fetchOrganizations(); 

    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/categories`)
      .then(res => res.json())
      .then(data => setCategories(data))
      .catch(err => console.error('Failed to load categories', err));

    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/sdgs`)
      .then(res => res.json())
      .then(data => setSdgs(data))
      .catch(err => console.error('Failed to load sdgs', err));
  }, []);

  const countryOptions = useMemo(() => getCountryNames(), []);
  const cityOptions = useMemo(
    () => (editData.country ? getCitiesForCountry(editData.country) : []),
    [editData.country]
  );

  const approve = async (id: number) => {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/organizations/${id}/approve`, { method: 'PUT' });
    fetchOrganizations();
  };

  const reject = async (id: number) => {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/organizations/${id}/reject`, { method: 'PUT' });
    fetchOrganizations();
  };

  const remove = async (id: number) => {
    if (!confirm('Are you sure you want to delete this listing?')) return;
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/organizations/${id}`, { method: 'DELETE' });
    fetchOrganizations();
  };

  const startEdit = (org: Organization) => {
    setEditingId(org.id);
    setEditData({
      ...org,
      categoryId: org.categories?.[0]?.id || org.categoryId,
      additionalCategoryIds: org.categories?.slice(1).map(c => c.id) || org.additionalCategoryIds || [],
      sdgIds: org.sdgs?.map(s => s.id) || org.sdgIds || []
    });
  };

  const saveEdit = async (id: number) => {
    let latitude = editData.latitude;
    let longitude = editData.longitude;

    if (editData.city || editData.country) {
      const location = `${editData.city}, ${editData.country}`;
      try {
        const geoRes = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(location)}&format=json&limit=1`
        );
        const geoData = await geoRes.json();
        if (geoData && geoData.length > 0) {
          latitude = parseFloat(geoData[0].lat);
          longitude = parseFloat(geoData[0].lon);
        }
      } catch {
        // Geo fallback
      }
    }

    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/organizations/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...editData,
        latitude,
        longitude
      }),
    });
    setEditingId(null);
    fetchOrganizations();
  };

  const currentList = activeTab === 'pending' ? pendingOrgs : approvedOrgs;
  const inputClass = "w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#4ecb71] font-normal";

  return (
    <main className="min-h-screen bg-gray-50/50 py-10 px-4 sm:px-8 font-sans">
      <div className="max-w-4xl mx-auto">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 pb-4 border-b border-gray-200 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#144d29] tracking-tight font-serif">
              Admin Dashboard
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Review pending submissions and manage existing listings
            </p>
          </div>

          {/* Вкладки: Pending / Approved */}
          <div className="flex bg-gray-200/60 p-1 rounded-xl shrink-0 self-start sm:self-center">
            <button
              onClick={() => { setActiveTab('pending'); setEditingId(null); }}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                activeTab === 'pending'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Pending ({pendingOrgs.length})
            </button>
            <button
              onClick={() => { setActiveTab('approved'); setEditingId(null); }}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                activeTab === 'approved'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Approved ({approvedOrgs.length})
            </button>
          </div>
        </div>

        {/* Empty State */}
        {currentList.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center shadow-sm">
            <div className="w-12 h-12 rounded-full bg-green-50 text-[#4ecb71] flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">
              {activeTab === 'pending' ? 'All caught up!' : 'No approved organizations found.'}
            </h3>
            <p className="text-sm text-gray-500">
              {activeTab === 'pending'
                ? 'There are no pending submissions to review right now.'
                : 'There are currently no active listings in the database.'}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {currentList.map(org => (
              <div key={org.id} className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm transition-all">
                {editingId === org.id ? (
                  /* Edit Mode со всеми 16 полями */
                  <div className="flex flex-col gap-4">
                    <h3 className="text-base font-bold text-gray-800 border-b border-gray-100 pb-2">
                      Editing Organization #{org.id}
                    </h3>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Organization Name*</label>
                        <input className={inputClass} value={editData.name || ''}
                          onChange={e => setEditData({...editData, name: e.target.value})} placeholder="Organization Name*" />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Website URL*</label>
                        <input className={inputClass} value={editData.website || ''}
                          onChange={e => setEditData({...editData, website: e.target.value})} placeholder="Website URL*" />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Email*</label>
                        <input type="email" className={inputClass} value={editData.email || ''}
                          onChange={e => setEditData({...editData, email: e.target.value})} placeholder="Email*" />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Logo URL</label>
                        <input className={inputClass} value={editData.logoUrl || ''}
                          onChange={e => setEditData({...editData, logoUrl: e.target.value})} placeholder="Logo URL" />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Country*</label>
                        <SearchableDropdown
                          placeholder="Country*"
                          emptyLabel="Select Country"
                          options={countryOptions}
                          value={editData.country || ''}
                          onChange={v => setEditData({ ...editData, country: v, city: '' })}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">City*</label>
                        <SearchableDropdown
                          placeholder="City*"
                          emptyLabel="Select City"
                          options={cityOptions}
                          value={editData.city || ''}
                          onChange={v => setEditData({ ...editData, city: v })}
                          isCountrySelected={Boolean(editData.country)}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Phone Number*</label>
                        <input className={inputClass} value={editData.phone || ''}
                          onChange={e => setEditData({...editData, phone: e.target.value})} placeholder="Phone Number*" />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Contact Person</label>
                        <input className={inputClass} value={editData.contactPerson || ''}
                          onChange={e => setEditData({...editData, contactPerson: e.target.value})} placeholder="Contact Person" />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">LinkedIn URL</label>
                        <input className={inputClass} value={editData.linkedin || ''}
                          onChange={e => setEditData({...editData, linkedin: e.target.value})} placeholder="LinkedIn URL" />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Social URL</label>
                        <input className={inputClass} value={editData.socialMedia || ''}
                          onChange={e => setEditData({...editData, socialMedia: e.target.value})} placeholder="Social URL" />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Organization Type*</label>
                        <SearchableDropdown
                          placeholder="Organization Type*"
                          emptyLabel="Select Organization Type"
                          options={ORGANIZATION_TYPES}
                          value={editData.organizationType || ''}
                          onChange={v => setEditData({ ...editData, organizationType: v })}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Offering Type*</label>
                        <SearchableDropdown
                          placeholder="Offering Type*"
                          emptyLabel="Select Offering Type"
                          options={OFFERING_TYPES}
                          value={editData.offeringType || ''}
                          onChange={v => setEditData({ ...editData, offeringType: v })}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Category*</label>
                        <SearchableDropdown
                          placeholder="Category*"
                          emptyLabel="Select Category"
                          options={categories.map(c => `${c.parentCategory} → ${c.name}`)}
                          value={
                            categories.find(c => c.id === editData.categoryId) 
                              ? `${categories.find(c => c.id === editData.categoryId)?.parentCategory} → ${categories.find(c => c.id === editData.categoryId)?.name}` 
                              : ''
                          }
                          onChange={v => {
                            const found = categories.find(c => `${c.parentCategory} → ${c.name}` === v);
                            setEditData({ ...editData, categoryId: found ? found.id : undefined });
                          }}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Additional Category</label>
                        <MultiSelectDropdown
                          placeholder="Additional Category"
                          options={categories
                            .filter(c => c.id !== editData.categoryId)
                            .map(c => ({ id: c.id, label: `${c.parentCategory} → ${c.name}` }))}
                          selected={editData.additionalCategoryIds || []}
                          onChange={ids => setEditData({ ...editData, additionalCategoryIds: ids })}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">SDGs*</label>
                      <MultiSelectDropdown
                        placeholder="SDGs*"
                        options={sdgs.map(s => ({ id: s.id, label: `${s.id}. ${s.name}` }))}
                        selected={editData.sdgIds || []}
                        onChange={ids => setEditData({ ...editData, sdgIds: ids })}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Description*</label>
                      <textarea rows={3} className={inputClass + " resize-none"} value={editData.description || ''}
                        onChange={e => setEditData({...editData, description: e.target.value})} placeholder="Description*" />
                    </div>

                    <div className="flex gap-2 justify-end mt-2 pt-3 border-t border-gray-100">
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
                  /* Display Mode */
                  <>
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <h2 className="font-bold text-xl text-gray-900">{org.name}</h2>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 mt-1">
                          <span className="font-medium text-gray-700">{org.email}</span>
                          <span>•</span>
                          <span>📍 {[org.city, org.country].filter(Boolean).join(', ')}</span>
                          {org.website && (
                            <>
                              <span>•</span>
                              <a href={org.website} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                                {org.website}
                              </a>
                            </>
                          )}
                        </div>
                      </div>

                      {activeTab === 'pending' ? (
                        <span className="bg-amber-50 text-amber-700 border border-amber-200 text-xs font-medium px-2.5 py-1 rounded-md shrink-0">
                          Pending Approval
                        </span>
                      ) : (
                        <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium px-2.5 py-1 rounded-md shrink-0">
                          Approved
                        </span>
                      )}
                    </div>

                    <p className="text-gray-700 text-sm mt-3 bg-gray-50/80 p-3.5 rounded-xl border border-gray-100 leading-relaxed">
                      {org.description || 'No description provided.'}
                    </p>

                    <div className="flex flex-wrap items-center gap-2.5 mt-5 pt-4 border-t border-gray-100">
                      {activeTab === 'pending' && (
                        <>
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
                        </>
                      )}

                      <div className="ml-auto flex items-center gap-2">
                        <button 
                          onClick={() => startEdit(org)} 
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