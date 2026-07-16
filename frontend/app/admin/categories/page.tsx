'use client';

import { useEffect, useState } from 'react';

interface Category {
  id: number;
  name: string;
  parentCategory: string;
}

export default function CategoriesAdminPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editData, setEditData] = useState<Partial<Category>>({});
  const [newCategory, setNewCategory] = useState({ name: '', parentCategory: '' });

  const fetchCategories = async () => {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/categories`);
    const data = await res.json();
    setCategories(data);
  };

  useEffect(() => { fetchCategories(); }, []);

  const createCategory = async () => {
    if (!newCategory.name.trim()) return;
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCategory),
    });
    setNewCategory({ name: '', parentCategory: '' });
    fetchCategories();
  };

  const saveEdit = async (id: number) => {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/categories/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editData),
    });
    setEditingId(null);
    fetchCategories();
  };

  const remove = async (id: number) => {
    if (!confirm('Delete this category? This cannot be undone.')) return;
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/categories/${id}`, { method: 'DELETE' });
    fetchCategories();
  };

  return (
    <main className="min-h-screen p-8">
      <h1 className="text-2xl font-bold text-green-700 mb-6">Manage Categories</h1>

      <div className="border rounded p-4 mb-8 flex gap-2 flex-wrap">
        <input placeholder="Parent Category (e.g. Energy Transition)" className="border p-2 rounded flex-1 min-w-48"
          value={newCategory.parentCategory}
          onChange={e => setNewCategory({ ...newCategory, parentCategory: e.target.value })} />
        <input placeholder="Category Name (e.g. Solar)" className="border p-2 rounded flex-1 min-w-48"
          value={newCategory.name}
          onChange={e => setNewCategory({ ...newCategory, name: e.target.value })} />
        <button onClick={createCategory}
          className="bg-green-700 text-white px-4 py-2 rounded">Add Category</button>
      </div>

      <div className="flex flex-col gap-2">
        {categories.map(cat => (
          <div key={cat.id} className="border rounded p-3">
            {editingId === cat.id ? (
              <div className="flex gap-2 flex-wrap items-center">
                <input className="border p-2 rounded flex-1 min-w-40" value={editData.parentCategory || ''}
                  onChange={e => setEditData({ ...editData, parentCategory: e.target.value })} />
                <input className="border p-2 rounded flex-1 min-w-40" value={editData.name || ''}
                  onChange={e => setEditData({ ...editData, name: e.target.value })} />
                <button onClick={() => saveEdit(cat.id)}
                  className="bg-green-700 text-white px-3 py-1 rounded">Save</button>
                <button onClick={() => setEditingId(null)}
                  className="bg-gray-500 text-white px-3 py-1 rounded">Cancel</button>
              </div>
            ) : (
              <div className="flex justify-between items-center">
                <span>{cat.parentCategory} → {cat.name}</span>
                <div className="flex gap-2">
                  <button onClick={() => { setEditingId(cat.id); setEditData(cat); }}
                    className="bg-blue-600 text-white px-3 py-1 rounded">Edit</button>
                  <button onClick={() => remove(cat.id)}
                    className="bg-red-600 text-white px-3 py-1 rounded">Delete</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}