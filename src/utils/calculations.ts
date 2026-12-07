import {
  DocumentType,
  InvoiceDocument,
  LineItem,
  PaymentStatus,
  ProductionStatus,
} from '../types';
import { todayISO } from './formatters';

export interface InvoiceTotals {
  subtotal: number;
  percentDiscountValue: number;
  totalDiscount: number;
  afterDiscount: number;
  taxAmount: number;
  grandTotal: number;
  totalPaid: number;
  remainingBalance: number;
  paymentStatus: PaymentStatus;
}

export function calculateLineTotal(item: LineItem): number {
  const gross = Math.max(0, item.qty) * Math.max(0, item.unitPrice);
  return Math.max(0, gross - Math.max(0, item.discount || 0));
}

export function calculateInvoiceTotals(doc: InvoiceDocument): InvoiceTotals {
  const subtotal = doc.items.reduce((sum, item) => sum + calculateLineTotal(item), 0);
  const percentDiscountValue = Math.round(
    (subtotal * Math.max(0, doc.discountPercent || 0)) / 100
  );
  const nominalDiscount = Math.max(0, doc.discountAmount || 0);
  const totalDiscount = Math.min(subtotal, percentDiscountValue + nominalDiscount);
  const afterDiscount = Math.max(0, subtotal - totalDiscount);
  const taxAmount = Math.round((afterDiscount * Math.max(0, doc.taxPercent || 0)) / 100);
  const shipping = Math.max(0, doc.shippingCost || 0);
  const grandTotal = afterDiscount + taxAmount + shipping;

  const totalPaid = doc.payments.reduce(
    (sum, p) => sum + Math.max(0, p.amount || 0),
    0
  );
  const remainingBalance = Math.max(0, grandTotal - totalPaid);

  let paymentStatus: PaymentStatus = 'UNPAID';
  if (grandTotal > 0 && remainingBalance === 0) {
    paymentStatus = 'PAID';
  } else if (totalPaid > 0 && remainingBalance > 0) {
    paymentStatus = 'PARTIAL';
  } else if (doc.dueDate && doc.dueDate < todayISO() && remainingBalance > 0) {
    paymentStatus = 'OVERDUE';
  }

  return {
    subtotal,
    percentDiscountValue,
    totalDiscount,
    afterDiscount,
    taxAmount,
    grandTotal,
    totalPaid,
    remainingBalance,
    paymentStatus,
  };
}

export function generateNextDocNumber(
  docType: DocumentType,
  existingDocs: InvoiceDocument[]
): string {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const code = docType === 'INVOICE' ? 'INV' : docType === 'ORDER' ? 'ORD' : 'BELI';
  const prefix = `MFU/${code}/${ym}/`;

  let maxSeq = 0;
  for (const d of existingDocs) {
    if (d.docNumber.startsWith(prefix)) {
      const seqPart = Number.parseInt(d.docNumber.slice(prefix.length), 10);
      if (Number.isFinite(seqPart) && seqPart > maxSeq) {
        maxSeq = seqPart;
      }
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

export const DOC_TYPE_LABELS: Record<
  DocumentType,
  { title: string; short: string; badgeClass: string; printHeading: string; partnerLabel: string }
> = {
  INVOICE: {
    title: 'Invoice Pembayaran',
    short: 'Invoice',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    printHeading: 'INVOICE',
    partnerLabel: 'Ditagihkan Kepada',
  },
  ORDER: {
    title: 'Form Pemesanan Jasa',
    short: 'Pemesanan',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    printHeading: 'SURAT PEMESANAN (ORDER)',
    partnerLabel: 'Pemesan / Klien',
  },
  PURCHASE: {
    title: 'Invoice Pembelian / Vendor',
    short: 'Pembelian',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    printHeading: 'INVOICE PEMBELIAN (PO)',
    partnerLabel: 'Vendor / Supplier',
  },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; badgeClass: string; stampText: string; stampColor: string }
> = {
  PAID: {
    label: 'Lunas',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    stampText: 'LUNAS',
    stampColor: '#059669',
  },
  PARTIAL: {
    label: 'DP / Sebagian',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    stampText: 'DP DITERIMA',
    stampColor: '#d97706',
  },
  UNPAID: {
    label: 'Belum Bayar',
    badgeClass: 'bg-zinc-500/15 text-zinc-300 border-zinc-500/30',
    stampText: 'BELUM LUNAS',
    stampColor: '#dc2626',
  },
  OVERDUE: {
    label: 'Jatuh Tempo',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    stampText: 'JATUH TEMPO',
    stampColor: '#e11d48',
  },
};

export const PRODUCTION_STATUS_META: Record<
  ProductionStatus,
  { label: string; badgeClass: string }
> = {
  MENUNGGU: {
    label: 'Menunggu',
    badgeClass: 'bg-zinc-500/15 text-zinc-300 border-zinc-500/30',
  },
  DESAIN: {
    label: 'Desain / Briefing',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  },
  PRODUKSI: {
    label: 'Proses Produksi',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  SIAP_AMBIL: {
    label: 'Siap Ambil / Kirim',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  },
  SELESAI: {
    label: 'Selesai',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
};
