import {
  DEFAULT_SETTINGS,
  SEED_CATALOG,
  SEED_CONTACTS,
  SEED_DOCUMENTS,
} from '../data/seedData';
import {
  CatalogItem,
  CompanySettings,
  Contact,
  InvoiceDocument,
} from '../types';

const KEYS = {
  DOCUMENTS: 'mfu_prod_documents_v2',
  CATALOG: 'mfu_prod_catalog_v1',
  CONTACTS: 'mfu_prod_contacts_v2',
  SETTINGS: 'mfu_prod_settings_v1',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function loadDocuments(): InvoiceDocument[] {
  const existing = safeRead<InvoiceDocument[] | null>(KEYS.DOCUMENTS, null);
  if (!existing) {
    safeWrite(KEYS.DOCUMENTS, []);
    return [];
  }
  return existing;
}

export function saveDocuments(docs: InvoiceDocument[]): void {
  safeWrite(KEYS.DOCUMENTS, docs);
}

export function loadCatalog(): CatalogItem[] {
  const existing = safeRead<CatalogItem[] | null>(KEYS.CATALOG, null);
  if (!existing) {
    safeWrite(KEYS.CATALOG, SEED_CATALOG);
    return SEED_CATALOG;
  }
  return existing;
}

export function saveCatalog(items: CatalogItem[]): void {
  safeWrite(KEYS.CATALOG, items);
}

export function loadContacts(): Contact[] {
  const existing = safeRead<Contact[] | null>(KEYS.CONTACTS, null);
  if (!existing) {
    safeWrite(KEYS.CONTACTS, []);
    return [];
  }
  return existing;
}

export function saveContacts(contacts: Contact[]): void {
  safeWrite(KEYS.CONTACTS, contacts);
}

export function loadSettings(): CompanySettings {
  const existing = safeRead<CompanySettings | null>(KEYS.SETTINGS, null);
  if (!existing) {
    safeWrite(KEYS.SETTINGS, DEFAULT_SETTINGS);
    return DEFAULT_SETTINGS;
  }
  return existing;
}

export function saveSettings(settings: CompanySettings): void {
  safeWrite(KEYS.SETTINGS, settings);
}

export function clearAllTransactionsAndContacts(): {
  documents: InvoiceDocument[];
  contacts: Contact[];
} {
  saveDocuments([]);
  saveContacts([]);
  return {
    documents: [],
    contacts: [],
  };
}

export function resetAllToSeed(): {
  documents: InvoiceDocument[];
  catalog: CatalogItem[];
  contacts: Contact[];
  settings: CompanySettings;
} {
  saveDocuments(SEED_DOCUMENTS);
  saveCatalog(SEED_CATALOG);
  saveContacts(SEED_CONTACTS);
  saveSettings(DEFAULT_SETTINGS);
  return {
    documents: SEED_DOCUMENTS,
    catalog: SEED_CATALOG,
    contacts: SEED_CONTACTS,
    settings: DEFAULT_SETTINGS,
  };
}
