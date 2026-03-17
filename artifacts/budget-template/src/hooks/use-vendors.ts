import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getVendors,
  createVendor,
  deleteVendor,
} from "@workspace/api-client-react";
import type { CreateVendorRequest } from "@workspace/api-client-react";

export function useVendors() {
  return useQuery({
    queryKey: ["vendors"],
    queryFn: () => getVendors(),
  });
}

export function useCreateVendor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateVendorRequest) => createVendor(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendors"] });
    },
  });
}

export function useDeleteVendor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteVendor(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendors"] });
    },
  });
}
