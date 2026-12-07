import React, { useMemo, useState } from 'react';
import { Plus, Search, Edit3, Trash2, X, Check } from 'lucide-react';
import { SERVICE_CATEGORIES } from '../data/seedData';
import { CatalogItem, ServiceCategory } from '../types';
import { formatRupiah, generateId } from '../utils/formatters';

interface CatalogViewProps {
  catalog: CatalogItem[];
  onSaveCatalog: (next: CatalogItem[]) => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({ catalog, onSaveCatalog }) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | ServiceCategory>('Semua');
  const [editingItem, setEditingItem] = useState<CatalogItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalog.filter((it) => {
      if (categoryFilter !== 'Semua' && it.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        it.name.toLowerCase().includes(q) ||
        it.defaultSpec.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q)
      );
    });
  }, [catalog, search, categoryFilter]);

  const openNewModal = () => {
    setEditingItem({
      id: generateId('cat'),
      name: '',
      category: 'Dokumentasi',
      defaultSpec: '',
      unit: 'pcs',
      unitPrice: 0,
      purchasePrice: undefined,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item: CatalogItem) => {
    setEditingItem({ ...item });
    setIsModalOpen(true);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editingItem.name.trim()) return;
    const exists = catalog.some((c) => c.id === editingItem.id);
    const next = exists
      ? catalog.map((c) => (c.id === editingItem.id ? editingItem : c))
      : [editingItem, ...catalog];
    onSaveCatalog(next);
    setIsModalOpen(false);
    setEditingItem(null);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Hapus item ini dari katalog?')) {
      onSaveCatalog(catalog.filter((c) => c.id !== id));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-zinc-100">
            Katalog Jasa & Produk MFU PRODUCTION
          </h2>
          <p className="text-xs text-zinc-400">
            Atur daftar harga Dokumentasi, ID Card, Lanyard, Cetak Foto, Bingkai Foto & lainnya
          </p>
        </div>

        <button
          onClick={openNewModal}
          className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-950 gold-gradient-bg hover:brightness-110 flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Tambah Layanan / Produk
        </button>
      </div>

      <div className="bg-[#11141d] border border-zinc-800/80 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(['Semua', ...SERVICE_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                categoryFilter === cat
                  ? 'bg-amber-500 text-zinc-950'
                  : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari katalog..."
            className="bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl pl-8 pr-3 py-1.5 text-xs text-zinc-100 outline-none w-56"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-[#11141d] border border-zinc-800/80 hover:border-amber-500/35 rounded-2xl p-4 flex flex-col justify-between transition"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  {item.category}
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEditModal(item)}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <h3 className="font-bold text-sm text-zinc-100 mt-2.5">{item.name}</h3>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{item.defaultSpec}</p>
            </div>

            <div className="mt-4 pt-3 border-t border-zinc-800 flex items-end justify-between">
              <div>
                <span className="text-[10px] text-zinc-500 block">Harga Jual</span>
                <span className="text-base font-extrabold text-amber-300">
                  {formatRupiah(item.unitPrice)}
                </span>
                <span className="text-xs text-zinc-400"> / {item.unit}</span>
              </div>
              {item.purchasePrice !== undefined && item.purchasePrice > 0 && (
                <div className="text-right">
                  <span className="text-[10px] text-zinc-500 block">Harga Modal/Beli</span>
                  <span className="text-xs font-semibold text-purple-300">
                    {formatRupiah(item.purchasePrice)}
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Modal Form */}
      {isModalOpen && editingItem && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#12151f] border border-zinc-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
              <h3 className="font-bold text-zinc-100">Detail Layanan / Produk</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-zinc-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveItem} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Nama Layanan / Produk *
                </label>
                <input
                  type="text"
                  required
                  value={editingItem.name}
                  onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Kategori
                  </label>
                  <select
                    value={editingItem.category}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        category: e.target.value as ServiceCategory,
                      })
                    }
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-zinc-100 outline-none"
                  >
                    {SERVICE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Satuan
                  </label>
                  <input
                    type="text"
                    required
                    value={editingItem.unit}
                    onChange={(e) => setEditingItem({ ...editingItem, unit: e.target.value })}
                    placeholder="pcs / paket / lembar / set"
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-zinc-100 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Spesifikasi Default
                </label>
                <textarea
                  rows={2}
                  value={editingItem.defaultSpec}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, defaultSpec: e.target.value })
                  }
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Harga Jual (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editingItem.unitPrice}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        unitPrice: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Harga Beli / Modal (Opsional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingItem.purchasePrice ?? ''}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        purchasePrice: e.target.value
                          ? Math.max(0, Number(e.target.value) || 0)
                          : undefined,
                      })
                    }
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-800 text-zinc-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-950 gold-gradient-bg flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  Simpan Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
