import React from 'react';
import { CompanySettings, InvoiceDocument, PaperSize } from '../types';
import {
  calculateInvoiceTotals,
  calculateLineTotal,
  DOC_TYPE_LABELS,
  PAYMENT_STATUS_META,
} from '../utils/calculations';
import { formatDateID, formatRupiah, terbilangRupiah } from '../utils/formatters';

interface PrintableDocumentProps {
  doc: InvoiceDocument;
  settings: CompanySettings;
  mode?: 'document' | 'receipt';
  paperSize?: PaperSize;
}

export const PrintableDocument: React.FC<PrintableDocumentProps> = ({
  doc,
  settings,
  mode = 'document',
  paperSize = 'A4',
}) => {
  const totals = calculateInvoiceTotals(doc);
  const typeMeta = DOC_TYPE_LABELS[doc.docType];
  const statusMeta = PAYMENT_STATUS_META[totals.paymentStatus];
  // Exact 96dpi page width matching @page (A4: 210mm=794px, F4: 215mm=813px)
  // with 10mm (38px) padding so inner printable area (190mm / 195mm) matches print 1:1
  const sheetDimensionsClass =
    paperSize === 'F4'
      ? 'max-w-[813px] min-h-[1247px]'
      : 'max-w-[794px] min-h-[1123px]';

  if (mode === 'receipt') {
    const amountForReceipt =
      totals.totalPaid > 0 ? totals.totalPaid : totals.grandTotal;
    return (
      <div
        className={`a4-sheet bg-white text-zinc-900 w-full ${sheetDimensionsClass} mx-auto px-6 py-7 sm:p-[38px] rounded-xl shadow-2xl border border-zinc-200 relative overflow-hidden`}
      >
        {/* Decorative Gold Top Bar */}
        <div className="print-top-bar h-2 w-full bg-gradient-to-r from-[#b8860b] via-[#e6c35c] to-[#9c7821] sm:absolute sm:top-0 sm:left-0 print:static print:mb-4 rounded-t" />

        {/* Header */}
        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] print:grid-cols-[minmax(0,1fr)_auto] gap-5 items-start border-b-2 border-amber-500/40 pb-5 mt-1">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="bg-[#11141d] px-3 py-2 rounded-xl border border-amber-500/40 shrink-0 shadow-sm">
              <img
                src="/mfu-logo.webp"
                alt={settings.companyName}
                className="h-14 w-auto object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-widest text-amber-700 leading-snug">
                {settings.tagline}
              </p>
              <p className="text-[11px] text-zinc-600 mt-1 leading-relaxed break-words">
                {settings.address}
              </p>
              <p className="text-[11px] text-zinc-600 mt-0.5 break-words">
                Telp/WA: {settings.phone} • {settings.email}
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right print:text-right shrink-0">
            <span className="inline-block px-3 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase bg-amber-100 text-amber-800 border border-amber-300">
              BUKTI PEMBAYARAN RESMI
            </span>
            <h1 className="text-xl font-extrabold tracking-tight text-zinc-900 mt-2">
              KWITANSI
            </h1>
            <p className="text-xs text-zinc-500 mt-0.5 whitespace-nowrap">
              Ref Dokumen:{' '}
              <span className="font-semibold text-zinc-800">{doc.docNumber}</span>
            </p>
          </div>
        </div>

        {/* Receipt Body */}
        <div className="mt-6 space-y-4 text-sm">
          <div className="grid grid-cols-12 gap-3 py-2 border-b border-zinc-100">
            <div className="col-span-4 text-zinc-500 font-medium">
              {doc.docType === 'PURCHASE' ? 'Dibayarkan Kepada' : 'Sudah Terima Dari'}
            </div>
            <div className="col-span-8 font-bold text-zinc-900">
              {doc.customerName}
              {doc.customerCompany ? ` — ${doc.customerCompany}` : ''}
            </div>
          </div>

          <div className="grid grid-cols-12 gap-3 py-2 border-b border-zinc-100">
            <div className="col-span-4 text-zinc-500 font-medium">Uang Sejumlah</div>
            <div className="col-span-8">
              <div className="inline-block bg-amber-50 border border-amber-200 px-4 py-2 rounded-lg text-lg font-extrabold text-amber-900">
                {formatRupiah(amountForReceipt)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-3 py-2 border-b border-zinc-100">
            <div className="col-span-4 text-zinc-500 font-medium">Terbilang</div>
            <div className="col-span-8 italic font-semibold text-zinc-800 bg-zinc-50 px-3 py-2 rounded border border-zinc-200">
              # {terbilangRupiah(amountForReceipt)} #
            </div>
          </div>

          <div className="grid grid-cols-12 gap-3 py-2 border-b border-zinc-100">
            <div className="col-span-4 text-zinc-500 font-medium">Untuk Pembayaran</div>
            <div className="col-span-8 text-zinc-800">
              <p className="font-semibold">{doc.projectTitle || 'Layanan MFU PRODUCTION'}</p>
              <ul className="mt-1.5 space-y-0.5 text-xs text-zinc-600 list-disc list-inside">
                {doc.items.map((it) => (
                  <li key={it.id}>
                    {it.name} ({it.qty} {it.unit}) — {formatRupiah(calculateLineTotal(it))}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-3 py-2 border-b border-zinc-100">
            <div className="col-span-4 text-zinc-500 font-medium">Status Tagihan</div>
            <div className="col-span-8 flex flex-wrap items-center gap-4">
              <span
                className="px-3 py-1 rounded text-xs font-extrabold border-2 uppercase tracking-wider"
                style={{
                  color: statusMeta.stampColor,
                  borderColor: statusMeta.stampColor,
                }}
              >
                {statusMeta.stampText}
              </span>
              <span className="text-xs text-zinc-600">
                Total Tagihan: <strong>{formatRupiah(totals.grandTotal)}</strong> • Sisa:{' '}
                <strong className={totals.remainingBalance > 0 ? 'text-rose-600' : 'text-emerald-700'}>
                  {formatRupiah(totals.remainingBalance)}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Payment History Table on Receipt */}
        {doc.payments.length > 0 && (
          <div className="mt-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-2">
              Rincian Pembayaran Masuk
            </h3>
            <table className="w-full text-xs border border-zinc-200 rounded overflow-hidden">
              <thead className="bg-zinc-100 text-zinc-700">
                <tr>
                  <th className="text-left py-2 px-3">Tanggal</th>
                  <th className="text-left py-2 px-3">Metode</th>
                  <th className="text-left py-2 px-3">Referensi / Catatan</th>
                  <th className="text-right py-2 px-3">Nominal</th>
                </tr>
              </thead>
              <tbody>
                {doc.payments.map((p) => (
                  <tr key={p.id} className="border-t border-zinc-200">
                    <td className="py-2 px-3">{formatDateID(p.date)}</td>
                    <td className="py-2 px-3 font-medium">{p.method}</td>
                    <td className="py-2 px-3 text-zinc-600">
                      {[p.reference, p.note].filter(Boolean).join(' — ') || '-'}
                    </td>
                    <td className="py-2 px-3 text-right font-semibold">
                      {formatRupiah(p.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Signature */}
        <div className="mt-10 flex justify-between items-end pt-4">
          <div className="text-xs text-zinc-500 max-w-xs">
            <p className="font-semibold text-zinc-700">Catatan:</p>
            <p className="mt-1">
              Kwitansi ini diterbitkan secara elektronik oleh sistem resmi{' '}
              <strong>{settings.companyName}</strong> dan sah tanpa tanda tangan basah apabila
              pembayaran telah terverifikasi.
            </p>
          </div>
          <div className="text-center min-w-[200px]">
            <p className="text-xs text-zinc-500">
              Diterbitkan tanggal {formatDateID(doc.payments[doc.payments.length - 1]?.date || doc.issueDate)}
            </p>
            <div className="h-16" />
            <p className="font-bold text-sm text-zinc-900 border-t border-zinc-300 pt-1">
              {settings.ownerName}
            </p>
            <p className="text-[11px] text-zinc-500">{settings.companyName}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`a4-sheet bg-white text-zinc-900 w-full ${sheetDimensionsClass} mx-auto px-6 py-7 sm:p-[38px] rounded-xl shadow-2xl border border-zinc-200 relative overflow-hidden`}
    >
      {/* Top Luxury Gold Accent */}
      <div className="print-top-bar h-2 w-full bg-gradient-to-r from-[#a87e1b] via-[#e8c662] to-[#9c7821] sm:absolute sm:top-0 sm:left-0 print:static print:mb-4 rounded-t" />

      {/* Header with Official Logo */}
      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] print:grid-cols-[minmax(0,1fr)_auto] gap-5 items-start pb-5 border-b-2 border-amber-500/40 mt-1">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="bg-[#11141d] px-3 py-2 rounded-xl border border-amber-500/40 shrink-0 shadow-sm">
            <img
              src="/mfu-logo.webp"
              alt={settings.companyName}
              className="h-14 w-auto object-contain"
            />
          </div>
          <div className="min-w-0 pt-0.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-700 leading-snug">
              Dokumentasi • ID Card • Lanyard • Cetak & Bingkai Foto
            </p>
            <p className="text-[11px] text-zinc-600 mt-1 leading-relaxed break-words">
              {settings.address}
            </p>
            <div className="text-[11px] text-zinc-600 mt-1 space-y-0.5 break-words">
              <p>
                WA/Telp: <span className="font-semibold text-zinc-800">{settings.phone}</span> •{' '}
                IG: <span className="font-semibold text-zinc-800">{settings.instagram}</span>
              </p>
              <p>
                Email: {settings.email}
                {settings.npwp ? ` • NPWP: ${settings.npwp}` : ''}
              </p>
            </div>
          </div>
        </div>

        <div className="text-left sm:text-right print:text-right shrink-0">
          <div className="inline-block px-3 py-1 rounded bg-zinc-900 text-amber-300 text-[11px] font-bold tracking-widest uppercase">
            {typeMeta.printHeading}
          </div>
          <p className="text-sm font-extrabold text-zinc-900 mt-2 tracking-tight whitespace-nowrap">
            {doc.docNumber}
          </p>
          <div className="mt-1.5 text-[11px] text-zinc-600 space-y-0.5 whitespace-nowrap">
            <p>
              Tgl Terbit: <span className="font-semibold text-zinc-800">{formatDateID(doc.issueDate)}</span>
            </p>
            <p>
              Jatuh Tempo: <span className="font-semibold text-zinc-800">{formatDateID(doc.dueDate)}</span>
            </p>
            {doc.eventDate && (
              <p>
                Jadwal / Deadline:{' '}
                <span className="font-semibold text-amber-800">{formatDateID(doc.eventDate)}</span>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Partner & Project Info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-4 py-4 border-b border-zinc-200 text-xs">
        <div className="bg-zinc-50 rounded-lg p-3.5 border border-zinc-200/80">
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800 mb-1">
            {typeMeta.partnerLabel}
          </p>
          <p className="text-sm font-bold text-zinc-900">{doc.customerName || '-'}</p>
          {doc.customerCompany && (
            <p className="font-semibold text-zinc-700 mt-0.5">{doc.customerCompany}</p>
          )}
          {doc.customerAddress && (
            <p className="text-zinc-600 mt-1 leading-relaxed">{doc.customerAddress}</p>
          )}
          <div className="mt-1.5 text-zinc-700 flex flex-wrap gap-x-4 gap-y-0.5">
            <span>Telp/WA: {doc.customerPhone || '-'}</span>
            {doc.picName && <span>PIC: {doc.picName}</span>}
          </div>
        </div>

        <div className="bg-amber-50/50 rounded-lg p-3.5 border border-amber-200/70 flex flex-col justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800 mb-1">
              Proyek / Keperluan Order
            </p>
            <p className="text-sm font-bold text-zinc-900 leading-snug">
              {doc.projectTitle || 'Pemesanan Jasa & Produk MFU PRODUCTION'}
            </p>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-amber-200/70 pt-2">
            <span className="text-zinc-600">Status Pembayaran:</span>
            <span
              className="px-2.5 py-0.5 rounded font-extrabold border uppercase tracking-wider text-[10px]"
              style={{
                color: statusMeta.stampColor,
                borderColor: statusMeta.stampColor,
              }}
            >
              {statusMeta.stampText}
            </span>
          </div>
        </div>
      </div>

      {/* Line Items Table */}
      <div className="mt-4 overflow-x-auto print:overflow-visible">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-zinc-900 text-amber-200">
              <th className="py-2.5 px-2.5 text-left font-bold rounded-tl-md w-8">No</th>
              <th className="py-2.5 px-2.5 text-left font-bold">Layanan / Produk & Spesifikasi</th>
              <th className="py-2.5 px-2 text-center font-bold w-16 whitespace-nowrap">Qty</th>
              <th className="py-2.5 px-2.5 text-right font-bold w-24 whitespace-nowrap">Harga Satuan</th>
              <th className="py-2.5 px-2 text-right font-bold w-16 whitespace-nowrap">Diskon</th>
              <th className="py-2.5 px-2.5 text-right font-bold rounded-tr-md w-24 whitespace-nowrap">Jumlah</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200">
            {doc.items.map((item, idx) => {
              const lineTotal = calculateLineTotal(item);
              return (
                <tr key={item.id} className="hover:bg-zinc-50/70">
                  <td className="py-2.5 px-2.5 align-top text-zinc-500 font-medium">{idx + 1}</td>
                  <td className="py-2.5 px-2.5 align-top">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-zinc-900">{item.name}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold">
                        {item.category}
                      </span>
                    </div>
                    {item.spec && (
                      <p className="text-[11px] text-zinc-600 mt-0.5 leading-relaxed">
                        {item.spec}
                      </p>
                    )}
                  </td>
                  <td className="py-2.5 px-2 align-top text-center font-semibold text-zinc-800 whitespace-nowrap">
                    {item.qty} <span className="text-zinc-500 font-normal">{item.unit}</span>
                  </td>
                  <td className="py-2.5 px-2.5 align-top text-right text-zinc-800 whitespace-nowrap">
                    {formatRupiah(item.unitPrice)}
                  </td>
                  <td className="py-2.5 px-2 align-top text-right text-zinc-600 whitespace-nowrap">
                    {item.discount > 0 ? `-${formatRupiah(item.discount)}` : '-'}
                  </td>
                  <td className="py-2.5 px-2.5 align-top text-right font-bold text-zinc-900 whitespace-nowrap">
                    {formatRupiah(lineTotal)}
                  </td>
                </tr>
              );
            })}
            {doc.items.length === 0 && (
              <tr>
                <td colSpan={6} className="py-6 text-center text-zinc-400 italic">
                  Belum ada item layanan atau produk.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Summary & Payment Breakdown */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-12 print:grid-cols-12 gap-5 items-start print-avoid-break">
        {/* Left: Terbilang, Bank Info, Payments */}
        <div className="sm:col-span-7 print:col-span-7 space-y-3 text-xs">
          <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Terbilang
            </span>
            <p className="font-bold italic text-zinc-800 mt-0.5">
              # {terbilangRupiah(totals.grandTotal)} #
            </p>
          </div>

          {doc.docType !== 'PURCHASE' && settings.bankAccounts.length > 0 && (
            <div className="border border-amber-300/80 bg-amber-50/40 rounded-lg p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800 mb-2">
                Informasi Rekening Pembayaran Resmi
              </p>
              <div className="space-y-1.5 text-[11px]">
                {settings.bankAccounts.map((bank) => (
                  <div
                    key={bank.id}
                    className="grid grid-cols-[minmax(88px,1.1fr)_minmax(96px,1fr)_minmax(100px,1.3fr)] gap-2 items-baseline"
                  >
                    <span className="font-bold text-zinc-900">{bank.bankName}</span>
                    <span className="font-mono font-bold text-zinc-900">{bank.accountNumber}</span>
                    <span className="text-zinc-600 text-right">a.n {bank.accountHolder}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {doc.payments.length > 0 && (
            <div className="border border-zinc-200 rounded-lg p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                Riwayat Pembayaran ({doc.payments.length}x)
              </p>
              <div className="space-y-1">
                {doc.payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-zinc-700">
                      {formatDateID(p.date)} • {p.method}
                      {p.note ? ` (${p.note})` : ''}
                    </span>
                    <span className="font-bold text-emerald-700 whitespace-nowrap">
                      {formatRupiah(p.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Totals Box */}
        <div className="sm:col-span-5 print:col-span-5 bg-zinc-50 border border-zinc-200 rounded-lg p-4 text-xs space-y-2">
          <div className="flex justify-between text-zinc-600">
            <span>Subtotal Item</span>
            <span className="font-semibold text-zinc-900">{formatRupiah(totals.subtotal)}</span>
          </div>

          {totals.totalDiscount > 0 && (
            <div className="flex justify-between text-rose-600">
              <span>
                Diskon Tambahan
                {doc.discountPercent > 0 ? ` (${doc.discountPercent}%)` : ''}
              </span>
              <span className="font-semibold">-{formatRupiah(totals.totalDiscount)}</span>
            </div>
          )}

          {doc.taxPercent > 0 && (
            <div className="flex justify-between text-zinc-600">
              <span>PPN ({doc.taxPercent}%)</span>
              <span className="font-semibold text-zinc-900">{formatRupiah(totals.taxAmount)}</span>
            </div>
          )}

          {doc.shippingCost > 0 && (
            <div className="flex justify-between text-zinc-600">
              <span>Ongkir / Biaya Tambahan</span>
              <span className="font-semibold text-zinc-900">{formatRupiah(doc.shippingCost)}</span>
            </div>
          )}

          <div className="border-t-2 border-zinc-900 pt-2.5 mt-2 flex justify-between items-center">
            <span className="font-extrabold text-sm text-zinc-900">TOTAL TAGIHAN</span>
            <span className="font-extrabold text-base text-amber-800">
              {formatRupiah(totals.grandTotal)}
            </span>
          </div>

          <div className="flex justify-between text-emerald-700 pt-1">
            <span>Sudah Dibayar (DP/Lunas)</span>
            <span className="font-bold">{formatRupiah(totals.totalPaid)}</span>
          </div>

          <div className="border-t border-zinc-200 pt-2 flex justify-between items-center">
            <span className="font-bold text-zinc-800">Sisa Tagihan</span>
            <span
              className={`font-extrabold text-sm ${
                totals.remainingBalance > 0 ? 'text-rose-600' : 'text-emerald-700'
              }`}
            >
              {formatRupiah(totals.remainingBalance)}
            </span>
          </div>
        </div>
      </div>

      {/* Notes, Terms & Signatures */}
      <div className="mt-6 pt-5 border-t border-zinc-200 grid grid-cols-1 sm:grid-cols-12 print:grid-cols-12 gap-6 text-[11px] print-avoid-break">
        <div className="sm:col-span-7 print:col-span-7 space-y-3 text-zinc-600">
          {doc.notes && (
            <div>
              <p className="font-bold text-zinc-800 uppercase text-[10px] tracking-wider">
                Catatan Khusus
              </p>
              <p className="mt-0.5 whitespace-pre-line leading-relaxed">{doc.notes}</p>
            </div>
          )}
          {doc.terms && (
            <div>
              <p className="font-bold text-zinc-800 uppercase text-[10px] tracking-wider">
                Syarat & Ketentuan
              </p>
              <p className="mt-0.5 whitespace-pre-line leading-relaxed">{doc.terms}</p>
            </div>
          )}
        </div>

        <div className="sm:col-span-5 print:col-span-5 flex justify-between sm:justify-end print:justify-end gap-8 items-start pt-2">
          <div className="text-center">
            <p className="text-zinc-500">
              {doc.docType === 'PURCHASE' ? 'Vendor / Penerima' : 'Klien / Pemesan'}
            </p>
            <div className="h-16" />
            <p className="font-bold text-zinc-800 border-t border-zinc-300 pt-1 min-w-[110px]">
              {doc.picName || doc.customerName || '........................'}
            </p>
          </div>

          <div className="text-center">
            <p className="text-zinc-500">Hormat Kami,</p>
            <div className="h-16" />
            <p className="font-bold text-zinc-900 border-t border-zinc-300 pt-1 min-w-[125px]">
              {settings.ownerName}
            </p>
            <p className="text-[10px] text-zinc-500">{settings.companyName}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
