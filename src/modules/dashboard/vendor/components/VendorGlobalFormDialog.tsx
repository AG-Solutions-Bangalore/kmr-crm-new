import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, Loader2, Plus, Trash2 } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Label } from "@/components/ui/label.tsx";
import { getApiErrorMessage } from "@/lib/axios.ts";
import { VendorSelectWithCreate } from "@/components/common/EntitySelectWithCreate.tsx";
import {
  useActiveVendors,
  useCreateVendorGlobal,
  useUpdateVendorGlobal,
  useVendorGlobal,
} from "../hook/useVendor.ts";
import { filterVendorsByTrade } from "../lib/vendor-trade.ts";
import type { VendorGlobalItem } from "../types/vendor.types.ts";

interface VendorGlobalFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  globalItem?: VendorGlobalItem | null;
  prefill?: GlobalPrefill | null;
}

export interface GlobalPrefill {
  vendorId: string;
  vendorName?: string;
}

function VendorGlobalEditContent({
  globalItem,
  onClose,
}: {
  globalItem: VendorGlobalItem;
  onClose: () => void;
}) {
  const updateMutation = useUpdateVendorGlobal();

  const [heading, setHeading] = useState(globalItem.vendor_global_heading || "");
  const [details, setDetails] = useState(globalItem.vendor_global_details || "");
  const [status, setStatus] = useState(globalItem.vendor_global_status || "Active");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!heading.trim()) {
      setErrorMessage("Please enter a global quote heading.");
      return;
    }
    if (!details.trim()) {
      setErrorMessage("Please enter global quote details.");
      return;
    }

    try {
      await updateMutation.mutateAsync({
        id: globalItem.id,
        payload: {
          vendor_global_heading: heading.trim(),
          vendor_global_details: details.trim(),
          vendor_global_status: status,
        },
      });
      onClose();
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err, "Failed to save global quote."));
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          void handleSubmit(e);
        }
      }}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col space-y-1.5 text-center sm:text-left">
        <h2 className="text-lg font-semibold leading-none tracking-tight">
          Edit Global Quote
        </h2>
        <p className="text-sm text-muted-foreground">
          {`Update global quote #${globalItem.id} (${globalItem.vendor_name || `Vendor #${globalItem.vendor_id}`}).`}
        </p>
      </div>

      {errorMessage && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
          {errorMessage}
        </div>
      )}

      <div className="grid gap-3">
        <div className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2 text-xs">
          <span className="font-semibold uppercase tracking-wider text-muted-foreground">
            Vendor
          </span>
          <p className="mt-0.5 font-medium text-foreground">
            {globalItem.vendor_name || `Vendor #${globalItem.vendor_id}`}
            {globalItem.vendor_mobile ? ` • ${globalItem.vendor_mobile}` : ""}
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="gl-heading">
            Global Heading <span className="text-destructive">*</span>
          </Label>
          <textarea
            id="gl-heading"
            rows={2}
            value={heading}
            onChange={(e) => setHeading(e.target.value)}
            placeholder="e.g. CBOT SOYBEAN OIL or GLOBAL PALM"
            className="w-full resize-y rounded-md border border-input bg-background p-2.5 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="gl-details">
            Global Details <span className="text-destructive">*</span>
          </Label>
          <textarea
            id="gl-details"
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="e.g. CIF Mundra / Global benchmark rates"
            className="w-full rounded-md border border-input bg-background p-2.5 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="gl-status">Status</Label>
          <select
            id="gl-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </div>

      <div className="flex flex-row items-center justify-between pt-2">
        <span className="hidden text-xs text-muted-foreground sm:inline">
          <kbd className="rounded border border-border/80 bg-muted px-1.5 py-0.5 font-mono text-[10px]">
            Ctrl+Enter
          </kbd>{" "}
          to save
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={updateMutation.isPending}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>
    </form>
  );
}

interface GlobalRow {
  key: number;
  heading: string;
  details: string;
}

