import React from 'react';
import { Check, X } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

interface TransactionCheckboxProps {
  checked: boolean;
  onToggle: () => void;
  ariaLabel?: string;
}

export const TransactionCheckbox: React.FC<TransactionCheckboxProps> = ({
  checked,
  onToggle,
  ariaLabel = 'Select transaction',
}) => {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${
        checked
          ? 'bg-emerald-500 border-emerald-400 text-slate-950'
          : 'bg-slate-900/80 border-slate-600 hover:border-slate-400 text-transparent'
      }`}
    >
      <Check className="w-3.5 h-3.5 stroke-[3]" />
    </button>
  );
};

interface SelectionSummaryBarProps {
  selectedCount: number;
  selectedTotal: number;
  onClear: () => void;
}

export const SelectionSummaryBar: React.FC<SelectionSummaryBarProps> = ({
  selectedCount,
  selectedTotal,
  onClear,
}) => {
  if (selectedCount === 0) return null;

  return (
    <div className="mb-2.5 px-3 py-2.5 bg-emerald-950/70 border border-emerald-700/60 rounded-xl flex items-center justify-between">
      <div className="flex items-center space-x-2">
        <span className="text-xs font-semibold text-emerald-300">
          {selectedCount} selected
        </span>
        <span className="text-slate-500">·</span>
        <span className="text-xs text-slate-300">
          Sum:{' '}
          <strong className="text-sm font-bold text-emerald-400">
            {formatCurrency(selectedTotal)}
          </strong>
        </span>
      </div>
      <button
        type="button"
        onClick={onClear}
        className="px-2 py-1 text-[11px] font-semibold text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 rounded-lg transition flex items-center space-x-1"
      >
        <X className="w-3 h-3" />
        <span>Clear</span>
      </button>
    </div>
  );
};
