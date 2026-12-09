import React, { useMemo } from 'react';
import {
  TrendingUp,
  Wallet,
  Clock,
  ShoppingBag,
  FilePlus2,
  ClipboardList,
  Truck,
  Eye,
  ArrowUpRight,
  Camera,
  CreditCard,
  Award,
  Image as ImageIcon,
  Frame,
  Zap,
} from 'lucide-react';
import { DocumentType, InvoiceDocument, ServiceCategory } from '../types';
import {
  calculateInvoiceTotals,
  calculateLineTotal,
  DOC_TYPE_LABELS,
  PAYMENT_STATUS_META,
  PRODUCTION_STATUS_META,
} from '../utils/calculations';
import { formatRupiah, formatShortDateID } from '../utils/formatters';

interface DashboardViewProps {
  documents: InvoiceDocument[];
  onCreateNew: (type: DocumentType) => void;
  onQuickManual: (type?: DocumentType) => void;
  onPreview: (doc: InvoiceDocument) => void;
  onOpenPayment: (doc: InvoiceDocument) => void;
  onNavigateDocuments: () => void;
}

const CATEGORY_ICONS: Record<ServiceCategory, React.ReactNode> = {
  Dokumentasi: <Camera className="w-4 h-4 text-amber-400" />,
  'ID Card': <CreditCard className="w-4 h-4 text-sky-400" />,
  Lanyard: <Award className="w-4 h-4 text-emerald-400" />,
  'Cetak Foto': <ImageIcon className="w-4 h-4 text-pink-400" />,
  'Bingkai Foto': <Frame className="w-4 h-4 text-purple-400" />,
  Lainnya: <ShoppingBag className="w-4 h-4 text-zinc-400" />,
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  documents,
  onCreateNew,
  onQuickManual,
  onPreview,
  onOpenPayment,
  onNavigateDocuments,
}) => {
  const stats = useMemo(() => {
    let totalSales = 0;
    let totalCollected = 0;
    let totalReceivable = 0;
    let totalPurchases = 0;
    let activeOrders = 0;

    const categoryRevenue: Record<ServiceCategory, number> = {
      Dokumentasi: 0,
      'ID Card': 0,
      Lanyard: 0,
      'Cetak Foto': 0,
      'Bingkai Foto': 0,
      Lainnya: 0,
    };

    for (const d of documents) {
      const t = calculateInvoiceTotals(d);
      if (d.docType === 'PURCHASE') {
        totalPurchases += t.grandTotal;
      } else {
        totalSales += t.grandTotal;
        totalCollected += t.totalPaid;
        totalReceivable += t.remainingBalance;
        if (d.productionStatus !== 'SELESAI') {
          activeOrders += 1;
        }
        for (const item of d.items) {
          categoryRevenue[item.category] =
            (categoryRevenue[item.category] || 0) + calculateLineTotal(item);
        }
      }
    }

    return {
      totalSales,
      totalCollected,
      totalReceivable,
      totalPurchases,
      activeOrders,
      categoryRevenue,
    };
  }, [documents]);

  const recentDocs = useMemo(
    () => [...documents].sort((a, b) => b.issueDate.localeCompare(a.issueDate)).slice(0, 6),
    [documents]
  );

  const pendingPayments = useMemo(
    () =>
      documents
        .filter((d) => d.docType !== 'PURCHASE')
        .map((d) => ({ doc: d, totals: calculateInvoiceTotals(d) }))
        .filter((x) => x.totals.remainingBalance > 0)
        .slice(0, 4),
    [documents]
  );

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-amber-500/25 bg-gradient-to-br from-[#161925] via-[#11141e] to-[#0c0e15] p-6">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <img
              src="/mfu-logo.webp"
              alt="MFU PRODUCTION"
              className="h-16 sm:h-20 w-auto object-contain shrink-0"
            />
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
                Studio & Percetakan Terpadu
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-zinc-100 mt-0.5">
                Pusat Invoice, Pemesanan & Pembayaran
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-xl">
                Kelola dokumentasi event, pembuatan ID Card, lanyard printing, cetak foto, bingkai
                foto, hingga pembelian bahan vendor dalam satu sistem.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => onQuickManual('INVOICE')}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-zinc-950 gold-gradient-bg hover:brightness-110 flex items-center gap-2 shadow-lg shadow-amber-500/20"
            >
              <Zap className="w-4 h-4" />
              Input Manual Cepat
            </button>
            <button
              onClick={() => onCreateNew('INVOICE')}
              className="px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 flex items-center gap-2"
            >
              <FilePlus2 className="w-4 h-4" />
              + Invoice Lengkap
            </button>
            <button
              onClick={() => onCreateNew('ORDER')}
              className="px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 flex items-center gap-2"
            >
              <ClipboardList className="w-4 h-4" />
              + Form Pemesanan
            </button>
            <button
              onClick={() => onCreateNew('PURCHASE')}
              className="px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-purple-500/15 hover:bg-purple-500/25 text-purple-300 border border-purple-500/30 flex items-center gap-2"
            >
              <Truck className="w-4 h-4" />
              + Invoice Pembelian
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#11141d] border border-zinc-800/80 rounded-2xl p-5">
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs font-semibold text-zinc-400 leading-snug">Total Omzet Penjualan</span>
            <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400 shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-zinc-100 mt-3">
            {formatRupiah(stats.totalSales)}
          </p>
          <p className="text-[11px] text-zinc-500 mt-1">
            Dari Invoice & Surat Pemesanan klien
          </p>
        </div>

        <div className="bg-[#11141d] border border-zinc-800/80 rounded-2xl p-5">
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs font-semibold text-zinc-400 leading-snug">Pembayaran Masuk</span>
            <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400 shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-emerald-400 mt-3">
            {formatRupiah(stats.totalCollected)}
          </p>
          <p className="text-[11px] text-zinc-500 mt-1">
            Total DP & pelunasan terverifikasi
          </p>
        </div>

        <div className="bg-[#11141d] border border-zinc-800/80 rounded-2xl p-5">
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs font-semibold text-zinc-400 leading-snug">Sisa Tagihan (Piutang)</span>
            <div className="p-2 rounded-xl bg-rose-500/15 text-rose-400 shrink-0">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-rose-400 mt-3">
            {formatRupiah(stats.totalReceivable)}
          </p>
          <p className="text-[11px] text-zinc-500 mt-1">
            {stats.activeOrders} pesanan masih dalam proses
          </p>
        </div>

        <div className="bg-[#11141d] border border-zinc-800/80 rounded-2xl p-5">
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs font-semibold text-zinc-400 leading-snug">Pembelian Bahan / Vendor</span>
            <div className="p-2 rounded-xl bg-purple-500/15 text-purple-400 shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-purple-300 mt-3">
            {formatRupiah(stats.totalPurchases)}
          </p>
          <p className="text-[11px] text-zinc-500 mt-1">
            Pengadaan PVC, lanyard, frame & cetak
          </p>
        </div>
      </div>

      {/* Middle Section: Category Breakdown + Pending Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-[#11141d] border border-zinc-800/80 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-zinc-100">
            Kontribusi Layanan MFU PRODUCTION
          </h3>
          <div className="space-y-3">
            {(Object.keys(stats.categoryRevenue) as ServiceCategory[]).map((cat) => {
              const val = stats.categoryRevenue[cat];
              const maxVal = Math.max(1, ...Object.values(stats.categoryRevenue));
              const pct = Math.round((val / maxVal) * 100);
              return (
                <div key={cat} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-zinc-200 font-medium">
                      {CATEGORY_ICONS[cat]}
                      <span>{cat}</span>
                    </div>
                    <span className="font-bold text-zinc-100">{formatRupiah(val)}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-500"
                      style={{ width: `${val > 0 ? Math.max(6, pct) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#11141d] border border-zinc-800/80 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-100">
              Menunggu Pembayaran / Pelunasan
            </h3>
            <button
              onClick={onNavigateDocuments}
              className="text-xs font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1"
            >
              Lihat Semua <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {pendingPayments.length === 0 ? (
            <div className="text-center py-8 text-xs text-zinc-500">
              Belum ada tagihan klien yang menunggu pembayaran.
            </div>
          ) : (
            <div className="space-y-2.5">
              {pendingPayments.map(({ doc, totals }) => {
                const st = PAYMENT_STATUS_META[totals.paymentStatus];
                return (
                  <div
                    key={doc.id}
                    className="flex flex-wrap items-center justify-between gap-3 bg-zinc-900/70 border border-zinc-800 rounded-xl p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono font-bold text-amber-300">
                          {doc.docNumber}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${st.badgeClass}`}
                        >
                          {st.label}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-zinc-100 mt-1 truncate">
                        {doc.customerName} — {doc.projectTitle}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        Jatuh tempo: {formatShortDateID(doc.dueDate)} • Sudah bayar:{' '}
                        {formatRupiah(totals.totalPaid)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="text-right mr-2">
                        <span className="block text-[10px] text-zinc-400">Sisa Tagihan</span>
                        <span className="text-sm font-extrabold text-rose-400">
                          {formatRupiah(totals.remainingBalance)}
                        </span>
                      </div>
                      <button
                        onClick={() => onOpenPayment(doc)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30"
                      >
                        Bayar
                      </button>
                      <button
                        onClick={() => onPreview(doc)}
                        className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
                        title="Pratinjau & Cetak"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Transactions Table */}
      <div className="bg-[#11141d] border border-zinc-800/80 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-zinc-100">Transaksi Terbaru</h3>
          <button
            onClick={onNavigateDocuments}
            className="text-xs font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1"
          >
            Kelola Semua Transaksi <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-zinc-400 border-b border-zinc-800">
                <th className="pb-3 pr-3 font-semibold">No. Dokumen</th>
                <th className="pb-3 pr-3 font-semibold">Jenis</th>
                <th className="pb-3 pr-3 font-semibold">Klien / Vendor</th>
                <th className="pb-3 pr-3 font-semibold">Tanggal</th>
                <th className="pb-3 pr-3 font-semibold">Produksi</th>
                <th className="pb-3 pr-3 font-semibold">Pembayaran</th>
                <th className="pb-3 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {recentDocs.map((d) => {
                const t = calculateInvoiceTotals(d);
                const typeMeta = DOC_TYPE_LABELS[d.docType];
                const payMeta = PAYMENT_STATUS_META[t.paymentStatus];
                const prodMeta = PRODUCTION_STATUS_META[d.productionStatus];
                return (
                  <tr
                    key={d.id}
                    onClick={() => onPreview(d)}
                    className="hover:bg-zinc-900/60 cursor-pointer transition"
                  >
                    <td className="py-3 pr-3 font-mono font-bold text-amber-300">
                      {d.docNumber}
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${typeMeta.badgeClass}`}
                      >
                        {typeMeta.short}
                      </span>
                    </td>
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-zinc-100">{d.customerName}</p>
                      <p className="text-[11px] text-zinc-500 truncate max-w-[230px]">
                        {d.projectTitle}
                      </p>
                    </td>
                    <td className="py-3 pr-3 text-zinc-400">{formatShortDateID(d.issueDate)}</td>
                    <td className="py-3 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${prodMeta.badgeClass}`}
                      >
                        {prodMeta.label}
                      </span>
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${payMeta.badgeClass}`}
                      >
                        {payMeta.label}
                      </span>
                    </td>
                    <td className="py-3 text-right font-bold text-zinc-100">
                      {formatRupiah(t.grandTotal)}
                    </td>
                  </tr>
                );
              })}
              {recentDocs.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-zinc-500">
                    <p className="text-xs">Belum ada transaksi invoice, pemesanan, atau pembelian.</p>
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                      <button
                        onClick={() => onQuickManual('INVOICE')}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-950 gold-gradient-bg hover:brightness-110 inline-flex items-center gap-1.5"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        Input Transaksi Manual
                      </button>
                      <button
                        onClick={() => onCreateNew('INVOICE')}
                        className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 inline-flex items-center gap-1.5"
                      >
                        <FilePlus2 className="w-3.5 h-3.5" />
                        Buka Editor Lengkap
                      </button>
                    </div>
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
