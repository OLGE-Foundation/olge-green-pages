import Link from 'next/link';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <nav className="bg-gray-800 text-white p-3 flex gap-6">
        <Link href="/admin" className="hover:underline">Dashboard</Link>
        <Link href="/admin/categories" className="hover:underline">Categories</Link>
        <Link href="/admin/analytics" className="hover:underline">Analytics</Link>
      </nav>
      {children}
    </div>
  );
}