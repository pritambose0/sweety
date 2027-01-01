import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError, getErrorMessage } from "@/lib/api";
import { getTodayDateString } from "@/lib/dates";
import { readingFormSchema, type ReadingFormValues } from "@/schemas/reading.schema";
import { GLUCOSE_SLOTS, SLOT_LABELS, type Reading } from "@/types/reading";

interface ReadingFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  initialValues: ReadingFormValues;
  reading?: Reading | null;
  isPending: boolean;
  onSubmit: (values: ReadingFormValues) => Promise<void>;
}

export function ReadingFormDialog({
  open,
  onOpenChange,
  mode,
  initialValues,
  isPending,
  onSubmit,
}: ReadingFormDialogProps) {
  const form = useForm<ReadingFormValues>({
    resolver: zodResolver(readingFormSchema),
    defaultValues: initialValues,
  });

  useEffect(() => {
    if (open) {
      form.reset(initialValues);
    }
  }, [open, initialValues, form]);

  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values);
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ApiError) {
        for (const fieldError of error.errors) {
          if (fieldError.field === "date" || fieldError.field === "slot" || fieldError.field === "value") {
            form.setError(fieldError.field, {
              type: "server",
              message: fieldError.message || error.message,
            });
          }
        }
      }
      toast.error(getErrorMessage(error));
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Add reading" : "Edit reading"}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Record a blood glucose reading in mg/dL."
              : "Update the details for this reading."}
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={submit} noValidate>
          <div className="space-y-2">
            <Label htmlFor="reading-date">Date</Label>
            <Input
              id="reading-date"
              type="date"
              max={getTodayDateString()}
              aria-invalid={!!form.formState.errors.date}
              {...form.register("date")}
            />
            {form.formState.errors.date && (
              <p className="text-sm text-destructive">{form.formState.errors.date.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="reading-slot">Time slot</Label>
            <Controller
              control={form.control}
              name="slot"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="reading-slot" className="w-full" aria-invalid={!!form.formState.errors.slot}>
                    <SelectValue placeholder="Select a slot" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {GLUCOSE_SLOTS.map((slot) => (
                        <SelectItem key={slot} value={slot}>
                          {SLOT_LABELS[slot]}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.slot && (
              <p className="text-sm text-destructive">{form.formState.errors.slot.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="reading-value">Glucose value (mg/dL)</Label>
            <Input
              id="reading-value"
              type="number"
              min={40}
              max={600}
              step={1}
              inputMode="numeric"
              placeholder="e.g. 110"
              aria-invalid={!!form.formState.errors.value}
              {...form.register("value", { valueAsNumber: true })}
            />
            {form.formState.errors.value && (
              <p className="text-sm text-destructive">{form.formState.errors.value.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : mode === "create" ? "Save reading" : "Update reading"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
