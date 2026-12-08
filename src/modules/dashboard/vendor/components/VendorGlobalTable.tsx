import { useState } from "react";
import { Edit2, Globe, Plus, Power, Search, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { TablePagination } from "@/components/ui/table-pagination.tsx";
import { formatDateDMY } from "@/lib/date.ts";
import { resolveDynamicImageUrl, useApiNoImageUrl } from "@/lib/image.ts";
import type { SearchableSelectOption } from "@/components/common/SearchableSelect.tsx";
import { useUpdateVendorGlobalStatus } from "../hook/useVendor.ts";
import { VendorNameFilter } from "./VendorNameFilter.tsx";
import type { VendorGlobalItem } from "../types/vendor.types.ts";

function VendorThumb({
  filename,
  name,
}: {
  filename?: string | null;
  name?: string;
}) {
  const [error, setError] = useState(false);
  const fallback = useApiNoImageUrl();
  const url = resolveDynamicImageUrl(filename, "vendor_images");
  const src = error ? fallback : url;
  return (
    <img
      src={src}
      alt={name || "Vendor"}
      loading="lazy"
      className="size-10 shrink-0 rounded-lg border border-border/60 object-cover bg-muted/20"
      onError={() => setError(true)}
    />
  );
}

interface VendorGlobalTableProps {
  globals: VendorGlobalItem[];
  isLoading: boolean;
  isFetching?: boolean;
  page: number;
  totalPages: number;
  total: number;
  perPage: number;
  search: string;
  onSearchChange: (value: string) => void;
  onPageChange: (page: number) => void;
  onEdit: (item: VendorGlobalItem) => void;
  onQuickEdit?: (item: VendorGlobalItem) => void;
  onAddNew?: (item: VendorGlobalItem) => void;
  vendorFilter?: string;
  onVendorFilterChange?: (value: string) => void;
  onClearVendorFilter?: () => void;
  vendorOptions?: SearchableSelectOption[];
  vendorsLoading?: boolean;
  onAdd?: () => void;
  addLabel?: string;
}

export function VendorGlobalTable({
  globals,
  isLoading,
  isFetching = false,
  page,
  totalPages,
  total,
  perPage,
  search,
  onSearchChange,
  onPageChange,
  onEdit,
  onQuickEdit,
  onAddNew,
  vendorFilter = "",
  onVendorFilterChange,
  onClearVendorFilter,
  vendorOptions = [],
  vendorsLoading = false,
  onAdd,
  addLabel,
}: VendorGlobalTableProps) {
  const updateStatusMutation = useUpdateVendorGlobalStatus();
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const handleToggleStatus = async (item: VendorGlobalItem) => {
    const nextStatus =
      item.vendor_global_status === "Active" ? "Inactive" : "Active";
    setTogglingId(item.id);
    try {
      await updateStatusMutation.mutateAsync({
        id: item.id,
        status: nextStatus,
      });
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search..."
            className="pl-8"
          />
        </div>
        {(onVendorFilterChange || onAdd) && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:shrink-0">
            {onVendorFilterChange && onClearVendorFilter && (
              <VendorNameFilter
                id="global-vendor-filter"
                value={vendorFilter}
                onChange={onVendorFilterChange}
                onClear={onClearVendorFilter}
                options={vendorOptions}
                isLoading={vendorsLoading}
              />
            )}
            {onAdd && (
              <Button size="sm" onClick={onAdd} className="gap-1.5 sm:shrink-0">
                <Plus className="size-4" />
                <span>{addLabel || "Add Global"}</span>
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border/60 bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3.5 w-16">SL No</th>
                <th className="px-4 py-3.5 w-16">Image</th>
                <th className="px-4 py-3.5">Vendor</th>
                <th className="px-4 py-3.5">Global Heading &amp; Details</th>
                <th className="px-4 py-3.5">Date &amp; Time</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-muted-foreground"
                  >
                    <div className="flex items-center justify-center gap-2">
                      <div className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                      <span>Loading vendor global quotes...</span>
                    </div>
                  </td>
                </tr>
              ) : globals.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-muted-foreground"
                  >
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Globe className="size-8 opacity-40 text-sky-500" />
                      <p className="font-medium">No global quotes found</p>
                      <p className="text-xs">
                        {search || vendorFilter
                          ? "Try adjusting your search criteria or vendor filter"
                          : "Add Global quotes using the button above."}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                globals.map((item, index) => {
                  const slNo = (page - 1) * perPage + index + 1;
                  const isActive = item.vendor_global_status === "Active";
                  const isToggling = togglingId === item.id;

                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <td className="px-4 py-3.5 text-xs text-muted-foreground">
                        {slNo}
                      </td>
                      <td className="px-4 py-3.5">
                        <VendorThumb
                          filename={item.vendor_image}
                          name={item.vendor_name || item.vendor_global_heading}
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col gap-0.5">
                          <p className="font-medium text-foreground">
                            {item.vendor_name}
                          </p>
                          <span className="text-[11px] text-muted-foreground">
                            {item.vendor_mobile}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 max-w-[300px]">
                        <p className="font-medium text-foreground">
                          {item.vendor_global_heading}
                        </p>
                        <p className="line-clamp-2 text-xs text-muted-foreground">
                          {item.vendor_global_details}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 text-xs">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium text-foreground">
                            {formatDateDMY(item.vendor_global_created_date)}
                          </span>
                          <span className="text-muted-foreground">
                            {item.vendor_global_created_time || "—"}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <Badge
                          variant={isActive ? "default" : "secondary"}
                          className={
                            isActive
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 font-medium"
                              : "bg-muted text-muted-foreground font-medium"
                          }
                        >
                          {item.vendor_global_status || "Active"}
                        </Badge>
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleStatus(item)}
                            disabled={isToggling}
                            title={isActive ? "Set Inactive" : "Set Active"}
                            className="size-8 p-0"
                          >
                            <Power
                              className={`size-3.5 ${
                                isActive
                                  ? "text-emerald-600"
                                  : "text-muted-foreground"
                              }`}
                            />
                            <span className="sr-only">Toggle</span>
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onEdit(item)}
                            className="size-8 p-0"
                            title="Edit Global Quote"
                          >
                            <Edit2 className="size-3.5" />
                            <span className="sr-only">Edit</span>
                          </Button>
                          {onQuickEdit && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onQuickEdit(item)}
                              className="size-8 p-0 text-amber-600 hover:text-amber-700 dark:text-amber-400"
                              title="Quick update global"
                            >
                              <Zap className="size-3.5" />
                              <span className="sr-only">Quick update</span>
                            </Button>
                          )}
                          {onAddNew && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onAddNew(item)}
                              className="size-8 p-0 text-sky-600 hover:text-sky-700 dark:text-sky-400"
                              title="Add new quote for this vendor"
                            >
                              <Plus className="size-4" />
                              <span className="sr-only">Add new</span>
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <TablePagination
        page={page}
        totalPages={totalPages}
        total={total}
        perPage={perPage}
        isLoading={isLoading}
        isFetching={isFetching}
        onPageChange={onPageChange}
      />
    </div>
  );
}