function VendorGlobalCreateContent({
  onClose,
  prefill,
}: {
  onClose: () => void;
  prefill?: GlobalPrefill | null;
}) {
  const createMutation = useCreateVendorGlobal();
  const { data: activeVendors = [] } = useActiveVendors();

  const filteredVendors = useMemo(() => {
    const tradeMatched = filterVendorsByTrade(activeVendors, "global");
    return tradeMatched.length > 0 ? tradeMatched : activeVendors;
  }, [activeVendors]);

  const vendorOptions = useMemo(() => {
    const list = [...filteredVendors];
    if (
      prefill?.vendorId &&
      !list.some((v) => String(v.id) === String(prefill.vendorId))
    ) {
      list.unshift({
        id: Number(prefill.vendorId) || 0,
        vendor_name:
          prefill.vendorName || `Vendor #${prefill.vendorId}`,
        vendor_mobile: "",
        vendor_email: "",
        vendor_city: "",
        vendor_trade: "4",
        vendor_address: "",
      });
    }
    return list;
  }, [filteredVendors, prefill]);

  const keyRef = useRef(1);
  const [vendorId, setVendorId] = useState<string>(prefill?.vendorId ?? "");
  const [rows, setRows] = useState<GlobalRow[]>([
    {
      key: 0,
      heading: "",
      details: "",
    },
  ]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [focusedKey, setFocusedKey] = useState<number | null>(null);

  useEffect(() => {
    if (!vendorId) return;
    if (prefill?.vendorId && String(vendorId) === String(prefill.vendorId)) {
      return;
    }
    if (!filteredVendors.some((v) => String(v.id) === String(vendorId))) {
      setVendorId("");
    }
  }, [filteredVendors, vendorId, prefill?.vendorId]);

  const updateRow = (
    key: number,
    field: keyof Omit<GlobalRow, "key">,
    val: string,
  ) => {
    setRows((prev) =>
      prev.map((r) => (r.key === key ? { ...r, [field]: val } : r)),
    );
  };

  const handleAddRow = () => {
    setRows((prev) => [
      ...prev,
      {
        key: keyRef.current++,
        heading: "",
        details: "",
      },
    ]);
  };

  const handleDuplicateRow = (key: number) => {
    const rowToClone = rows.find((r) => r.key === key);
    if (!rowToClone) return;
    const newRow: GlobalRow = {
      ...rowToClone,
      key: keyRef.current++,
    };
    setRows((prev) => {
      const idx = prev.findIndex((r) => r.key === key);
      if (idx === -1) return [...prev, newRow];
      const copy = [...prev];
      copy.splice(idx + 1, 0, newRow);
      return copy;
    });
  };

  const handleRemoveRow = (key: number) => {
    if (rows.length <= 1) {
      setErrorMessage("At least one global quote is required.");
      return;
    }
    setRows((prev) => prev.filter((r) => r.key !== key));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!vendorId) {
      setErrorMessage("Please select a vendor.");
      return;
    }

    for (let i = 0; i < rows.length; i++) {
      if (!rows[i].heading.trim()) {
        setErrorMessage(`Please enter a global quote heading in row #${i + 1}.`);
        return;
      }
      if (!rows[i].details.trim()) {
        setErrorMessage(`Please enter global quote details in row #${i + 1}.`);
        return;
      }
    }

    try {
      await createMutation.mutateAsync({
        products: rows.map((r) => ({
          vendor_id: Number(vendorId),
          vendor_global_heading: r.heading.trim(),
          vendor_global_details: r.details.trim(),
        })),
      });
      onClose();
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err, "Failed to save global quote."));
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          void handleSubmit(e);
        }
      }}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col space-y-1.5 text-center sm:text-left">
        <h2 className="text-lg font-semibold leading-none tracking-tight">
          {prefill ? `New Global — ${prefill.vendorName || `Vendor #${prefill.vendorId}`}` : "Global Rate"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {prefill
            ? "Vendor pre-filled from the previous quote — just type the new heading & details."
            : "Publish one or more global market quotes for a vendor in a single save."}
        </p>
      </div>

      {errorMessage && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
          {errorMessage}
        </div>
      )}

      <div className="grid gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="gl-vendor">Select Vendor (applies to all rows)</Label>
          <VendorSelectWithCreate
            id="gl-vendor"
            value={vendorId}
            onChange={setVendorId}
            defaultTrade="4"
            options={
              vendorOptions.length > 0
                ? vendorOptions.map((v) => ({
                    value: String(v.id),
                    label: `${v.vendor_name} (${v.vendor_city || "No City"})`,
                  }))
                : []
            }
            placeholder={
              vendorOptions.length > 0
                ? "Select Global Rate Vendor — or + to create one"
                : "No global vendors available — click + to create"
            }
            required
          />
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Global Quotes ({rows.length})
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddRow}
              className="h-7 gap-1.5 text-xs"
            >
              <Plus className="size-3" />
              <span>Add Quote</span>
            </Button>
          </div>

          <div className="flex flex-col gap-3">
            {rows.map((row, idx) => (
              <div
                key={row.key}
                style={{ zIndex: focusedKey === row.key ? 50 : rows.length - idx }}
                onFocusCapture={() => setFocusedKey(row.key)}
                onBlurCapture={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setFocusedKey((k) => (k === row.key ? null : k));
                  }
                }}
                className="relative flex flex-col gap-2 rounded-lg border border-border/70 bg-card p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDuplicateRow(row.key)}
                      className="size-7 p-0 text-muted-foreground hover:text-foreground hover:bg-muted"
                      title="Duplicate this quote"
                    >
                      <Copy className="size-3.5" />
                    </Button>
                    {rows.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveRow(row.key)}
                        className="size-7 p-0 text-destructive hover:bg-destructive/10"
                        title="Remove quote"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`gl-heading-${row.key}`}>
                    Global Heading <span className="text-destructive">*</span>
                  </Label>
                  <textarea
                    id={`gl-heading-${row.key}`}
                    rows={2}
                    value={row.heading}
                    onChange={(e) =>
                      updateRow(row.key, "heading", e.target.value)
                    }
                    placeholder="e.g. CBOT SOYBEAN OIL or GLOBAL PALM"
                    className="w-full resize-y rounded-md border border-input bg-background p-2.5 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`gl-details-${row.key}`}>
                    Global Details
                    <span className="text-destructive">*</span>
                  </Label>
                  <textarea
                    id={`gl-details-${row.key}`}
                    rows={2}
                    value={row.details}
                    onChange={(e) =>
                      updateRow(row.key, "details", e.target.value)
                    }
                    placeholder="e.g. CIF Mundra / Global benchmark rates"
                    className="w-full rounded-md border border-input bg-background p-2.5 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    required
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-row items-center justify-between pt-2">
        <span className="hidden text-xs text-muted-foreground sm:inline">
          <kbd className="rounded border border-border/80 bg-muted px-1.5 py-0.5 font-mono text-[10px]">
            Ctrl+Enter
          </kbd>{" "}
          to save all quotes
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={createMutation.isPending}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={createMutation.isPending}>
            {createMutation.isPending ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>
    </form>
  );
}

