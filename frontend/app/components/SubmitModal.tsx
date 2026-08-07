'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import MultiSelectDropdown from './MultiSelectDropdown';
import SearchableDropdown, { SearchableDropdownRef } from './SearchableDropdown';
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

interface SubmitModalProps {
  onClose: () => void;
}

export default function SubmitModal({ onClose }: SubmitModalProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [sdgs, setSdgs] = useState<Sdg[]>([]);
  const [selectedSdgs, setSelectedSdgs] = useState<number[]>([]);
  const [additionalCategoryIds, setAdditionalCategoryIds] = useState<number[]>([]);

  const countryDropdownRef = useRef<SearchableDropdownRef>(null);

  const [formData, setFormData] = useState({
    name: '', email: '', country: '', city: '',
    description: '', website: '', phone: '', organizationType: '', offeringType: '', categoryId: '',
    linkedin: '', contactPerson: '', logoUrl: '', socialMedia: '', customCategory: ''
  });

  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [duplicateError, setDuplicateError] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState('');

  const countryOptions = useMemo(() => getCountryNames(), []);
  const cityOptions = useMemo(
    () => (formData.country ? getCitiesForCountry(formData.country) : []),
    [formData.country]
  );

  const categoryOptions = useMemo(
    () => categories.map(c => ({ id: String(c.id), label: `${c.parentCategory} → ${c.name}` })),
    [categories]
  );

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/categories`)
      .then(res => res.json())
      .then(data => setCategories(data))
      .catch(err => console.error('Failed to load categories', err));

    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/sdgs`)
      .then(res => res.json())
      .then(data => setSdgs(data))
      .catch(err => console.error('Failed to load sdgs', err));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setDuplicateError(null);
    setErrorMessage(null);

    try {
      let latitude = null;
      let longitude = null;

      if (formData.city || formData.country) {
        const location = `${formData.city}, ${formData.country}`;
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
          // Geo fallback silently ignored
        }
      }

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/organizations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          categoryId: formData.categoryId && formData.categoryId !== 'other' ? Number(formData.categoryId) : null,
          additionalCategoryIds: additionalCategoryIds,
          sdgIds: selectedSdgs,
          latitude,
          longitude,
          website_confirm: honeypot,
        }),
      });

      if (res.status === 409) {
        const data = await res.json();
        setDuplicateError(data.existingId);
        return;
      }

      if (!res.ok) {
        throw new Error('Failed to submit listing. Please try again.');
      }

      setSubmitted(true);
    } catch (err: any) {
      setErrorMessage(err.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const fieldClassName = "bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm font-normal text-gray-900 placeholder-gray-900 focus:outline-none focus:ring-1 focus:ring-[#4ecb71]";

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/50 z-[2000] flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto relative p-6 sm:p-8 my-8 font-sans"
      >
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 text-2xl font-bold transition-colors cursor-pointer"
          aria-label="Close"
        >
          ×
        </button>

        {submitted ? (
          <div className="text-center py-8">
            <h2 className="text-2xl font-bold mb-3 text-[#15803d]">
              Thank you!
            </h2>
            <p className="text-gray-900 mb-6 font-normal">Your listing has been submitted for review.</p>
            <button 
              onClick={onClose} 
              className="bg-[#4ecb71] hover:bg-[#42be64] text-white font-medium px-6 py-2 rounded-lg transition-colors cursor-pointer text-sm"
            >
              Close
            </button>
          </div>
        ) : (
          <>
            <h2 className="text-xl sm:text-2xl font-bold mb-6 text-gray-900 pr-8">
              Submit Business Listing
            </h2>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">

              {/* Honeypot field */}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input required aria-label="Organization Name" placeholder="Organization Name*" className={fieldClassName}
                  value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />

                <input required aria-label="Website URL" placeholder="Website URL*" className={fieldClassName}
                  value={formData.website} onChange={e => setFormData({ ...formData, website: e.target.value })} />

                <input required type="email" aria-label="Email" placeholder="Email*" className={fieldClassName}
                  value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />

                <input aria-label="Logo URL" placeholder="Logo URL" className={fieldClassName}
                  value={formData.logoUrl} onChange={e => setFormData({ ...formData, logoUrl: e.target.value })} />

                <div className="font-normal text-gray-900 [&_*]:font-normal [&_*]:text-gray-900">
                  <SearchableDropdown
                    ref={countryDropdownRef}
                    placeholder="Country*"
                    emptyLabel="Select Country"
                    options={countryOptions}
                    value={formData.country}
                    onChange={v => setFormData({ ...formData, country: v, city: '' })}
                  />
                </div>

                <div className="font-normal text-gray-900 [&_*]:font-normal [&_*]:text-gray-900">
                  <SearchableDropdown
                    placeholder="City*"
                    emptyLabel="Select City"
                    options={cityOptions}
                    value={formData.city}
                    onChange={v => setFormData({ ...formData, city: v })}
                    isCountrySelected={Boolean(formData.country)}
                    onSelectCountryClick={() => countryDropdownRef.current?.open()}
                  />
                </div>

                <input required aria-label="Phone" placeholder="Phone Number*" className={fieldClassName}
                  value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />

                <input aria-label="Contact Person" placeholder="Contact Person" className={fieldClassName}
                  value={formData.contactPerson} onChange={e => setFormData({ ...formData, contactPerson: e.target.value })} />

                <input aria-label="LinkedIn URL" placeholder="LinkedIn URL" className={fieldClassName}
                  value={formData.linkedin} onChange={e => setFormData({ ...formData, linkedin: e.target.value })} />

                <input aria-label="Social URL" placeholder="Social URL" className={fieldClassName}
                  value={formData.socialMedia} onChange={e => setFormData({ ...formData, socialMedia: e.target.value })} />

                <div className="font-normal text-gray-900 [&_*]:font-normal [&_*]:text-gray-900">
                  <SearchableDropdown
                    placeholder="Organization Type*"
                    emptyLabel="Select Organization Type"
                    options={ORGANIZATION_TYPES}
                    value={formData.organizationType}
                    onChange={v => setFormData({ ...formData, organizationType: v })}
                  />
                </div>

                <div className="font-normal text-gray-900 [&_*]:font-normal [&_*]:text-gray-900">
                  <SearchableDropdown
                    placeholder="Offering Type*"
                    emptyLabel="Select Offering Type"
                    options={OFFERING_TYPES}
                    value={formData.offeringType}
                    onChange={v => setFormData({ ...formData, offeringType: v })}
                  />
                </div>

                <div className="font-normal text-gray-900 [&_*]:font-normal [&_*]:text-gray-900">
                  <SearchableDropdown
                    placeholder="Category*"
                    emptyLabel="Select Category"
                    options={[...categoryOptions.map(c => c.label), 'Other']}
                    value={
                      formData.categoryId === 'other' 
                        ? 'Other' 
                        : categories.find(c => String(c.id) === formData.categoryId) 
                          ? `${categories.find(c => String(c.id) === formData.categoryId)?.parentCategory} → ${categories.find(c => String(c.id) === formData.categoryId)?.name}` 
                          : ''
                    }
                    onChange={v => {
                      if (v === 'Other') {
                        setFormData({ ...formData, categoryId: 'other' });
                      } else {
                        const found = categories.find(c => `${c.parentCategory} → ${c.name}` === v);
                        setFormData({ ...formData, categoryId: found ? String(found.id) : '' });
                      }
                    }}
                  />
                </div>

                <div className="font-normal text-gray-900 [&_*]:font-normal [&_*]:text-gray-900">
                  <MultiSelectDropdown
                    placeholder="Additional Category (Select All That Apply)"
                    options={categories
                      .filter(c => String(c.id) !== formData.categoryId)
                      .map(c => ({ id: c.id, label: `${c.parentCategory} → ${c.name}` }))}
                    selected={additionalCategoryIds}
                    onChange={setAdditionalCategoryIds}
                  />
                </div>

                {formData.categoryId === 'other' && (
                  <input required aria-label="Custom category name" placeholder="Please specify your category*" className={fieldClassName + " sm:col-span-2"}
                    value={formData.customCategory}
                    onChange={e => setFormData({ ...formData, customCategory: e.target.value })} />
                )}
              </div>

              <div className="w-full font-normal text-gray-900 [&_*]:font-normal [&_*]:text-gray-900">
                <MultiSelectDropdown
                  placeholder="SDGs* (Select All That Apply)"
                  options={sdgs.map(s => ({ id: s.id, label: `${s.id}. ${s.name}` }))}
                  selected={selectedSdgs}
                  onChange={setSelectedSdgs}
                />
              </div>

              <textarea required aria-label="Description" placeholder="Description*" className={fieldClassName + " h-28 resize-none"}
                value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />

              {duplicateError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-center">
                  <p className="text-sm text-red-600 font-semibold mb-1">Error</p>
                  <p className="text-sm text-red-700 font-normal">
                    This business already exists.{' '}
                    <a
                      href={`/?highlight=${duplicateError}`}
                      onClick={onClose}
                      className="underline font-bold hover:text-red-900"
                    >
                      View Listing
                    </a>
                  </p>
                </div>
              )}

              {errorMessage && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-center">
                  <p className="text-sm text-red-600 font-normal">{errorMessage}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="bg-[#4ecb71] hover:bg-[#42be64] text-white font-medium text-sm py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                {submitting && (
                  <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                )}
                {submitting ? 'Submitting...' : 'Submit'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}