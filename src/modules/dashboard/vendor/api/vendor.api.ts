import { api, throwIfApiError, toFormData } from "@/lib/axios.ts";
import { syncApiNoImageUrl } from "@/lib/image.ts";
import { pageQuery, parsePaginatedResponse, type PagedResult } from "@/lib/pagination.ts";
import type {
  Vendor,
  VendorGlobalItem,
  VendorGlobalPayload,
  VendorGlobalUpdatePayload,
  VendorListResponse,
  VendorLiveProduct,
  VendorMutationPayload,
  VendorSpotItem,
  VendorStatus,
} from "../types/vendor.types.ts";

/** GET /vendor — Fetch all vendors. */
export async function fetchVendors(): Promise<Vendor[]> {
  const { data } = await api.get<VendorListResponse | Vendor[]>("/vendor");
  syncApiNoImageUrl(data);
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") {
    if (Array.isArray(data.data)) return data.data;
    if (data.data && typeof data.data === "object" && Array.isArray(data.data.data)) {
      return data.data.data;
    }
  }
  return [];
}

/** GET /vendor?page=N&per_page=M&search=Q&status=S — Server-side paginated vendors. */
export async function fetchVendorsPage(
  page = 1,
  perPage = 10,
  search = "",
  status = "all",
): Promise<PagedResult<Vendor>> {
  const { data } = await api.get<VendorListResponse | Vendor[]>(
    pageQuery("/vendor", page, perPage, search, status),
  );
  syncApiNoImageUrl(data);
  return parsePaginatedResponse<Vendor>(data, page, perPage);
}

/** GET /activeVendors — Fetch only active vendors. */
export async function fetchActiveVendors(): Promise<Vendor[]> {
  const { data } = await api.get<VendorListResponse | Vendor[]>("/activeVendors");
  syncApiNoImageUrl(data);
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") {
    if (Array.isArray(data.data)) return data.data;
    if (data.data && typeof data.data === "object" && Array.isArray(data.data.data)) {
      return data.data.data;
    }
  }
  return [];
}

/** GET /vendor/:id — Fetch single vendor details. */
export async function fetchVendorById(id: number | string): Promise<Vendor> {
  const { data } = await api.get<{ data?: Vendor } | Vendor>(`/vendor/${id}`);
  if (data && typeof data === "object" && "data" in data && data.data) {
    return data.data;
  }
  return data as Vendor;
}

/** POST /vendor — Create new vendor. */
export async function createVendor(payload: VendorMutationPayload): Promise<unknown> {
  const formData = toFormData({
    vendor_name: payload.vendor_name,
    vendor_mobile: payload.vendor_mobile,
    vendor_email: payload.vendor_email,
    vendor_city: payload.vendor_city,
    vendor_trade: payload.vendor_trade,
    vendor_address: payload.vendor_address,
    vendor_image: payload.vendor_image ?? "",
    vendor_status: payload.vendor_status ?? "Active",
  });

  const { data } = await api.post("/vendor", formData);
  throwIfApiError(data as { code?: number; message?: string }, "Could not create vendor.");
  return data;
}

/** PUT /vendor/:id — Update existing vendor. */
export async function updateVendor(
  id: number | string,
  payload: VendorMutationPayload,
): Promise<unknown> {
  const formData = toFormData({
    _method: "PUT",
    vendor_name: payload.vendor_name,
    vendor_mobile: payload.vendor_mobile,
    vendor_email: payload.vendor_email,
    vendor_city: payload.vendor_city,
    vendor_trade: payload.vendor_trade,
    vendor_address: payload.vendor_address,
    ...(payload.vendor_image instanceof File ? { vendor_image: payload.vendor_image } : {}),
    vendor_status: payload.vendor_status ?? "Active",
  });

  const { data } = await api.post(`/vendor/${id}`, formData);
  throwIfApiError(data as { code?: number; message?: string }, "Could not update vendor.");
  return data;
}

/** PATCH /vendors/:id/status — Toggle vendor status. */
export async function updateVendorStatus(
  id: number | string,
  status: VendorStatus,
): Promise<unknown> {
  const formData = toFormData({
    _method: "PATCH",
    vendor_status: status,
  });

  const { data } = await api.post(`/vendors/${id}/status`, formData);
  throwIfApiError(data as { code?: number; message?: string }, "Could not update vendor status.");
  return data;
}

