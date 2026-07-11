'use client';

import { useEffect, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});
interface Organization {
  id: number;
  name: string;
  country: string;
  description: string;
  latitude: number;
  longitude: number;
}

interface MapProps {
  search: string;
  country: string;
}

export default function Map({ search, country }: MapProps) {
  const [organizations, setOrganizations] = useState<Organization[]>([]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.append('q', search);
    if (country) params.append('country', country);

    const url = params.toString()
      ? `http://localhost:8080/api/organizations/search?${params}`
      : `http://localhost:8080/api/organizations`;

    fetch(url)
      .then(res => res.json())
      .then(data => setOrganizations(data));
  }, [search, country]);

  useEffect(() => {
    if (organizations.length === 0) return;

    const map = L.map('map').setView([20, 0], 2);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    organizations.forEach(org => {
      if (org.latitude && org.longitude) {
        L.marker([org.latitude, org.longitude])
          .addTo(map)
          .bindPopup(`<b>${org.name}</b><br>${org.country}`);
      }
    });

    return () => { map.remove(); };
  }, [organizations]);

  return <div id="map" style={{ height: '600px', width: '100%' }} />;
}