import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Clock,
  Edit2,
  IndianRupee,
  Plus,
  Power,
  Search,
  Sparkles,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { TablePagination } from "@/components/ui/table-pagination.tsx";
import { CardEmptyState } from "@/components/common/CardStates.tsx";
import { formatDateDMY } from "@/lib/date.ts";
import { resolveAssetImageUrl, useApiNoImageUrl } from "@/lib/image.ts";
import { cn } from "@/lib/utils.ts";
import type { SearchableSelectOption } from "@/components/common/SearchableSelect.tsx";
import { VendorNameFilter } from "./VendorNameFilter.tsx";
import type { VendorGlobalItem, VendorRateProduct, VendorSpotItem } from "../types/vendor.types.ts";

export type MarketItemType = "rates" | "live" | "spots" | "global";

interface VendorMarketCardGridProps {
  type: MarketItemType;
  items: Array<VendorRateProduct | VendorSpotItem | VendorGlobalItem>;
  isLoading: boolean;
  isFetching?: boolean;
  page: number;
  totalPages: number;
  total: number;
  perPage: number;
  search: string;
  onSearchChange: (value: string) => void;
  onPageChange: (page: number) => void;
  onEdit: (item: any) => void;
  onQuickEdit?: (item: any) => void;
  onAddNew?: (item: any) => void;
  onToggleStatus?: (item: any) => void;
  vendorFilter?: string;
  onVendorFilterChange?: (value: string) => void;
  onClearVendorFilter?: () => void;
  vendorOptions?: SearchableSelectOption[];
  vendorsLoading?: boolean;
  onAdd?: () => void;
  addLabel?: string;
}

function formatCardDate(item: VendorRateProduct | VendorSpotItem | VendorGlobalItem): {
  date: string;
  time: string;
} {
  const isGlobal = "vendor_global_heading" in item;
  if (isGlobal && item.vendor_global_created_date) {
    const rawTime = (item.vendor_global_created_time || "").trim();
    return {
      date: formatDateDMY(item.vendor_global_created_date),
      time: rawTime ? rawTime.slice(0, 8) : "—",
    };
  }
  const isSpot = "vendor_spot_heading" in item;
  if (isSpot && item.vendor_spot_created_date) {
    const rawTime = (item.vendor_spot_created_time || "").trim();
    return {
      date: formatDateDMY(item.vendor_spot_created_date),
      time: rawTime ? rawTime.slice(0, 8) : "—",
    };
  }

  // Standard / Live rates: API returns vendor_product_created_date + vendor_product_created_time
  // (e.g. "2026-10-06" + "15:58:38"), not created_at/updated_at.
  const rateFields = item as Partial<VendorRateProduct> & {
    vendor_product_created_date?: string | null;
    vendor_product_created_time?: string | null;
  };
  const prodDate = (rateFields.vendor_product_created_date || "").trim();
  if (prodDate) {
    const prodTime = (rateFields.vendor_product_created_time || "").trim();
    return {
      date: formatDateDMY(prodDate),
      time: prodTime ? prodTime.slice(0, 8) : "—",
    };
  }

  const rawDate = item.updated_at || item.created_at;
  if (!rawDate) return { date: "—", time: "—" };

  const d = new Date(rawDate.replace(" ", "T"));
  if (Number.isNaN(d.getTime())) {
    return { date: rawDate, time: "—" };
  }

  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const day = d.getDate();
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, "0");
  const mins = String(d.getMinutes()).padStart(2, "0");
  const secs = String(d.getSeconds()).padStart(2, "0");

  return {
    date: `${day} - ${month} - ${year}`,
    time: `${hours}:${mins}:${secs}`,
  };
}

function VendorMarketThumb({
  imageUrl,
  name,
}: {
  imageUrl?: string | null;
  name?: string;
}) {
  const [failed, setFailed] = useState(false);
  const fallback = useApiNoImageUrl();
  const url = failed ? fallback : imageUrl || fallback;

  return (
    <img
      src={url}
      alt={name || "Product"}
      loading="lazy"
      className="size-16 shrink-0 rounded-xl border border-border/60 object-contain p-1 bg-muted/20"
      onError={() => {
        if (!failed && imageUrl) {
          setFailed(true);
        }
      }}
    />
  );
}