/** GET /vendor-spot — Fetch vendor spots. */
export async function fetchVendorSpots(): Promise<VendorSpotItem[]> {
  const { data } = await api.get("/vendor-spot");
  syncApiNoImageUrl(data);
  return parsePaginatedResponse<VendorSpotItem>(data, 1, 10).items;
}

/** GET /vendor-spot?page=N&per_page=M&search=Q — Server-side paginated spots. */
export async function fetchVendorSpotsPage(
  page = 1,
  perPage = 10,
  search = "",
): Promise<PagedResult<VendorSpotItem>> {
  const { data } = await api.get(pageQuery("/vendor-spot", page, perPage, search));
  syncApiNoImageUrl(data);
  return parsePaginatedResponse<VendorSpotItem>(data, page, perPage);
}

/** GET /vendor-spot/:id — Fetch single vendor spot details. */
export async function fetchVendorSpotById(id: number | string): Promise<VendorSpotItem> {
  const { data } = await api.get<{ data?: VendorSpotItem } | VendorSpotItem>(
    `/vendor-spot/${id}`,
  );
  if (data && typeof data === "object" && "data" in data && data.data) {
    return data.data;
  }
  return data as VendorSpotItem;
}

/** PUT /vendor-spot/:id — Update existing vendor spot (raw JSON per Postman spec). */
export async function updateVendorSpot(
  id: number | string,
  payload: {
    category_id: number | string;
    sub_category_id?: number | string;
    vendor_spot_heading: string;
    vendor_spot_details: string;
    vendor_spot_status?: string;
  },
): Promise<unknown> {
  const { data } = await api.put(`/vendor-spot/${id}`, {
    category_id: payload.category_id,
    ...(payload.sub_category_id !== undefined && payload.sub_category_id !== ""
      ? { sub_category_id: payload.sub_category_id }
      : {}),
    vendor_spot_heading: payload.vendor_spot_heading,
    vendor_spot_details: payload.vendor_spot_details,
    ...(payload.vendor_spot_status ? { vendor_spot_status: payload.vendor_spot_status } : {}),
  });
  throwIfApiError(data as { code?: number; message?: string }, "Could not update vendor spot.");
  return data;
}

/** POST /vendor-spot — Create vendor spot. */
export async function createVendorSpot(payload: {
  products: Array<{
    vendor_id: number | string;
    category_id: number | string;
    sub_category_id?: number | string;
    vendor_spot_heading: string;
    vendor_spot_details: string;
  }>;
}): Promise<unknown> {
  const { data } = await api.post("/vendor-spot", payload);
  throwIfApiError(data as { code?: number; message?: string }, "Could not create vendor spot.");
  return data;
}

/** PATCH /vendor-spots/:id/status — Toggle vendor spot status. */
export async function updateVendorSpotStatus(
  id: number | string,
  status: string,
): Promise<unknown> {
  const formData = toFormData({ _method: "PATCH", vendor_spot_status: status });
  const { data } = await api.post(`/vendor-spots/${id}/status`, formData);
  throwIfApiError(data as { code?: number; message?: string }, "Could not update spot status.");
  return data;
}

/** GET /vendor-live — Fetch vendor live products. */
export async function fetchVendorLives(): Promise<VendorLiveProduct[]> {
  const { data } = await api.get("/vendor-live");
  syncApiNoImageUrl(data);
  return parsePaginatedResponse<VendorLiveProduct>(data, 1, 10).items;
}

/** GET /vendor-live?page=N&per_page=M&search=Q — Server-side paginated live rates. */
export async function fetchVendorLivesPage(
  page = 1,
  perPage = 10,
  search = "",
): Promise<PagedResult<VendorLiveProduct>> {
  const { data } = await api.get(pageQuery("/vendor-live", page, perPage, search));
  syncApiNoImageUrl(data);
  const parsed = parsePaginatedResponse<VendorLiveProduct>(data, page, perPage);
  console.log(`[VendorLive:fetch] page=${page} perPage=${perPage} search="${search}" items=${parsed.items.length} total=${parsed.total}`, parsed.items.map((i) => i.id));
  return parsed;
}

