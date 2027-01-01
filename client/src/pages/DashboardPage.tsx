import { useMemo, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  Coffee,
  Moon,
  Pencil,
  Plus,
  Sun,
  Sunrise,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ReadingFormDialog } from "@/components/readings/ReadingFormDialog";
import { DeleteReadingDialog } from "@/components/readings/DeleteReadingDialog";
import { useCurrentUser } from "@/hooks/useAuth";
import { useCreateReading, useDeleteReading, useUpdateReading } from "@/hooks/useReadings";
import { useDailyReport } from "@/hooks/useReports";
import { useApiErrorEffect } from "@/hooks/useApiErrorEffect";
import { getTodayDateString } from "@/lib/dates";
import { getErrorMessage } from "@/lib/api";
import { GLUCOSE_SLOTS, SLOT_LABELS, type GlucoseSlot, type Reading } from "@/types/reading";
import type { ReadingFormValues } from "@/schemas/reading.schema";

const SLOT_META: Record<GlucoseSlot, { description: string; icon: typeof Sunrise }> = {
  MORNING_FASTING: { description: "Before breakfast", icon: Sunrise },
  AFTER_BREAKFAST: { description: "After breakfast", icon: Coffee },
  AFTER_LUNCH: { description: "After lunch", icon: Sun },
  AFTER_DINNER: { description: "After dinner", icon: Moon },
};

function formatDisplayDate(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function formatValue(value: number | null | undefined, decimals = 0): string {
  if (value === null || value === undefined) return "—";
  return decimals > 0 ? value.toFixed(decimals) : String(value);
}

export function DashboardPage() {
  const today = getTodayDateString();
  const { data: user } = useCurrentUser();
  const reportQuery = useDailyReport(today);
  useApiErrorEffect(reportQuery.error);

  const createReading = useCreateReading();
  const updateReading = useUpdateReading();
  const deleteReading = useDeleteReading();

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [activeReading, setActiveReading] = useState<Reading | null>(null);
  const [formInitialValues, setFormInitialValues] = useState<ReadingFormValues>({
    date: today,
    slot: "MORNING_FASTING",
    value: 100,
  });

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [readingToDelete, setReadingToDelete] = useState<Reading | null>(null);

  const readingsBySlot = useMemo(() => {
    const map = new Map<GlucoseSlot, Reading>();
    for (const reading of reportQuery.data?.readings ?? []) {
      map.set(reading.slot, reading);
    }
    return map;
  }, [reportQuery.data]);

  const openCreate = (slot: GlucoseSlot) => {
    setFormMode("create");
    setActiveReading(null);
    setFormInitialValues({ date: today, slot, value: 100 });
    setFormOpen(true);
  };

  const openEdit = (reading: Reading) => {
    setFormMode("edit");
    setActiveReading(reading);
    setFormInitialValues({ date: reading.date, slot: reading.slot, value: reading.value });
    setFormOpen(true);
  };

  const handleSubmit = async (values: ReadingFormValues) => {
    if (formMode === "create") {
      await createReading.mutateAsync(values);
      toast.success("Reading saved.");
    } else if (activeReading) {
      await updateReading.mutateAsync({ id: activeReading.id, values });
      toast.success("Reading updated.");
    }
  };

  const handleDelete = async () => {
    if (!readingToDelete) return;
    try {
      await deleteReading.mutateAsync(readingToDelete.id);
      toast.success("Reading deleted.");
      setDeleteOpen(false);
      setReadingToDelete(null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const summary = reportQuery.data?.summary;
  const count = summary?.count ?? 0;

  const statCards = [
    {
      label: "Highest",
      value: formatValue(summary?.highest),
      unit: "mg/dL",
      icon: TrendingUp,
      note: "Highest recorded today",
    },
    {
      label: "Lowest",
      value: formatValue(summary?.lowest),
      unit: "mg/dL",
      icon: TrendingDown,
      note: "Lowest recorded today",
    },
    {
      label: "Average",
      value: formatValue(summary?.average, 1),
      unit: "mg/dL",
      icon: BarChart3,
      note: "Average for today",
    },
    {
      label: "Recorded",
      value: `${count}/4`,
      unit: "slots",
      icon: CalendarDays,
      note: "Recorded today",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-sm font-medium text-primary">Overview</p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Good day, {user?.name?.split(" ")[0] || "there"}
          </h2>
          <p className="text-sm text-muted-foreground">{formatDisplayDate(today)}</p>
        </div>
        <Button onClick={() => openCreate("MORNING_FASTING")} className="sm:self-auto">
          <Plus className="h-4 w-4" />
          Add reading
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="overflow-hidden">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{item.label}</p>
                    {reportQuery.isLoading ? (
                      <Skeleton className="mt-3 h-8 w-24" />
                    ) : (
                      <div className="mt-3 flex items-baseline gap-1.5">
                        <p className="text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                          {item.value}
                        </p>
                        {item.value !== "—" && (
                          <span className="text-sm text-muted-foreground">{item.unit}</span>
                        )}
                      </div>
                    )}
                    <p className="mt-2 text-xs text-muted-foreground">{item.note}</p>
                  </div>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader className="border-b border-border pb-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-lg">Today&apos;s readings</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Record readings for the time slots that apply to your day.
              </p>
            </div>
            {!reportQuery.isLoading && !reportQuery.isError && (
              <p className="text-sm text-muted-foreground tabular-nums">
                {count} of 4 slots recorded
              </p>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          {reportQuery.isError ? (
            <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4">
              <p className="text-sm text-destructive">{getErrorMessage(reportQuery.error)}</p>
              <Button variant="outline" className="mt-3" onClick={() => void reportQuery.refetch()}>
                Try again
              </Button>
            </div>
          ) : reportQuery.isLoading ? (
            <div className="grid gap-4 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-36 w-full rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {GLUCOSE_SLOTS.map((slot) => {
                const reading = readingsBySlot.get(slot);
                const meta = SLOT_META[slot];
                const Icon = meta.icon;
                return (
                  <div
                    key={slot}
                    className="rounded-xl border border-border bg-card p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{SLOT_LABELS[slot]}</p>
                          <p className="text-sm text-muted-foreground">{meta.description}</p>
                        </div>
                      </div>
                      {reading ? (
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => openEdit(reading)}
                            aria-label={`Edit ${SLOT_LABELS[slot]}`}
                            title="Edit reading"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => {
                              setReadingToDelete(reading);
                              setDeleteOpen(true);
                            }}
                            aria-label={`Delete ${SLOT_LABELS[slot]}`}
                            title="Delete reading"
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      ) : null}
                    </div>

                    {reading ? (
                      <div className="mt-5">
                        <div className="flex items-baseline gap-1.5">
                          <p className="text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                            {reading.value}
                          </p>
                          <span className="text-sm text-muted-foreground">mg/dL</span>
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">Recorded</p>
                      </div>
                    ) : (
                      <div className="mt-5 flex items-center justify-between gap-3">
                        <p className="text-sm text-muted-foreground">No reading recorded yet</p>
                        <Button variant="outline" size="sm" onClick={() => openCreate(slot)}>
                          <Plus className="h-4 w-4" />
                          Add
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <ReadingFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={formMode}
        initialValues={formInitialValues}
        reading={activeReading}
        isPending={createReading.isPending || updateReading.isPending}
        onSubmit={handleSubmit}
      />

      <DeleteReadingDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        isPending={deleteReading.isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}
