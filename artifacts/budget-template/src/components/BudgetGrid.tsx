import { useMemo } from "react";
import { useCategories } from "@/hooks/use-categories";
import { useBudgetEntries } from "@/hooks/use-budget";
import { useClearVendorEntries } from "@/hooks/use-vendor-entries";
import { formatCurrency } from "@/lib/utils";
import { Loader2, AlertCircle, ChevronRight, Eraser } from "lucide-react";
import type { Category } from "@workspace/api-client-react";

interface BudgetGridProps {
  departmentId: number;
  year: number;
  onCategoryClick: (category: Category) => void;
}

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

export function BudgetGrid({ departmentId, year, onCategoryClick }: BudgetGridProps) {
  const { data: categories, isLoading: catsLoading } = useCategories();
  const { data: entries, isLoading: entriesLoading } = useBudgetEntries({ departmentId, year });
  const { mutate: clearEntries } = useClearVendorEntries();

  const isLoading = catsLoading || entriesLoading;

  const { entryMap, monthlyTotals, categoryTotals, grandTotal } = useMemo(() => {
    const map: Record<string, number> = {};
    const mTotals: Record<number, number> = {};
    const cTotals: Record<number, number> = {};
    let gTotal = 0;

    MONTHS.forEach((m) => { mTotals[m.value] = 0; });

    if (entries) {
      entries.forEach((entry) => {
        const key = `${entry.categoryId}-${entry.month}`;
        map[key] = entry.amount;
        mTotals[entry.month] = (mTotals[entry.month] || 0) + entry.amount;
        cTotals[entry.categoryId] = (cTotals[entry.categoryId] || 0) + entry.amount;
        gTotal += entry.amount;
      });
    }

    return { entryMap: map, monthlyTotals: mTotals, categoryTotals: cTotals, grandTotal: gTotal };
  }, [entries]);

  const handleClearCategory = (e: React.MouseEvent, categoryId: number) => {
    e.stopPropagation();
    clearEntries({ departmentId, categoryId, year });
  };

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

  const sortedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="bg-card border border-border/60 rounded-2xl shadow-xl shadow-black/[0.02] overflow-hidden flex flex-col">
      <div className="px-4 py-2.5 border-b border-border/40 bg-muted/30 text-xs text-muted-foreground">
        Click on an expense category to enter vendor-wise amounts
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr>
              <th className="sticky left-0 z-30 bg-secondary/80 backdrop-blur-md p-4 font-display font-semibold text-sm text-foreground border-b border-r border-border shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)] w-[250px] min-w-[220px]">
                Expense Category
              </th>
              {MONTHS.map((month) => (
                <th key={month.value} className="p-3 font-display font-semibold text-sm text-center text-muted-foreground border-b border-r border-border/50 bg-card min-w-[120px]">
                  {month.label}
                </th>
              ))}
              <th className="sticky right-0 z-20 bg-secondary/50 backdrop-blur-md p-4 font-display font-bold text-sm text-right text-foreground border-b border-l border-border min-w-[150px]">
                Annual Total
              </th>
              <th className="bg-card border-b border-border/50 w-10" />
            </tr>
          </thead>
          <tbody>
            {sortedCategories.map((category) => (
              <tr
                key={category.id}
                className="group hover:bg-primary/[0.03] cursor-pointer transition-colors"
                onClick={() => onCategoryClick(category)}
              >
                {/* Category name — clickable drill-down */}
                <td className="sticky left-0 z-20 bg-card group-hover:bg-primary/[0.03] p-4 text-sm font-medium text-foreground border-b border-r border-border shadow-[2px_0_5px_-2px_rgba(0,0,0,0.02)]">
                  <span className="flex items-center gap-2">
                    <span className="flex-1">{category.name}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/50 group-hover:text-primary transition-colors shrink-0" />
                  </span>
                </td>

                {/* Month cells — read-only aggregate from vendor entries */}
                {MONTHS.map((month) => {
                  const key = `${category.id}-${month.value}`;
                  const value = entryMap[key] || 0;
                  return (
                    <td key={month.value} className="border-b border-r border-border/50 p-3 bg-card group-hover:bg-primary/[0.03] text-right font-mono text-sm transition-colors">
                      <span className={value === 0 ? "text-muted-foreground/30" : "text-foreground font-medium"}>
                        {value === 0 ? "–" : formatCurrency(value)}
                      </span>
                    </td>
                  );
                })}

                {/* Annual total per category */}
                <td className="sticky right-0 z-10 bg-card group-hover:bg-primary/[0.03] p-4 text-right font-mono font-semibold text-sm text-foreground border-b border-l border-border transition-colors">
                  {formatCurrency(categoryTotals[category.id] || 0)}
                </td>

                {/* Clear row */}
                <td className="border-b border-border/30 p-2 text-center">
                  <button
                    onClick={(e) => handleClearCategory(e, category.id)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-amber-500/10 text-muted-foreground hover:text-amber-600"
                    title="Clear all amounts for this category"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="sticky bottom-0 z-30 bg-secondary/80 backdrop-blur-md">
            <tr>
              <td className="sticky left-0 z-30 bg-secondary/80 backdrop-blur-md p-4 font-display font-bold text-sm text-foreground border-r border-border shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                Monthly Totals
              </td>
              {MONTHS.map((month) => (
                <td key={month.value} className="p-4 text-right font-mono font-semibold text-sm text-foreground border-r border-border/50">
                  {formatCurrency(monthlyTotals[month.value] || 0)}
                </td>
              ))}
              <td className="sticky right-0 z-30 bg-primary/10 backdrop-blur-md p-4 text-right font-mono font-bold text-base text-primary border-l border-border">
                {formatCurrency(grandTotal)}
              </td>
              <td className="bg-secondary/80" />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
