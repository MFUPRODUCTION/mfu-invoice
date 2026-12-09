import React, { useMemo, useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Save,
  Printer,
  Zap,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CompanySettings,
  Contact,
  DocumentType,
  InvoiceDocument,
  LineItem,
  PaymentMethod,
  PaymentRecord,
  ServiceCategory,
} from '../types';
import { SERVICE_CATEGORIES } from '../data/seedData';
import {
  calculateLineTotal,
  DOC_TYPE_LABELS,
  generateNextDocNumber,
} from '../utils/calculations';
import { addDaysISO, formatRupiah, generateId, todayISO } from '../utils/formatters';

interface QuickManualModalProps {
  existingDocs: InvoiceDocument[];
  contacts: Contact[];
  settings: CompanySettings;
  defaultDocType?: DocumentType;
  onClose: () => void;
  onSave: (doc: InvoiceDocument, newContact?: Contact) => void;
  onSaveAndPreview: (doc: InvoiceDocument, newContact?: Contact) => void;
  onOpenFullEditor: (draft: InvoiceDocument) => void;
}

type QuickPayMode = 'UNPAID' | 'DP50' | 'PAID' | 'CUSTOM';

export const QuickManualModal: React.FC<QuickManualModalProps> = ({
  existingDocs,
  contacts,
  settings,
  defaultDocType = 'INVOICE',
  onClose,
  onSave,
  onSaveAndPreview,
  onOpenFullEditor,
}) => {
  const today = todayISO();
  const [docType, setDocType] = useState<DocumentType>(defaultDocType);
  const [docNumber, setDocNumber] = useState(() =>
    generateNextDocNumber(defaultDocType, existingDocs)
  );
  const [issueDate, setIssueDate] = useState(today);
  const [dueDate, setDueDate] = useState(addDaysISO(today, 7));
  const [projectTitle, setProjectTitle] = useState('');

  const [selectedContactId, setSelectedContactId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [saveNewContact, setSaveNewContact] = useState(true);

  const [items, setItems] = useState<LineItem[]>(() => [
    {
      id: generateId('li'),
      name: '',
      category: 'Dokumentasi',
      spec: '',
      qty: 1,
      unit: 'pcs',
      unitPrice: 0,
      discount: 0,
    },
  ]);

  const [payMode, setPayMode] = useState<QuickPayMode>('PAID');
  const [customPayAmount, setCustomPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Tunai');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const grandTotal = useMemo(
    () => items.reduce((sum, it) => sum + calculateLineTotal(it), 0),
    [items]
  );

  const paidAmount = useMemo(() => {
    if (payMode === 'UNPAID') return 0;
    if (payMode === 'PAID') return grandTotal;
    if (payMode === 'DP50') return Math.round(grandTotal * 0.5);
    return Math.min(grandTotal, Math.max(0, Number(customPayAmount) || 0));
  }, [payMode, grandTotal, customPayAmount]);

  const handleDocTypeSwitch = (nextType: DocumentType) => {
    setDocType(nextType);
    setDocNumber(generateNextDocNumber(nextType, existingDocs));
  };

  const handleSelectContact = (id: string) => {
    setSelectedContactId(id);
    const found = contacts.find((c) => c.id === id);
    if (found) {
      setCustomerName(found.name);
      setCustomerPhone(found.phone);
      setSaveNewContact(false);
    }
  };

  const addItemRow = () => {
    setItems((prev) => [
      ...prev,
      {
        id: generateId('li'),
        name: '',
        category: 'Dokumentasi',
        spec: '',
        qty: 1,
        unit: 'pcs',
        unitPrice: 0,
        discount: 0,
      },
    ]);
  };

  const updateRow = (id: string, patch: Partial<LineItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removeRow = (id: string) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));
  };

  const buildDraftDocument = (): {
    doc: InvoiceDocument;
    newContact?: Contact;
  } => {
    const validItems = items.filter((it) => it.name.trim() || it.unitPrice > 0);
    const payments: PaymentRecord[] = [];
    if (paidAmount > 0) {
      payments.push({
        id: generateId('pay'),
        date: issueDate,
        amount: paidAmount,
        method: payMethod,
        note:
          payMode === 'PAID'
            ? 'Pembayaran Lunas'
            : payMode === 'DP50'
            ? 'DP 50%'
            : 'Pembayaran Masuk',
      });
    }

    let newContact: Contact | undefined;
    let contactId = selectedContactId;
    if (!contactId && saveNewContact && customerName.trim()) {
      newContact = {
        id: generateId('con'),
        name: customerName.trim(),
        phone: customerPhone.trim(),
        role: docType === 'PURCHASE' ? 'VENDOR' : 'PELANGGAN',
        createdAt: todayISO(),
      };
      contactId = newContact.id;
    }

    const doc: InvoiceDocument = {
      id: generateId('doc'),
      docNumber: docNumber.trim() || generateNextDocNumber(docType, existingDocs),
      docType,
      issueDate,
      dueDate,
      eventDate: '',
      projectTitle:
        projectTitle.trim() ||
        (validItems[0]?.name
          ? validItems[0].name.trim()
          : `Transaksi ${customerName.trim() || 'Manual'}`),
      contactId: contactId || undefined,
      customerName: customerName.trim() || 'Pelanggan Umum',
      customerPhone: customerPhone.trim(),
      items: validItems.map((it) => ({
        ...it,
        name: it.name.trim() || 'Layanan / Produk Custom',
      })),
      discountPercent: 0,
      discountAmount: 0,
      taxPercent: 0,
      shippingCost: 0,
      payments,
      productionStatus: paidAmount >= grandTotal && grandTotal > 0 ? 'SELESAI' : 'MENUNGGU',
      notes: notes.trim() || settings.defaultNotes,
      terms: settings.defaultTerms,
      createdAt: todayISO(),
      updatedAt: todayISO(),
    };

    return { doc, newContact };
  };

  const handleSubmit = (andPreview: boolean) => {
    setErrorMsg('');
    if (!customerName.trim()) {
      setErrorMsg('Mohon isi Nama Pelanggan / Vendor.');
      return;
    }
    const validItems = items.filter((it) => it.name.trim() || it.unitPrice > 0);
    if (validItems.length === 0) {
      setErrorMsg('Isi minimal 1 nama item atau nominal harga.');
      return;
    }
    const { doc, newContact } = buildDraftDocument();
    if (andPreview) {
      onSaveAndPreview(doc, newContact);
    } else {
      onSave(doc, newContact);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 no-print">
      <div className="bg-[#11141d] border border-zinc-800 rounded-2xl w-full max-w-3xl max-h-[92vh] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between gap-3 bg-[#0d1018]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-zinc-100">
                Input Transaksi Manual Cepat
              </h3>
              <p className="text-xs text-zinc-400">
                Ketik langsung pelanggan, item, harga & status pembayaran dalam 1 layar
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {errorMsg && (
            <div className="bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-semibold px-4 py-2.5 rounded-xl">
              {errorMsg}
            </div>
          )}

          {/* Type + Number + Date */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-400 mb-1.5">
                Jenis Transaksi
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['INVOICE', 'ORDER', 'PURCHASE'] as DocumentType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => handleDocTypeSwitch(t)}
                    className={`py-2 px-2 rounded-xl text-xs font-bold border transition ${
                      docType === t
                        ? 'bg-amber-500 text-zinc-950 border-amber-500'
                        : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    {DOC_TYPE_LABELS[t].short}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1.5">
                No. Dokumen
              </label>
              <input
                type="text"
                value={docNumber}
                onChange={(e) => setDocNumber(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3 py-2 text-xs font-mono text-zinc-100 outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1.5">
                Tanggal Transaksi
              </label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => {
                  setIssueDate(e.target.value);
                  setDueDate(addDaysISO(e.target.value, 7));
                }}
                className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-zinc-100 outline-none"
              />
            </div>
          </div>

          {/* Customer / Vendor Row */}
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-200">
                {docType === 'PURCHASE' ? 'Vendor / Supplier' : 'Pelanggan / Klien'}
              </span>
              {contacts.length > 0 && (
                <select
                  value={selectedContactId}
                  onChange={(e) => handleSelectContact(e.target.value)}
                  className="bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1 text-xs text-zinc-200 outline-none"
                >
                  <option value="">-- Atau pilih kontak tersimpan --</option>
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.company ? `(${c.company})` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    if (selectedContactId) setSelectedContactId('');
                  }}
                  placeholder={
                    docType === 'PURCHASE' ? 'Nama Vendor / Toko *' : 'Nama Pelanggan / Instansi *'
                  }
                  className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-zinc-100 outline-none"
                />
              </div>
              <div>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="No. WhatsApp / Telp (Opsional)"
                  className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-zinc-100 outline-none"
                />
              </div>
              <div>
                <input
                  type="text"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  placeholder="Judul Order / Acara (Opsional)"
                  className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-zinc-100 outline-none"
                />
              </div>
            </div>

            {!selectedContactId && customerName.trim() && (
              <label className="inline-flex items-center gap-2 text-[11px] text-amber-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveNewContact}
                  onChange={(e) => setSaveNewContact(e.target.checked)}
                  className="rounded border-zinc-700 bg-zinc-900 text-amber-500"
                />
                Simpan kontak ini otomatis ke buku Pelanggan/Vendor
              </label>
            )}
          </div>

          {/* Manual Line Items */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Item Transaksi Manual
              </span>
              <button
                type="button"
                onClick={addItemRow}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-amber-300 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Baris Item
              </button>
            </div>

            <div className="space-y-2">
              {items.map((item, idx) => (
                <div
                  key={item.id}
                  className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3 space-y-2"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <div className="sm:col-span-5">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => updateRow(item.id, { name: e.target.value })}
                        placeholder={`#${idx + 1} Nama Jasa/Produk (mis. Lanyard / Cetak Foto)`}
                        className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-zinc-100 outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <select
                        value={item.category}
                        onChange={(e) =>
                          updateRow(item.id, { category: e.target.value as ServiceCategory })
                        }
                        className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-1.5 text-xs text-zinc-200 outline-none"
                      >
                        {SERVICE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-1">
                      <input
                        type="number"
                        min={1}
                        value={item.qty === 0 ? '' : item.qty}
                        onChange={(e) =>
                          updateRow(item.id, {
                            qty: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        placeholder="Qty"
                        className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-1.5 text-xs text-zinc-100 outline-none text-center"
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <input
                        type="text"
                        value={item.unit}
                        onChange={(e) => updateRow(item.id, { unit: e.target.value })}
                        placeholder="pcs"
                        className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-1.5 text-xs text-zinc-100 outline-none text-center"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="number"
                        min={0}
                        value={item.unitPrice === 0 ? '' : item.unitPrice}
                        onChange={(e) =>
                          updateRow(item.id, {
                            unitPrice: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        placeholder="Harga Rp"
                        className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 outline-none text-right"
                      />
                    </div>
                    <div className="sm:col-span-1 flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => removeRow(item.id)}
                        disabled={items.length <= 1}
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 disabled:opacity-30"
                        title="Hapus Baris"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={item.spec}
                      onChange={(e) => updateRow(item.id, { spec: e.target.value })}
                      placeholder="Keterangan / Ukuran / Finishing (opsional)"
                      className="flex-1 bg-zinc-950/70 border border-zinc-800 rounded-lg px-2.5 py-1 text-[11px] text-zinc-300 outline-none"
                    />
                    <span className="text-xs font-bold text-amber-300 shrink-0">
                      {formatRupiah(calculateLineTotal(item))}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Payment & Summary */}
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            <div className="sm:col-span-7 space-y-2.5">
              <span className="block text-xs font-bold text-emerald-400">
                Pembayaran Langsung
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(
                  [
                    ['PAID', 'Lunas'],
                    ['DP50', 'DP 50%'],
                    ['CUSTOM', 'Nominal DP'],
                    ['UNPAID', 'Belum Bayar'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPayMode(mode)}
                    className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition ${
                      payMode === mode
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                        : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {payMode !== 'UNPAID' && (
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                    className="bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 outline-none"
                  >
                    <option value="Tunai">Tunai</option>
                    <option value="Transfer Bank">Transfer Bank</option>
                    <option value="QRIS">QRIS</option>
                    <option value="E-Wallet">E-Wallet</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>

                  {payMode === 'CUSTOM' ? (
                    <input
                      type="number"
                      min={0}
                      value={customPayAmount}
                      onChange={(e) => setCustomPayAmount(e.target.value)}
                      placeholder="Nominal Bayar (Rp)"
                      className="bg-zinc-950 border border-zinc-700 focus:border-emerald-500 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 outline-none"
                    />
                  ) : (
                    <div className="bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs font-bold text-emerald-300 flex items-center justify-between">
                      <span>Dibayar:</span>
                      <span>{formatRupiah(paidAmount)}</span>
                    </div>
                  )}
                </div>
              )}

              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan tambahan (opsional)"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 outline-none"
              />
            </div>

            <div className="sm:col-span-5 bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Total Transaksi</span>
                <span className="font-extrabold text-base text-amber-300">
                  {formatRupiah(grandTotal)}
                </span>
              </div>
              <div className="flex justify-between text-emerald-400">
                <span>Pembayaran Masuk</span>
                <span className="font-bold">{formatRupiah(paidAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-zinc-800 pt-1.5 font-bold">
                <span className="text-zinc-300">Sisa Tagihan</span>
                <span
                  className={
                    grandTotal - paidAmount > 0 ? 'text-rose-400' : 'text-emerald-400'
                  }
                >
                  {formatRupiah(Math.max(0, grandTotal - paidAmount))}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-zinc-800 bg-[#0d1018] flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              const { doc } = buildDraftDocument();
              onOpenFullEditor(doc);
            }}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-zinc-300 hover:text-zinc-100 bg-zinc-800/80 hover:bg-zinc-700 flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Buka Editor Lengkap
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-zinc-200"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => handleSubmit(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-100 flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              Simpan
            </button>
            <button
              type="button"
              onClick={() => handleSubmit(true)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-950 gold-gradient-bg hover:brightness-110 flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
            >
              <Printer className="w-3.5 h-3.5" />
              Simpan & Cetak
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
