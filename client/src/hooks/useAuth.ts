import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import type { ApiResponse, User } from "@/types/api";
import type { LoginValues, RegisterValues } from "@/schemas/auth.schema";

export const authKeys = {
  me: ["auth", "me"] as const,
};

async function fetchCurrentUser(): Promise<User | null> {
  try {
    const response = await api.get<ApiResponse<User>>("/auth/me");
    return response.data.data ?? null;
  } catch (error) {
    if (error instanceof ApiError && error.kind === "unauthorized") {
      return null;
    }
    throw error;
  }
}

export function useCurrentUser() {
  return useQuery({
    queryKey: authKeys.me,
    queryFn: fetchCurrentUser,
    staleTime: 60_000,
    retry: false,
  });
}

export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: RegisterValues) => {
      const response = await api.post<ApiResponse<User>>("/auth/register", values);
      return response.data.data;
    },
    onSuccess: async (user) => {
      queryClient.clear();
      queryClient.setQueryData(authKeys.me, user ?? null);
    },
  });
}

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: LoginValues) => {
      const response = await api.post<ApiResponse<User>>("/auth/login", values);
      return response.data.data;
    },
    onSuccess: async (user) => {
      queryClient.clear();
      queryClient.setQueryData(authKeys.me, user ?? null);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await api.post<ApiResponse<undefined>>("/auth/logout");
    },
    onSuccess: () => {
      queryClient.clear();
      queryClient.setQueryData(authKeys.me, null);
    },
  });
}
