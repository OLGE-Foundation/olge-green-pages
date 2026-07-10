'use client';

import { useEffect, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface Organization {
  id: number;
  name: string;
  description: string;
  country: string;
  city: string;
  latitude: number;
  longitude: number;
  status: string;
}

export default function Map() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);

  useEffect(() => {
    fetch('http://localhost:8080/api/organizations')
      .then(res => res.json())
      .then(data => setOrganizations(data));
  }, []);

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