/** GET /vendor-live/:id — Fetch single live product details. */
export async function fetchVendorLiveById(id: number | string): Promise<VendorLiveProduct> {
  const { data } = await api.get<{ data?: VendorLiveProduct } | VendorLiveProduct>(
    `/vendor-live/${id}`,
  );
  if (data && typeof data === "object" && "data" in data && data.data) {
    return data.data;
  }
  return data as VendorLiveProduct;
}

/** POST /vendor-live — Create vendor live product rates. */
export async function createVendorLive(payload: {
  products: Array<{
    vendor_id: number | string;
    category_id: number | string;
    sub_category_id?: number | string;
    vendor_product: string;
    vendor_product_size: string;
    vendor_product_rate: string | number;
  }>;
}): Promise<unknown> {
  console.log(`[VendorLive:create] POST /vendor-live products=${payload.products.length}`, payload);
  const { data } = await api.post("/vendor-live", payload);
  console.log(`[VendorLive:create] response`, data);
  throwIfApiError(data as { code?: number; message?: string }, "Could not create vendor live product.");
  return data;
}

/** PUT /vendor-live/:id — Update vendor live product (raw JSON per Postman spec). */
export async function updateVendorLive(
  id: number | string,
  payload: {
    category_id: number | string;
    sub_category_id?: number | string;
    vendor_product: string;
    vendor_product_size: string;
    vendor_product_rate: string | number;
    vendor_product_status?: string;
  },
): Promise<unknown> {
  const { data } = await api.put(`/vendor-live/${id}`, {
    category_id: payload.category_id,
    ...(payload.sub_category_id !== undefined && payload.sub_category_id !== ""
      ? { sub_category_id: payload.sub_category_id }
      : {}),
    vendor_product: payload.vendor_product,
    vendor_product_size: payload.vendor_product_size,
    vendor_product_rate: payload.vendor_product_rate,
    ...(payload.vendor_product_status ? { vendor_product_status: payload.vendor_product_status } : {}),
  });
  throwIfApiError(data as { code?: number; message?: string }, "Could not update vendor live product.");
  return data;
}

/** PATCH /vendor-lives/:id/status — Toggle vendor live status. */
export async function updateVendorLiveStatus(
  id: number | string,
  status: string,
): Promise<unknown> {
  const formData = toFormData({ _method: "PATCH", vendor_product_status: status });
  const { data } = await api.post(`/vendor-lives/${id}/status`, formData);
  throwIfApiError(data as { code?: number; message?: string }, "Could not update vendor live status.");
  return data;
}

/** GET /vendor-rate — Fetch vendor rates. */
export async function fetchVendorRates(): Promise<VendorLiveProduct[]> {
  const { data } = await api.get("/vendor-rate");
  syncApiNoImageUrl(data);
  return parsePaginatedResponse<VendorLiveProduct>(data, 1, 10).items;
}

/** GET /vendor-rate?page=N&per_page=M&search=Q — Server-side paginated standard rates. */
export async function fetchVendorRatesPage(
  page = 1,
  perPage = 10,
  search = "",
): Promise<PagedResult<VendorLiveProduct>> {
  const { data } = await api.get(pageQuery("/vendor-rate", page, perPage, search));
  syncApiNoImageUrl(data);
  const parsed = parsePaginatedResponse<VendorLiveProduct>(data, page, perPage);
  console.log(`[VendorRate:fetch] page=${page} perPage=${perPage} search="${search}" items=${parsed.items.length} total=${parsed.total}`, parsed.items.map((i) => i.id));
  return parsed;
}

/** GET /vendor-rate/:id — Fetch single vendor rate details. */
export async function fetchVendorRateById(id: number | string): Promise<VendorLiveProduct> {
  const { data } = await api.get<{ data?: VendorLiveProduct } | VendorLiveProduct>(
    `/vendor-rate/${id}`,
  );
  if (data && typeof data === "object" && "data" in data && data.data) {
    return data.data;
  }
  return data as VendorLiveProduct;
}

/** PUT /vendor-rate/:id — Update vendor rate (raw JSON per curl spec:
 * { category_id, sub_category_id, vendor_product, vendor_product_size,
 *   vendor_product_rate, vendor_product_status }).
 */
