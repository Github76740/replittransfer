import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getVendorEntries,
  upsertVendorEntry,
  getGetBudgetEntriesQueryKey,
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
      // Invalidate vendor entries for this dept+category+year
      queryClient.invalidateQueries({
        queryKey: ["vendor-entries", variables.departmentId, variables.categoryId, variables.year],
      });
      // Also invalidate the top-level budget entries aggregates so the main grid reflects vendor totals
      queryClient.invalidateQueries({
        queryKey: getGetBudgetEntriesQueryKey({ departmentId: variables.departmentId, year: variables.year }),
      });
    },
  });
}
