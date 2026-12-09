import React, { useRef, useState } from 'react';
import {
  Save,
  Plus,
  Trash2,
  Download,
  Upload,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';
import { BankAccount, CatalogItem, CompanySettings, Contact, InvoiceDocument, PaperSize } from '../types';
import { generateId } from '../utils/formatters';

interface SettingsViewProps {
  settings: CompanySettings;
  documents: InvoiceDocument[];
  catalog: CatalogItem[];
  contacts: Contact[];
  onSaveSettings: (next: CompanySettings) => void;
  onImportBackup: (payload: {
    settings?: CompanySettings;
    documents?: InvoiceDocument[];
    catalog?: CatalogItem[];
    contacts?: Contact[];
  }) => void;
  onClearAll: () => void;
  onResetDemo: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  documents,
  catalog,
  contacts,
  onSaveSettings,
  onImportBackup,
  onClearAll,
  onResetDemo,
}) => {
  const [form, setForm] = useState<CompanySettings>(() =>
    JSON.parse(JSON.stringify(settings))
  );
  const [savedToast, setSavedToast] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(form);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  const addBank = () => {
    const newBank: BankAccount = {
      id: generateId('bank'),
      bankName: '',
      accountNumber: '',
      accountHolder: form.companyName,
    };
    setForm((p) => ({ ...p, bankAccounts: [...p.bankAccounts, newBank] }));
  };

  const updateBank = (id: string, patch: Partial<BankAccount>) => {
    setForm((p) => ({
      ...p,
      bankAccounts: p.bankAccounts.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
  };

  const removeBank = (id: string) => {
    setForm((p) => ({
      ...p,
      bankAccounts: p.bankAccounts.filter((b) => b.id !== id),
    }));
  };

  const handleExportJSON = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      brand: 'MFU PRODUCTION',
      settings: form,
      documents,
      catalog,
      contacts,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mfu-production-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        onImportBackup(parsed);
        if (parsed.settings) setForm(parsed.settings);
        alert('Data backup berhasil dipulihkan!');
      } catch {
        alert('File backup JSON tidak valid.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-zinc-100">
            Pengaturan Usaha & Kop Invoice
          </h2>
          <p className="text-xs text-zinc-400">
            Sesuaikan identitas MFU PRODUCTION, rekening transfer, dan syarat ketentuan cetak
          </p>
        </div>

        {savedToast && (
          <div className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            Pengaturan tersimpan!
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="bg-[#11141d] border border-zinc-800/80 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-4 pb-4 border-b border-zinc-800">
            <img
              src="/mfu-logo.webp"
              alt="MFU PRODUCTION"
              className="h-16 w-auto object-contain"
            />
            <div>
              <h3 className="font-bold text-sm text-amber-300">{form.companyName}</h3>
              <p className="text-xs text-zinc-400">{form.tagline}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Nama Usaha
              </label>
              <input
                type="text"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Tagline
              </label>
              <input
                type="text"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Telepon / WhatsApp Studio
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Email Resmi
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Instagram
              </label>
              <input
                type="text"
                value={form.instagram}
                onChange={(e) => setForm({ ...form, instagram: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Nama Penandatangan (Owner/Admin)
              </label>
              <input
                type="text"
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Alamat Studio / Workshop
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Ukuran Kertas Cetak Default
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(
                [
                  ['A4', 'Kertas A4 (210 × 297 mm)'],
                  ['F4', 'Kertas F4 / Folio (215 × 330 mm)'],
                ] as [PaperSize, string][]
              ).map(([size, desc]) => {
                const active = (form.defaultPaperSize || 'A4') === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setForm({ ...form, defaultPaperSize: size })}
                    className={`p-3 rounded-xl border text-left transition ${
                      active
                        ? 'bg-amber-500/15 border-amber-500 text-amber-200'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <p className="text-xs font-bold">{size}</p>
                    <p className="text-[11px] opacity-80">{desc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bank Accounts */}
        <div className="bg-[#11141d] border border-zinc-800/80 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-amber-300">
              Rekening Bank & QRIS Pembayaran
            </h3>
            <button
              type="button"
              onClick={addBank}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Rekening
            </button>
          </div>

          <div className="space-y-2.5">
            {form.bankAccounts.map((bank) => (
              <div
                key={bank.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center bg-zinc-900/60 border border-zinc-800 rounded-xl p-3"
              >
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    value={bank.bankName}
                    onChange={(e) => updateBank(bank.id, { bankName: e.target.value })}
                    placeholder="Bank (BCA/Mandiri)"
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 outline-none"
                  />
                </div>
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={bank.accountNumber}
                    onChange={(e) => updateBank(bank.id, { accountNumber: e.target.value })}
                    placeholder="No. Rekening"
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-zinc-100 outline-none"
                  />
                </div>
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={bank.accountHolder}
                    onChange={(e) => updateBank(bank.id, { accountHolder: e.target.value })}
                    placeholder="Atas Nama"
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 outline-none"
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeBank(bank.id)}
                    className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Default Terms */}
        <div className="bg-[#11141d] border border-zinc-800/80 rounded-2xl p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Syarat & Ketentuan Default pada Invoice
            </label>
            <textarea
              rows={4}
              value={form.defaultTerms}
              onChange={(e) => setForm({ ...form, defaultTerms: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-xs text-zinc-100 outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-zinc-950 gold-gradient-bg hover:brightness-110 flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              Simpan Pengaturan Usaha
            </button>
          </div>
        </div>
      </form>

      {/* Backup & Reset */}
      <div className="bg-[#11141d] border border-zinc-800/80 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-zinc-100">Cadangkan & Pulihkan Data</h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Semua data tersimpan di browser Anda. Export JSON secara berkala untuk keamanan.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportJSON}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export Backup JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            Import Backup JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  'Kosongkan semua data transaksi & kontak? Katalog layanan dan pengaturan usaha tetap dipertahankan.'
                )
              ) {
                onClearAll();
              }
            }}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Kosongkan Transaksi & Kontak
          </button>

          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  'Muat data contoh demo MFU PRODUCTION? Data saat ini akan diganti dengan contoh.'
                )
              ) {
                onResetDemo();
              }
            }}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-300 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Muat Data Contoh
          </button>
        </div>
      </div>
    </div>
  );
};
