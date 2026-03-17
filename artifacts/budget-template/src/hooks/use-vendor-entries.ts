import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getVendorEntries,
  upsertVendorEntry,
  getGetBudgetEntriesQueryKey,
  getGetVendorEntriesQueryKey,
} from "@workspace/api-client-react";
import type { GetVendorEntriesParams, UpsertVendorEntryRequest } from "@workspace/api-client-react";

export function useVendorEntries(params: GetVendorEntriesParams) {
  return useQuery({
    queryKey: ["vendor-entries", params.departmentId, params.categoryId, params.year],
    queryFn: () => getVendorEntries(params),
    enabled: !!params.departmentId && !!params.categoryId && !!params.year,
  });
}

export function useUpsertVendorEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpsertVendorEntryRequest) => upsertVendorEntry(data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["vendor-entries", variables.departmentId, variables.categoryId, variables.year],
      });
      queryClient.invalidateQueries({
        queryKey: getGetBudgetEntriesQueryKey({ departmentId: variables.departmentId, year: variables.year }),
      });
    },
  });
}

interface ClearParams {
  departmentId: number;
  categoryId: number;
  year: number;
  vendorId?: number;
}

export function useClearVendorEntries() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ departmentId, categoryId, year, vendorId }: ClearParams) => {
      const params = new URLSearchParams({
        departmentId: String(departmentId),
        categoryId: String(categoryId),
        year: String(year),
      });
      if (vendorId !== undefined) params.set("vendorId", String(vendorId));
      const res = await fetch(`/api/vendor-entries/clear?${params}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to clear entries");
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: getGetVendorEntriesQueryKey({
          departmentId: variables.departmentId,
          categoryId: variables.categoryId,
          year: variables.year,
        }),
      });
      queryClient.invalidateQueries({
        queryKey: getGetBudgetEntriesQueryKey({ departmentId: variables.departmentId, year: variables.year }),
      });
    },
  });
}
