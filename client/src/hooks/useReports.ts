import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ApiResponse } from "@/types/api";
import type { DailyReport, PeriodReport } from "@/types/report";
import { reportKeys } from "@/hooks/useReadings";

export function useDailyReport(date: string) {
  return useQuery({
    queryKey: reportKeys.daily(date),
    queryFn: async () => {
      const response = await api.get<ApiResponse<DailyReport>>("/reports/daily", {
        params: { date },
      });
      return response.data.data;
    },
    enabled: !!date,
  });
}

export function useMonthToDateReport(date: string) {
  return useQuery({
    queryKey: reportKeys.monthToDate(date),
    queryFn: async () => {
      const response = await api.get<ApiResponse<PeriodReport>>("/reports/month-to-date", {
        params: { date },
      });
      return response.data.data;
    },
    enabled: !!date,
  });
}

export function useMonthlyReport(date: string) {
  return useQuery({
    queryKey: reportKeys.monthly(date),
    queryFn: async () => {
      const response = await api.get<ApiResponse<PeriodReport>>("/reports/monthly", {
        params: { date },
      });
      return response.data.data;
    },
    enabled: !!date,
  });
}
