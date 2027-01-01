import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import type { ApiResponse } from "@/types/api";
import type { Reading, ReadingsListData } from "@/types/reading";
import type { ReadingFormValues } from "@/schemas/reading.schema";
import { authKeys } from "@/hooks/useAuth";

export const readingKeys = {
  all: ["readings"] as const,
  list: (params: { page: number; limit: number; from?: string; to?: string }) =>
    ["readings", "list", params] as const,
};

export const reportKeys = {
  all: ["reports"] as const,
  daily: (date: string) => ["reports", "daily", date] as const,
  monthToDate: (date: string) => ["reports", "month-to-date", date] as const,
  monthly: (date: string) => ["reports", "monthly", date] as const,
};

function handleUnauthorized(queryClient: ReturnType<typeof useQueryClient>, error: unknown) {
  if (error instanceof ApiError && error.kind === "unauthorized") {
    queryClient.clear();
    queryClient.setQueryData(authKeys.me, null);
  }
}

export function useReadings(params: {
  page: number;
  limit: number;
  from?: string;
  to?: string;
}) {
  return useQuery({
    queryKey: readingKeys.list(params),
    queryFn: async () => {
      const response = await api.get<ApiResponse<ReadingsListData>>("/readings", {
        params: {
          page: params.page,
          limit: params.limit,
          ...(params.from ? { from: params.from } : {}),
          ...(params.to ? { to: params.to } : {}),
        },
      });
      return response.data.data;
    },
  });
}

export function useCreateReading() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: ReadingFormValues) => {
      const response = await api.post<ApiResponse<Reading>>("/readings", values);
      return response.data.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: readingKeys.all });
      await queryClient.invalidateQueries({ queryKey: reportKeys.all });
    },
    onError: (error) => handleUnauthorized(queryClient, error),
  });
}

export function useUpdateReading() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, values }: { id: string; values: ReadingFormValues }) => {
      const response = await api.patch<ApiResponse<Reading>>(`/readings/${id}`, values);
      return response.data.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: readingKeys.all });
      await queryClient.invalidateQueries({ queryKey: reportKeys.all });
    },
    onError: (error) => handleUnauthorized(queryClient, error),
  });
}

export function useDeleteReading() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete<ApiResponse<undefined>>(`/readings/${id}`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: readingKeys.all });
      await queryClient.invalidateQueries({ queryKey: reportKeys.all });
    },
    onError: (error) => handleUnauthorized(queryClient, error),
  });
}
