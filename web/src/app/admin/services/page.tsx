'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';

interface AdminCategory {
  id: string;
  slug: string;
  name: string;
  isActive: boolean;
  _count?: { items: number };
}

export default function AdminServicesPage() {
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Add Item state
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [itemTitle, setItemTitle] = useState('');
  const [itemSubtitle, setItemSubtitle] = useState('');
  const [itemCity, setItemCity] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemImage, setItemImage] = useState('');
  const [savingItem, setSavingItem] = useState(false);
  const [itemMessage, setItemMessage] = useState('');

  const baseUrl =
    process.env.NEXT_PUBLIC_API_URL ||
    'https://travel-booking-platform-z99z.onrender.com/api/v1';

  const getToken = () =>
    typeof window !== 'undefined' ? localStorage.getItem('token') || '' : '';

  const loadCategories = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${baseUrl}/services/admin/categories`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = res.ok ? await res.json() : [];
      setCategories(Array.isArray(data) ? data : []);
    } catch {
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(`${baseUrl}/services/categories`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ name: name.trim(), slug: slug.trim().toLowerCase() }),
      });
      if (res.ok) {
        setName('');
        setSlug('');
        await loadCategories();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`${baseUrl}/services/categories/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    await loadCategories();
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategoryId || !itemTitle.trim()) return;
    setSavingItem(true);
    setItemMessage('');
    try {
      const res = await fetch(`${baseUrl}/services/items`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          categoryId: selectedCategoryId,
          title: itemTitle.trim(),
          subtitle: itemSubtitle.trim(),
          city: itemCity.trim(),
          price: Number(itemPrice || 0),
          imageUrl: itemImage.trim() || undefined,
        }),
      });
      if (res.ok) {
        setItemTitle('');
        setItemSubtitle('');
        setItemCity('');
        setItemPrice('');
        setItemImage('');
        setItemMessage('Listing added successfully!');
        await loadCategories();
      } else {
        setItemMessage('Failed to add listing. Ensure you are logged in as Admin.');
      }
    } finally {
      setSavingItem(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-4xl mx-auto">
        <Link
          href="/admin/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-4"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Admin Dashboard
        </Link>
        <h1 className="text-2xl font-extrabold text-slate-900 mb-6">
          Dynamic Service Categories (Super Admin)
        </h1>

        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-slate-200 p-5 mb-6 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slug) setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'));
            }}
            placeholder="Category Name (e.g. Events)"
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
            required
          />
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="Slug (e.g. events)"
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
            required
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#C25E34] text-white text-sm font-bold disabled:opacity-50"
          >
            <Plus className="h-4 w-4" /> {saving ? 'Adding...' : 'Add Category'}
          </button>
        </form>

        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {loading ? (
            <div className="p-6 text-sm text-slate-500">Loading categories...</div>
          ) : categories.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">
              No custom categories created yet.
            </div>
          ) : (
            categories.map((cat) => (
              <div key={cat.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900">{cat.name}</p>
                  <p className="text-xs text-slate-500">
                    /{cat.slug} • {cat._count?.items ?? 0} items
                  </p>
                </div>
                <button
                  onClick={() => handleDelete(cat.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  title="Delete category"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <h2 className="text-xl font-extrabold text-slate-900 mt-10 mb-4">
          Add Listing to Category
        </h2>
        <form
          onSubmit={handleCreateItem}
          className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              required
            >
              <option value="">Select Category...</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (/{c.slug})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={itemTitle}
              onChange={(e) => setItemTitle(e.target.value)}
              placeholder="Title (e.g. Sunburn Goa, Scuba Diving)"
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={itemCity}
              onChange={(e) => setItemCity(e.target.value)}
              placeholder="City (e.g. Goa)"
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="number"
              value={itemPrice}
              onChange={(e) => setItemPrice(e.target.value)}
              placeholder="Price (INR)"
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
              required
            />
            <input
              type="url"
              value={itemImage}
              onChange={(e) => setItemImage(e.target.value)}
              placeholder="Image URL (optional)"
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <input
            type="text"
            value={itemSubtitle}
            onChange={(e) => setItemSubtitle(e.target.value)}
            placeholder="Short description / highlights"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-700">{itemMessage}</span>
            <button
              type="submit"
              disabled={savingItem}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold disabled:opacity-50"
            >
              <Plus className="h-4 w-4" /> {savingItem ? 'Saving...' : 'Add Listing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

