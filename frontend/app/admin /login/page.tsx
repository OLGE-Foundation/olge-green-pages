'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(false);

    const res = await fetch('/api/admin-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });

    if (res.ok) {
      router.push('/admin');
    } else {
      setError(true);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center">
      <form onSubmit={handleSubmit} className="border rounded p-8 flex flex-col gap-4 w-80">
        <h1 className="text-xl font-bold text-green-700 text-center">Admin Login</h1>
        <input
          type="password"
          placeholder="Enter admin password"
          className="border p-2 rounded"
          value={password}
          onChange={e => setPassword(e.target.value)}
        />
        {error && <p className="text-red-600 text-sm">Incorrect password.</p>}
        <button type="submit" className="bg-green-700 text-white p-2 rounded hover:bg-green-800">
          Log In
        </button>
      </form>
    </main>
  );
}