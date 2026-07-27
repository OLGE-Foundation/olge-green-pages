'use client';

import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { COUNTRY_TO_REGION } from '../lib/regions';
import OrganizationDetailModal, { OrganizationDetail } from './OrganizationDetailModal';

interface Category {
  id: number;
  name: string;
  parentCategory: string;
}

interface Sdg {
  id: number;
  name: string;
}

interface Organization extends OrganizationDetail {
  latitude: number;
  longitude: number;
  sdgs: Sdg[];
}

interface MapProps {
  search: string;
  country: string;
  city: string;
  organizationType: string;
  offeringType: string;
  categoryId: string;
  sdgId: string;
  region: string;
  highlightId?: string | null;
}

export default function Map({ search, country, city, organizationType, offeringType, categoryId, sdgId, region, highlightId }: MapProps) {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [selectedOrg, setSelectedOrg] = useState<Organization | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<{ [key: number]: any }>({});
  const selectedOrgSetterRef = useRef(setSelectedOrg);
  const leafletRef = useRef<any>(null);

  useEffect(() => {
    selectedOrgSetterRef.current = setSelectedOrg;
  }, []);

  // Загрузка списка организаций по фильтрам
  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.append('q', search);
    if (country) params.append('country', country);
    if (city) params.append('city', city);
    if (organizationType) params.append('organizationType', organizationType);
    if (offeringType) params.append('offeringType', offeringType);
    if (categoryId) params.append('categoryId', categoryId);
    if (sdgId) params.append('sdgId', sdgId);

    const API_URL = process.env.NEXT_PUBLIC_API_URL;
    const url = params.toString()
      ? `${API_URL}/api/organizations/search?${params}`
      : `${API_URL}/api/organizations`;

    fetch(url)
      .then(res => res.json())
      .then(data => {
        const filtered = region
          ? data.filter((org: Organization) => COUNTRY_TO_REGION[org.country] === region)
          : data;
        setOrganizations(filtered);
      });
  }, [search, country, city, organizationType, offeringType, categoryId, region, sdgId]);

  // Открыть организацию по ?highlight=id из ссылки "View Listing"
  useEffect(() => {
    if (!highlightId || organizations.length === 0) return;
    const org = organizations.find(o => String(o.id) === highlightId);
    if (org) {
      setSelectedOrg(org);
      if (mapInstanceRef.current && org.latitude && org.longitude) {
        mapInstanceRef.current.setView([org.latitude, org.longitude], 10);
      }
    }
  }, [highlightId, organizations]);

  // Создаём саму карту ОДИН РАЗ при первой загрузке компонента
  useEffect(() => {
    let cancelled = false;

    import('leaflet').then(L => {
      if (cancelled || mapInstanceRef.current) return; // карта уже создана — не создаём повторно

      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      const mapInstance = L.map('map', {
        dragging: true,
        scrollWheelZoom: true,
        doubleClickZoom: true,
        touchZoom: true,
        zoomControl: true
      }).setView([20, 0], 2);

      mapInstanceRef.current = mapInstance;
      leafletRef.current = L;
      setTimeout(() => mapInstance.invalidateSize(), 100);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
      }).addTo(mapInstance);

      mapInstance.attributionControl.setPrefix(false);
    });

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Обновляем ТОЛЬКО маркеры при изменении списка организаций — карту не трогаем
  useEffect(() => {
    const L = leafletRef.current;
    const mapInstance = mapInstanceRef.current;
    if (!L || !mapInstance) return;

    // Убираем старые маркеры перед добавлением новых
    Object.values(markersRef.current).forEach((marker: any) => mapInstance.removeLayer(marker));
    markersRef.current = {};

    organizations.forEach(org => {
      if (org.latitude && org.longitude) {
        const marker = L.marker([org.latitude, org.longitude]).addTo(mapInstance);
        marker.on('click', () => {
          selectedOrgSetterRef.current(org);
        });
        markersRef.current[org.id] = marker;
      }
    });
  }, [organizations]);

  const handleCardClick = (org: Organization) => {
    setSelectedOrg(org);
    if (mapInstanceRef.current && org.latitude && org.longitude) {
      mapInstanceRef.current.setView([org.latitude, org.longitude], 10);
    }
  };

  return (
    <div className="flex flex-col md:flex-row w-full h-full">

      {/* 1. БЛОК С КАРТОЧКАМИ (Сверху на телефоне, слева на ПК) */}
      <div className="order-1 w-full md:w-1/2 h-[50%] md:h-full overflow-y-auto shrink-0">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3">
          {organizations.length === 0 && (
            <p className="text-sm text-gray-500 p-3 col-span-2">No organizations found.</p>
          )}
          {organizations.map(org => {
            const regionLabel = COUNTRY_TO_REGION[org.country];
            const locationLine = [org.city, org.country, regionLabel].filter(Boolean).join(', ');
            const categoryNames = org.categories?.map(c => c.name) ?? [];
            const isHighlighted = highlightId && String(org.id) === highlightId;

            return (
              <div
                key={org.id}
                onClick={() => handleCardClick(org)}
                style={{
                  cursor: 'pointer',
                  background: '#fff',
                  border: isHighlighted ? '2px solid var(--accent)' : '1px solid transparent',
                  borderRadius: '10px',
                  padding: '1rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                }}
              >
                <h3 style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--ink)' }}>{org.name}</h3>
                <p style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: '0.25rem' }}>
                  📍 {locationLine}
                </p>
                {org.description && (
                  <p style={{ fontSize: '0.8rem', color: '#374151', marginTop: '0.5rem', lineHeight: 1.5 }}>
                    {org.description.length > 100 ? org.description.substring(0, 100) + '...' : org.description}
                  </p>
                )}
                {categoryNames.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {categoryNames.map((c, i) => (
                      <span
                        key={i}
                        style={{
                          fontSize: '0.7rem',
                          padding: '0.2rem 0.6rem',
                          borderRadius: '9999px',
                          background: '#dcfce7',
                          color: '#14532d',
                          fontWeight: 500,
                        }}
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. БЛОК С КАРТОЙ (Снизу на телефоне, справа на ПК) */}
      <div className="order-2 w-full md:flex-1 h-[50%] md:h-full relative shrink-0">
        <div id="map" style={{ height: '100%', width: '100%', zIndex: 0 }} />
      </div>

      {/* МОДАЛЬНОЕ ОКНО ОРГАНИЗАЦИИ */}
      {selectedOrg && (
        <OrganizationDetailModal org={selectedOrg} onClose={() => setSelectedOrg(null)} />
      )}
    </div>
  );
}