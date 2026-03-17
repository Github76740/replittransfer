import { useMemo, useState, useRef } from "react";
import { useVendors, useCreateVendor, useDeleteVendor } from "@/hooks/use-vendors";
import { useVendorEntries, useUpsertVendorEntry, useClearVendorEntries } from "@/hooks/use-vendor-entries";
import { EditableCell } from "./EditableCell";
import { formatCurrency, cn } from "@/lib/utils";
import { Loader2, ArrowLeft, PlusCircle, Trash2, Eraser } from "lucide-react";
import type { Category } from "@workspace/api-client-react";

interface VendorGridProps {
  departmentId: number;
  category: Category;
  year: number;
  onBack: () => void;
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
      {MONTHS.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function VendorGrid({ departmentId, category, year, onBack }: VendorGridProps) {
  const { data: vendors, isLoading: vendorsLoading } = useVendors();
  const { data: entries, isLoading: entriesLoading } = useVendorEntries({
    departmentId,
    categoryId: category.id,
    year,
  });
  const { mutate: upsertEntry, isPending: isUpserting } = useUpsertVendorEntry();
  const { mutate: createVendor, isPending: isCreating } = useCreateVendor();
  const { mutate: deleteVendor } = useDeleteVendor();
  const { mutate: clearEntries } = useClearVendorEntries();

  const [newVendorName, setNewVendorName] = useState("");
  const [distributeState, setDistributeState] = useState<Record<number, RowDistributeState>>({});
  const totalInputRefs = useRef<Record<number, HTMLInputElement | null>>({});

  const isLoading = vendorsLoading || entriesLoading;

  const getRowState = (vendorId: number): RowDistributeState =>
    distributeState[vendorId] ?? { totalAmount: "", startMonth: 4, endMonth: 3 };

  const updateRowState = (vendorId: number, patch: Partial<RowDistributeState>) => {
    setDistributeState((prev) => ({
      ...prev,
      [vendorId]: { ...getRowState(vendorId), ...patch },
    }));
  };

  const { entryMap, monthlyTotals, vendorTotals, grandTotal } = useMemo(() => {
    const map: Record<string, number> = {};
    const mTotals: Record<number, number> = {};
    const vTotals: Record<number, number> = {};
    let gTotal = 0;

    MONTHS.forEach((m) => { mTotals[m.value] = 0; });

    if (entries) {
      entries.forEach((e) => {
        const key = `${e.vendorId}-${e.month}`;
        map[key] = e.amount;
        mTotals[e.month] = (mTotals[e.month] || 0) + e.amount;
        vTotals[e.vendorId] = (vTotals[e.vendorId] || 0) + e.amount;
        gTotal += e.amount;
      });
    }

    return { entryMap: map, monthlyTotals: mTotals, vendorTotals: vTotals, grandTotal: gTotal };
  }, [entries]);

  const handleSave = (vendorId: number, month: number, amount: number) => {
    upsertEntry({ vendorId, departmentId, categoryId: category.id, year, month, amount });
  };

  const distributeWith = (vendorId: number, totalAmount: string, startMonth: number, endMonth: number) => {
    const total = parseFloat(totalAmount);
    if (isNaN(total) || total <= 0) return;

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
      upsertEntry({ vendorId, departmentId, categoryId: category.id, year, month: m, amount });
    });
  };

  const handleDistribute = (vendorId: number) => {
    const { totalAmount, startMonth, endMonth } = getRowState(vendorId);
    distributeWith(vendorId, totalAmount, startMonth, endMonth);
    updateRowState(vendorId, { totalAmount: "" });
  };

  const handleAddVendor = () => {
    const name = newVendorName.trim();
    if (!name) return;
    createVendor({ name }, { onSuccess: () => setNewVendorName("") });
  };

  const handleClearVendor = (vendorId: number) => {
    clearEntries({ departmentId, categoryId: category.id, year, vendorId });
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Header with back button */}
      <div className="flex items-center gap-3 bg-card border border-border rounded-2xl px-4 py-3 shadow-sm">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          Back to Expenses
        </button>
        <div className="w-px h-5 bg-border" />
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Category</span>
          <span className="text-sm font-semibold text-foreground">{category.name}</span>
        </div>
        <div className="ml-auto text-sm font-mono font-bold text-primary">
          Total: {formatCurrency(grandTotal)}
        </div>
      </div>

