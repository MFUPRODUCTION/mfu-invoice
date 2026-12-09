export type DocumentType = 'INVOICE' | 'ORDER' | 'PURCHASE';

export type ServiceCategory =
  | 'Dokumentasi'
  | 'ID Card'
  | 'Lanyard'
  | 'Cetak Foto'
  | 'Bingkai Foto'
  | 'Lainnya';

export type PaymentStatus = 'UNPAID' | 'PARTIAL' | 'PAID' | 'OVERDUE';

export type ProductionStatus =
  | 'MENUNGGU'
  | 'DESAIN'
  | 'PRODUKSI'
  | 'SIAP_AMBIL'
  | 'SELESAI';

export type PaymentMethod =
  | 'Transfer Bank'
  | 'QRIS'
  | 'Tunai'
  | 'E-Wallet'
  | 'Lainnya';

export interface CatalogItem {
  id: string;
  name: string;
  category: ServiceCategory;
  defaultSpec: string;
  unit: string;
  unitPrice: number;
  purchasePrice?: number;
  description?: string;
}

export interface Contact {
  id: string;
  name: string;
  company?: string;
  phone: string;
  email?: string;
  address?: string;
  role: 'PELANGGAN' | 'VENDOR';
  notes?: string;
  createdAt: string;
}

export interface LineItem {
  id: string;
  catalogId?: string;
  name: string;
  category: ServiceCategory;
  spec: string;
  qty: number;
  unit: string;
  unitPrice: number;
  discount: number; // nominal Rp discount for this line
}

export interface PaymentRecord {
  id: string;
  date: string;
  amount: number;
  method: PaymentMethod;
  reference?: string;
  note?: string;
}

export interface InvoiceDocument {
  id: string;
  docNumber: string;
  docType: DocumentType; // INVOICE (Penjualan/Tagihan), ORDER (Surat Pemesanan), PURCHASE (Invoice Pembelian Bahan/Vendor)
  issueDate: string;
  dueDate: string;
  eventDate?: string;
  projectTitle: string;
  contactId?: string;
  customerName: string;
  customerCompany?: string;
  customerPhone: string;
  customerAddress?: string;
  picName?: string;
  items: LineItem[];
  discountPercent: number; // global discount %
  discountAmount: number; // additional nominal discount Rp
  taxPercent: number; // e.g., 0 or 11
  shippingCost: number;
  payments: PaymentRecord[];
  productionStatus: ProductionStatus;
  notes: string;
  terms: string;
  createdAt: string;
  updatedAt: string;
}

export type PaperSize = 'A4' | 'F4';

export interface BankAccount {
  id: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface CompanySettings {
  companyName: string;
  tagline: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  instagram: string;
  website?: string;
  npwp?: string;
  ownerName: string;
  ownerTitle: string;
  defaultPaperSize?: PaperSize;
  defaultTerms: string;
  defaultNotes: string;
  bankAccounts: BankAccount[];
}

export type AppView =
  | 'dashboard'
  | 'documents'
  | 'editor'
  | 'catalog'
  | 'contacts'
  | 'settings';
