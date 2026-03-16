import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useDepartments, useCreateDepartment, useDeleteDepartment } from "@/hooks/use-departments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Building2, User, Plus, Trash2, Loader2 } from "lucide-react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const formSchema = z.object({
  name: z.string().min(2, "Department name is required"),
  headName: z.string().min(2, "Department head name is required"),
});

type FormValues = z.infer<typeof formSchema>;

export default function Departments() {
  const { data: departments, isLoading } = useDepartments();
  const { mutate: createDept, isPending: isCreating } = useCreateDepartment();
  const { mutate: deleteDept, isPending: isDeleting } = useDeleteDepartment();
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "", headName: "" }
  });

  const onSubmit = (data: FormValues) => {
    createDept(data, {
      onSuccess: () => reset()
    });
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this department? Budget entries will be orphaned.")) {
      setDeletingId(id);
      deleteDept(id, {
        onSettled: () => setDeletingId(null)
      });
    }
  };

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-8">
        
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-display font-bold text-foreground">Departments</h2>
            <p className="text-muted-foreground mt-1">Manage organizational departments and their heads.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Create Form */}
          <div className="lg:col-span-1">
            <div className="bg-card border border-border/60 rounded-2xl p-6 shadow-lg shadow-black/[0.02]">
              <h3 className="text-lg font-display font-semibold mb-4 flex items-center gap-2">
                <Plus className="w-5 h-5 text-primary" />
                Add Department
              </h3>
              
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground">Department Name</label>
                  <div className="relative">
                    <Input 
                      {...register("name")} 
                      placeholder="e.g. Marketing" 
                      className="pl-10"
                    />
                    <Building2 className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
                  </div>
                  {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground">Department Head</label>
                  <div className="relative">
                    <Input 
                      {...register("headName")} 
                      placeholder="e.g. Jane Doe" 
                      className="pl-10"
                    />
                    <User className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
                  </div>
                  {errors.headName && <p className="text-sm text-destructive">{errors.headName.message}</p>}
                </div>

                <Button type="submit" className="w-full" disabled={isCreating}>
                  {isCreating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Create Department
                </Button>
              </form>
            </div>
          </div>

          {/* List */}
          <div className="lg:col-span-2">
            <div className="bg-card border border-border/60 rounded-2xl shadow-lg shadow-black/[0.02] overflow-hidden">
              <div className="p-6 border-b border-border bg-secondary/20">
                <h3 className="text-lg font-display font-semibold">Active Departments</h3>
              </div>
              
              {isLoading ? (
                <div className="p-12 flex justify-center">
                  <Loader2 className="w-8 h-8 text-primary animate-spin" />
                </div>
              ) : departments?.length === 0 ? (
                <div className="p-12 text-center text-muted-foreground">
                  No departments found. Create one to get started.
                </div>
              ) : (
                <div className="divide-y divide-border/50">
                  {departments?.map((dept) => (
                    <div key={dept.id} className="p-4 hover:bg-secondary/30 transition-colors flex items-center justify-between group">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                          <Building2 className="w-6 h-6" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-foreground text-lg leading-tight">{dept.name}</h4>
                          <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                            <User className="w-3.5 h-3.5" /> {dept.headName}
                          </p>
                        </div>
                      </div>
                      
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-all"
                        onClick={() => handleDelete(dept.id)}
                        disabled={isDeleting && deletingId === dept.id}
                      >
                        {isDeleting && deletingId === dept.id ? (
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
