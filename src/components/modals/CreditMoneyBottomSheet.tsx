import React, { useEffect, useRef, useState } from 'react';
import { useMoneyFlow } from '../../context/MoneyFlowContext';
import { BottomSheet } from '../common/BottomSheet';
import { getTodayInputDate } from '../../utils/formatters';
import { getSourceBalance } from '../../utils/calculations';
import { AlertCircle } from 'lucide-react';

interface CreditMoneyBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  defaultSourceId?: string;
}

export const CreditMoneyBottomSheet: React.FC<CreditMoneyBottomSheetProps> = ({
  isOpen,
  onClose,
  defaultSourceId,
}) => {
  const { sources, spends, transfers, credits, addCredit } = useMoneyFlow();

  const [sourceId, setSourceId] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [date, setDate] = useState<string>(getTodayInputDate());
  const [note, setNote] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const amountInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setAmount('');
      setDate(getTodayInputDate());
      setNote('');
      if (defaultSourceId && sources.some((s) => s.id === defaultSourceId)) {
        setSourceId(defaultSourceId);
      } else if (sources.length > 0) {
        setSourceId(sources[0].id);
      } else {
        setSourceId('');
      }
      setTimeout(() => {
        amountInputRef.current?.focus();
      }, 100);
    }
  }, [isOpen, defaultSourceId, sources]);

  const selectedSource = sources.find((s) => s.id === sourceId);
  const selectedBalance = selectedSource
    ? getSourceBalance(selectedSource, spends, transfers, credits)
    : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      setErrorMsg('Please enter a valid amount greater than 0');
      return;
    }
    if (!sourceId) {
      setErrorMsg('Please select a money source');
      return;
    }
    if (!date) {
      setErrorMsg('Please select a date');
      return;
    }

    const res = addCredit(sourceId, numericAmount, date, note);
    if (res.success) {
      onClose();
    } else {
      setErrorMsg(res.error || 'Failed to credit money');
    }
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="Credit Money to Source">
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 bg-red-950/80 border border-red-500/80 text-red-200 rounded-xl text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Source */}
        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="block text-xs font-medium text-slate-400">
              Credit To Source
            </label>
            {selectedSource && (
              <span className="text-[11px] font-semibold text-emerald-400">
                Available: ₹{new Intl.NumberFormat('en-IN').format(selectedBalance)}
              </span>
            )}
          </div>
          <select
            value={sourceId}
            onChange={(e) => setSourceId(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            required
          >
            <option value="" disabled>
              Select source
            </option>
            {sources.map((src) => (
              <option key={src.id} value={src.id}>
                {src.name} (₹
                {new Intl.NumberFormat('en-IN').format(
                  getSourceBalance(src, spends, transfers, credits)
                )}
                )
              </option>
            ))}
          </select>
        </div>

        {/* Amount */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            Credit Amount (₹)
          </label>
          <input
            ref={amountInputRef}
            type="number"
            step="any"
            min="1"
            placeholder="e.g. 25000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-base font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            required
          />
        </div>

        {/* Date */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            required
          />
        </div>

        {/* Note */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            Note (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. Salary, Loan received, Refund"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <button
          type="submit"
          disabled={sources.length === 0}
          className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold rounded-xl shadow-lg shadow-emerald-500/20 transition active:scale-[0.98]"
        >
          Credit Money
        </button>
      </form>
    </BottomSheet>
  );
};
