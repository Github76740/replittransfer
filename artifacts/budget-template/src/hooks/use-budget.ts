import { useQuery } from "@tanstack/react-query";
import {
  getBudgetEntries,
  getGetBudgetEntriesQueryKey,
} from "@workspace/api-client-react";
import type { GetBudgetEntriesParams } from "@workspace/api-client-react";

export function useBudgetEntries(params: GetBudgetEntriesParams) {
  return useQuery({
    queryKey: getGetBudgetEntriesQueryKey(params),
    queryFn: () => getBudgetEntries(params),
    enabled: !!params.departmentId && !!params.year,
  });
}
