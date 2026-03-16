import { useMemo } from "react";
import { useCategories } from "@/hooks/use-categories";
import { useBudgetEntries, useUpsertBudgetEntry } from "@/hooks/use-budget";
import { EditableCell } from "./EditableCell";
import { formatCurrency, cn } from "@/lib/utils";
import { Loader2, AlertCircle } from "lucide-react";

interface BudgetGridProps {
  departmentId: number;
  year: number;
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun", 
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

export function BudgetGrid({ departmentId, year }: BudgetGridProps) {
  const { data: categories, isLoading: catsLoading } = useCategories();
  const { data: entries, isLoading: entriesLoading } = useBudgetEntries({ departmentId, year });
  const { mutate: upsertEntry, isPending: isUpserting } = useUpsertBudgetEntry();

  const isLoading = catsLoading || entriesLoading;

  // Process data for easy rendering
  const { entryMap, monthlyTotals, categoryTotals, grandTotal } = useMemo(() => {
    const map: Record<string, number> = {};
    const mTotals = Array(12).fill(0);
    const cTotals: Record<number, number> = {};
    let gTotal = 0;

    if (entries) {
      entries.forEach(entry => {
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
    upsertEntry({
      departmentId,
      categoryId,
      year,
      month,
      amount
    });
  };

  const sortedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="bg-card border border-border/60 rounded-2xl shadow-xl shadow-black/[0.02] overflow-hidden flex flex-col">
      <div className="overflow-x-auto spreadsheet-container">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr>
              <th className="sticky left-0 z-30 bg-secondary/80 backdrop-blur-md p-4 font-display font-semibold text-sm text-foreground border-b border-r border-border shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)] w-[250px] min-w-[200px]">
                Expense Category
              </th>
              {MONTHS.map((month) => (
                <th key={month} className="p-3 font-display font-semibold text-sm text-center text-muted-foreground border-b border-r border-border/50 bg-card min-w-[120px]">
                  {month}
                </th>
              ))}
              <th className="sticky right-0 z-20 bg-secondary/50 backdrop-blur-md p-4 font-display font-bold text-sm text-right text-foreground border-b border-l border-border min-w-[140px]">
                Annual Total
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedCategories.map((category) => (
              <tr key={category.id} className="group hover:bg-primary/[0.02] transition-colors">
                <td className="sticky left-0 z-20 bg-card group-hover:bg-primary/[0.02] p-4 text-sm font-medium text-foreground border-b border-r border-border shadow-[2px_0_5px_-2px_rgba(0,0,0,0.02)]">
                  {category.name}
                </td>
                {MONTHS.map((_, i) => {
                  const monthIndex = i + 1;
                  const key = `${category.id}-${monthIndex}`;
                  const value = entryMap[key] || 0;
                  
                  return (
                    <td key={monthIndex} className="relative border-b border-r border-border/50 p-0 bg-card group-hover:bg-transparent transition-colors">
                      <EditableCell
                        value={value}
                        onSave={(newVal) => handleSave(category.id, monthIndex, newVal)}
                        isSaving={isUpserting}
                      />
                    </td>
                  );
                })}
                <td className="sticky right-0 z-10 bg-card group-hover:bg-primary/[0.02] p-4 text-right font-mono font-semibold text-sm text-foreground border-b border-l border-border">
                  {formatCurrency(categoryTotals[category.id] || 0)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="sticky bottom-0 z-30 bg-secondary/80 backdrop-blur-md">
            <tr>
              <td className="sticky left-0 z-30 bg-secondary/80 backdrop-blur-md p-4 font-display font-bold text-sm text-foreground border-r border-border shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                Monthly Totals
              </td>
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
