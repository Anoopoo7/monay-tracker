import React, { useEffect, useState } from 'react';
import { Credit } from '../../types/money';
import { useMoneyFlow } from '../../context/MoneyFlowContext';
import { BottomSheet } from '../common/BottomSheet';
import { AlertCircle, Trash2 } from 'lucide-react';
import { getSourceBalance } from '../../utils/calculations';

interface EditCreditBottomSheetProps {
  credit: Credit | null;
  isOpen: boolean;
  onClose: () => void;
}

export const EditCreditBottomSheet: React.FC<EditCreditBottomSheetProps> = ({
  credit,
  isOpen,
  onClose,
}) => {
  const { sources, spends, transfers, credits, updateCredit, deleteCredit } = useMoneyFlow();

  const [sourceId, setSourceId] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [date, setDate] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showConfirmDelete, setShowConfirmDelete] = useState<boolean>(false);

  useEffect(() => {
    if (credit && isOpen) {
      setSourceId(credit.sourceId);
      setAmount(credit.amount.toString());
      setDate(credit.date);
      setNote(credit.note || '');
      setErrorMsg(null);
      setShowConfirmDelete(false);
    }
  }, [credit, isOpen]);

  if (!credit) return null;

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

    const res = updateCredit(credit.id, sourceId, numericAmount, date, note);
    if (res.success) {
      onClose();
    } else {
      setErrorMsg(res.error || 'Failed to update credit');
    }
  };

  const handleDelete = () => {
    deleteCredit(credit.id);
    onClose();
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="Edit Credit">
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 bg-red-950/80 border border-red-500/80 text-red-200 rounded-xl text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {showConfirmDelete ? (
          <div className="p-4 bg-red-950/90 border border-red-500 rounded-2xl space-y-3">
            <div className="text-xs font-bold text-red-200">
              Delete this credit transaction?
            </div>
            <p className="text-[11px] text-red-300/80">
              This will remove the credited amount from the source balance.
            </p>
            <div className="flex space-x-2">
              <button
                type="button"
                onClick={handleDelete}
                className="flex-1 py-2 bg-red-500 text-white font-bold text-xs rounded-xl"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setShowConfirmDelete(false)}
                className="flex-1 py-2 bg-slate-800 text-slate-200 text-xs font-semibold rounded-xl"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowConfirmDelete(true)}
              className="px-3 py-1.5 text-xs font-semibold text-red-400 hover:text-red-300 bg-red-950/40 border border-red-900/40 rounded-xl flex items-center space-x-1 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        )}

        {/* Source */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Source</label>
          <select
            value={sourceId}
            onChange={(e) => setSourceId(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            required
          >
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
            type="number"
            step="any"
            min="1"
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
          className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl shadow-lg shadow-emerald-500/20 transition active:scale-[0.98]"
        >
          Save Changes
        </button>
      </form>
    </BottomSheet>
  );
};
