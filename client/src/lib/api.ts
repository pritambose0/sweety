import axios, { AxiosError } from "axios";
import type { ApiResponse } from "@/types/api";

export type ApiErrorKind = "unauthorized" | "network" | "server" | "client";

export class ApiError extends Error {
  status?: number;
  errors: Array<{ field?: string; message?: string }>;
  kind: ApiErrorKind;

  constructor(
    message: string,
    options?: {
      status?: number;
      errors?: Array<{ field?: string; message?: string }>;
      kind?: ApiErrorKind;
    },
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options?.status;
    this.errors = options?.errors ?? [];
    this.kind = options?.kind ?? "client";
  }
}

const apiBaseUrl = import.meta.env.VITE_API_URL?.trim() || "/api/v1";

export const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (!axios.isAxiosError(error)) {
      return Promise.reject(
        new ApiError("Something went wrong. Please try again.", {
          kind: "client",
        }),
      );
    }

    const axiosError = error as AxiosError<ApiResponse<unknown>>;

    if (!axiosError.response) {
      return Promise.reject(
        new ApiError("Unable to connect to the server. Please check your connection.", {
          kind: "network",
        }),
      );
    }

    const { status, data } = axiosError.response;
    const message =
      (typeof data?.message === "string" && data.message) ||
      "Something went wrong. Please try again.";
    const errors = Array.isArray(data?.errors)
      ? data.errors
          .filter((item): item is { field?: string; message?: string } =>
            typeof item === "object" && item !== null,
          )
          .map((item) => ({
            field: typeof item.field === "string" ? item.field : undefined,
            message: typeof item.message === "string" ? item.message : undefined,
          }))
      : [];

    const kind: ApiErrorKind =
      status === 401 ? "unauthorized" : status >= 500 ? "server" : "client";

    return Promise.reject(new ApiError(message, { status, errors, kind }));
  },
);

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}
