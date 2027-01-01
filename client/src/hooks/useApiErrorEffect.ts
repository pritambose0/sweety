import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { authKeys } from "@/hooks/useAuth";

export function useApiErrorEffect(error: unknown) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (error instanceof ApiError && error.kind === "unauthorized") {
      queryClient.clear();
      queryClient.setQueryData(authKeys.me, null);
    }
  }, [error, queryClient]);
}
