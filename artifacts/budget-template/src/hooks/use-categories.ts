import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  getCategories, 
  createCategory, 
  deleteCategory,
  getGetCategoriesQueryKey 
} from "@workspace/api-client-react";
import type { CreateCategoryRequest } from "@workspace/api-client-react";

export function useCategories() {
  return useQuery({
    queryKey: getGetCategoriesQueryKey(),
    queryFn: () => getCategories(),
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateCategoryRequest) => createCategory(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getGetCategoriesQueryKey() });
    },
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getGetCategoriesQueryKey() });
    },
  });
}
