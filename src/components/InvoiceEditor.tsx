import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Search,
  Sparkles,
  Eye,
  Save,
  Printer,
  Wallet,
  UserPlus,
  PackagePlus,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Check,
} from 'lucide-react';
import {
  CatalogItem,
  CompanySettings,
  Contact,
  DocumentType,
  InvoiceDocument,
  LineItem,
  PaymentMethod,
  PaymentRecord,
  ProductionStatus,
  ServiceCategory,
} from '../types';
import { SERVICE_CATEGORIES } from '../data/seedData';
import {
  calculateInvoiceTotals,
  calculateLineTotal,
  DOC_TYPE_LABELS,
  generateNextDocNumber,
  PAYMENT_STATUS_META,
  PRODUCTION_STATUS_META,
} from '../utils/calculations';
import { addDaysISO, formatRupiah, generateId, todayISO } from '../utils/formatters';
import { PrintableDocument } from './PrintableDocument';

interface InvoiceEditorProps {
  initialDoc?: InvoiceDocument | null;
  defaultDocType?: DocumentType;
  existingDocs: InvoiceDocument[];
  catalog: CatalogItem[];
  contacts: Contact[];
  settings: CompanySettings;
  onSave: (doc: InvoiceDocument, newContact?: Contact) => void;
  onSaveAndPreview: (doc: InvoiceDocument, newContact?: Contact) => void;
  onAddCatalogItem?: (item: CatalogItem) => void;
  onCancel: () => void;
}

const createEmptyLineItem = (): LineItem => ({
  id: generateId('li'),
  name: '',
  category: 'Dokumentasi',
  spec: '',
  qty: 1,
  unit: 'pcs',
  unitPrice: 0,
  discount: 0,
});

