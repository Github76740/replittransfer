import { useMemo, useState, useRef } from "react";
import { useCategories } from "@/hooks/use-categories";
import { useBudgetEntries, useUpsertBudgetEntry } from "@/hooks/use-budget";
import { EditableCell } from "./EditableCell";
import { formatCurrency, cn } from "@/lib/utils";
import { Loader2, AlertCircle } from "lucide-react";

interface BudgetGridProps {
  departmentId: number;
  year: number;
}

// Financial year order: April (4) → March (3)
const MONTHS: { label: string; value: number }[] = [
  { label: "Apr", value: 4 },
  { label: "May", value: 5 },
  { label: "Jun", value: 6 },
  { label: "Jul", value: 7 },
  { label: "Aug", value: 8 },
  { label: "Sep", value: 9 },
  { label: "Oct", value: 10 },
  { label: "Nov", value: 11 },
  { label: "Dec", value: 12 },
  { label: "Jan", value: 1 },
  { label: "Feb", value: 2 },
  { label: "Mar", value: 3 },
];

const MONTH_OPTIONS = MONTHS;

interface RowDistributeState {
  totalAmount: string;
  startMonth: number;
  endMonth: number;
}

function MonthSelect({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full bg-transparent text-xs font-mono text-foreground border border-border/60 rounded-md px-1.5 py-1 focus:outline-none focus:ring-1 focus:ring-primary/50 cursor-pointer"
    >
      {MONTH_OPTIONS.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function BudgetGrid({ departmentId, year }: BudgetGridProps) {
  const { data: categories, isLoading: catsLoading } = useCategories();
  const { data: entries, isLoading: entriesLoading } = useBudgetEntries({ departmentId, year });
  const { mutate: upsertEntry, isPending: isUpserting } = useUpsertBudgetEntry();

  const isLoading = catsLoading || entriesLoading;

  // Per-row distribute state
  const [distributeState, setDistributeState] = useState<Record<number, RowDistributeState>>({});
  const totalInputRefs = useRef<Record<number, HTMLInputElement | null>>({});

  // Default: full financial year Apr (4) → Mar (3)
  const getRowState = (categoryId: number): RowDistributeState =>
    distributeState[categoryId] ?? { totalAmount: "", startMonth: 4, endMonth: 3 };

  const updateRowState = (categoryId: number, patch: Partial<RowDistributeState>) => {
    setDistributeState((prev) => ({
      ...prev,
      [categoryId]: { ...getRowState(categoryId), ...patch },
    }));
  };

  const { entryMap, monthlyTotals, categoryTotals, grandTotal } = useMemo(() => {
    const map: Record<string, number> = {};
    const mTotals = Array(12).fill(0);
    const cTotals: Record<number, number> = {};
    let gTotal = 0;

    if (entries) {
      entries.forEach((entry) => {
        const key = `${entry.categoryId}-${entry.month}`;
        map[key] = entry.amount;
        mTotals[entry.month - 1] += entry.amount;
        cTotals[entry.categoryId] = (cTotals[entry.categoryId] || 0) + entry.amount;
        gTotal += entry.amount;
      });
    }

    return { entryMap: map, monthlyTotals: mTotals, categoryTotals: cTotals, grandTotal: gTotal };
  }, [entries]);

  if (!departmentId) {
    return (
      <div className="h-64 flex flex-col items-center justify-center border-2 border-dashed border-border rounded-2xl bg-card">
        <AlertCircle className="w-12 h-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-display font-semibold text-foreground">No Department Selected</h3>
        <p className="text-muted-foreground">Please select a department to view its budget.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="h-64 flex items-center justify-center border border-border rounded-2xl bg-card shadow-sm">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (!categories || categories.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center border-2 border-dashed border-border rounded-2xl bg-card">
        <h3 className="text-lg font-display font-semibold text-foreground">No Categories Found</h3>
        <p className="text-muted-foreground">Add expense categories in the Categories tab first.</p>
      </div>
    );
  }

  const handleSave = (categoryId: number, month: number, amount: number) => {
    upsertEntry({ departmentId, categoryId, year, month, amount });
  };

  const handleDistribute = (categoryId: number) => {
    const { totalAmount, startMonth, endMonth } = getRowState(categoryId);
    const total = parseFloat(totalAmount);
    if (isNaN(total) || total <= 0) return;

    // Build ordered list of months in FY order (handles Apr→Mar wrap-around)
    const fyOrder = MONTHS.map((m) => m.value);
    const startIdx = fyOrder.indexOf(startMonth);
    const endIdx = fyOrder.indexOf(endMonth);
    const monthsInRange: number[] =
      startIdx <= endIdx
        ? fyOrder.slice(startIdx, endIdx + 1)
        : [...fyOrder.slice(startIdx), ...fyOrder.slice(0, endIdx + 1)];

    const numMonths = monthsInRange.length;
    const perMonth = Math.round((total / numMonths) * 100) / 100;
    const remainder = Math.round((total - perMonth * numMonths) * 100) / 100;

    monthsInRange.forEach((m, i) => {
      const amount = i === numMonths - 1 ? perMonth + remainder : perMonth;
      upsertEntry({ departmentId, categoryId, year, month: m, amount });
    });

    updateRowState(categoryId, { totalAmount: "" });
  };

  const sortedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="bg-card border border-border/60 rounded-2xl shadow-xl shadow-black/[0.02] overflow-hidden flex flex-col">
      <div className="overflow-x-auto spreadsheet-container">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr>
              {/* Category label */}
              <th className="sticky left-0 z-30 bg-secondary/80 backdrop-blur-md p-4 font-display font-semibold text-sm text-foreground border-b border-r border-border shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)] w-[220px] min-w-[180px]">
                Expense Category
              </th>

              {/* Distribute helper columns */}
              <th className="p-3 font-display font-semibold text-xs text-center text-muted-foreground border-b border-r border-border/50 bg-secondary/30 min-w-[130px] whitespace-nowrap">
                Total Amount
              </th>
              <th className="p-3 font-display font-semibold text-xs text-center text-muted-foreground border-b border-r border-border/50 bg-secondary/30 min-w-[90px] whitespace-nowrap">
                Start Month
              </th>
              <th className="p-3 font-display font-semibold text-xs text-center text-muted-foreground border-b border-r border-border/60 bg-secondary/30 min-w-[90px] whitespace-nowrap">
                End Month
              </th>

              {/* Month columns */}
              {MONTHS.map((month) => (
                <th key={month.value} className="p-3 font-display font-semibold text-sm text-center text-muted-foreground border-b border-r border-border/50 bg-card min-w-[110px]">
                  {month.label}
                </th>
              ))}

              {/* Annual total */}
              <th className="sticky right-0 z-20 bg-secondary/50 backdrop-blur-md p-4 font-display font-bold text-sm text-right text-foreground border-b border-l border-border min-w-[140px]">
                Annual Total
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedCategories.map((category) => {
              const rowState = getRowState(category.id);

              return (
                <tr key={category.id} className="group hover:bg-primary/[0.02] transition-colors">
                  {/* Category name */}
                  <td className="sticky left-0 z-20 bg-card group-hover:bg-primary/[0.02] p-4 text-sm font-medium text-foreground border-b border-r border-border shadow-[2px_0_5px_-2px_rgba(0,0,0,0.02)]">
                    {category.name}
                  </td>

                  {/* Total Amount input */}
                  <td className="border-b border-r border-border/50 bg-secondary/10 group-hover:bg-secondary/20 p-2">
                    <input
                      ref={(el) => { totalInputRefs.current[category.id] = el; }}
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Enter total..."
                      value={rowState.totalAmount}
                      onChange={(e) => updateRowState(category.id, { totalAmount: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleDistribute(category.id);
                        if (e.key === "Escape") updateRowState(category.id, { totalAmount: "" });
                      }}
                      onBlur={() => {
                        if (rowState.totalAmount !== "") handleDistribute(category.id);
                      }}
                      className="w-full bg-transparent text-xs font-mono text-foreground placeholder:text-muted-foreground/50 border border-border/60 rounded-md px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary/60 focus:border-primary/60"
                    />
                  </td>

                  {/* Start Month */}
                  <td className="border-b border-r border-border/50 bg-secondary/10 group-hover:bg-secondary/20 p-2">
                    <MonthSelect
                      value={rowState.startMonth}
                      onChange={(v) => updateRowState(category.id, { startMonth: v })}
                    />
                  </td>

                  {/* End Month */}
                  <td className="border-b border-r border-border/60 bg-secondary/10 group-hover:bg-secondary/20 p-2">
                    <MonthSelect
                      value={rowState.endMonth}
                      onChange={(v) => updateRowState(category.id, { endMonth: v })}
                    />
                  </td>

                  {/* Month cells */}
                  {MONTHS.map((month) => {
                    const monthVal = month.value;
                    const key = `${category.id}-${monthVal}`;
                    const value = entryMap[key] || 0;

                    // Determine if this month is within the selected FY range (handles wrap-around)
                    const fyOrder = MONTHS.map((m) => m.value);
                    const startIdx = fyOrder.indexOf(rowState.startMonth);
                    const endIdx = fyOrder.indexOf(rowState.endMonth);
                    const monthIdx = fyOrder.indexOf(monthVal);
                    const inRange =
                      startIdx <= endIdx
                        ? monthIdx >= startIdx && monthIdx <= endIdx
                        : monthIdx >= startIdx || monthIdx <= endIdx;
                    const showHighlight = rowState.totalAmount !== "" && inRange;

                    return (
                      <td
                        key={monthVal}
                        className={cn(
                          "relative border-b border-r border-border/50 p-0 transition-colors",
                          showHighlight ? "bg-primary/5" : "bg-card group-hover:bg-transparent"
                        )}
                      >
                        <EditableCell
                          value={value}
                          onSave={(newVal) => handleSave(category.id, monthVal, newVal)}
                          isSaving={isUpserting}
                        />
                      </td>
                    );
                  })}

                  {/* Annual Total */}
                  <td className="sticky right-0 z-10 bg-card group-hover:bg-primary/[0.02] p-4 text-right font-mono font-semibold text-sm text-foreground border-b border-l border-border">
                    {formatCurrency(categoryTotals[category.id] || 0)}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="sticky bottom-0 z-30 bg-secondary/80 backdrop-blur-md">
            <tr>
              <td className="sticky left-0 z-30 bg-secondary/80 backdrop-blur-md p-4 font-display font-bold text-sm text-foreground border-r border-border shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                Monthly Totals
              </td>
              {/* Empty cells under helper columns */}
              <td className="border-r border-border/50 bg-secondary/50" />
              <td className="border-r border-border/50 bg-secondary/50" />
              <td className="border-r border-border/60 bg-secondary/50" />
              {monthlyTotals.map((total, i) => (
                <td key={i} className="p-4 text-right font-mono font-semibold text-sm text-foreground border-r border-border/50">
                  {formatCurrency(total)}
                </td>
              ))}
              <td className="sticky right-0 z-30 bg-primary/10 backdrop-blur-md p-4 text-right font-mono font-bold text-base text-primary border-l border-border">
                {formatCurrency(grandTotal)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
