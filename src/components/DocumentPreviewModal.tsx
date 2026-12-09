import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Printer,
  FileText,
  Receipt,
  MessageCircle,
  Copy,
  Check,
  Wallet,
  Edit3,
  Download,
  Loader2,
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { CompanySettings, InvoiceDocument, PaperSize } from '../types';
import { calculateInvoiceTotals, DOC_TYPE_LABELS, PAYMENT_STATUS_META } from '../utils/calculations';
import { formatDateID, formatRupiah, sanitizeWhatsappPhone } from '../utils/formatters';
import { PrintableDocument } from './PrintableDocument';

interface DocumentPreviewModalProps {
  doc: InvoiceDocument;
  settings: CompanySettings;
  onClose: () => void;
  onEdit: (doc: InvoiceDocument) => void;
  onOpenPayment: (doc: InvoiceDocument) => void;
  onChangePaperSize?: (size: PaperSize) => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  doc,
  settings,
  onClose,
  onEdit,
  onOpenPayment,
  onChangePaperSize,
}) => {
  const [mode, setMode] = useState<'document' | 'receipt'>('document');
  const [paperSize, setPaperSize] = useState<PaperSize>(settings.defaultPaperSize || 'A4');
  const [copied, setCopied] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sheetWrapperRef = useRef<HTMLDivElement>(null);

  const handlePaperSizeChange = (size: PaperSize) => {
    setPaperSize(size);
    onChangePaperSize?.(size);
  };

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [mode, doc.id]);

  const totals = calculateInvoiceTotals(doc);
  const typeMeta = DOC_TYPE_LABELS[doc.docType];
  const statusMeta = PAYMENT_STATUS_META[totals.paymentStatus];

  const buildWhatsappMessage = () => {
    const lines = [
      `Halo *${doc.customerName}*,`,
      `Berikut rincian *${typeMeta.title}* dari *${settings.companyName}* (${settings.tagline}):`,
      ``,
      `• No. Dokumen: *${doc.docNumber}*`,
      `• Proyek: ${doc.projectTitle || '-'}`,
      `• Tanggal: ${formatDateID(doc.issueDate)}`,
      `• Jatuh Tempo: ${formatDateID(doc.dueDate)}`,
      ``,
      `*Rincian Item:*`,
      ...doc.items.map(
        (it, i) =>
          `${i + 1}. ${it.name} (${it.qty} ${it.unit}) — ${formatRupiah(
            Math.max(0, it.qty * it.unitPrice - (it.discount || 0))
          )}`
      ),
      ``,
      `• Total Tagihan: *${formatRupiah(totals.grandTotal)}*`,
      `• Sudah Dibayar: ${formatRupiah(totals.totalPaid)}`,
      `• Sisa Pembayaran: *${formatRupiah(totals.remainingBalance)}*`,
      `• Status: *${statusMeta.label}*`,
    ];

    if (totals.remainingBalance > 0 && settings.bankAccounts.length > 0 && doc.docType !== 'PURCHASE') {
      lines.push(``);
      lines.push(`*Rekening Pembayaran Resmi:*`);
      settings.bankAccounts.forEach((b) => {
        lines.push(`- ${b.bankName}: ${b.accountNumber} (a.n ${b.accountHolder})`);
      });
    }

    lines.push(``);
    lines.push(`Terima kasih 🙏\n_${settings.companyName}_`);
    return lines.join('\n');
  };

  const handleCopyWA = async () => {
    try {
      await navigator.clipboard.writeText(buildWhatsappMessage());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleOpenWA = () => {
    const phone = sanitizeWhatsappPhone(doc.customerPhone);
    const text = encodeURIComponent(buildWhatsappMessage());
    const url = phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadPDF = async () => {
    const targetEl =
      (sheetWrapperRef.current?.querySelector('.a4-sheet') as HTMLElement | null) ||
      sheetWrapperRef.current;
    if (!targetEl || downloadingPdf) return;

    setDownloadingPdf(true);
    try {
      const targetPxWidth = paperSize === 'F4' ? 813 : 794;
      const pageW = paperSize === 'F4' ? 215 : 210;
      const pageH = paperSize === 'F4' ? 330 : 297;

      const dataUrl = await toPng(targetEl, {
        pixelRatio: 2.5,
        backgroundColor: '#ffffff',
        cacheBust: true,
        width: targetPxWidth,
        style: {
          width: `${targetPxWidth}px`,
          maxWidth: 'none',
          margin: '0',
          borderRadius: '0',
          boxShadow: 'none',
          border: 'none',
        },
      });

      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = (err) => reject(err);
        img.src = dataUrl;
      });

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [pageW, pageH],
        compress: true,
      });

      const imgHeightMm = (img.naturalHeight * pageW) / img.naturalWidth;
      if (imgHeightMm <= pageH + 1.5) {
        pdf.addImage(dataUrl, 'PNG', 0, 0, pageW, Math.min(imgHeightMm, pageH));
      } else {
        let heightLeft = imgHeightMm;
        let yOffset = 0;
        pdf.addImage(dataUrl, 'PNG', 0, yOffset, pageW, imgHeightMm);
        heightLeft -= pageH;
        while (heightLeft > 1) {
          yOffset -= pageH;
          pdf.addPage([pageW, pageH], 'portrait');
          pdf.addImage(dataUrl, 'PNG', 0, yOffset, pageW, imgHeightMm);
          heightLeft -= pageH;
        }
      }

      const safeDocNum = doc.docNumber.replace(/[^\w-]+/g, '-');
      const suffix = mode === 'receipt' ? '-KWITANSI' : '';
      pdf.save(`${safeDocNum}${suffix}-${paperSize}.pdf`);
    } catch {
      alert('Gagal membuat file PDF. Silakan gunakan tombol Cetak lalu Save as PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="print-modal-backdrop fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex flex-col">
      <style>{`@media print { @page { size: ${
        paperSize === 'F4' ? '215mm 330mm' : '210mm 297mm'
      }; margin: 10mm; } }`}</style>
      {/* Toolbar (hidden on print) */}
      <div className="no-print bg-[#10131c] border-b border-zinc-800 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 text-zinc-200"
            title="Tutup Pratinjau"
          >
            <X className="w-4 h-4" />
          </button>
          <div>
            <h3 className="text-sm font-bold text-zinc-100">{doc.docNumber}</h3>
            <p className="text-xs text-zinc-400">{doc.customerName}</p>
          </div>

          <div className="hidden md:flex bg-zinc-900 border border-zinc-800 rounded-lg p-1 ml-3">
            <button
              onClick={() => setMode('document')}
              className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition ${
                mode === 'document'
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              {typeMeta.short}
            </button>
            <button
              onClick={() => setMode('receipt')}
              className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition ${
                mode === 'receipt'
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              Kwitansi Bayar
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex md:hidden bg-zinc-900 border border-zinc-800 rounded-lg p-1">
            <button
              onClick={() => setMode('document')}
              className={`px-2.5 py-1 rounded text-xs font-semibold ${
                mode === 'document' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400'
              }`}
            >
              Dokumen
            </button>
            <button
              onClick={() => setMode('receipt')}
              className={`px-2.5 py-1 rounded text-xs font-semibold ${
                mode === 'receipt' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400'
              }`}
            >
              Kwitansi
            </button>
          </div>

          {totals.remainingBalance > 0 && (
            <button
              onClick={() => onOpenPayment(doc)}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5"
            >
              <Wallet className="w-3.5 h-3.5" />
              Catat Bayar
            </button>
          )}

          <button
            onClick={() => onEdit(doc)}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-1.5"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit
          </button>

          <button
            onClick={handleCopyWA}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Tersalin' : 'Salin WA'}
          </button>

          <button
            onClick={handleOpenWA}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            Kirim WA
          </button>

          <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-lg p-1" title="Ukuran Kertas Cetak">
            {(['A4', 'F4'] as PaperSize[]).map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => handlePaperSizeChange(size)}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${
                  paperSize === size
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {size}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleDownloadPDF}
            disabled={downloadingPdf}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-zinc-100 hover:bg-white text-zinc-950 flex items-center gap-1.5 disabled:opacity-60 transition"
            title={`Download PDF ukuran ${paperSize}`}
          >
            {downloadingPdf ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            {downloadingPdf ? 'Menyiapkan PDF...' : `Download PDF (${paperSize})`}
          </button>

          <button
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-950 gold-gradient-bg hover:brightness-110 flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
          >
            <Printer className="w-4 h-4" />
            Cetak {paperSize}
          </button>
        </div>
      </div>

      {/* Scrollable Sheet Container */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 sm:p-8 print-only-root">
        <div className="no-print max-w-[813px] mx-auto mb-3 flex items-center justify-between text-[11px] text-zinc-400 px-1">
          <span>
            Ukuran Kertas Aktif:{' '}
            <strong className="text-amber-300">
              {paperSize === 'F4' ? 'F4 / Folio (215 × 330 mm)' : 'A4 (210 × 297 mm)'}
            </strong>
          </span>
          <span className="hidden sm:inline">
            Hasil cetak & Download PDF mengikuti ukuran {paperSize} persis seperti preview
          </span>
        </div>
        <div ref={sheetWrapperRef}>
          <PrintableDocument doc={doc} settings={settings} mode={mode} paperSize={paperSize} />
        </div>
      </div>
    </div>
  );
};
