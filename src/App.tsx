import { useState } from 'react';
import {
  LayoutDashboard,
  FileText,
  Package,
  Users,
  Settings,
  Plus,
  Menu,
  X,
  Zap,
} from 'lucide-react';
import {
  AppView,
  CatalogItem,
  CompanySettings,
  Contact,
  DocumentType,
  InvoiceDocument,
  PaymentRecord,
  ProductionStatus,
} from './types';
import {
  clearAllTransactionsAndContacts,
  loadCatalog,
  loadContacts,
  loadDocuments,
  loadSettings,
  resetAllToSeed,
  saveCatalog,
  saveContacts,
  saveDocuments,
  saveSettings,
} from './utils/storage';
import { addDaysISO, generateId, todayISO } from './utils/formatters';
import { generateNextDocNumber } from './utils/calculations';
import { DashboardView } from './components/DashboardView';
import { DocumentsView } from './components/DocumentsView';
import { InvoiceEditor } from './components/InvoiceEditor';
import { CatalogView } from './components/CatalogView';
import { ContactsView } from './components/ContactsView';
import { SettingsView } from './components/SettingsView';
import { DocumentPreviewModal } from './components/DocumentPreviewModal';
import { PaymentModal } from './components/PaymentModal';
import { QuickManualModal } from './components/QuickManualModal';

