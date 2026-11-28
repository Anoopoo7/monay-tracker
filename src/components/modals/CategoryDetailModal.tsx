import React, { useEffect, useState } from 'react';
import { Category } from '../../types/money';
import { useMoneyFlow } from '../../context/MoneyFlowContext';
import { BottomSheet } from '../common/BottomSheet';
import { SelectionSummaryBar, TransactionCheckbox } from '../common/TransactionSelection';
import {
  getCategoryPercentage,
  getCategoryRemaining,
  getCategorySpent,
  getCategorySpends,
  getCategoryStatus,
} from '../../utils/calculations';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { AlertCircle, CheckCircle2, Edit2, RotateCcw, Trash2, TrendingUp } from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface CategoryDetailModalProps {
  category: Category | null;
  isOpen: boolean;
  onClose: () => void;
  onEditSpend?: (spendId: string) => void;
}

export const CategoryDetailModal: React.FC<CategoryDetailModalProps> = ({
  category,
  isOpen,
  onClose,
  onEditSpend,
}) => {
  const { spends, sources, deleteCategory, updateCategory, markCategoryCompleted, reopenCategory } =
    useMoneyFlow();

  const [isEditingCategory, setIsEditingCategory] = useState<boolean>(false);
  const [editName, setEditName] = useState<string>('');
  const [editBudget, setEditBudget] = useState<string>('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [showConfirmComplete, setShowConfirmComplete] = useState<boolean>(false);
  const [showConfirmReopen, setShowConfirmReopen] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    setSelectedIds(new Set());
  }, [isOpen, category?.id]);

  if (!category) return null;

  const spent = getCategorySpent(category.id, spends);
  const remaining = getCategoryRemaining(category, spends);
  const percentage = getCategoryPercentage(category, spends);
  const status = getCategoryStatus(percentage);
  const categorySpends = getCategorySpends(category.id, spends);

  // Build chronological daily + cumulative spending data for the chart
  const dailyMap = new Map<string, number>();
  categorySpends.forEach((sp) => {
    dailyMap.set(sp.date, (dailyMap.get(sp.date) || 0) + sp.amount);
  });

  const sortedDates = Array.from(dailyMap.keys()).sort(
    (a, b) => new Date(a).getTime() - new Date(b).getTime()
  );

  let runningTotal = 0;
  const dailyChartData = sortedDates.map((dateStr) => {
    const dailySpent = dailyMap.get(dateStr) || 0;
    runningTotal += dailySpent;
    const formattedFull = formatDate(dateStr);
    // Short label e.g. "28 Nov" from "28 Nov 2026"
    const shortLabel = formattedFull.split(' ').slice(0, 2).join(' ');
    return {
      date: dateStr,
      label: shortLabel || dateStr,
      fullDate: formattedFull,
      dailySpent,
      totalTillDay: runningTotal,
    };
  });

  const selectedSpends = categorySpends.filter((sp) => selectedIds.has(sp.id));
  const selectedTotal = selectedSpends.reduce((sum, sp) => sum + sp.amount, 0);
  const allSelected =
    categorySpends.length > 0 && selectedSpends.length === categorySpends.length;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(categorySpends.map((sp) => sp.id)));
    }
  };

  const handleStartEdit = () => {
    setEditName(category.name);
    setEditBudget(category.budget.toString());
    setActionError(null);
    setIsEditingCategory(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);

    const numericBudget = parseFloat(editBudget);
    if (isNaN(numericBudget) || numericBudget < 0) {
      setActionError('Budget must be >= 0');
      return;
    }

    const res = updateCategory(category.id, editName, numericBudget);
    if (res.success) {
      setIsEditingCategory(false);
    } else {
      setActionError(res.error || 'Failed to update category');
    }
  };

  const handleDelete = () => {
    setActionError(null);
    const res = deleteCategory(category.id);
    if (res.success) {
      onClose();
    } else {
      setActionError(res.error || 'Failed to delete category');
    }
  };

  const getStatusBadge = () => {
    if (status === 'exceeded') {
      const exceededAmount = Math.abs(remaining);
      return (
        <span className="px-2.5 py-1 text-[11px] font-bold bg-red-950/80 border border-red-800 text-red-400 rounded-full">
          Budget exceeded by {formatCurrency(exceededAmount)}
        </span>
      );
    }
    if (status === 'warning') {
      return (
        <span className="px-2.5 py-1 text-[11px] font-bold bg-amber-950/80 border border-amber-800 text-amber-400 rounded-full">
          Warning: Near Limit
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-950/80 border border-emerald-800 text-emerald-400 rounded-full">
        On Track
      </span>
    );
  };

  const getBarColor = () => {
    if (category.isCompleted) return 'bg-emerald-600/70';
    if (status === 'exceeded') return 'bg-red-500';
    if (status === 'warning') return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title={category.name}>
      <div className="space-y-4">
        {actionError && (
          <div className="p-3 bg-red-950/90 border border-red-500 text-red-200 rounded-xl text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Completion Status Header Badge */}
        {category.isCompleted && (
          <div className="p-3 bg-emerald-950/70 border border-emerald-800/80 rounded-2xl flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <div className="text-xs font-bold text-emerald-300">✓ COMPLETED</div>
                {category.completedAt && (
                  <div className="text-[10px] text-emerald-400/80">
                    Completed on {formatDate(category.completedAt)}
                  </div>
                )}
              </div>
            </div>
            {!showConfirmReopen && (
              <button
                onClick={() => setShowConfirmReopen(true)}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition flex items-center space-x-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reopen Job</span>
              </button>
            )}
          </div>
        )}

        {/* Confirmation: Mark Completed */}
        {showConfirmComplete && (
          <div className="p-4 bg-slate-900 border border-slate-700 rounded-2xl space-y-2.5 animate-slide-up">
            <div className="text-xs font-bold text-white">Mark job as completed?</div>
            <div className="text-xs text-slate-300 font-semibold">{category.name}</div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              This job will no longer appear on the Home screen, but its spending history and summary will remain available.
            </p>
            <div className="flex space-x-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  markCategoryCompleted(category.id);
                  setShowConfirmComplete(false);
                  onClose();
                }}
                className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl transition"
              >
                Mark completed
              </button>
              <button
                type="button"
                onClick={() => setShowConfirmComplete(false)}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Confirmation: Reopen Job */}
        {showConfirmReopen && (
          <div className="p-4 bg-slate-900 border border-slate-700 rounded-2xl space-y-2.5 animate-slide-up">
            <div className="text-xs font-bold text-white">Reopen this job?</div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              <strong className="text-slate-200">{category.name}</strong> will appear on the Home screen again.
            </p>
            <div className="flex space-x-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  reopenCategory(category.id);
                  setShowConfirmReopen(false);
                }}
                className="flex-1 py-2 bg-blue-500 hover:bg-blue-400 text-white font-bold text-xs rounded-xl transition"
              >
                Reopen
              </button>
              <button
                type="button"
                onClick={() => setShowConfirmReopen(false)}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {isEditingCategory ? (
          <form onSubmit={handleSaveEdit} className="p-4 bg-slate-800/80 rounded-2xl border border-slate-700 space-y-3">
            <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Edit Category
            </h4>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Category Name</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Budget (₹)</label>
              <input
                type="number"
                step="any"
                value={editBudget}
                onChange={(e) => setEditBudget(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-sm"
                required
              />
            </div>
            <div className="flex space-x-2 pt-1">
              <button
                type="submit"
                className="flex-1 py-2 bg-emerald-500 text-slate-950 font-bold text-xs rounded-xl"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setIsEditingCategory(false)}
                className="flex-1 py-2 bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          /* Stats Card */
          <div className="p-4 bg-slate-800/60 border border-slate-700/60 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div>{getStatusBadge()}</div>
              <div className="flex items-center space-x-1.5">
                {!category.isCompleted && !showConfirmComplete && (
                  <button
                    onClick={() => setShowConfirmComplete(true)}
                    className="px-2.5 py-1.5 text-xs font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800/80 rounded-xl transition hover:bg-emerald-900/60 flex items-center space-x-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Complete</span>
                  </button>
                )}
                <button
                  onClick={handleStartEdit}
                  className="p-2 text-slate-400 hover:text-white bg-slate-700/60 rounded-xl transition"
                  title="Edit Category"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={handleDelete}
                  className="p-2 text-red-400 hover:text-red-300 bg-red-950/50 border border-red-900/40 rounded-xl transition"
                  title="Delete Category"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase">Budget</span>
                <span className="text-sm font-semibold text-white">
                  {formatCurrency(category.budget)}
                </span>
              </div>
              <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase">Spent</span>
                <span className="text-sm font-semibold text-amber-400">
                  {formatCurrency(spent)}
                </span>
              </div>
              <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase">Remaining</span>
                <span
                  className={`text-sm font-semibold ${
                    remaining < 0 ? 'text-red-400' : 'text-emerald-400'
                  }`}
                >
                  {formatCurrency(remaining)}
                </span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1 pt-1">
              <div className="flex justify-between text-xs font-medium text-slate-400">
                <span>Usage</span>
                <span>{percentage}% used</span>
              </div>
              <div className="w-full h-2.5 bg-slate-700/80 rounded-full overflow-hidden">
                <div
                  className={`h-full ${getBarColor()} transition-all duration-300`}
                  style={{ width: `${Math.min(percentage, 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Daily & Cumulative Spending Chart */}
        {dailyChartData.length > 0 && (
          <div className="p-4 bg-slate-800/60 border border-slate-700/60 rounded-2xl space-y-2">
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Spending Trend
              </h4>
            </div>
            <div className="h-48 w-full pt-1">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={dailyChartData}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke="#64748b"
                    fontSize={10}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={10}
                    tickLine={false}
                    tickFormatter={(val: number) =>
                      val >= 1000
                        ? `₹${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k`
                        : `₹${val}`
                    }
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const item = payload[0].payload;
                        return (
                          <div className="p-2.5 bg-slate-900 border border-slate-700 rounded-xl shadow-xl text-xs space-y-1">
                            <p className="font-bold text-white">{item.fullDate}</p>
                            <p className="text-amber-400">
                              Day Spend: {formatCurrency(item.dailySpent)}
                            </p>
                            <p className="text-emerald-400">
                              Total Till Day: {formatCurrency(item.totalTillDay)}
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }}
                    formatter={(value) => (
                      <span className="text-slate-300 font-medium">{value}</span>
                    )}
                  />
                  <Bar
                    dataKey="dailySpent"
                    name="Day Spend"
                    fill="#f59e0b"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                  />
                  <Line
                    type="monotone"
                    dataKey="totalTillDay"
                    name="Total Till Day"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: '#10b981' }}
                    activeDot={{ r: 5 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Transactions List */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Transactions ({categorySpends.length})
            </h4>
            {categorySpends.length > 0 && (
              <button
                type="button"
                onClick={toggleSelectAll}
                className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 transition"
              >
                {allSelected ? 'Deselect all' : 'Select all'}
              </button>
            )}
          </div>
          <SelectionSummaryBar
            selectedCount={selectedSpends.length}
            selectedTotal={selectedTotal}
            onClear={() => setSelectedIds(new Set())}
          />
          {categorySpends.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-500 bg-slate-800/30 rounded-2xl border border-slate-800">
              No transactions recorded for this category yet
            </div>
          ) : (
            <div className="space-y-2">
              {categorySpends.map((sp) => {
                const src = sources.find((s) => s.id === sp.sourceId);
                const isSelected = selectedIds.has(sp.id);
                return (
                  <div
                    key={sp.id}
                    onClick={() => onEditSpend && onEditSpend(sp.id)}
                    className={`p-3 border rounded-xl flex items-center justify-between transition cursor-pointer active:scale-[0.99] ${
                      isSelected
                        ? 'bg-emerald-950/30 border-emerald-500/50 hover:bg-emerald-950/40'
                        : 'bg-slate-800/50 hover:bg-slate-800 border-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <TransactionCheckbox
                        checked={isSelected}
                        onToggle={() => toggleSelect(sp.id)}
                        ariaLabel={`Select ${sp.note || category.name}`}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-white truncate">
                          {sp.note || category.name}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {src ? src.name : 'Unknown Source'} · {formatDate(sp.date)}
                        </div>
                      </div>
                    </div>
                    <div className="text-sm font-bold text-slate-100 shrink-0 ml-2">
                      {formatCurrency(sp.amount)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </BottomSheet>
  );
};
