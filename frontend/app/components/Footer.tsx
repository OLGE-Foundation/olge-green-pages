import Link from 'next/link';

const SOCIAL_LINKS = [
  {
    name: 'Facebook',
    url: 'https://www.facebook.com/people/Open-Library-on-Green-Economy/61577073397262/',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
      </svg>
    ),
  },
  {
    name: 'X',
    url: 'https://x.com/o_l_g_e',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.9 1.75h3.68l-8.04 9.19L24 22.25h-7.4l-5.8-7.58-6.64 7.58H.47l8.6-9.83L0 1.75h7.59l5.24 6.93 6.07-6.93zm-1.3 18.34h2.04L6.5 3.79H4.3l13.3 16.3z" />
      </svg>
    ),
  },
  {
    name: 'Instagram',
    url: 'https://www.instagram.com/o_l_g_e/',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.64.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92-.06-1.27-.07-1.65-.07-4.85s.02-3.58.07-4.85c.15-3.23 1.67-4.77 4.92-4.92 1.27-.06 1.65-.07 4.85-.07zm0-2.16c-3.26 0-3.67.01-4.95.07-4.35.2-6.78 2.62-6.98 6.98-.06 1.28-.07 1.69-.07 4.95s.01 3.67.07 4.95c.2 4.35 2.62 6.78 6.98 6.98 1.28.06 1.69.07 4.95.07s3.67-.01 4.95-.07c4.35-.2 6.78-2.62 6.98-6.98.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.2-4.35-2.62-6.78-6.98-6.98-1.28-.06-1.69-.07-4.95-.07zm0 5.84a6 6 0 100 12 6 6 0 000-12zm0 9.84a3.84 3.84 0 110-7.68 3.84 3.84 0 010 7.68zm6.24-10.05a1.4 1.4 0 100 2.8 1.4 1.4 0 000-2.8z" />
      </svg>
    ),
  },
  {
    name: 'LinkedIn',
    url: 'https://www.linkedin.com/company/open-library-on-green-economy/',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.38-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.07 2.07 0 110-4.13 2.07 2.07 0 010 4.13zM7.12 20.45H3.56V9h3.56v11.45z" />
      </svg>
    ),
  },
  {
    name: 'YouTube',
    url: 'https://www.youtube.com/@o_l_g_e',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M23.5 6.5s-.23-1.64-.94-2.36c-.9-.94-1.9-.95-2.36-1C16.9 3 12 3 12 3h-.01s-4.89 0-8.19.14c-.46.05-1.46.06-2.36 1C.73 4.86.5 6.5.5 6.5S.27 8.4.27 10.32v1.36C.27 13.6.5 15.5.5 15.5s.23 1.64.94 2.36c.9.94 2.08.91 2.6 1.01 1.9.18 8.06.24 8.06.24s4.9-.01 8.19-.15c.46-.05 1.46-.06 2.36-1 .71-.72.94-2.36.94-2.36s.23-1.9.23-3.82v-1.36c0-1.92-.23-3.82-.23-3.82zM9.6 14.7V8.3l6.16 3.2-6.16 3.2z" />
      </svg>
    ),
  },
  {
    name: 'WhatsApp',
    url: 'https://chat.whatsapp.com/Kq6puoaceWc9XBDFw26pOV',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2C6.48 2 2 6.48 2 12c0 1.85.5 3.58 1.38 5.07L2 22l5.07-1.33A9.94 9.94 0 0012 22c5.52 0 10-4.48 10-10S17.52 2 12 2zm0 18c-1.6 0-3.09-.46-4.34-1.26l-.31-.19-3.01.79.8-2.94-.2-.31A7.94 7.94 0 014 12c0-4.41 3.59-8 8-8s8 3.59 8 8-3.59 8-8 8zm4.38-5.9c-.24-.12-1.43-.7-1.65-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.94-1.2-.72-.64-1.2-1.43-1.34-1.67-.14-.24-.02-.37.1-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.47-.4-.4-.54-.41-.14-.01-.3-.01-.46-.01-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.7 2.6 4.12 3.64.58.25 1.03.4 1.38.51.58.18 1.11.16 1.53.1.47-.07 1.43-.58 1.63-1.15.2-.57.2-1.05.14-1.15-.06-.1-.22-.16-.46-.28z" />
      </svg>
    ),
  },
  {
    name: 'Telegram',
    url: 'https://t.me/olge_org',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.86 7.03l-1.66 7.82c-.12.56-.46.7-.93.43l-2.56-1.89-1.24 1.19c-.14.14-.25.25-.51.25l.18-2.6 4.73-4.27c.21-.18-.04-.29-.32-.1L6.9 13.3l-2.55-.8c-.55-.17-.56-.55.12-.82l9.97-3.84c.46-.17.86.11.42.9z" />
      </svg>
    ),
  },
];

export default function Footer() {
  return (
    <footer className="mt-auto" style={{ background: 'var(--forest-dark)' }}>
      <div className="max-w-4xl mx-auto px-6 py-12 flex flex-col items-center gap-6">
<img
  src="/olge-logo-white.png"
  alt="OLGE Foundation"
  className="w-20 h-20 rounded-full"
  style={{ filter: 'brightness(0) invert(1)' }}
/>
        <nav className="flex gap-6 text-white text-sm">
          <Link href="/" className="hover:text-[var(--gold)] transition-colors">Map</Link>
          <Link href="/submit" className="hover:text-[var(--gold)] transition-colors">Submit Listing</Link>
          <Link href="/privacy" className="hover:text-[var(--gold)] transition-colors">Privacy</Link>
          <a href="https://ol-ge.org" target="_blank" rel="noopener noreferrer"
            className="hover:text-[var(--gold)] transition-colors">OLGE Foundation</a>
        </nav>

        <div className="flex gap-4 text-white">
          {SOCIAL_LINKS.map(link => (
            <a key={link.name} href={link.url} target="_blank" rel="noopener noreferrer"
              aria-label={link.name}
              className="hover:text-[var(--gold)] transition-colors">
              {link.icon}
            </a>
          ))}
        </div>
      </div>

      <div style={{ background: 'var(--bg)' }} className="text-center py-4">
        <p className="text-xs text-gray-500">
          Copyright © 2026 Open Library on Green Economy — OLGE Foundation
        </p>
      </div>
    </footer>
  );
}