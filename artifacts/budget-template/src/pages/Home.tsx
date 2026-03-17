import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { BudgetGrid } from "@/components/BudgetGrid";
import { VendorGrid } from "@/components/VendorGrid";
import { useDepartments } from "@/hooks/use-departments";
import { LassoSelect, Calendar, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Category } from "@workspace/api-client-react";

export default function Home() {
  const { data: departments, isLoading } = useDepartments();
  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);

  // For Indian FY April–March: FY starting April 2025 = "FY 2025-26"
  const today = new Date();
  const currentFyStart = today.getMonth() >= 3 ? today.getFullYear() : today.getFullYear() - 1;
  const [selectedYear, setSelectedYear] = useState<number>(currentFyStart);

  // Auto-select first department when loaded if none selected
  useEffect(() => {
    if (departments && departments.length > 0 && !selectedDeptId) {
      setSelectedDeptId(departments[0].id);
    }
  }, [departments, selectedDeptId]);

  // Reset category drill-down when dept or year changes
  useEffect(() => {
    setSelectedCategory(null);
  }, [selectedDeptId, selectedYear]);

  const years = [currentFyStart - 2, currentFyStart - 1, currentFyStart, currentFyStart + 1, currentFyStart + 2];
  const fyLabel = (y: number) => `FY ${y}-${String(y + 1).slice(-2)}`;

  return (
    <Layout>
      <div className="flex flex-col gap-6">

        {/* Controls Header */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between bg-card p-4 rounded-2xl border border-border shadow-sm">
          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            {/* Department Selector */}
            <div className="flex flex-col gap-1.5 w-full sm:w-64">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider ml-1">Department</label>
              <div className="relative">
                <select
                  value={selectedDeptId || ""}
                  onChange={(e) => setSelectedDeptId(Number(e.target.value))}
                  disabled={isLoading || !departments?.length}
                  className="w-full appearance-none bg-background border-2 border-input rounded-xl pl-4 pr-10 py-2.5 text-sm font-medium focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? (
                    <option>Loading...</option>
                  ) : departments?.length === 0 ? (
                    <option>No departments found</option>
                  ) : (
                    departments?.map(d => (
                      <option key={d.id} value={d.id}>{d.name} ({d.headName})</option>
                    ))
                  )}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground">
                  <LassoSelect className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* Year Selector */}
            <div className="flex flex-col gap-1.5 w-full sm:w-44">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider ml-1">Fiscal Year</label>
              <div className="relative">
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="w-full appearance-none bg-background border-2 border-input rounded-xl pl-10 pr-10 py-2.5 text-sm font-medium focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all cursor-pointer"
                >
                  {years.map(y => (
                    <option key={y} value={y}>{fyLabel(y)}</option>
                  ))}
                </select>
                <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-primary">
                  <Calendar className="w-4 h-4" />
                </div>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground">
                  <LassoSelect className="w-4 h-4" />
                </div>
              </div>
            </div>
          </div>

          <Button variant="outline" className="shrink-0 gap-2">
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
        </div>

        {/* Grid — switches between expense summary and vendor drill-down */}
        <div className="w-full">
          {selectedCategory && selectedDeptId ? (
            <VendorGrid
              departmentId={selectedDeptId}
              category={selectedCategory}
              year={selectedYear}
              onBack={() => setSelectedCategory(null)}
            />
          ) : (
            <BudgetGrid
              departmentId={selectedDeptId!}
              year={selectedYear}
              onCategoryClick={(cat) => setSelectedCategory(cat)}
            />
          )}
        </div>

      </div>
    </Layout>
  );
}
