import React, { useMemo, useState } from 'react';
import {
  Search,
  Eye,
  Edit3,
  Trash2,
  Copy,
  Wallet,
  FilePlus2,
  ClipboardList,
  Truck,
  Zap,
} from 'lucide-react';
import {
  DocumentType,
  InvoiceDocument,
  PaymentStatus,
  ProductionStatus,
} from '../types';
import {
  calculateInvoiceTotals,
  DOC_TYPE_LABELS,
  PAYMENT_STATUS_META,
  PRODUCTION_STATUS_META,
} from '../utils/calculations';
import { formatRupiah, formatShortDateID } from '../utils/formatters';

interface DocumentsViewProps {
  documents: InvoiceDocument[];
  onCreateNew: (type: DocumentType) => void;
  onQuickManual: (type?: DocumentType) => void;
  onEdit: (doc: InvoiceDocument) => void;
  onDuplicate: (doc: InvoiceDocument) => void;
  onDelete: (docId: string) => void;
  onPreview: (doc: InvoiceDocument) => void;
  onOpenPayment: (doc: InvoiceDocument) => void;
  onUpdateProductionStatus: (docId: string, status: ProductionStatus) => void;
}

export const DocumentsView: React.FC<DocumentsViewProps> = ({
  documents,
  onCreateNew,
  onQuickManual,
  onEdit,
  onDuplicate,
  onDelete,
  onPreview,
  onOpenPayment,
  onUpdateProductionStatus,
}) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | DocumentType>('ALL');
  const [payFilter, setPayFilter] = useState<'ALL' | PaymentStatus>('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...documents]
      .sort((a, b) => b.issueDate.localeCompare(a.issueDate))
      .filter((doc) => {
        if (typeFilter !== 'ALL' && doc.docType !== typeFilter) return false;
        const totals = calculateInvoiceTotals(doc);
        if (payFilter !== 'ALL' && totals.paymentStatus !== payFilter) return false;
        if (!q) return true;
        return (
          doc.docNumber.toLowerCase().includes(q) ||
          doc.customerName.toLowerCase().includes(q) ||
          (doc.customerCompany || '').toLowerCase().includes(q) ||
          doc.projectTitle.toLowerCase().includes(q) ||
          doc.items.some((i) => i.name.toLowerCase().includes(q))
        );
      });
  }, [documents, search, typeFilter, payFilter]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-zinc-100">
            Daftar Invoice, Pemesanan & Pembelian
          </h2>
          <p className="text-xs text-zinc-400">
            Kelola seluruh tagihan klien, order produksi, dan pembelian bahan vendor
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onQuickManual('INVOICE')}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-zinc-950 gold-gradient-bg hover:brightness-110 flex items-center gap-1.5"
          >
            <Zap className="w-4 h-4" />
            Input Manual Cepat
          </button>
          <button
            onClick={() => onCreateNew('INVOICE')}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 flex items-center gap-1.5"
          >
            <FilePlus2 className="w-4 h-4" />
            + Invoice
          </button>
          <button
            onClick={() => onCreateNew('ORDER')}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 flex items-center gap-1.5"
          >
            <ClipboardList className="w-4 h-4" />
            + Pemesanan
          </button>
          <button
            onClick={() => onCreateNew('PURCHASE')}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-purple-500/15 hover:bg-purple-500/25 text-purple-300 border border-purple-500/30 flex items-center gap-1.5"
          >
            <Truck className="w-4 h-4" />
            + Pembelian
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-[#11141d] border border-zinc-800/80 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {([
            ['ALL', 'Semua Dokumen'],
            ['INVOICE', 'Invoice Pembayaran'],
            ['ORDER', 'Form Pemesanan'],
            ['PURCHASE', 'Invoice Pembelian'],
          ] as const).map(([val, label]) => (
            <button
              key={val}
              onClick={() => setTypeFilter(val)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                typeFilter === val
                  ? 'bg-amber-500 text-zinc-950'
                  : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={payFilter}
            onChange={(e) => setPayFilter(e.target.value as 'ALL' | PaymentStatus)}
            className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-zinc-200 outline-none"
          >
            <option value="ALL">Semua Status Bayar</option>
            <option value="PAID">Lunas</option>
            <option value="PARTIAL">DP / Sebagian</option>
            <option value="UNPAID">Belum Bayar</option>
            <option value="OVERDUE">Jatuh Tempo</option>
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nomor, nama, proyek..."
              className="bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl pl-8 pr-3 py-1.5 text-xs text-zinc-100 outline-none w-56"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#11141d] border border-zinc-800/80 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-zinc-900/70 text-left text-zinc-400 border-b border-zinc-800">
                <th className="py-3 px-3 font-semibold whitespace-nowrap">No. Dokumen & Tgl</th>
                <th className="py-3 px-2 font-semibold">Jenis</th>
                <th className="py-3 px-2 font-semibold">Klien / Vendor & Proyek</th>
                <th className="py-3 px-2 font-semibold whitespace-nowrap">Produksi</th>
                <th className="py-3 px-2 font-semibold whitespace-nowrap">Pembayaran</th>
                <th className="py-3 px-2 text-right font-semibold whitespace-nowrap">Total & Sisa</th>
                <th className="py-3 px-3 text-right font-semibold whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {filtered.map((doc) => {
                const totals = calculateInvoiceTotals(doc);
                const typeMeta = DOC_TYPE_LABELS[doc.docType];
                const payMeta = PAYMENT_STATUS_META[totals.paymentStatus];
                return (
                  <tr key={doc.id} className="hover:bg-zinc-900/40 transition">
                    <td className="py-3 px-3 align-top whitespace-nowrap">
                      <p className="font-mono font-bold text-amber-300">{doc.docNumber}</p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        Terbit: {formatShortDateID(doc.issueDate)}
                      </p>
                      {doc.eventDate && (
                        <p className="text-[11px] text-sky-400/90">
                          Acara: {formatShortDateID(doc.eventDate)}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-2 align-top whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${typeMeta.badgeClass}`}
                      >
                        {typeMeta.short}
                      </span>
                    </td>
                    <td className="py-3 px-2 align-top max-w-[165px]">
                      <p className="font-bold text-zinc-100 truncate">{doc.customerName}</p>
                      {doc.customerCompany && (
                        <p className="text-[11px] text-zinc-400 truncate">{doc.customerCompany}</p>
                      )}
                      <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                        {doc.projectTitle}
                      </p>
                    </td>
                    <td className="py-3 px-2 align-top">
                      <select
                        value={doc.productionStatus}
                        onChange={(e) =>
                          onUpdateProductionStatus(doc.id, e.target.value as ProductionStatus)
                        }
                        className="bg-zinc-950 border border-zinc-700 rounded-lg px-1.5 py-1 text-[11px] text-zinc-200 outline-none max-w-[112px]"
                      >
                        {(Object.keys(PRODUCTION_STATUS_META) as ProductionStatus[]).map((s) => (
                          <option key={s} value={s}>
                            {PRODUCTION_STATUS_META[s].label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-2 align-top whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${payMeta.badgeClass}`}
                      >
                        {payMeta.label}
                      </span>
                      <p className="text-[11px] text-zinc-400 mt-1">
                        Masuk: {formatRupiah(totals.totalPaid)}
                      </p>
                    </td>
                    <td className="py-3 px-2 align-top text-right whitespace-nowrap">
                      <p className="font-extrabold text-zinc-100">
                        {formatRupiah(totals.grandTotal)}
                      </p>
                      {totals.remainingBalance > 0 ? (
                        <p className="text-[11px] font-semibold text-rose-400 mt-0.5">
                          Sisa: {formatRupiah(totals.remainingBalance)}
                        </p>
                      ) : (
                        <p className="text-[11px] text-emerald-400 mt-0.5">Terbayar penuh</p>
                      )}
                    </td>
                    <td className="py-3 px-3 align-top whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => onPreview(doc)}
                          className="p-1.5 rounded-lg bg-amber-500/15 text-amber-300 hover:bg-amber-500 hover:text-zinc-950 transition"
                          title="Pratinjau, Kwitansi & Cetak PDF"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {totals.remainingBalance > 0 && (
                          <button
                            onClick={() => onOpenPayment(doc)}
                            className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500 hover:text-zinc-950 transition"
                            title="Catat Pembayaran"
                          >
                            <Wallet className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => onEdit(doc)}
                          className="p-1.5 rounded-lg bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDuplicate(doc)}
                          className="p-1.5 rounded-lg bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                          title="Duplikasi Dokumen"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Hapus dokumen ${doc.docNumber}?`)) {
                              onDelete(doc.id);
                            }
                          }}
                          className="p-1.5 rounded-lg bg-zinc-800 text-zinc-400 hover:bg-rose-500/20 hover:text-rose-400"
                          title="Hapus"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-zinc-500">
                    Tidak ada dokumen yang cocok dengan filter saat ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
