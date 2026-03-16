import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useCategories, useCreateCategory, useDeleteCategory } from "@/hooks/use-categories";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tags, Hash, Plus, Trash2, Loader2 } from "lucide-react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const formSchema = z.object({
  name: z.string().min(2, "Category name is required"),
  sortOrder: z.coerce.number().int().min(0, "Must be positive"),
});

type FormValues = z.infer<typeof formSchema>;

export default function Categories() {
  const { data: categories, isLoading } = useCategories();
  const { mutate: createCat, isPending: isCreating } = useCreateCategory();
  const { mutate: deleteCat, isPending: isDeleting } = useDeleteCategory();
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const maxSortOrder = categories?.length 
    ? Math.max(...categories.map(c => c.sortOrder)) 
    : 0;

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "", sortOrder: maxSortOrder + 10 }
  });

  const onSubmit = (data: FormValues) => {
    createCat(data, {
      onSuccess: () => {
        reset({ name: "", sortOrder: data.sortOrder + 10 });
      }
    });
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this category? Budget entries for this category will be orphaned.")) {
      setDeletingId(id);
      deleteCat(id, {
        onSettled: () => setDeletingId(null)
      });
    }
  };

  const sortedCategories = [...(categories || [])].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-8">
        
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-display font-bold text-foreground">Expense Categories</h2>
            <p className="text-muted-foreground mt-1">Define the rows that appear in the budget grid.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Create Form */}
          <div className="lg:col-span-1">
            <div className="bg-card border border-border/60 rounded-2xl p-6 shadow-lg shadow-black/[0.02]">
              <h3 className="text-lg font-display font-semibold mb-4 flex items-center gap-2">
                <Plus className="w-5 h-5 text-primary" />
                Add Category
              </h3>
              
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground">Category Name</label>
                  <div className="relative">
                    <Input 
                      {...register("name")} 
                      placeholder="e.g. Software Licenses" 
                      className="pl-10"
                    />
                    <Tags className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
                  </div>
                  {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground">Display Order</label>
                  <div className="relative">
                    <Input 
                      type="number"
                      {...register("sortOrder")} 
                      className="pl-10"
                    />
                    <Hash className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
                  </div>
                  <p className="text-xs text-muted-foreground">Lower numbers appear first.</p>
                  {errors.sortOrder && <p className="text-sm text-destructive">{errors.sortOrder.message}</p>}
                </div>

                <Button type="submit" className="w-full" disabled={isCreating}>
                  {isCreating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Create Category
                </Button>
              </form>
            </div>
          </div>

          {/* List */}
          <div className="lg:col-span-2">
            <div className="bg-card border border-border/60 rounded-2xl shadow-lg shadow-black/[0.02] overflow-hidden">
              <div className="p-6 border-b border-border bg-secondary/20 flex justify-between items-center">
                <h3 className="text-lg font-display font-semibold">Configured Categories</h3>
                <span className="text-sm font-mono text-muted-foreground bg-background px-2 py-1 rounded-md border border-border/50">
                  {sortedCategories.length} Total
                </span>
              </div>
              
              {isLoading ? (
                <div className="p-12 flex justify-center">
                  <Loader2 className="w-8 h-8 text-primary animate-spin" />
                </div>
              ) : sortedCategories.length === 0 ? (
                <div className="p-12 text-center text-muted-foreground">
                  No categories found. Create one to get started.
                </div>
              ) : (
                <div className="divide-y divide-border/50 max-h-[600px] overflow-y-auto">
                  {sortedCategories.map((cat) => (
                    <div key={cat.id} className="p-4 hover:bg-secondary/30 transition-colors flex items-center justify-between group">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl border border-border bg-background flex items-center justify-center font-mono text-xs text-muted-foreground shadow-sm">
                          {cat.sortOrder}
                        </div>
                        <h4 className="font-semibold text-foreground text-base">{cat.name}</h4>
                      </div>
                      
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-all"
                        onClick={() => handleDelete(cat.id)}
                        disabled={isDeleting && deletingId === cat.id}
                      >
                        {isDeleting && deletingId === cat.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </Layout>
  );
}
