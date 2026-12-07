import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Phone,
  MapPin,
  Building2,
  X,
  Check,
  FilePlus2,
} from 'lucide-react';
import { Contact, DocumentType, InvoiceDocument } from '../types';
import { calculateInvoiceTotals } from '../utils/calculations';
import { formatRupiah, generateId, todayISO } from '../utils/formatters';

interface ContactsViewProps {
  contacts: Contact[];
  documents: InvoiceDocument[];
  onSaveContacts: (next: Contact[]) => void;
  onCreateDocForContact: (contact: Contact, docType: DocumentType) => void;
}

export const ContactsView: React.FC<ContactsViewProps> = ({
  contacts,
  documents,
  onSaveContacts,
  onCreateDocForContact,
}) => {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'PELANGGAN' | 'VENDOR'>('ALL');
  const [editing, setEditing] = useState<Contact | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const contactTotals = useMemo(() => {
    const map: Record<string, { count: number; total: number }> = {};
    for (const d of documents) {
      const key = d.contactId || d.customerName.toLowerCase();
      if (!map[key]) map[key] = { count: 0, total: 0 };
      map[key].count += 1;
      map[key].total += calculateInvoiceTotals(d).grandTotal;
    }
    return map;
  }, [documents]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts.filter((c) => {
      if (roleFilter !== 'ALL' && c.role !== roleFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.company || '').toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
      );
    });
  }, [contacts, search, roleFilter]);

  const openNew = () => {
    setEditing({
      id: generateId('con'),
      name: '',
      company: '',
      phone: '',
      email: '',
      address: '',
      role: 'PELANGGAN',
      createdAt: todayISO(),
    });
    setModalOpen(true);
  };

  const openEdit = (c: Contact) => {
    setEditing({ ...c });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    const exists = contacts.some((c) => c.id === editing.id);
    const next = exists
      ? contacts.map((c) => (c.id === editing.id ? editing : c))
      : [editing, ...contacts];
    onSaveContacts(next);
    setModalOpen(false);
    setEditing(null);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Hapus kontak ini?')) {
      onSaveContacts(contacts.filter((c) => c.id !== id));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-zinc-100">
            Pelanggan & Vendor / Supplier
          </h2>
          <p className="text-xs text-zinc-400">
            Buku kontak klien dokumentasi/cetak serta vendor bahan produksi
          </p>
        </div>
        <button
          onClick={openNew}
          className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-950 gold-gradient-bg hover:brightness-110 flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Tambah Kontak
        </button>
      </div>

      <div className="bg-[#11141d] border border-zinc-800/80 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5">
          {([
            ['ALL', 'Semua Kontak'],
            ['PELANGGAN', 'Pelanggan'],
            ['VENDOR', 'Vendor / Supplier'],
          ] as const).map(([val, label]) => (
            <button
              key={val}
              onClick={() => setRoleFilter(val)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                roleFilter === val
                  ? 'bg-amber-500 text-zinc-950'
                  : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, instansi, telp..."
            className="bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl pl-8 pr-3 py-1.5 text-xs text-zinc-100 outline-none w-56"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((c) => {
          const stat = contactTotals[c.id] || contactTotals[c.name.toLowerCase()] || { count: 0, total: 0 };
          return (
            <div
              key={c.id}
              className="bg-[#11141d] border border-zinc-800/80 rounded-2xl p-4 flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      c.role === 'VENDOR'
                        ? 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                        : 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                    }`}
                  >
                    {c.role}
                  </span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEdit(c)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(c.id)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="font-bold text-base text-zinc-100 mt-2">{c.name}</h3>
                {c.company && (
                  <p className="text-xs text-amber-300 flex items-center gap-1.5 mt-0.5">
                    <Building2 className="w-3.5 h-3.5" />
                    {c.company}
                  </p>
                )}

                <div className="mt-3 space-y-1 text-xs text-zinc-400">
                  <p className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-zinc-500" />
                    {c.phone || '-'}
                  </p>
                  {c.address && (
                    <p className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
                      <span>{c.address}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-800 flex items-center justify-between gap-2">
                <div className="text-xs">
                  <span className="text-zinc-500 block text-[10px]">
                    {stat.count} Dokumen Transaksi
                  </span>
                  <span className="font-bold text-zinc-100">{formatRupiah(stat.total)}</span>
                </div>

                <button
                  onClick={() =>
                    onCreateDocForContact(c, c.role === 'VENDOR' ? 'PURCHASE' : 'INVOICE')
                  }
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-zinc-950 border border-amber-500/30 flex items-center gap-1.5 transition"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  Buat {c.role === 'VENDOR' ? 'PO Beli' : 'Invoice'}
                </button>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="col-span-full bg-[#11141d] border border-dashed border-zinc-800 rounded-2xl p-10 text-center text-xs text-zinc-500">
            Belum ada kontak pelanggan atau vendor. Klik{' '}
            <strong className="text-amber-300">+ Tambah Kontak</strong> atau centang simpan otomatis saat membuat invoice.
          </div>
        )}
      </div>

      {modalOpen && editing && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#12151f] border border-zinc-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
              <h3 className="font-bold text-zinc-100">Data Kontak</h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Tipe</label>
                <select
                  value={editing.role}
                  onChange={(e) =>
                    setEditing({ ...editing, role: e.target.value as 'PELANGGAN' | 'VENDOR' })
                  }
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-zinc-100 outline-none"
                >
                  <option value="PELANGGAN">Pelanggan / Klien</option>
                  <option value="VENDOR">Vendor / Supplier</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Nama Kontak / Toko *
                </label>
                <input
                  type="text"
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Perusahaan / Instansi
                </label>
                <input
                  type="text"
                  value={editing.company || ''}
                  onChange={(e) => setEditing({ ...editing, company: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  No. Telepon / WhatsApp
                </label>
                <input
                  type="text"
                  value={editing.phone}
                  onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Alamat</label>
                <textarea
                  rows={2}
                  value={editing.address || ''}
                  onChange={(e) => setEditing({ ...editing, address: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-800 text-zinc-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-950 gold-gradient-bg flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
