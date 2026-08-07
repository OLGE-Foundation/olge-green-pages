'use client';

import dynamic from 'next/dynamic';
import { useState, useEffect, useMemo, Suspense, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { REGIONS } from './lib/regions';
import { getCountryNames, getCitiesForCountry } from './lib/locations';
import SubmitModal from './components/SubmitModal';
import SearchableDropdown, { SearchableDropdownRef } from './components/SearchableDropdown';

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

function HomeContent() {
  const searchParams = useSearchParams();
  const highlightId = searchParams.get('highlight');

  const [search, setSearch] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [organizationType, setOrganizationType] = useState('');
  const [offeringType, setOfferingType] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [sdgId, setSdgId] = useState('');
  const [region, setRegion] = useState('');
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  
  // Аккордеон для мобильных
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);

  // Рефы для авто-открытия фильтра стран
  const countryDropdownRef = useRef<SearchableDropdownRef>(null);
  const mobileCountryDropdownRef = useRef<SearchableDropdownRef>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [sdgs, setSdgs] = useState<Sdg[]>([]);

  const countryOptions = useMemo(() => getCountryNames(), []);
  const cityOptions = useMemo(
    () => (country ? getCitiesForCountry(country) : []),
    [country]
  );

  const categoryOptions = useMemo(
    () => categories.map(c => `${c.parentCategory} → ${c.name}`),
    [categories]
  );

  const categoryIdNumeric = useMemo(() => {
    const match = categories.find(c => `${c.parentCategory} → ${c.name}` === categoryId);
    return match ? String(match.id) : '';
  }, [categoryId, categories]);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/categories`)
      .then(res => res.json())
      .then(data => setCategories(data))
      .catch(err => console.error('Failed to fetch categories:', err));

    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/sdgs`)
      .then(res => res.json())
      .then(data => setSdgs(data))
      .catch(err => console.error('Failed to fetch SDGs:', err));
  }, []);

  const clearAll = () => {
    setSearch('');
    setCountry('');
    setCity('');
    setOrganizationType('');
    setOfferingType('');
    setCategoryId('');
    setSdgId('');
    setRegion('');
  };

  return (
    <main className="min-h-screen bg-gray-100/50 text-gray-900 font-sans pb-12">

      {/* 1. БАННЕР GREEN PAGES */}
      <div className="w-full bg-transparent py-8 px-4 flex justify-center">
        <div className="bg-[#144d29] text-white text-center py-7 px-10 rounded-2xl max-w-2xl w-full shadow-sm">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-1 font-serif">
            Green Pages
          </h1>
          <p className="text-sm sm:text-base font-normal tracking-wide text-gray-100/90">
            A directory of Sustainable Businesses
          </p>
        </div>
      </div>

      {/* 2. БЛОК ФИЛЬТРОВ И КАРТА */}
      <div className="max-w-6xl mx-auto w-full px-4 flex flex-col gap-5">

        {/* Главная карточка поиска и фильтров */}
        <div className="bg-[#ffffff] border border-gray-200 rounded-2xl p-4 sm:p-6 shadow-sm flex flex-col gap-5">

          {/* Верхняя строка: Поиск + Кнопки */}
          <div className="flex flex-col md:flex-row gap-3 items-center">
            <input
              type="text"
              placeholder="Organization Name"
              className="bg-white border border-gray-300 rounded-lg px-4 py-2 text-sm w-full flex-1 focus:outline-none focus:ring-1 focus:ring-[#4ecb71] text-gray-900 placeholder-gray-500 font-medium"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <div className="flex items-center gap-3 w-full md:w-auto justify-end">
              <button
                type="button"
                className="bg-[#4ecb71] hover:bg-[#42be64] text-white font-medium text-sm px-6 py-2 rounded-lg transition-colors cursor-pointer shadow-sm flex-1 md:flex-initial text-center"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setShowSubmitModal(true)}
                className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-800 font-medium text-sm px-5 py-2 rounded-lg transition-colors cursor-pointer flex-1 md:flex-initial text-center"
              >
                Submit Listing
              </button>
            </div>
          </div>

          {/* ПК ВЕРСИЯ ФИЛЬТРОВ */}
          <div className="hidden md:grid md:grid-cols-4 gap-4 w-full max-w-[990px]">
            {/* 1-й ряд */}
            <div className="w-full">
              <SearchableDropdown placeholder="All Types" emptyLabel="All Types" options={ORGANIZATION_TYPES} value={organizationType} onChange={setOrganizationType} />
            </div>
            <div className="w-full">
              <SearchableDropdown placeholder="All Offerings" emptyLabel="All Offerings" options={OFFERING_TYPES} value={offeringType} onChange={setOfferingType} />
            </div>
            <div className="w-full">
              <SearchableDropdown placeholder="All Categories" emptyLabel="All Categories" options={categoryOptions} value={categoryId} onChange={setCategoryId} />
            </div>

            {/* Clear All */}
            <div className="w-full md:row-span-2 md:col-start-4 flex justify-end items-center h-full">
              <button
                type="button"
                onClick={clearAll}
                className="w-full h-[40px] bg-white border border-[#4ecb71] hover:bg-gray-50 text-gray-800 font-medium text-sm rounded-lg transition-colors cursor-pointer shadow-sm text-center"
              >
                Clear All
              </button>
            </div>

            {/* 2-й ряд: Region -> Country -> City */}
            <div className="w-full">
              <SearchableDropdown placeholder="All Regions" emptyLabel="All Regions" options={REGIONS} value={region} onChange={setRegion} />
            </div>
            <div className="w-full">
              <SearchableDropdown 
                ref={countryDropdownRef}
                placeholder="All Countries" 
                emptyLabel="All Countries" 
                options={countryOptions} 
                value={country} 
                onChange={v => { setCountry(v); setCity(''); }} 
              />
            </div>
            <div className="w-full">
              <SearchableDropdown 
                placeholder="All Cities" 
                emptyLabel="All Cities" 
                options={cityOptions} 
                value={city} 
                onChange={setCity} 
                isCountrySelected={Boolean(country)}
                onSelectCountryClick={() => countryDropdownRef.current?.open()}
              />
            </div>
          </div>

          {/* МОБИЛЬНАЯ ВЕРСИЯ */}
          <div className="flex md:hidden flex-col border border-gray-200 rounded-xl p-4 bg-gray-50/50 gap-4">
            <button
              type="button"
              onClick={() => setIsFiltersOpen(!isFiltersOpen)}
              className="flex items-center justify-between w-full cursor-pointer select-none"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#4ecb71]/15 flex items-center justify-center text-[#4ecb71]">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                  </svg>
                </div>
                <span className="font-bold text-gray-900 text-base">Filter & Sort</span>
              </div>
              <svg 
                className={`w-5 h-5 text-gray-500 transition-transform duration-200 ${isFiltersOpen ? 'rotate-180' : ''}`} 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {isFiltersOpen && (
              <div className="flex flex-col gap-3 pt-2 border-t border-gray-200">
                <SearchableDropdown placeholder="All Types" emptyLabel="All Types" options={ORGANIZATION_TYPES} value={organizationType} onChange={setOrganizationType} />
                <SearchableDropdown placeholder="All Offerings" emptyLabel="All Offerings" options={OFFERING_TYPES} value={offeringType} onChange={setOfferingType} />
                <SearchableDropdown placeholder="All Categories" emptyLabel="All Categories" options={categoryOptions} value={categoryId} onChange={setCategoryId} />
                <SearchableDropdown placeholder="All Regions" emptyLabel="All Regions" options={REGIONS} value={region} onChange={setRegion} />
                <SearchableDropdown 
                  ref={mobileCountryDropdownRef}
                  placeholder="All Countries" 
                  emptyLabel="All Countries" 
                  options={countryOptions} 
                  value={country} 
                  onChange={v => { setCountry(v); setCity(''); }} 
                />
                <SearchableDropdown 
                  placeholder="All Cities" 
                  emptyLabel="All Cities" 
                  options={cityOptions} 
                  value={city} 
                  onChange={setCity} 
                  isCountrySelected={Boolean(country)}
                  onSelectCountryClick={() => mobileCountryDropdownRef.current?.open()}
                />
                <div className="pt-1 flex justify-end min-w-fit">
                  <button
                    type="button"
                    onClick={clearAll}
                    className="px-6 h-[38px] w-auto whitespace-nowrap bg-white border border-[#4ecb71] hover:bg-gray-50 text-gray-800 font-medium text-sm rounded-lg transition-colors cursor-pointer shadow-sm text-center"
                  >
                    Clear All
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>

        {/* Карта */}
        <div className="w-full bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm h-[600px]">
          <Map
            search={search} country={country} city={city}
            organizationType={organizationType} offeringType={offeringType}
            categoryId={categoryIdNumeric} sdgId={sdgId} region={region}
            highlightId={highlightId}
          />
        </div>

      </div>

      {showSubmitModal && <SubmitModal onClose={() => setShowSubmitModal(false)} />}
    </main>
  );
}

export default function Home() {
  return (
    <Suspense>
      <HomeContent />
    </Suspense>
  );
}