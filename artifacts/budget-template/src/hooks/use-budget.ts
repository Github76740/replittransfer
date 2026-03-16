import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  getBudgetEntries, 
  upsertBudgetEntry,
  getGetBudgetEntriesQueryKey 
} from "@workspace/api-client-react";
import type { GetBudgetEntriesParams, UpsertBudgetEntryRequest } from "@workspace/api-client-react";

export function useBudgetEntries(params: GetBudgetEntriesParams) {
  return useQuery({
    queryKey: getGetBudgetEntriesQueryKey(params),
    queryFn: () => getBudgetEntries(params),
    // Disable query if departmentId is missing or 0
    enabled: !!params.departmentId && !!params.year,
  });
}

export function useUpsertBudgetEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpsertBudgetEntryRequest) => upsertBudgetEntry(data),
    onSuccess: (data, variables) => {
      // Invalidate specifically the query for this department and year
      queryClient.invalidateQueries({ 
        queryKey: getGetBudgetEntriesQueryKey({
          departmentId: variables.departmentId,
          year: variables.year
        }) 
      });
    },
  });
}