export const InvoiceEditor: React.FC<InvoiceEditorProps> = ({
  initialDoc,
  defaultDocType = 'INVOICE',
  existingDocs,
  catalog,
  contacts,
  settings,
  onSave,
  onSaveAndPreview,
  onAddCatalogItem,
  onCancel,
}) => {
  const isEditing = Boolean(initialDoc && existingDocs.some((d) => d.id === initialDoc.id));

  const [doc, setDoc] = useState<InvoiceDocument>(() => {
    if (initialDoc) {
      const cloned = JSON.parse(JSON.stringify(initialDoc)) as InvoiceDocument;
      if (cloned.items.length === 0) {
        cloned.items = [createEmptyLineItem()];
      }
      return cloned;
    }
    const today = todayISO();
    return {
      id: generateId('doc'),
      docNumber: generateNextDocNumber(defaultDocType, existingDocs),
      docType: defaultDocType,
      issueDate: today,
      dueDate: addDaysISO(today, 7),
      eventDate: '',
      projectTitle: '',
      contactId: '',
      customerName: '',
      customerCompany: '',
      customerPhone: '',
      customerAddress: '',
      picName: '',
      items: [createEmptyLineItem()],
      discountPercent: 0,
      discountAmount: 0,
      taxPercent: 0,
      shippingCost: 0,
      payments: [],
      productionStatus: 'MENUNGGU',
      notes: settings.defaultNotes,
      terms: settings.defaultTerms,
      createdAt: today,
      updatedAt: today,
    };
  });

  const [catalogSearch, setCatalogSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | ServiceCategory>('Semua');
  const [showCatalogPicker, setShowCatalogPicker] = useState(false);
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [saveAsNewContact, setSaveAsNewContact] = useState(!initialDoc);
  const [savedCatalogIds, setSavedCatalogIds] = useState<Record<string, boolean>>({});
  const [errorMessage, setErrorMessage] = useState('');

  // Quick inline payment entry
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Transfer Bank');
  const [payDate, setPayDate] = useState(todayISO());
  const [payNote, setPayNote] = useState('DP Pembayaran');

  const totals = useMemo(() => calculateInvoiceTotals(doc), [doc]);
  const statusMeta = PAYMENT_STATUS_META[totals.paymentStatus];

  const filteredCatalog = useMemo(() => {
    return catalog.filter((item) => {
      const matchCat = selectedCategory === 'Semua' || item.category === selectedCategory;
      const q = catalogSearch.trim().toLowerCase();
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.defaultSpec.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [catalog, selectedCategory, catalogSearch]);

  const handleDocTypeChange = (newType: DocumentType) => {
    setDoc((prev) => ({
      ...prev,
      docType: newType,
      docNumber: isEditing ? prev.docNumber : generateNextDocNumber(newType, existingDocs),
    }));
  };

  const handleSelectContact = (contactId: string) => {
    const found = contacts.find((c) => c.id === contactId);
    if (!found) {
      setDoc((prev) => ({ ...prev, contactId: '' }));
      return;
    }
    setDoc((prev) => ({
      ...prev,
      contactId: found.id,
      customerName: found.name,
      customerCompany: found.company || '',
      customerPhone: found.phone,
      customerAddress: found.address || '',
      picName: found.name,
    }));
    setSaveAsNewContact(false);
  };

  const addCatalogItem = (item: CatalogItem) => {
    const price =
      doc.docType === 'PURCHASE' && item.purchasePrice
        ? item.purchasePrice
        : item.unitPrice;
    const newLine: LineItem = {
      id: generateId('li'),
      catalogId: item.id,
      name: item.name,
      category: item.category,
      spec: item.defaultSpec,
      qty: 1,
      unit: item.unit,
      unitPrice: price,
      discount: 0,
    };
    setDoc((prev) => {
      const onlyBlankPlaceholder =
        prev.items.length === 1 &&
        !prev.items[0].name.trim() &&
        prev.items[0].unitPrice === 0 &&
        !prev.items[0].spec.trim();
      return {
        ...prev,
        items: onlyBlankPlaceholder ? [newLine] : [...prev.items, newLine],
      };
    });
  };

  const addCustomLineItem = () => {
    setDoc((prev) => ({ ...prev, items: [...prev.items, createEmptyLineItem()] }));
  };

  const handleSaveLineToCatalog = (item: LineItem) => {
    if (!onAddCatalogItem || !item.name.trim()) return;
    const newCat: CatalogItem = {
      id: generateId('cat'),
      name: item.name.trim(),
      category: item.category,
      defaultSpec: item.spec.trim(),
      unit: item.unit.trim() || 'pcs',
      unitPrice: doc.docType === 'PURCHASE' ? 0 : item.unitPrice,
      purchasePrice: doc.docType === 'PURCHASE' ? item.unitPrice : undefined,
    };
    onAddCatalogItem(newCat);
    setSavedCatalogIds((prev) => ({ ...prev, [item.id]: true }));
  };

  const updateLineItem = (id: string, patch: Partial<LineItem>) => {
    setDoc((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }));
  };

  const removeLineItem = (id: string) => {
    setDoc((prev) => ({
      ...prev,
      items: prev.items.filter((it) => it.id !== id),
    }));
  };

  const handleAddInlinePayment = () => {
    const numeric = Math.max(0, Number(payAmount) || 0);
    if (numeric <= 0) return;
    const newPayment: PaymentRecord = {
      id: generateId('pay'),
      date: payDate,
      amount: numeric,
      method: payMethod,
      note: payNote.trim() || undefined,
    };
    setDoc((prev) => ({ ...prev, payments: [...prev.payments, newPayment] }));
    setPayAmount('');
  };

  const handleRemovePayment = (paymentId: string) => {
    setDoc((prev) => ({
      ...prev,
      payments: prev.payments.filter((p) => p.id !== paymentId),
    }));
  };

  const prepareSavePayload = (): { finalDoc: InvoiceDocument; newContact?: Contact } => {
    const now = todayISO();
    let newContact: Contact | undefined;
    let contactId = doc.contactId;

    if (!contactId && saveAsNewContact && doc.customerName.trim()) {
      newContact = {
        id: generateId('con'),
        name: doc.customerName.trim(),
        company: doc.customerCompany?.trim() || undefined,
        phone: doc.customerPhone.trim(),
        address: doc.customerAddress?.trim() || undefined,
        role: doc.docType === 'PURCHASE' ? 'VENDOR' : 'PELANGGAN',
        createdAt: now,
      };
      contactId = newContact.id;
    }

    const validItems = doc.items
      .filter((it) => it.name.trim() || it.unitPrice > 0)
      .map((it) => ({
        ...it,
        name: it.name.trim() || 'Layanan / Produk Custom',
      }));

    // Include pending inline payment if user typed an amount without clicking "+ Tambahkan"
    const pendingNumericPay = Math.max(0, Number(payAmount) || 0);
    const payments =
      pendingNumericPay > 0
        ? [
            ...doc.payments,
            {
              id: generateId('pay'),
              date: payDate,
              amount: pendingNumericPay,
              method: payMethod,
              note: payNote.trim() || undefined,
            },
          ]
        : doc.payments;

    const finalDoc: InvoiceDocument = {
      ...doc,
      contactId,
      customerName: doc.customerName.trim() || 'Pelanggan Umum',
      projectTitle:
        doc.projectTitle.trim() ||
        (validItems[0]?.name ? `Order ${validItems[0].name}` : 'Transaksi MFU PRODUCTION'),
      items: validItems,
      payments,
      updatedAt: now,
    };

    return { finalDoc, newContact };
  };

  const handleSaveClick = (andPreview = false) => {
    setErrorMessage('');
    if (!doc.customerName.trim()) {
      setErrorMessage('Mohon isi Nama Pelanggan / Vendor terlebih dahulu.');
      return;
    }
    const validItems = doc.items.filter((it) => it.name.trim() || it.unitPrice > 0);
    if (validItems.length === 0) {
      setErrorMessage('Isi minimal 1 item layanan atau produk (nama item atau harga).');
      return;
    }
    const { finalDoc, newContact } = prepareSavePayload();
    if (andPreview) {
      onSaveAndPreview(finalDoc, newContact);
    } else {
      onSave(finalDoc, newContact);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#11141d] border border-zinc-800/80 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onCancel}
            className="p-2 rounded-xl bg-zinc-800/80 hover:bg-zinc-700 text-zinc-200 transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-lg font-bold text-zinc-100">
              {isEditing ? `Edit ${doc.docNumber}` : 'Buat Dokumen Transaksi Baru'}
            </h2>
            <p className="text-xs text-zinc-400">
              Invoice Pembayaran, Form Pemesanan Jasa, atau Invoice Pembelian Vendor
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowLivePreview((v) => !v)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition ${
              showLivePreview
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                : 'bg-zinc-900 text-zinc-300 border-zinc-700 hover:bg-zinc-800'
            }`}
          >
            <Eye className="w-4 h-4" />
            {showLivePreview ? 'Tutup Preview A4' : 'Live Preview A4'}
          </button>

          <button
            type="button"
            onClick={() => handleSaveClick(false)}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-100 flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            Simpan
          </button>

          <button
            type="button"
            onClick={() => handleSaveClick(true)}
            className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-950 gold-gradient-bg hover:brightness-110 flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
          >
            <Printer className="w-4 h-4" />
            Simpan & Cetak / PDF
          </button>
        </div>
      </div>

      {/* Main Layout */}
      {errorMessage && (
        <div className="bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-semibold px-4 py-3 rounded-xl">
          {errorMessage}
        </div>
      )}
      <div
        className={`grid gap-6 ${
          showLivePreview ? 'grid-cols-1 xl:grid-cols-12' : 'grid-cols-1'
        }`}
      >
        {/* Form Column */}
        <div className={`${showLivePreview ? 'xl:col-span-7' : ''} space-y-6`}>
          {/* Document Type & Meta */}
          <div className="bg-[#11141d] border border-zinc-800/80 rounded-2xl p-5 space-y-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-amber-400 mb-2.5">
                1. Jenis Dokumen Transaksi
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(['INVOICE', 'ORDER', 'PURCHASE'] as DocumentType[]).map((t) => {
                  const meta = DOC_TYPE_LABELS[t];
                  const active = doc.docType === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => handleDocTypeChange(t)}
                      className={`p-3 rounded-xl border text-left transition ${
                        active
                          ? 'bg-amber-500/15 border-amber-500 text-amber-200'
                          : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                      }`}
                    >
                      <p className="text-xs font-bold">{meta.title}</p>
                      <p className="text-[11px] opacity-75 mt-0.5">
                        {t === 'INVOICE' && 'Tagihan & pembayaran jasa/produk klien'}
                        {t === 'ORDER' && 'Surat pemesanan & jadwal produksi'}
                        {t === 'PURCHASE' && 'Pembelian bahan baku / vendor / subkon'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Nomor Dokumen
                </label>
                <input
                  type="text"
                  value={doc.docNumber}
                  onChange={(e) => setDoc((p) => ({ ...p, docNumber: e.target.value }))}
                  className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3 py-2 text-sm font-mono text-zinc-100 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Tanggal Terbit
                </label>
                <input
                  type="date"
                  value={doc.issueDate}
                  onChange={(e) => setDoc((p) => ({ ...p, issueDate: e.target.value }))}
                  className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3 py-2 text-sm text-zinc-100 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Jatuh Tempo Bayar
                </label>
                <input
                  type="date"
                  value={doc.dueDate}
                  onChange={(e) => setDoc((p) => ({ ...p, dueDate: e.target.value }))}
                  className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3 py-2 text-sm text-zinc-100 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Tanggal Acara / Deadline
                </label>
                <input
                  type="date"
                  value={doc.eventDate || ''}
                  onChange={(e) => setDoc((p) => ({ ...p, eventDate: e.target.value }))}
                  className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3 py-2 text-sm text-zinc-100 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Judul Proyek / Nama Event / Keperluan
                </label>
                <input
                  type="text"
                  value={doc.projectTitle}
                  onChange={(e) => setDoc((p) => ({ ...p, projectTitle: e.target.value }))}
                  placeholder="Contoh: Dokumentasi Seminar & Cetak 100 Lanyard ID Card"
                  className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Status Produksi / Pengerjaan
                </label>
                <select
                  value={doc.productionStatus}
                  onChange={(e) =>
                    setDoc((p) => ({
                      ...p,
                      productionStatus: e.target.value as ProductionStatus,
                    }))
                  }
                  className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3 py-2 text-sm text-zinc-100 outline-none"
                >
                  {(Object.keys(PRODUCTION_STATUS_META) as ProductionStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {PRODUCTION_STATUS_META[st].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Partner / Client / Vendor Info */}
          <div className="bg-[#11141d] border border-zinc-800/80 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="text-xs font-bold uppercase tracking-wider text-amber-400">
                2. Data {doc.docType === 'PURCHASE' ? 'Vendor / Supplier' : 'Pelanggan / Pemesan'}
              </label>
              <div className="flex items-center gap-2">
                <select
                  value={doc.contactId || ''}
                  onChange={(e) => handleSelectContact(e.target.value)}
                  className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-zinc-200 outline-none"
                >
                  <option value="">-- Pilih dari Buku Kontak --</option>
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      [{c.role}] {c.name} {c.company ? `(${c.company})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Nama {doc.docType === 'PURCHASE' ? 'Vendor / Toko' : 'Pelanggan'} *
                </label>
                <input
                  type="text"
                  required
                  value={doc.customerName}
                  onChange={(e) =>
                    setDoc((p) => ({
                      ...p,
                      customerName: e.target.value,
                      contactId: e.target.value === '' ? '' : p.contactId,
                    }))
                  }
                  placeholder="Nama lengkap atau instansi"
                  className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Perusahaan / Instansi / Komunitas
                </label>
                <input
                  type="text"
                  value={doc.customerCompany || ''}
                  onChange={(e) => setDoc((p) => ({ ...p, customerCompany: e.target.value }))}
                  placeholder="Opsional"
                  className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  No. WhatsApp / Telepon
                </label>
                <input
                  type="text"
                  value={doc.customerPhone}
                  onChange={(e) => setDoc((p) => ({ ...p, customerPhone: e.target.value }))}
                  placeholder="0812-xxxx-xxxx"
                  className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Nama PIC (Penanggung Jawab)
                </label>
                <input
                  type="text"
                  value={doc.picName || ''}
                  onChange={(e) => setDoc((p) => ({ ...p, picName: e.target.value }))}
                  placeholder="Nama PIC tanda tangan"
                  className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Alamat Lengkap / Lokasi Pengiriman / Acara
              </label>
              <input
                type="text"
                value={doc.customerAddress || ''}
                onChange={(e) => setDoc((p) => ({ ...p, customerAddress: e.target.value }))}
                placeholder="Jl. ..."
                className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
              />
            </div>

            {!doc.contactId && doc.customerName.trim() && (
              <label className="inline-flex items-center gap-2 text-xs text-amber-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveAsNewContact}
                  onChange={(e) => setSaveAsNewContact(e.target.checked)}
                  className="rounded border-zinc-700 bg-zinc-900 text-amber-500"
                />
                <UserPlus className="w-3.5 h-3.5" />
                Simpan kontak ini otomatis ke Daftar Pelanggan/Vendor
              </label>
            )}
          </div>

          {/* Line Items Table (Direct Manual Input First) */}
          <div className="bg-[#11141d] border border-zinc-800/80 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  3. Input Item Pesanan / Tagihan Manual ({doc.items.length})
                </span>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Ketik langsung nama layanan/produk & harga di bawah, atau ambil dari katalog
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowCatalogPicker((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition ${
                    showCatalogPicker
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                      : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-700'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Ambil dari Katalog
                  {showCatalogPicker ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={addCustomLineItem}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-xs font-semibold text-amber-300 flex items-center gap-1.5"
                >
                  <PackagePlus className="w-3.5 h-3.5" />
                  + Tambah Baris Manual
                </button>
              </div>
            </div>

            {showCatalogPicker && (
              <div className="bg-zinc-900/70 border border-amber-500/25 rounded-xl p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(['Semua', ...SERVICE_CATEGORIES] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                          selectedCategory === cat
                            ? 'bg-amber-500 text-zinc-950'
                            : 'bg-zinc-950 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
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
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                      placeholder="Cari layanan/produk..."
                      className="bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl pl-8 pr-3 py-1 text-xs text-zinc-100 outline-none w-48"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                  {filteredCatalog.map((item) => {
                    const shownPrice =
                      doc.docType === 'PURCHASE' && item.purchasePrice
                        ? item.purchasePrice
                        : item.unitPrice;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => addCatalogItem(item)}
                        className="p-2 rounded-xl bg-zinc-950/80 hover:bg-zinc-800 border border-zinc-800 hover:border-amber-500/40 text-left transition group flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-zinc-100 truncate group-hover:text-amber-300">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                            {item.category} • {formatRupiah(shownPrice)} / {item.unit}
                          </p>
                        </div>
                        <span className="p-1 rounded-lg bg-amber-500/10 text-amber-400 group-hover:bg-amber-500 group-hover:text-zinc-950 shrink-0">
                          <Plus className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {doc.items.length === 0 ? (
              <div className="border border-dashed border-zinc-700 rounded-xl p-8 text-center text-zinc-400 text-sm">
                Belum ada item. Klik{' '}
                <strong className="text-amber-300">+ Tambah Baris Manual</strong> atau ambil dari katalog.
              </div>
            ) : (
              <div className="space-y-3">
                {doc.items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3.5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-amber-400 mt-1">
                        #{idx + 1}
                      </span>
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                        <div className="sm:col-span-8">
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) =>
                              updateLineItem(item.id, { name: e.target.value })
                            }
                            placeholder="Ketik Nama Jasa / Produk (mis. Lanyard Tissue 2cm / Cetak 4R)"
                            className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-lg px-3 py-1.5 text-sm font-semibold text-zinc-100 outline-none"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <select
                            value={item.category}
                            onChange={(e) =>
                              updateLineItem(item.id, {
                                category: e.target.value as ServiceCategory,
                              })
                            }
                            className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 outline-none"
                          >
                            {SERVICE_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {onAddCatalogItem && !item.catalogId && item.name.trim() && item.unitPrice > 0 && (
                          <button
                            type="button"
                            onClick={() => handleSaveLineToCatalog(item)}
                            disabled={savedCatalogIds[item.id]}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-amber-300 hover:bg-amber-500/10 disabled:text-emerald-400"
                            title={
                              savedCatalogIds[item.id]
                                ? 'Sudah tersimpan di Katalog'
                                : 'Simpan item ini ke Katalog Layanan'
                            }
                          >
                            {savedCatalogIds[item.id] ? (
                              <Check className="w-4 h-4" />
                            ) : (
                              <BookmarkPlus className="w-4 h-4" />
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeLineItem(item.id)}
                          className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10"
                          title="Hapus Baris"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <input
                        type="text"
                        value={item.spec}
                        onChange={(e) => updateLineItem(item.id, { spec: e.target.value })}
                        placeholder="Spesifikasi (Ukuran, Bahan, Finishing, Durasi Liputan, dll — Opsional)"
                        className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500 rounded-lg px-3 py-1.5 text-xs text-zinc-300 outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end">
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] text-zinc-400 mb-0.5">Qty</label>
                        <input
                          type="number"
                          min={0}
                          value={item.qty === 0 ? '' : item.qty}
                          placeholder="1"
                          onChange={(e) =>
                            updateLineItem(item.id, {
                              qty: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] text-zinc-400 mb-0.5">Satuan</label>
                        <input
                          type="text"
                          value={item.unit}
                          onChange={(e) => updateLineItem(item.id, { unit: e.target.value })}
                          placeholder="pcs/set"
                          className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 outline-none"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[10px] text-zinc-400 mb-0.5">
                          Harga Satuan (Rp)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={item.unitPrice === 0 ? '' : item.unitPrice}
                          placeholder="0"
                          onChange={(e) =>
                            updateLineItem(item.id, {
                              unitPrice: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] text-zinc-400 mb-0.5">
                          Diskon (Rp)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={item.discount === 0 ? '' : item.discount}
                          placeholder="0"
                          onChange={(e) =>
                            updateLineItem(item.id, {
                              discount: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 outline-none"
                        />
                      </div>

                      <div className="col-span-2 sm:col-span-3 text-right">
                        <span className="block text-[10px] text-zinc-400">Subtotal Baris</span>
                        <span className="text-sm font-bold text-amber-300">
                          {formatRupiah(calculateLineTotal(item))}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Totals, Discounts, Payments & Notes */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Payment Tracking */}
            <div className="bg-[#11141d] border border-zinc-800/80 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    4. Pembayaran / DP / Pelunasan
                  </span>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusMeta.badgeClass}`}>
                  {statusMeta.label}
                </span>
              </div>

              {doc.payments.length > 0 && (
                <div className="space-y-2">
                  {doc.payments.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between bg-zinc-900/80 border border-zinc-800 rounded-xl px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-bold text-emerald-300">{formatRupiah(p.amount)}</p>
                        <p className="text-zinc-400 text-[11px]">
                          {p.date} • {p.method} {p.note ? `— ${p.note}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemovePayment(p.id)}
                        className="p-1 text-zinc-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-zinc-300">
                    Tambah Pembayaran Masuk
                  </span>
                  {totals.remainingBalance > 0 && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setPayAmount(String(Math.round(totals.remainingBalance * 0.5)));
                          setPayNote('DP 50%');
                        }}
                        className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-amber-300 hover:bg-zinc-700"
                      >
                        DP 50%
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPayAmount(String(totals.remainingBalance));
                          setPayNote('Lunas');
                        }}
                        className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                      >
                        Isi Lunas
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    placeholder="Nominal (Rp)"
                    className="bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 outline-none"
                  />
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                    className="bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 outline-none"
                  >
                    <option value="Transfer Bank">Transfer Bank</option>
                    <option value="QRIS">QRIS</option>
                    <option value="Tunai">Tunai</option>
                    <option value="E-Wallet">E-Wallet</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 outline-none"
                  />
                  <input
                    type="text"
                    value={payNote}
                    onChange={(e) => setPayNote(e.target.value)}
                    placeholder="Ket. (mis. DP 50%)"
                    className="bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleAddInlinePayment}
                  className="w-full py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-bold"
                >
                  + Tambahkan ke Riwayat Bayar
                </button>
              </div>
            </div>

            {/* Adjustments & Summary */}
            <div className="bg-[#11141d] border border-zinc-800/80 rounded-2xl p-5 space-y-3.5">
              <span className="block text-xs font-bold uppercase tracking-wider text-amber-400">
                5. Ringkasan Biaya & Pajak
              </span>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Diskon Global (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={doc.discountPercent === 0 ? '' : doc.discountPercent}
                    placeholder="0"
                    onChange={(e) =>
                      setDoc((p) => ({
                        ...p,
                        discountPercent: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Potongan Harga (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={doc.discountAmount === 0 ? '' : doc.discountAmount}
                    placeholder="0"
                    onChange={(e) =>
                      setDoc((p) => ({
                        ...p,
                        discountAmount: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">PPN / Pajak (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={doc.taxPercent === 0 ? '' : doc.taxPercent}
                    placeholder="0"
                    onChange={(e) =>
                      setDoc((p) => ({
                        ...p,
                        taxPercent: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Ongkir / Biaya Tambahan (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={doc.shippingCost === 0 ? '' : doc.shippingCost}
                    placeholder="0"
                    onChange={(e) =>
                      setDoc((p) => ({
                        ...p,
                        shippingCost: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 outline-none"
                  />
                </div>
              </div>

              <div className="border-t border-zinc-800 pt-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-zinc-400">
                  <span>Subtotal Item</span>
                  <span className="text-zinc-200">{formatRupiah(totals.subtotal)}</span>
                </div>
                {totals.totalDiscount > 0 && (
                  <div className="flex justify-between text-rose-400">
                    <span>Total Diskon</span>
                    <span>-{formatRupiah(totals.totalDiscount)}</span>
                  </div>
                )}
                {totals.taxAmount > 0 && (
                  <div className="flex justify-between text-zinc-400">
                    <span>PPN ({doc.taxPercent}%)</span>
                    <span className="text-zinc-200">{formatRupiah(totals.taxAmount)}</span>
                  </div>
                )}
                {doc.shippingCost > 0 && (
                  <div className="flex justify-between text-zinc-400">
                    <span>Ongkir / Tambahan</span>
                    <span className="text-zinc-200">{formatRupiah(doc.shippingCost)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-extrabold text-amber-300 border-t border-zinc-800 pt-2">
                  <span>TOTAL TAGIHAN</span>
                  <span>{formatRupiah(totals.grandTotal)}</span>
                </div>
                <div className="flex justify-between text-emerald-400">
                  <span>Total Dibayar</span>
                  <span className="font-bold">{formatRupiah(totals.totalPaid)}</span>
                </div>
                <div className="flex justify-between font-bold text-zinc-100">
                  <span>Sisa Tagihan</span>
                  <span className={totals.remainingBalance > 0 ? 'text-rose-400' : 'text-emerald-400'}>
                    {formatRupiah(totals.remainingBalance)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Notes & Terms */}
          <div className="bg-[#11141d] border border-zinc-800/80 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Catatan untuk Klien / Vendor
              </label>
              <textarea
                rows={3}
                value={doc.notes}
                onChange={(e) => setDoc((p) => ({ ...p, notes: e.target.value }))}
                className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl p-3 text-xs text-zinc-100 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Syarat & Ketentuan
              </label>
              <textarea
                rows={3}
                value={doc.terms}
                onChange={(e) => setDoc((p) => ({ ...p, terms: e.target.value }))}
                className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl p-3 text-xs text-zinc-100 outline-none"
              />
            </div>
          </div>
        </div>

        {/* Live A4 Preview Side Panel */}
        {showLivePreview && (
          <div className="xl:col-span-5">
            <div className="sticky top-4 bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3 max-h-[85vh] overflow-y-auto">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400 mb-2 px-1">
                Pratinjau Dokumen ({settings.defaultPaperSize || 'A4'}) Real-Time
              </p>
              <div className="origin-top scale-[0.72] sm:scale-[0.82] xl:scale-[0.65] 2xl:scale-[0.75] w-[135%] sm:w-[120%] xl:w-[152%] 2xl:w-[132%] origin-top-left">
                <PrintableDocument
                  doc={doc}
                  settings={settings}
                  mode="document"
                  paperSize={settings.defaultPaperSize || 'A4'}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
