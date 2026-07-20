'use client';

import { useEffect, useRef, useState } from 'react';
import { COUNTRY_TO_REGION } from '../lib/regions';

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
  country: string;
  city: string;
  description: string;
  latitude: number;
  longitude: number;
  categories: Category[];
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
}
export default function Map({ search, country, city, organizationType, offeringType, categoryId, sdgId, region }: MapProps) {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [locationQuery, setLocationQuery] = useState('');
  const [locationSearching, setLocationSearching] = useState(false);
  const mapInstanceRef = useRef<any>(null);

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
  }, [search, country,city, organizationType, offeringType, categoryId, region, sdgId]);

  useEffect(() => {
    //if (organizations.length === 0) return;

    let mapInstance: any;

    import('leaflet').then(L => {
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      const container = document.getElementById('map') as any;
      if (container && container._leaflet_id) {
        container._leaflet_id = null;
      }

      mapInstance = L.map('map').setView([20, 0], 2);
      mapInstanceRef.current = mapInstance;

      // Пересчитываем размер карты через долю секунды —
      // на случай если flex-вёрстка ещё не успела досчитать высоту
      setTimeout(() => mapInstance.invalidateSize(), 100);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenStreetMap contributors'
}).addTo(mapInstance);

mapInstance.attributionControl.setPrefix(false);

      organizations.forEach(org => {
        if (org.latitude && org.longitude) {
          const categoryText = org.categories && org.categories.length > 0
            ? org.categories.map(c => c.name).join(', ')
            : '';

          L.marker([org.latitude, org.longitude])
            .addTo(mapInstance)
            .bindPopup(`
              <b>${org.name}</b><br>
              📍 ${org.city ? org.city + ', ' : ''}${org.country}<br>
              ${categoryText ? '<span style="font-size:12px;color:#15803d">🏷️ ' + categoryText + '</span><br>' : ''}
              ${org.description ? '<p style="margin-top:4px;font-size:12px">' + org.description.substring(0, 100) + '...</p>' : ''}
            `);
        }
      });
    });

    return () => {
      if (mapInstance) mapInstance.remove();
      mapInstanceRef.current = null;
    };
  }, [organizations]);

  const searchLocation = async () => {
    if (!locationQuery.trim() || !mapInstanceRef.current) return;
    setLocationSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(locationQuery)}&format=json&limit=1`
      );
      const data = await res.json();
      if (data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lon = parseFloat(data[0].lon);
        mapInstanceRef.current.setView([lat, lon], 10);
      } else {
        alert('Location not found. Try a different search term.');
      }
    } finally {
      setLocationSearching(false);
    }
  };

  return (
<div style={{ position: 'relative', height: '100%' }}>
      <div style={{
        position: 'absolute', top: 10, left: 10, zIndex: 1000,
        display: 'flex', gap: '4px'
      }}>
        <input
          placeholder="Search location on map..."
          value={locationQuery}
          onChange={e => setLocationQuery(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') searchLocation(); }}
          className="border rounded p-2 shadow-md"
          style={{ width: '220px' }}
        />
        <button
          onClick={searchLocation}
          disabled={locationSearching}
          className="bg-green-700 text-white px-3 rounded shadow-md"
        >
          {locationSearching ? '...' : 'Go'}
        </button>
      </div>
<div id="map" style={{ height: '100%', width: '100%' }} />    </div>
  );
}