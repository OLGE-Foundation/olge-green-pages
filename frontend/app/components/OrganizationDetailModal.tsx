'use client';

import { COUNTRY_TO_REGION } from '../lib/regions';

interface Category {
  id: number;
  name: string;
  parentCategory?: string;
}

export interface OrganizationDetail {
  id: number;
  name: string;
  country: string;
  city: string;
  description?: string;
  website?: string;
  email?: string;
  phone?: string;
  contactPerson?: string;
  categories?: Category[];
}

interface OrganizationDetailModalProps {
  org: OrganizationDetail;
  onClose: () => void;
}

function InfoRow({ icon, color, children }: { icon: string; color: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 text-sm" style={{ color: 'var(--ink, #111827)' }}>
      <span style={{ color, fontSize: '1rem', lineHeight: 1.4, flexShrink: 0 }}>{icon}</span>
      <div className="break-all">{children}</div>
    </div>
  );
}

export default function OrganizationDetailModal({ org, onClose }: OrganizationDetailModalProps) {
  const region = org.country ? COUNTRY_TO_REGION[org.country] : null;
  const locationParts = [org.city, org.country, region].filter(Boolean);
  const locationText = locationParts.join(', ');

  const websiteUrl = org.website
    ? (org.website.startsWith('http') ? org.website : `https://${org.website}`)
    : null;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)',
        zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#fff',
          borderRadius: '12px',
          maxWidth: '520px',
          width: '100%',
          maxHeight: '85vh',
          overflowY: 'auto',
          position: 'relative',
          padding: '1.75rem 1.75rem 1.5rem',
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
        }}
      >
        <button
          onClick={onClose}
          aria-label="Close"
          style={{
            position: 'absolute', top: '1rem', right: '1rem',
            fontSize: '1.4rem', lineHeight: 1, color: '#9ca3af',
            background: 'none', border: 'none', cursor: 'pointer',
          }}
        >
          ×
        </button>

        <h2
          className="display"
          style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--ink, #111827)', marginBottom: '0.75rem', paddingRight: '1.5rem' }}
        >
          {org.name}
        </h2>

        {org.description && (
          <p style={{ fontSize: '0.875rem', color: '#374151', lineHeight: 1.6, marginBottom: '1.25rem' }}>
            {org.description}
          </p>
        )}

        <div className="flex flex-col gap-2.5 mb-4">
          {locationText && (
            <InfoRow icon="📍" color="#ef4444">
              {locationText}
            </InfoRow>
          )}
          {websiteUrl && (
            <InfoRow icon="🌐" color="#14b8a6">
              <a href={websiteUrl} target="_blank" rel="noopener noreferrer" className="hover:underline font-medium" style={{ color: '#14b8a6' }}>
                {org.website}
              </a>
            </InfoRow>
          )}
          {org.email && (
            <InfoRow icon="✉️" color="#3b82f6">
              <a href={`mailto:${org.email}`} className="hover:underline" style={{ color: '#3b82f6' }}>
                {org.email}
              </a>
            </InfoRow>
          )}
          {org.phone && (
            <InfoRow icon="📞" color="#8b5cf6">
              <a href={`tel:${org.phone}`} className="hover:underline" style={{ color: '#8b5cf6' }}>
                {org.phone}
              </a>
            </InfoRow>
          )}
        </div>

        {org.categories && org.categories.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
            {org.categories.map(c => (
              <span
                key={c.id}
                style={{
                  fontSize: '0.75rem',
                  padding: '0.3rem 0.75rem',
                  borderRadius: '9999px',
                  background: '#dcfce7',
                  color: '#14532d',
                  fontWeight: 500,
                }}
              >
                {c.name}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}