import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ReadingFormDialog } from "@/components/readings/ReadingFormDialog";
import { DeleteReadingDialog } from "@/components/readings/DeleteReadingDialog";
import { useApiErrorEffect } from "@/hooks/useApiErrorEffect";
import { useCreateReading, useDeleteReading, useReadings, useUpdateReading } from "@/hooks/useReadings";
import { getTodayDateString } from "@/lib/dates";
import { getErrorMessage } from "@/lib/api";
import { SLOT_LABELS, type Reading } from "@/types/reading";
import type { ReadingFormValues } from "@/schemas/reading.schema";

function formatDate(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

export function ReadingsPage() {
  const today = getTodayDateString();
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [appliedFilters, setAppliedFilters] = useState<{ from?: string; to?: string }>({});

  const readingsQuery = useReadings({
    page,
    limit: 10,
    from: appliedFilters.from,
    to: appliedFilters.to,
  });
  useApiErrorEffect(readingsQuery.error);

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

  const readings = readingsQuery.data?.readings ?? [];
  const pagination = readingsQuery.data?.pagination;

  useEffect(() => {
    if (!readingsQuery.data) return;
    if (readingsQuery.data.readings.length === 0 && page > 1 && readingsQuery.data.pagination.total > 0) {
      setPage((p) => Math.max(1, p - 1));
    }
  }, [readingsQuery.data, page]);

  const openCreate = () => {
    setFormMode("create");
    setActiveReading(null);
    setFormInitialValues({ date: today, slot: "MORNING_FASTING", value: 100 });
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

  const applyFilters = () => {
    setPage(1);
    setAppliedFilters({
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    });
  };

  const resetFilters = () => {
    setFrom("");
    setTo("");
    setAppliedFilters({});
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-sm font-medium text-primary">Tracking</p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Glucose readings</h2>
          <p className="text-sm text-muted-foreground">
            Review, add, edit, or remove your recorded readings.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add reading
        </Button>
      </div>

      <Card>
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="text-base">Filter by date</CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] xl:items-end">
            <div className="space-y-2">
              <Label htmlFor="from-date">From</Label>
              <Input id="from-date" type="date" value={from} max={today} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="to-date">To</Label>
              <Input id="to-date" type="date" value={to} max={today} onChange={(e) => setTo(e.target.value)} />
            </div>
            <Button onClick={applyFilters} className="w-full xl:w-auto">Apply filters</Button>
            <Button variant="outline" onClick={resetFilters} className="w-full xl:w-auto">Reset</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-border pb-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Reading history</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">Your most recent readings first.</p>
            </div>
            {pagination && (
              <p className="text-sm text-muted-foreground tabular-nums">{pagination.total} total</p>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {readingsQuery.isLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : readingsQuery.isError ? (
            <div className="p-5">
              <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4">
                <p className="text-sm text-destructive">{getErrorMessage(readingsQuery.error)}</p>
                <Button variant="outline" className="mt-3" onClick={() => void readingsQuery.refetch()}>
                  Try again
                </Button>
              </div>
            </div>
          ) : readings.length === 0 ? (
            <div className="p-5">
              <div className="rounded-xl border border-dashed border-border px-6 py-12 text-center">
                <p className="font-medium text-foreground">No readings found</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Add a reading or adjust the date filters.
                </p>
                <Button className="mt-4" onClick={openCreate}>
                  <Plus className="h-4 w-4" />
                  Add reading
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="h-11 px-5">Date</TableHead>
                      <TableHead className="h-11 px-5">Time slot</TableHead>
                      <TableHead className="h-11 px-5 text-right">Value</TableHead>
                      <TableHead className="h-11 px-5 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {readings.map((reading) => (
                      <TableRow key={reading.id}>
                        <TableCell className="px-5 py-3 text-foreground">{formatDate(reading.date)}</TableCell>
                        <TableCell className="px-5 py-3 text-muted-foreground">{SLOT_LABELS[reading.slot]}</TableCell>
                        <TableCell className="px-5 py-3 text-right">
                          <span className="font-medium tabular-nums text-foreground">{reading.value}</span>
                          <span className="ml-1 text-sm text-muted-foreground">mg/dL</span>
                        </TableCell>
                        <TableCell className="px-5 py-3 text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon-sm" onClick={() => openEdit(reading)} aria-label="Edit reading" title="Edit reading">
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => {
                                setReadingToDelete(reading);
                                setDeleteOpen(true);
                              }}
                              aria-label="Delete reading"
                              title="Delete reading"
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="grid gap-3 p-4 md:hidden">
                {readings.map((reading) => (
                  <div key={reading.id} className="rounded-xl border border-border bg-card p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-foreground">{SLOT_LABELS[reading.slot]}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{formatDate(reading.date)}</p>
                      </div>
                      <p className="font-semibold text-foreground tabular-nums">
                        {reading.value} <span className="text-sm font-normal text-muted-foreground">mg/dL</span>
                      </p>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <Button variant="outline" size="sm" className="flex-1" onClick={() => openEdit(reading)}>
                        <Pencil className="h-4 w-4" /> Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          setReadingToDelete(reading);
                          setDeleteOpen(true);
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" /> Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {pagination && (
                <div className="flex flex-col gap-3 border-t border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-muted-foreground">
                    Page <span className="tabular-nums">{pagination.page}</span> of{" "}
                    <span className="tabular-nums">{Math.max(pagination.totalPages, 1)}</span>
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page <= 1 || readingsQuery.isFetching}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => p + 1)}
                      disabled={page >= pagination.totalPages || readingsQuery.isFetching}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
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