      {/* Vendor Grid */}
      <div className="bg-card border border-border/60 rounded-2xl shadow-xl shadow-black/[0.02] overflow-hidden">
        {isLoading ? (
          <div className="h-48 flex items-center justify-center">
            <Loader2 className="w-7 h-7 text-primary animate-spin" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="sticky left-0 z-30 bg-secondary/80 backdrop-blur-md p-4 font-display font-semibold text-sm text-foreground border-b border-r border-border shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)] w-[220px] min-w-[180px]">
                    Vendor
                  </th>
                  <th className="p-3 font-display font-semibold text-xs text-center text-muted-foreground border-b border-r border-border/50 bg-secondary/30 min-w-[130px] whitespace-nowrap">
                    Total Amount
                  </th>
                  <th className="p-3 font-display font-semibold text-xs text-center text-muted-foreground border-b border-r border-border/50 bg-secondary/30 min-w-[90px] whitespace-nowrap">
                    Start Month
                  </th>
                  <th className="p-3 font-display font-semibold text-xs text-center text-muted-foreground border-b border-r border-border/60 bg-secondary/30 min-w-[90px] whitespace-nowrap">
                    End Month
                  </th>
                  {MONTHS.map((m) => (
                    <th key={m.value} className="p-3 font-display font-semibold text-sm text-center text-muted-foreground border-b border-r border-border/50 bg-card min-w-[110px]">
                      {m.label}
                    </th>
                  ))}
                  <th className="sticky right-0 z-20 bg-secondary/50 backdrop-blur-md p-4 font-display font-bold text-sm text-right text-foreground border-b border-l border-border min-w-[140px]">
                    Annual Total
                  </th>
                  <th className="bg-card border-b border-border/50 w-20" />
                </tr>
              </thead>
              <tbody>
                {!vendors || vendors.length === 0 ? (
                  <tr>
                    <td colSpan={MONTHS.length + 6} className="py-12 text-center text-muted-foreground text-sm">
                      No vendors yet — add one below.
                    </td>
                  </tr>
                ) : (
                  vendors.map((vendor) => {
                    const rowState = getRowState(vendor.id);

                    return (
                      <tr key={vendor.id} className="group hover:bg-primary/[0.02] transition-colors">
                        {/* Vendor name */}
                        <td className="sticky left-0 z-20 bg-card group-hover:bg-primary/[0.02] p-4 text-sm font-medium text-foreground border-b border-r border-border shadow-[2px_0_5px_-2px_rgba(0,0,0,0.02)]">
                          {vendor.name}
                        </td>

                        {/* Total Amount */}
                        <td className="border-b border-r border-border/50 bg-secondary/10 group-hover:bg-secondary/20 p-2">
                          <input
                            ref={(el) => { totalInputRefs.current[vendor.id] = el; }}
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="Enter total..."
                            value={rowState.totalAmount}
                            onChange={(e) => updateRowState(vendor.id, { totalAmount: e.target.value })}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleDistribute(vendor.id);
                              if (e.key === "Escape") updateRowState(vendor.id, { totalAmount: "" });
                            }}
                            onBlur={() => { if (rowState.totalAmount !== "") handleDistribute(vendor.id); }}
                            className="w-full bg-transparent text-xs font-mono text-foreground placeholder:text-muted-foreground/50 border border-border/60 rounded-md px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary/60 focus:border-primary/60"
                          />
                        </td>

                        {/* Start Month */}
                        <td className="border-b border-r border-border/50 bg-secondary/10 group-hover:bg-secondary/20 p-2">
                          <MonthSelect
                            value={rowState.startMonth}
                            onChange={(v) => {
                              updateRowState(vendor.id, { startMonth: v });
                              if (rowState.totalAmount !== "") {
                                distributeWith(vendor.id, rowState.totalAmount, v, rowState.endMonth);
                              }
                            }}
                          />
                        </td>

                        {/* End Month */}
                        <td className="border-b border-r border-border/60 bg-secondary/10 group-hover:bg-secondary/20 p-2">
                          <MonthSelect
                            value={rowState.endMonth}
                            onChange={(v) => {
                              updateRowState(vendor.id, { endMonth: v });
                              if (rowState.totalAmount !== "") {
                                distributeWith(vendor.id, rowState.totalAmount, rowState.startMonth, v);
                              }
                            }}
                          />
                        </td>

                        {/* Month cells */}
                        {MONTHS.map((month) => {
                          const key = `${vendor.id}-${month.value}`;
                          const value = entryMap[key] || 0;

                          const fyOrder = MONTHS.map((m) => m.value);
                          const startIdx = fyOrder.indexOf(rowState.startMonth);
                          const endIdx = fyOrder.indexOf(rowState.endMonth);
                          const mIdx = fyOrder.indexOf(month.value);
                          const inRange =
                            startIdx <= endIdx
                              ? mIdx >= startIdx && mIdx <= endIdx
                              : mIdx >= startIdx || mIdx <= endIdx;
                          const showHighlight = rowState.totalAmount !== "" && inRange;

                          return (
                            <td
                              key={month.value}
                              className={cn(
                                "relative border-b border-r border-border/50 p-0 transition-colors",
                                showHighlight ? "bg-primary/5" : "bg-card group-hover:bg-transparent"
                              )}
                            >
                              <EditableCell
                                value={value}
                                onSave={(v) => handleSave(vendor.id, month.value, v)}
                                isSaving={isUpserting}
                              />
                            </td>
                          );
                        })}

                        {/* Annual total */}
                        <td className="sticky right-0 z-10 bg-card group-hover:bg-primary/[0.02] p-4 text-right font-mono font-semibold text-sm text-foreground border-b border-l border-border">
                          {formatCurrency(vendorTotals[vendor.id] || 0)}
                        </td>

                        {/* Clear + Delete actions */}
                        <td className="border-b border-border/30 p-2">
                          <div className="flex items-center gap-1 justify-center">
                            <button
                              onClick={() => handleClearVendor(vendor.id)}
                              className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-amber-500/10 text-muted-foreground hover:text-amber-600"
                              title="Clear all amounts for this vendor"
                            >
                              <Eraser className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => deleteVendor(vendor.id)}
                              className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                              title="Remove vendor"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              <tfoot className="sticky bottom-0 z-30 bg-secondary/80 backdrop-blur-md">
                <tr>
                  <td className="sticky left-0 z-30 bg-secondary/80 backdrop-blur-md p-4 font-display font-bold text-sm text-foreground border-r border-t border-border shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                    Monthly Totals
                  </td>
                  <td className="border-r border-t border-border/50 bg-secondary/50" />
                  <td className="border-r border-t border-border/50 bg-secondary/50" />
                  <td className="border-r border-t border-border/60 bg-secondary/50" />
                  {MONTHS.map((m) => (
                    <td key={m.value} className="p-4 text-right font-mono font-semibold text-sm text-foreground border-r border-t border-border/50">
                      {formatCurrency(monthlyTotals[m.value] || 0)}
                    </td>
                  ))}
                  <td className="sticky right-0 z-30 bg-primary/10 backdrop-blur-md p-4 text-right font-mono font-bold text-base text-primary border-l border-t border-border">
                    {formatCurrency(grandTotal)}
                  </td>
                  <td className="border-t border-border/30 bg-secondary/50" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {/* Add Vendor */}
        <div className="border-t border-border/50 p-4 flex items-center gap-3 bg-card/50">
          <input
            type="text"
            placeholder="Add new vendor..."
            value={newVendorName}
            onChange={(e) => setNewVendorName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleAddVendor(); }}
            className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/60 placeholder:text-muted-foreground/50"
          />
          <button
            onClick={handleAddVendor}
            disabled={!newVendorName.trim() || isCreating}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
          >
            <PlusCircle className="w-4 h-4" />
            Add Vendor
          </button>
        </div>
      </div>
    </div>
  );
}