export async function updateVendorRate(
  id: number | string,
  payload: {
    category_id: number | string;
    sub_category_id?: number | string;
    vendor_product: string;
    vendor_product_size: string;
    vendor_product_rate: string | number;
    vendor_product_status?: string;
  },
): Promise<unknown> {
  const { data } = await api.put(`/vendor-rate/${id}`, {
    category_id: payload.category_id,
    ...(payload.sub_category_id !== undefined && payload.sub_category_id !== ""
      ? { sub_category_id: payload.sub_category_id }
      : {}),
    vendor_product: payload.vendor_product,
    vendor_product_size: payload.vendor_product_size,
    vendor_product_rate: payload.vendor_product_rate,
    ...(payload.vendor_product_status ? { vendor_product_status: payload.vendor_product_status } : {}),
  });
  throwIfApiError(data as { code?: number; message?: string }, "Could not update vendor rate.");
  return data;
}

/** POST /vendor-rate — Create vendor rates. */
export async function createVendorRate(payload: {
  products: Array<{
    vendor_id: number | string;
    category_id: number | string;
    sub_category_id?: number | string;
    vendor_product: string;
    vendor_product_size: string;
    vendor_product_rate: string | number;
  }>;
}): Promise<unknown> {
  console.log(`[VendorRate:create] POST /vendor-rate products=${payload.products.length}`, payload);
  const { data } = await api.post("/vendor-rate", payload);
  console.log(`[VendorRate:create] response`, data);
  throwIfApiError(data as { code?: number; message?: string }, "Could not create vendor rate.");
  return data;
}

/** PATCH /vendor-rates/:id/status — Toggle vendor rate status. */
export async function updateVendorRateStatus(
  id: number | string,
  status: string,
): Promise<unknown> {
  const formData = toFormData({ _method: "PATCH", vendor_product_status: status });
  const { data } = await api.post(`/vendor-rates/${id}/status`, formData);
  throwIfApiError(data as { code?: number; message?: string }, "Could not update vendor rate status.");
  return data;
}

/** GET /vendor-global — Fetch vendor globals. */
export async function fetchVendorGlobals(): Promise<VendorGlobalItem[]> {
  const { data } = await api.get("/vendor-global");
  syncApiNoImageUrl(data);
  return parsePaginatedResponse<VendorGlobalItem>(data, 1, 10).items;
}

/** GET /vendor-global?page=N&per_page=M&search=Q — Server-side paginated globals. */
export async function fetchVendorGlobalsPage(
  page = 1,
  perPage = 10,
  search = "",
): Promise<PagedResult<VendorGlobalItem>> {
  const { data } = await api.get(pageQuery("/vendor-global", page, perPage, search));
  syncApiNoImageUrl(data);
  return parsePaginatedResponse<VendorGlobalItem>(data, page, perPage);
}

/** GET /vendor-global/:id — Fetch single vendor global details. */
export async function fetchVendorGlobalById(id: number | string): Promise<VendorGlobalItem> {
  const { data } = await api.get<{ data?: VendorGlobalItem } | VendorGlobalItem>(
    `/vendor-global/${id}`,
  );
  if (data && typeof data === "object" && "data" in data && data.data) {
    return data.data;
  }
  return data as VendorGlobalItem;
}

/** PUT /vendor-global/:id — Update existing vendor global. */
export async function updateVendorGlobal(
  id: number | string,
  payload: VendorGlobalUpdatePayload,
): Promise<unknown> {
  const { data } = await api.put(`/vendor-global/${id}`, {
    vendor_global_heading: payload.vendor_global_heading,
    vendor_global_details: payload.vendor_global_details,
    ...(payload.vendor_global_status ? { vendor_global_status: payload.vendor_global_status } : {}),
  });
  throwIfApiError(data as { code?: number; message?: string }, "Could not update vendor global.");
  return data;
}

/** POST /vendor-global — Create vendor global. */
export async function createVendorGlobal(payload: VendorGlobalPayload): Promise<unknown> {
  const { data } = await api.post("/vendor-global", payload);
  throwIfApiError(data as { code?: number; message?: string }, "Could not create vendor global.");
  return data;
}

/** PATCH /vendor-globals/:id/status — Toggle vendor global status. */
export async function updateVendorGlobalStatus(
  id: number | string,
  status: string,
): Promise<unknown> {
  const formData = toFormData({ _method: "PATCH", vendor_global_status: status });
  const { data } = await api.post(`/vendor-globals/${id}/status`, formData);
  throwIfApiError(data as { code?: number; message?: string }, "Could not update global status.");
  return data;
}

