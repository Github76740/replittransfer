import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  getDepartments, 
  createDepartment, 
  deleteDepartment,
  getGetDepartmentsQueryKey 
} from "@workspace/api-client-react";
import type { CreateDepartmentRequest } from "@workspace/api-client-react";

export function useDepartments() {
  return useQuery({
    queryKey: getGetDepartmentsQueryKey(),
    queryFn: () => getDepartments(),
  });
}

export function useCreateDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateDepartmentRequest) => createDepartment(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getGetDepartmentsQueryKey() });
    },
  });
}

export function useDeleteDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteDepartment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getGetDepartmentsQueryKey() });
    },
  });
}