export function VendorMarketCardGrid({
  type,
  items,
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
  onToggleStatus,
  vendorFilter = "",
  onVendorFilterChange,
  onClearVendorFilter,
  vendorOptions = [],
  vendorsLoading = false,
  onAdd,
  addLabel,
}: VendorMarketCardGridProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [togglingId, setTogglingId] = useState<number | null>(null);

  // Extract unique category names only from available products/items (not used for global)
  const categoryPills = useMemo(() => {
    if (type === "global") return ["All"];
    const names = new Set<string>();
    for (const it of items) {
      if ("categories_name" in it) {
        const cat = it.categories_name?.trim();
        if (cat) names.add(cat);
      }
    }
    const sorted = Array.from(names).sort((a, b) => a.localeCompare(b));
    return ["All", ...sorted];
  }, [items, type]);

  // If items change and selected category no longer exists, reset to "All"
  useEffect(() => {
    if (
      selectedCategory !== "All" &&
      !categoryPills.some((p) => p.toLowerCase() === selectedCategory.toLowerCase())
    ) {
      setSelectedCategory("All");
    }
  }, [categoryPills, selectedCategory]);

  // Client-filter items by active category pill
  const filteredItems = useMemo(() => {
    if (type === "global" || selectedCategory === "All") return items;
    return items.filter(
      (it) =>
        "categories_name" in it &&
        it.categories_name?.toLowerCase().trim() ===
          selectedCategory.toLowerCase().trim(),
    );
  }, [items, selectedCategory, type]);

  const handleToggle = async (item: VendorRateProduct | VendorSpotItem | VendorGlobalItem) => {
    if (!onToggleStatus) return;
    setTogglingId(item.id);
    try {
      await onToggleStatus(item);
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Category Filter Pills (Hidden for Global) */}
      {type !== "global" && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {categoryPills.map((catName) => {
            const isActive = selectedCategory.toLowerCase() === catName.toLowerCase();
            return (
              <button
                key={catName}
                type="button"
                onClick={() => setSelectedCategory(catName)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors shadow-sm",
                  isActive
                    ? "bg-blue-600 text-white dark:bg-blue-600 dark:text-white"
                    : "bg-blue-50/80 text-blue-900 border border-blue-200/80 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/60 dark:hover:bg-blue-900/50",
                )}
              >
                {catName}
              </button>
            );
          })}
        </div>
      )}

      {/* Search Input + Vendor Filter */}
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
                id={`${type}-vendor-filter`}
                value={vendorFilter}
                onChange={onVendorFilterChange}
                onClear={onClearVendorFilter}
                options={vendorOptions}
                isLoading={vendorsLoading}
              />
            )}
            {onAdd && (
              <Button size="sm" onClick={onAdd} className="gap-2 shrink-0">
                <Plus className="size-4" />
                <span>{addLabel || (type === "spots" ? "Add Spot" : type === "live" ? "Add Live" : "Add Rate")}</span>
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Grid: 4 per row on desktop (matches requirement and image 4) */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl border border-border/60 bg-muted/30 p-4"
            />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <CardEmptyState
          icon={type === "spots" ? Sparkles : IndianRupee}
          title="No items found"
          hint={
            search || selectedCategory !== "All" || vendorFilter
              ? "Try adjusting your search, category, or vendor filter."
              : "No rates published yet."
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredItems.map((item) => {
            const isGlobal = "vendor_global_heading" in item;
            const isSpot = "vendor_spot_heading" in item;
            const globalItem = isGlobal ? (item as VendorGlobalItem) : null;
            const spotItem = isSpot ? (item as VendorSpotItem) : null;
            const rateItem = !isSpot && !isGlobal ? (item as VendorRateProduct) : null;

            const vendorName =
              item.vendor_name || `Vendor #${item.vendor_id}`;
            const categoryName =
              !isGlobal && "categories_name" in item
                ? item.categories_name || "General"
                : "";
            const imageUrl = item.vendor_image
              ? resolveAssetImageUrl(item.vendor_image, "vendor_images")
              : null;
            const { date, time } = formatCardDate(item);

            const isActive = isGlobal
              ? globalItem?.vendor_global_status === "Active"
              : isSpot
                ? spotItem?.vendor_spot_status === "Active"
                : rateItem?.vendor_product_status === "Active";

            return (
              <div
                key={item.id}
                className="group relative flex flex-col justify-between rounded-2xl border border-border/80 bg-card p-4 shadow-sm transition-all hover:shadow-md hover:border-border"
              >
                {/* Upper Section */}
                <div className="flex items-start gap-3">
                  {/* Left Thumbnail Box */}
                  <VendorMarketThumb imageUrl={imageUrl} name={vendorName} />

                  {/* Middle Content + Price Badge */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-1">
                      {onVendorFilterChange ? (
                        <button
                          type="button"
                          onClick={() => onVendorFilterChange(String(item.vendor_id))}
                          className="truncate text-left text-xs font-bold uppercase tracking-wide text-foreground hover:text-primary hover:underline transition-colors cursor-pointer"
                          title={`Open ${vendorName} products in list view`}
                        >
                          {vendorName}
                        </button>
                      ) : (
                        <h3
                          className="truncate text-xs font-bold uppercase tracking-wide text-foreground"
                          title={vendorName}
                        >
                          {vendorName}
                        </h3>
                      )}

                      {/* Right Badge: Rate */}
                      {rateItem && (
                        <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700 border border-blue-200/80 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-800/80 whitespace-nowrap">
                          ₹ {rateItem.vendor_product_rate}
                        </span>
                      )}

                      {spotItem && (
                        <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700 border border-blue-200/80 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-800/80 whitespace-nowrap">
                          Spot
                        </span>
                      )}

                      {globalItem && (
                        <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700 border border-blue-200/80 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-800/80 whitespace-nowrap">
                          Global
                        </span>
                      )}
                    </div>

                    {/* Category Name (Uppercase, omitted for Global) */}
                    {!isGlobal && (
                      <>
                        <p className="mt-1 text-xs font-semibold uppercase text-muted-foreground truncate">
                          {categoryName}
                        </p>
                        {"sub_categories_name" in item &&
                          (item.sub_categories_name || item.sub_category_id) && (
                            <p
                              className="mt-0.5 truncate text-[11px] text-muted-foreground"
                              title={
                                item.sub_categories_name
                                  ? `Sub: ${item.sub_categories_name}`
                                  : `Sub #${item.sub_category_id}`
                              }
                            >
                              Sub: {item.sub_categories_name || `#${item.sub_category_id}`}
                            </p>
                          )}
                      </>
                    )}

                    {/* Product / Size Details */}
                    {rateItem && (
                      <p className="mt-0.5 text-xs font-medium text-foreground/80 truncate">
                        {rateItem.vendor_product_size || "Unit"}
                        {rateItem.vendor_product ? ` • ${rateItem.vendor_product}` : ""}
                      </p>
                    )}

                    {spotItem && (
                      <p
                        className="mt-0.5 text-xs font-medium text-foreground/80 line-clamp-2"
                        title={spotItem.vendor_spot_heading}
                      >
                        {spotItem.vendor_spot_heading}
                      </p>
                    )}

                    {globalItem && (
                      <p
                        className="mt-1 text-xs font-medium text-foreground/80 line-clamp-2"
                        title={globalItem.vendor_global_heading}
                      >
                        {globalItem.vendor_global_heading}
                      </p>
                    )}
                  </div>
                </div>

                {/* Divider Line */}
                <div className="my-3 border-t border-border/60" />

                {/* Footer Section: Date, Time & View More */}
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <Calendar className="size-3 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span className="truncate">{date}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <Clock className="size-3 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span>{time}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {onToggleStatus && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggle(item)}
                        disabled={togglingId === item.id}
                        title={isActive ? "Set Inactive" : "Set Active"}
                        className="size-7 p-0"
                      >
                        <Power
                          className={cn(
                            "size-3.5",
                            isActive ? "text-blue-600" : "text-muted-foreground",
                          )}
                        />
                      </Button>
                    )}

                    {onEdit && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onEdit(item)}
                        title="Edit"
                        className="size-7 p-0"
                      >
                        <Edit2 className="size-3.5" />
                      </Button>
                    )}
                    {onQuickEdit && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onQuickEdit(item)}
                        title={
                          isGlobal
                            ? "Quick update global"
                            : isSpot
                              ? "Quick update spot"
                              : "Quick edit rate"
                        }
                        className="size-7 p-0 text-amber-600 hover:text-amber-700 hover:border-amber-400 dark:text-amber-400"
                      >
                        <Zap className="size-3.5" />
                      </Button>
                    )}
                    {onAddNew && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onAddNew(item)}
                        title="Add new quote for this vendor"
                        className="size-7 p-0 text-sky-600 hover:text-sky-700 dark:text-sky-400"
                      >
                        <Plus className="size-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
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