export function VendorGlobalFormDialog({
  open,
  onOpenChange,
  globalItem,
  prefill,
}: VendorGlobalFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`max-h-[90vh] overflow-y-auto ${globalItem ? "max-w-md" : "max-w-lg"}`}
      >
        {open && (
          <VendorGlobalFormContainer
            globalId={globalItem?.id}
            initialGlobal={globalItem}
            prefill={prefill}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

export function VendorGlobalFormContainer({
  globalId,
  initialGlobal,
  prefill,
  onClose,
}: {
  globalId?: number;
  initialGlobal?: VendorGlobalItem | null;
  prefill?: GlobalPrefill | null;
  onClose: () => void;
}) {
  const { data: detailedGlobal, isLoading } = useVendorGlobal(globalId);

  if (globalId && isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-12 text-sm text-muted-foreground">
        <Loader2 className="size-6 animate-spin text-primary" />
        <span>Loading global details from server...</span>
      </div>
    );
  }

  const effectiveGlobal = detailedGlobal || initialGlobal;
  if (!effectiveGlobal) {
    return (
      <VendorGlobalCreateContent
        key={`new-global-${prefill?.vendorId ?? "blank"}`}
        prefill={prefill}
        onClose={onClose}
      />
    );
  }
  return (
    <VendorGlobalEditContent
      key={`${effectiveGlobal.id}-${effectiveGlobal.vendor_global_status ?? ""}-${effectiveGlobal.vendor_global_heading?.length ?? 0}`}
      globalItem={effectiveGlobal}
      onClose={onClose}
    />
  );
}
