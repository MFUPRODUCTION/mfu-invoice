import React, { useState } from 'react';
import { X, Wallet, CheckCircle2 } from 'lucide-react';
import { InvoiceDocument, PaymentMethod, PaymentRecord } from '../types';
import { calculateInvoiceTotals } from '../utils/calculations';
import { formatRupiah, generateId, todayISO } from '../utils/formatters';

interface PaymentModalProps {
  doc: InvoiceDocument;
  onClose: () => void;
  onAddPayment: (docId: string, payment: PaymentRecord) => void;
}

const METHODS: PaymentMethod[] = [
  'Transfer Bank',
  'QRIS',
  'Tunai',
  'E-Wallet',
  'Lainnya',
];

export const PaymentModal: React.FC<PaymentModalProps> = ({
  doc,
  onClose,
  onAddPayment,
}) => {
  const totals = calculateInvoiceTotals(doc);
  const [amount, setAmount] = useState<string>(
    totals.remainingBalance > 0 ? String(totals.remainingBalance) : ''
  );
  const [date, setDate] = useState<string>(todayISO());
  const [method, setMethod] = useState<PaymentMethod>('Transfer Bank');
  const [reference, setReference] = useState<string>('');
  const [note, setNote] = useState<string>(
    totals.totalPaid === 0 ? 'DP Pembayaran' : 'Pelunasan'
  );

  const numericAmount = Math.max(0, Number(amount) || 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (numericAmount <= 0) return;

    onAddPayment(doc.id, {
      id: generateId('pay'),
      date,
      amount: numericAmount,
      method,
      reference: reference.trim() || undefined,
      note: note.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 no-print">
      <div className="bg-[#12151f] border border-zinc-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-amber-500/15 text-amber-400">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-zinc-100">Catat Pembayaran</h3>
              <p className="text-xs text-zinc-400">{doc.docNumber}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-3.5 text-xs space-y-1.5">
            <div className="flex justify-between text-zinc-400">
              <span>Total Tagihan</span>
              <span className="text-zinc-200 font-semibold">{formatRupiah(totals.grandTotal)}</span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>Sudah Dibayar</span>
              <span className="text-emerald-400 font-semibold">{formatRupiah(totals.totalPaid)}</span>
            </div>
            <div className="flex justify-between text-zinc-200 border-t border-zinc-800 pt-1.5 font-bold">
              <span>Sisa Tagihan</span>
              <span className="text-amber-400">{formatRupiah(totals.remainingBalance)}</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-zinc-300">Nominal Pembayaran (Rp)</label>
              <div className="flex gap-2">
                {totals.remainingBalance > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setAmount(String(Math.round(totals.remainingBalance * 0.5)));
                        setNote('DP 50%');
                      }}
                      className="text-[11px] px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-amber-300"
                    >
                      DP 50%
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAmount(String(totals.remainingBalance));
                        setNote('Pelunasan');
                      }}
                      className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300"
                    >
                      Lunaskan
                    </button>
                  </>
                )}
              </div>
            </div>
            <input
              type="number"
              min={1}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-sm font-bold text-zinc-100 outline-none"
              placeholder="Contoh: 1500000"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Tanggal Bayar
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3 py-2 text-sm text-zinc-100 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Metode Pembayaran
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3 py-2 text-sm text-zinc-100 outline-none"
              >
                {METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Nomor Referensi / Bukti Transfer (Opsional)
            </label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Contoh: BCA-889123 / QRIS"
              className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Keterangan
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="DP Tahap 1 / Pelunasan"
              className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-xl px-3.5 py-2 text-sm text-zinc-100 outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-300 bg-zinc-800 hover:bg-zinc-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={numericAmount <= 0}
              className="px-4 py-2 rounded-xl text-sm font-bold text-zinc-950 gold-gradient-bg hover:brightness-110 disabled:opacity-40 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              Simpan Pembayaran
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
