import Link from 'next/link';

export default function Navbar() {
  return (
    <nav className="bg-green-700 text-white p-4 flex justify-between items-center">
      <Link href="/" className="text-xl font-bold">
        OLGE Green Pages
      </Link>
      <div className="flex gap-6">
        <Link href="/" className="hover:underline">Map</Link>
        <Link href="/submit" className="hover:underline">Submit Listing</Link>
        <Link href="/privacy" className="hover:underline text-sm opacity-80">Privacy</Link>
      </div>
    </nav>
  );
}