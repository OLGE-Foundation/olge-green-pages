import Link from 'next/link';

export default function Navbar() {
  return (
    <nav
      className="text-white px-6 py-4 flex justify-between items-center shadow-md"
      style={{
        background: 'var(--forest-dark)',
        backgroundImage:
          'repeating-radial-gradient(circle at 20% 30%, rgba(255,255,255,0.035) 0, rgba(255,255,255,0.035) 1px, transparent 1px, transparent 14px)',
      }}
    >
      <Link href="/" className="display text-2xl tracking-wide">
        OLGE Green Pages
      </Link>
      <div className="flex gap-6 items-center text-sm">
        <Link href="/" className="hover:text-[var(--gold)] transition-colors">Map</Link>
        <Link href="/submit" className="hover:text-[var(--gold)] transition-colors">Submit Listing</Link>
        <Link href="/privacy" className="hover:text-[var(--gold)] transition-colors opacity-70">Privacy</Link>
      </div>
    </nav>
  );
}