export function App() {
  const [view, setView] = useState<AppView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [documents, setDocuments] = useState<InvoiceDocument[]>(() => loadDocuments());
  const [catalog, setCatalog] = useState<CatalogItem[]>(() => loadCatalog());
  const [contacts, setContacts] = useState<Contact[]>(() => loadContacts());
  const [settings, setSettings] = useState<CompanySettings>(() => loadSettings());

  const [editingDoc, setEditingDoc] = useState<InvoiceDocument | null>(null);
  const [newDocType, setNewDocType] = useState<DocumentType>('INVOICE');
  const [quickManualType, setQuickManualType] = useState<DocumentType | null>(null);
  const [previewDocId, setPreviewDocId] = useState<string | null>(null);
  const [paymentDocId, setPaymentDocId] = useState<string | null>(null);

  const previewDoc = documents.find((d) => d.id === previewDocId) || null;
  const paymentDoc = documents.find((d) => d.id === paymentDocId) || null;

  const updateDocuments = (next: InvoiceDocument[]) => {
    setDocuments(next);
    saveDocuments(next);
  };

  const updateCatalog = (next: CatalogItem[]) => {
    setCatalog(next);
    saveCatalog(next);
  };

  const updateContacts = (next: Contact[]) => {
    setContacts(next);
    saveContacts(next);
  };

  const updateSettings = (next: CompanySettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleStartNewDoc = (type: DocumentType) => {
    setEditingDoc(null);
    setNewDocType(type);
    setView('editor');
    setMobileMenuOpen(false);
  };

  const handleStartDocForContact = (contact: Contact, docType: DocumentType) => {
    const today = todayISO();
    const draft: InvoiceDocument = {
      id: generateId('doc'),
      docNumber: generateNextDocNumber(docType, documents),
      docType,
      issueDate: today,
      dueDate: addDaysISO(today, 7),
      projectTitle: '',
      contactId: contact.id,
      customerName: contact.name,
      customerCompany: contact.company || '',
      customerPhone: contact.phone,
      customerAddress: contact.address || '',
      picName: contact.name,
      items: [],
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
    setEditingDoc(draft);
    setNewDocType(docType);
    setView('editor');
  };

  const handleSaveDoc = (savedDoc: InvoiceDocument, newContact?: Contact) => {
    if (newContact) {
      updateContacts([newContact, ...contacts]);
    }
    const exists = documents.some((d) => d.id === savedDoc.id);
    const next = exists
      ? documents.map((d) => (d.id === savedDoc.id ? savedDoc : d))
      : [savedDoc, ...documents];
    updateDocuments(next);
    setView('documents');
    setEditingDoc(null);
  };

  const handleSaveAndPreview = (savedDoc: InvoiceDocument, newContact?: Contact) => {
    if (newContact) {
      updateContacts([newContact, ...contacts]);
    }
    const exists = documents.some((d) => d.id === savedDoc.id);
    const next = exists
      ? documents.map((d) => (d.id === savedDoc.id ? savedDoc : d))
      : [savedDoc, ...documents];
    updateDocuments(next);
    setView('documents');
    setEditingDoc(null);
    setPreviewDocId(savedDoc.id);
  };

  const handleDuplicateDoc = (source: InvoiceDocument) => {
    const today = todayISO();
    const copy: InvoiceDocument = {
      ...JSON.parse(JSON.stringify(source)),
      id: generateId('doc'),
      docNumber: generateNextDocNumber(source.docType, documents),
      issueDate: today,
      dueDate: addDaysISO(today, 7),
      payments: [],
      productionStatus: 'MENUNGGU',
      createdAt: today,
      updatedAt: today,
    };
    updateDocuments([copy, ...documents]);
    setEditingDoc(copy);
    setView('editor');
  };

  const handleDeleteDoc = (docId: string) => {
    updateDocuments(documents.filter((d) => d.id !== docId));
    if (previewDocId === docId) setPreviewDocId(null);
  };

  const handleAddPayment = (docId: string, payment: PaymentRecord) => {
    const next = documents.map((d) =>
      d.id === docId
        ? { ...d, payments: [...d.payments, payment], updatedAt: todayISO() }
        : d
    );
    updateDocuments(next);
  };

  const handleUpdateProductionStatus = (docId: string, status: ProductionStatus) => {
    const next = documents.map((d) =>
      d.id === docId ? { ...d, productionStatus: status, updatedAt: todayISO() } : d
    );
    updateDocuments(next);
  };

  const navItems: { id: AppView; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Beranda', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'documents', label: 'Invoice & Order', icon: <FileText className="w-4 h-4" /> },
    { id: 'catalog', label: 'Katalog Layanan', icon: <Package className="w-4 h-4" /> },
    { id: 'contacts', label: 'Pelanggan & Vendor', icon: <Users className="w-4 h-4" /> },
    { id: 'settings', label: 'Pengaturan Usaha', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#090b10] text-zinc-100 flex flex-col lg:flex-row">
      {/* Sidebar Desktop + Mobile Header */}
      <aside className="no-print lg:w-64 lg:shrink-0 bg-[#0d1018] border-b lg:border-b-0 lg:border-r border-zinc-800/80 flex flex-col">
        <div className="px-5 py-4 flex items-center justify-between lg:justify-center border-b border-zinc-800/80">
          <div
            onClick={() => setView('dashboard')}
            className="flex flex-col items-center cursor-pointer"
          >
            <img
              src="/mfu-logo.webp"
              alt="MFU PRODUCTION"
              className="h-14 lg:h-20 w-auto object-contain"
            />
          </div>

          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 rounded-xl bg-zinc-800 text-zinc-200"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <div
          className={`${
            mobileMenuOpen ? 'block' : 'hidden'
          } lg:flex flex-1 flex-col justify-between p-4 space-y-6`}
        >
          <div className="space-y-4">
            <div className="space-y-2">
              <button
                onClick={() => {
                  setQuickManualType('INVOICE');
                  setMobileMenuOpen(false);
                }}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-zinc-950 gold-gradient-bg hover:brightness-110 flex items-center justify-center gap-2 shadow-lg shadow-amber-500/15"
              >
                <Zap className="w-4 h-4" />
                Input Manual Cepat
              </button>
              <button
                onClick={() => handleStartNewDoc('INVOICE')}
                className="w-full py-2 px-4 rounded-xl text-xs font-semibold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 flex items-center justify-center gap-2 transition"
              >
                <Plus className="w-4 h-4" />
                Editor Invoice Lengkap
              </button>
            </div>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const active =
                  view === item.id || (view === 'editor' && item.id === 'documents');
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setView(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                      active
                        ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900'
                    }`}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-3.5 text-[11px] text-zinc-400 space-y-1">
            <p className="font-bold text-amber-300">{settings.companyName}</p>
            <p className="italic text-zinc-400">"{settings.tagline}"</p>
            <p className="pt-1 text-zinc-500">
              Dokumentasi • ID Card • Lanyard • Cetak Foto • Bingkai
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className={`flex-1 min-w-0 p-4 sm:p-6 lg:p-8 ${previewDoc ? 'no-print' : ''}`}>
        <div className="max-w-7xl mx-auto">
          {view === 'dashboard' && (
            <DashboardView
              documents={documents}
              onCreateNew={handleStartNewDoc}
              onQuickManual={(type) => setQuickManualType(type || 'INVOICE')}
              onPreview={(d) => setPreviewDocId(d.id)}
              onOpenPayment={(d) => setPaymentDocId(d.id)}
              onNavigateDocuments={() => setView('documents')}
            />
          )}

          {view === 'documents' && (
            <DocumentsView
              documents={documents}
              onCreateNew={handleStartNewDoc}
              onQuickManual={(type) => setQuickManualType(type || 'INVOICE')}
              onEdit={(d) => {
                setEditingDoc(d);
                setView('editor');
              }}
              onDuplicate={handleDuplicateDoc}
              onDelete={handleDeleteDoc}
              onPreview={(d) => setPreviewDocId(d.id)}
              onOpenPayment={(d) => setPaymentDocId(d.id)}
              onUpdateProductionStatus={handleUpdateProductionStatus}
            />
          )}

          {view === 'editor' && (
            <InvoiceEditor
              initialDoc={editingDoc}
              defaultDocType={newDocType}
              existingDocs={documents}
              catalog={catalog}
              contacts={contacts}
              settings={settings}
              onSave={handleSaveDoc}
              onSaveAndPreview={handleSaveAndPreview}
              onAddCatalogItem={(item) => updateCatalog([item, ...catalog])}
              onCancel={() => {
                setEditingDoc(null);
                setView('documents');
              }}
            />
          )}

          {view === 'catalog' && (
            <CatalogView catalog={catalog} onSaveCatalog={updateCatalog} />
          )}

          {view === 'contacts' && (
            <ContactsView
              contacts={contacts}
              documents={documents}
              onSaveContacts={updateContacts}
              onCreateDocForContact={handleStartDocForContact}
            />
          )}

          {view === 'settings' && (
            <SettingsView
              settings={settings}
              documents={documents}
              catalog={catalog}
              contacts={contacts}
              onSaveSettings={updateSettings}
              onImportBackup={(payload) => {
                if (payload.documents) updateDocuments(payload.documents);
                if (payload.catalog) updateCatalog(payload.catalog);
                if (payload.contacts) updateContacts(payload.contacts);
                if (payload.settings) updateSettings(payload.settings);
              }}
              onClearAll={() => {
                const cleared = clearAllTransactionsAndContacts();
                setDocuments(cleared.documents);
                setContacts(cleared.contacts);
              }}
              onResetDemo={() => {
                const seeded = resetAllToSeed();
                setDocuments(seeded.documents);
                setCatalog(seeded.catalog);
                setContacts(seeded.contacts);
                setSettings(seeded.settings);
              }}
            />
          )}
        </div>
      </main>

      {/* Preview / Print Modal */}
      {previewDoc && (
        <DocumentPreviewModal
          doc={previewDoc}
          settings={settings}
          onClose={() => setPreviewDocId(null)}
          onEdit={(d) => {
            setPreviewDocId(null);
            setEditingDoc(d);
            setView('editor');
          }}
          onOpenPayment={(d) => setPaymentDocId(d.id)}
          onChangePaperSize={(size) =>
            updateSettings({ ...settings, defaultPaperSize: size })
          }
        />
      )}

      {/* Record Payment Modal */}
      {paymentDoc && (
        <PaymentModal
          doc={paymentDoc}
          onClose={() => setPaymentDocId(null)}
          onAddPayment={handleAddPayment}
        />
      )}

      {/* Quick Manual Transaction Modal */}
      {quickManualType && (
        <QuickManualModal
          existingDocs={documents}
          contacts={contacts}
          settings={settings}
          defaultDocType={quickManualType}
          onClose={() => setQuickManualType(null)}
          onSave={(savedDoc, newContact) => {
            setQuickManualType(null);
            handleSaveDoc(savedDoc, newContact);
          }}
          onSaveAndPreview={(savedDoc, newContact) => {
            setQuickManualType(null);
            handleSaveAndPreview(savedDoc, newContact);
          }}
          onOpenFullEditor={(draft) => {
            setQuickManualType(null);
            setEditingDoc(draft);
            setNewDocType(draft.docType);
            setView('editor');
          }}
        />
      )}
    </div>
  );
}

export default App;
