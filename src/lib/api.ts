import type {
  User, Address, PickupAddress, Category, Brand, PaginatedResponse,
  ProductListItem, Product, Cart, AddToCartResult, Order, OrderList,
  CreateOrderRequest, CreateOrderResult,
  Warehouse, InventoryItem, StockMovement, LowStockItem, WarehouseOrder,
  Review, ReviewListResult, CreateReviewInput, LikeResult, HelpfulResult,
  WishlistItem,
  Notification, NotificationListResult, NotificationSetting,
  SearchResult, AutocompleteResult,
  RecommendedProduct,
  FlashDeal,
  AdminDashboard, AdminRevenueData, AdminUser, AuditLogList, SystemSetting,
} from "@/types";

type Interceptor = (req: RequestInit & { url: string }) => RequestInit & { url: string };

let authInterceptor: Interceptor | null = null;
let refreshHandler: (() => Promise<boolean>) | null = null;
let refreshPromise: Promise<boolean> | null = null;

export function setAuthInterceptor(fn: Interceptor | null) {
  authInterceptor = fn;
}

export function setRefreshHandler(fn: (() => Promise<boolean>) | null) {
  refreshHandler = fn;
}

async function performRequest<T>(
  url: string,
  options: RequestInit,
  retried: boolean
): Promise<T> {
  const config: RequestInit & { url: string } = { ...options, url };

  if (authInterceptor) {
    Object.assign(config, authInterceptor(config));
  }

  const res = await fetch(config.url, {
    ...config,
    headers: {
      "Content-Type": "application/json",
      ...config.headers,
    },
  });

  if (res.status === 401 && !retried && refreshHandler && !url.includes("/auth/refresh")) {
    if (!refreshPromise) {
      refreshPromise = refreshHandler().finally(() => {
        refreshPromise = null;
      });
    }
    const ok = await refreshPromise;
    if (ok) return performRequest<T>(url, options, true);
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw { status: res.status, ...body };
  }

  if (res.status === 204) return undefined as T;

  const body = await res.json();
  return (body.data ?? body) as T;
}

async function request<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  return performRequest<T>(url, options, false);
}

// ─── Identity API ──────────────────────────────────────────
export const identityApi = {
  login: (data: { email: string; password: string }) =>
    request<{ accessToken: string; refreshToken: string; user: User }>(
      "/api/v1/identity/auth/login",
      { method: "POST", body: JSON.stringify(data) }
    ),

  register: (data: { email: string; password: string; name: string; role?: string }) =>
    request<{ accessToken: string; refreshToken: string; user: User }>(
      "/api/v1/identity/auth/register",
      {
        method: "POST",
        body: JSON.stringify({ email: data.email, password: data.password, fullName: data.name, role: data.role || "customer" }),
      }
    ),

  verifyEmail: (token: string) =>
    request<{ message: string }>("/api/v1/identity/auth/confirm-email", {
      method: "POST",
      body: JSON.stringify({ token }),
    }),

  forgotPassword: (email: string) =>
    request<{ message: string }>("/api/v1/identity/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  resetPassword: (data: { token: string; password: string }) =>
    request<{ message: string }>("/api/v1/identity/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token: data.token, newPassword: data.password }),
    }),

  refreshToken: (refreshToken: string) =>
    request<{ accessToken: string; refreshToken: string }>(
      "/api/v1/identity/auth/refresh",
      { method: "POST", body: JSON.stringify({ refreshToken }) }
    ),

  logout: () =>
    request<void>("/api/v1/identity/auth/logout", { method: "POST" }),

  getProfile: () =>
    request<User>("/api/v1/identity/profile"),

  updateProfile: (data: Partial<User>) =>
    request<User>("/api/v1/identity/profile", {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    request<{ message: string }>("/api/v1/identity/profile/change-password", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getAddresses: () =>
    request<Address[]>("/api/v1/identity/addresses"),
  createAddress: (data: Address) =>
    request<Address>("/api/v1/identity/addresses", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateAddress: (id: string, data: Partial<Address>) =>
    request<Address>(`/api/v1/identity/addresses/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteAddress: (id: string) =>
    request<void>(`/api/v1/identity/addresses/${id}`, { method: "DELETE" }),

  getPickupAddress: () =>
    request<PickupAddress>("/api/v1/identity/profile/pickup-address"),

  updatePickupAddress: (data: Partial<PickupAddress>) =>
    request<PickupAddress>("/api/v1/identity/profile/pickup-address", {
      method: "PUT",
      body: JSON.stringify(data),
    }),
};

// ─── Catalog API ───────────────────────────────────────────
export const catalogApi = {
  getCategories: (params?: { parentId?: string }) => {
    const qs = new URLSearchParams();
    if (params?.parentId) qs.set("parentId", params.parentId);
    return request<Category[]>(
      `/api/v1/catalog/categories?${qs}`
    );
  },

  getCategoryBySlug: (slug: string) =>
    request<Category>(`/api/v1/catalog/categories/slug/${slug}`),

  getBrands: () =>
    request<Brand[]>("/api/v1/catalog/brands"),

  getBrandBySlug: (slug: string) =>
    request<Brand>(`/api/v1/catalog/brands/slug/${slug}`),

  getProducts: (params?: {
    page?: number;
    pageSize?: number;
    categoryId?: string;
    brandId?: string;
    segment?: string;
    search?: string;
    sortBy?: string;
    minPrice?: number;
    maxPrice?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
    if (params?.categoryId) qs.set("categoryId", params.categoryId);
    if (params?.brandId) qs.set("brandId", params.brandId);
    if (params?.segment) qs.set("segment", params.segment);
    if (params?.search) qs.set("search", params.search);
    if (params?.sortBy) qs.set("sortBy", params.sortBy);
    if (params?.minPrice) qs.set("minPrice", String(params.minPrice));
    if (params?.maxPrice) qs.set("maxPrice", String(params.maxPrice));
    return request<PaginatedResponse<ProductListItem>>(
      `/api/v1/catalog/products?${qs}`
    );
  },

  getProductById: (id: string) =>
    request<Product>(`/api/v1/catalog/products/${id}`),

  getFeaturedProducts: () =>
    request<ProductListItem[]>("/api/v1/catalog/products/featured"),

  // ─── Seller endpoints ─────────────────────────────────
  getSellerProducts: (params?: { page?: number; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.status) qs.set("status", params.status);
    return request<ProductListItem[]>(
      `/api/v1/catalog/products/my?${qs}`
    );
  },

  uploadFile: async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/v1/catalog/products/upload", {
      method: "POST",
      body: formData,
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw { status: res.status, ...body };
    }
    const body = await res.json();
    const data = body.data ?? body;
    return data.url;
  },

  createProduct: (data: Record<string, unknown>) =>
    request<Product>("/api/v1/catalog/products", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateProduct: (id: string, data: Record<string, unknown>) =>
    request<{ success: boolean; status: string; message?: string }>(`/api/v1/catalog/products/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteProduct: (id: string) =>
    request<void>(`/api/v1/catalog/products/${id}`, { method: "DELETE" }),

  submitProduct: (id: string) =>
    request<void>(`/api/v1/catalog/products/${id}/submit`, { method: "POST" }),

  // ─── Admin endpoints ──────────────────────────────────
  getPendingProducts: (params?: { page?: number }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    return request<ProductListItem[]>(
      `/api/v1/catalog/products/pending?${qs}`
    );
  },

  approveProduct: (id: string) =>
    request<void>(`/api/v1/catalog/products/${id}/approve`, { method: "POST" }),

  rejectProduct: (id: string, reason: string) =>
    request<void>(`/api/v1/catalog/products/${id}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
};

// ─── Flash Sale API ─────────────────────────────────────────
export const flashDealApi = {
  getAll: (params?: { status?: string; segment?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    if (params?.segment) qs.set("segment", params.segment);
    return request<FlashDeal[]>(`/api/v1/catalog/flashdeals?${qs}`);
  },

  getActive: (params?: { productId?: string; segment?: string }) => {
    const qs = new URLSearchParams();
    if (params?.productId) qs.set("productId", params.productId);
    if (params?.segment) qs.set("segment", params.segment);
    return request<FlashDeal[]>(`/api/v1/catalog/flashdeals/active?${qs}`);
  },

  getAllAdmin: (params?: { status?: string; segment?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    if (params?.segment) qs.set("segment", params.segment);
    return request<FlashDeal[]>(`/api/v1/catalog/flashdeals/all?${qs}`);
  },

  getMy: () =>
    request<FlashDeal[]>("/api/v1/catalog/flashdeals/my"),

  create: (data: {
    productId: string;
    variantId?: string;
    flashPrice: number;
    quantity: number;
    startAt: string;
    endAt: string;
  }) =>
    request<{ id: string }>("/api/v1/catalog/flashdeals", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: string, data: {
    variantId?: string;
    flashPrice: number;
    quantity: number;
    startAt: string;
    endAt: string;
  }) =>
    request<{ success: boolean }>(`/api/v1/catalog/flashdeals/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  remove: (id: string) =>
    request<void>(`/api/v1/catalog/flashdeals/${id}`, { method: "DELETE" }),

  toggle: (id: string) =>
    request<{ success: boolean }>(`/api/v1/catalog/flashdeals/${id}/toggle`, { method: "POST" }),
};

// ─── Cart API ──────────────────────────────────────────────
function getSessionId(): string {
  if (typeof window === "undefined") return "";
  let sid = localStorage.getItem("cartSessionId");
  if (!sid) {
    sid = crypto.randomUUID();
    localStorage.setItem("cartSessionId", sid);
  }
  return sid;
}

export const cartApi = {
  getCart: () => {
    const sid = getSessionId();
    return request<Cart>(`/api/v1/cart?sessionId=${sid}`);
  },

  addItem: (data: {
    productId: string;
    variantId?: string;
    productName: string;
    thumbnailUrl?: string;
    unitPrice: number;
    quantity: number;
    sellerId?: string;
  }) => {
    const sid = getSessionId();
    // The cart service keys guest carts by the sessionId query parameter;
    // omitting it silently creates an orphaned cart.
    return request<AddToCartResult>(`/api/v1/cart/items?sessionId=${encodeURIComponent(sid)}`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  updateItem: (itemId: string, quantity: number, cartId?: string) =>
    request<void>(`/api/v1/cart/items/${itemId}`, {
      method: "PUT",
      body: JSON.stringify({ quantity, cartId }),
    }),

  removeItem: (itemId: string, cartId: string) =>
    request<void>(`/api/v1/cart/items/${itemId}?cartId=${cartId}`, {
      method: "DELETE",
    }),

  clearCart: (cartId: string) =>
    request<void>(`/api/v1/cart?cartId=${cartId}`, { method: "DELETE" }),

  mergeCart: () => {
    const sid = getSessionId();
    return request<{ success: boolean }>("/api/v1/cart/merge", {
      method: "POST",
      body: JSON.stringify({ guestSessionId: sid }),
    });
  },

  applyCoupon: (cartId: string, couponCode: string, discountAmount: number) =>
    request<{ success: boolean }>("/api/v1/cart/coupon", {
      method: "POST",
      body: JSON.stringify({ cartId, couponCode, discountAmount }),
    }),
};

// ─── Inventory API ─────────────────────────────────────────
export const inventoryApi = {
  getWarehouses: () =>
    request<Warehouse[]>("/api/v1/inventory/warehouses"),

  createWarehouse: (data: { name: string; address: string; city: string }) =>
    request<Warehouse>("/api/v1/inventory/warehouses", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getWarehouseOrders: (warehouseId: string) =>
    request<WarehouseOrder[]>(
      `/api/v1/inventory/warehouses/${warehouseId}/orders`
    ),

  getProductStock: (productId: string, variantId?: string) =>
    request<InventoryItem[]>(
      `/api/v1/inventory/products/${productId}${variantId ? `?variantId=${variantId}` : ""}`
    ),

  getMovements: (params?: { page?: number; pageSize?: number }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
    return request<{ items: StockMovement[]; totalCount: number; page: number; pageSize: number }>(
      `/api/v1/inventory/movements?${qs}`
    );
  },

  importStock: (data: { productId: string; variantId?: string; warehouseId: string; quantity: number; note?: string }) =>
    request<{ success: boolean }>("/api/v1/inventory/import", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  adjustStock: (data: { productId: string; variantId?: string; warehouseId: string; delta: number; note?: string }) =>
    request<{ success: boolean; newQuantity: number }>("/api/v1/inventory/adjust", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  setLowStockThreshold: (data: { productId: string; variantId?: string; warehouseId: string; threshold: number }) =>
    request<{ success: boolean }>("/api/v1/inventory/low-stock-threshold", {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  getLowStockItems: () =>
    request<LowStockItem[]>("/api/v1/inventory/low-stock"),

  getStockByProduct: (productId: string) =>
    request<InventoryItem[]>(`/api/v1/inventory/stock/${productId}`),
};

// ─── Order API ─────────────────────────────────────────────
export const orderApi = {
  getById: (id: string) =>
    request<Order>(`/api/v1/orders/${id}`),

  getMyOrders: (params?: { page?: number; pageSize?: number }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
    return request<OrderList>(`/api/v1/orders/my?${qs}`);
  },

  getSellerOrders: (params?: { page?: number; pageSize?: number }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
    return request<OrderList>(`/api/v1/orders/seller?${qs}`);
  },

  create: (data: CreateOrderRequest) =>
    request<CreateOrderResult>("/api/v1/orders", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  ship: (id: string, trackingNumber: string, carrier?: string) =>
    request<{ data: { success: boolean } }>(`/api/v1/orders/${id}/ship`, {
      method: "PUT",
      body: JSON.stringify({ trackingNumber, carrier }),
    }),

  deliver: (id: string) =>
    request<{ data: { success: boolean } }>(`/api/v1/orders/${id}/deliver`, {
      method: "PUT",
    }),

  cancel: (id: string, reason?: string) =>
    request<{ success: boolean }>(`/api/v1/orders/${id}/cancel`, {
      method: "PUT",
      body: JSON.stringify({ reason }),
    }),

  updateStatus: (id: string, newStatus: string, trackingNumber?: string) =>
    request<{ success: boolean }>(`/api/v1/orders/${id}/status`, {
      method: "PUT",
      body: JSON.stringify({ newStatus, trackingNumber }),
    }),
};

// ─── Review API ────────────────────────────────────────────
export const reviewApi = {
  getProductReviews: (productId: string, params?: { page?: number; pageSize?: number; sort?: string }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
    if (params?.sort) qs.set("sort", params.sort);
    return request<ReviewListResult>(`/api/v1/reviews?productId=${productId}&${qs}`);
  },

  getMyOrderReview: (orderId: string) =>
    request<Review>(`/api/v1/reviews/my/order/${orderId}`),

  getAll: (page = 1, pageSize = 20) =>
    request<ReviewListResult>(`/api/v1/admin/reviews?page=${page}&pageSize=${pageSize}`),

  create: (data: CreateReviewInput) =>
    request<Review>("/api/v1/reviews", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id: string, data: { rating: number; content: string; images?: string[]; videos?: string[] }) =>
    request<Review>(`/api/v1/reviews/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    request<void>(`/api/v1/reviews/${id}`, { method: "DELETE" }),

  toggleLike: (id: string) =>
    request<LikeResult>(`/api/v1/reviews/${id}/like`, { method: "POST" }),

  toggleHelpful: (id: string) =>
    request<HelpfulResult>(`/api/v1/reviews/${id}/toggle-helpful`, { method: "POST" }),

  report: (id: string) =>
    request<void>(`/api/v1/reviews/${id}/report`, { method: "POST" }),
};

// ─── Wishlist API ──────────────────────────────────────────
export const wishlistApi = {
  getMyWishlist: () =>
    request<{ items: WishlistItem[] }>("/api/v1/wishlist").then(r => r.items),

  add: (productId: string, productInfo?: { productName?: string; slug?: string; thumbnailUrl?: string; minPrice?: number }) =>
    request<{ success: boolean }>("/api/v1/wishlist", {
      method: "POST",
      body: JSON.stringify({ productId, ...productInfo }),
    }),

  remove: (productId: string) =>
    request<void>(`/api/v1/wishlist/${productId}`, { method: "DELETE" }),

  moveToCart: (productId: string) =>
    request<{ success: boolean }>("/api/v1/wishlist/move-to-cart", {
      method: "POST",
      body: JSON.stringify({ productId, quantity: 1 }),
    }),
};

// ─── Notification API ──────────────────────────────────────
export const notificationApi = {
  getNotifications: (params?: { page?: number; pageSize?: number }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
    return request<NotificationListResult>(`/api/v1/notifications?${qs}`);
  },

  getUnreadCount: () =>
    request<{ count: number }>("/api/v1/notifications/unread-count"),

  markAsRead: (id: string) =>
    request<void>(`/api/v1/notifications/${id}/read`, { method: "PUT" }),

  markAllAsRead: () =>
    request<void>("/api/v1/notifications/read-all", { method: "PUT" }),

  delete: (id: string) =>
    request<void>(`/api/v1/notifications/${id}`, { method: "DELETE" }),

  getSettings: () =>
    request<NotificationSetting[]>("/api/v1/notifications/settings"),

  updateSettings: (settings: NotificationSetting[]) =>
    request<void>("/api/v1/notifications/settings", {
      method: "PUT",
      body: JSON.stringify(settings),
    }),
};

// ─── Search API ──────────────────────────────────────────
export const searchApi = {
  search: (params: {
    q?: string;
    categoryId?: string;
    brandId?: string;
    segment?: string;
    priceFrom?: number;
    priceTo?: number;
    rating?: number;
    sort?: string;
    page?: number;
    pageSize?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set("q", params.q);
    if (params.categoryId) qs.set("categoryId", params.categoryId);
    if (params.brandId) qs.set("brandId", params.brandId);
    if (params.segment) qs.set("segment", params.segment);
    if (params.priceFrom !== undefined) qs.set("priceFrom", String(params.priceFrom));
    if (params.priceTo !== undefined) qs.set("priceTo", String(params.priceTo));
    if (params.rating !== undefined) qs.set("rating", String(params.rating));
    if (params.sort) qs.set("sort", params.sort);
    if (params.page) qs.set("page", String(params.page));
    if (params.pageSize) qs.set("pageSize", String(params.pageSize));
    return request<SearchResult>(`/api/v1/search?${qs}`);
  },

  autocomplete: (q: string, limit = 8) => {
    const qs = new URLSearchParams({ q, limit: String(limit) });
    return request<AutocompleteResult>(`/api/v1/search/autocomplete?${qs}`);
  },
};

// ─── Recommendation API ──────────────────────────────────
export const recommendApi = {
  track: (data: {
    productId: string;
    actionType: "View" | "AddToCart" | "Purchase" | "Search";
    sessionId?: string;
  }) =>
    request<{ success: boolean }>("/api/v1/recommend/track", {
      method: "POST",
      body: JSON.stringify({ ...data, sessionId: data.sessionId ?? getSessionId() }),
    }).catch(() => ({ success: false })),

  getForYou: (limit = 20) =>
    request<RecommendedProduct[]>(`/api/v1/recommend/for-you?limit=${limit}`),

  getSimilar: (productId: string, limit = 10) =>
    request<RecommendedProduct[]>(`/api/v1/recommend/similar/${productId}?limit=${limit}`),

  getTrending: (limit = 10) =>
    request<RecommendedProduct[]>(`/api/v1/recommend/trending?limit=${limit}`),

  getBestsellers: (limit = 10, categoryId?: string) =>
    request<RecommendedProduct[]>(
      `/api/v1/recommend/bestsellers?limit=${limit}${categoryId ? `&categoryId=${categoryId}` : ""}`
    ),
};

// ─── Admin API ────────────────────────────────────────────
export const adminApi = {
  getDashboard: () =>
    request<AdminDashboard>("/api/admin/dashboard"),

  getRevenue: (params?: { from?: string; to?: string; groupBy?: string }) => {
    const qs = new URLSearchParams();
    if (params?.from) qs.set("from", params.from);
    if (params?.to) qs.set("to", params.to);
    if (params?.groupBy) qs.set("groupBy", params.groupBy);
    return request<AdminRevenueData[]>(`/api/admin/dashboard/revenue?${qs}`);
  },

  getAuditLogs: (params?: {
    entityType?: string; entityId?: string; action?: string;
    performedBy?: string; from?: string; to?: string;
    page?: number; pageSize?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.entityType) qs.set("entityType", params.entityType);
    if (params?.entityId) qs.set("entityId", params.entityId);
    if (params?.action) qs.set("action", params.action);
    if (params?.performedBy) qs.set("performedBy", params.performedBy);
    if (params?.from) qs.set("from", params.from);
    if (params?.to) qs.set("to", params.to);
    if (params?.page) qs.set("page", String(params.page));
    if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
    return request<AuditLogList>(`/api/admin/audit-logs?${qs}`);
  },

  getSettings: () =>
    request<SystemSetting[]>("/api/admin/settings"),

  updateSettings: (settings: SystemSetting[]) =>
    request<{ success: boolean }>("/api/admin/settings", {
      method: "PUT",
      body: JSON.stringify(settings),
    }),

  getUsers: (params?: { page?: number; pageSize?: number }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
    return request<PaginatedResponse<AdminUser>>(`/api/v1/identity/users?${qs}`);
  },

  getUserById: (id: string) =>
    request<AdminUser>(`/api/v1/identity/users/${id}`),

  updateUserRole: (id: string, role: string) =>
    request<{ success: boolean }>(`/api/v1/identity/users/${id}/role`, {
      method: "PUT",
      body: JSON.stringify({ role }),
    }),

  updateUserStatus: (id: string, lock: boolean) =>
    request<{ success: boolean }>(`/api/v1/identity/users/${id}/status`, {
      method: "PUT",
      body: JSON.stringify({ lock }),
    }),

  updateUserTier: (id: string, tier: string) =>
    request<{ success: boolean }>(`/api/v1/identity/users/${id}/tier`, {
      method: "PUT",
      body: JSON.stringify({ tier }),
    }),

  getAllOrders: (params?: { page?: number; pageSize?: number }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
    return request<OrderList>(`/api/v1/orders?${qs}`);
  },

  createCategory: (data: { name: string; slug?: string; description?: string; imageUrl?: string; icon?: string; parentId?: string | null }) =>
    request<Category>("/api/v1/catalog/categories", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateCategory: (id: string, data: { name: string; slug?: string; description?: string; imageUrl?: string; icon?: string; parentId?: string | null }) =>
    request<Category>(`/api/v1/catalog/categories/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteCategory: (id: string) =>
    request<void>(`/api/v1/catalog/categories/${id}`, { method: "DELETE" }),

  createBrand: (data: { name: string; slug?: string; description?: string; logoUrl?: string }) =>
    request<Brand>("/api/v1/catalog/brands", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateBrand: (id: string, data: { name: string; slug?: string; description?: string; logoUrl?: string }) =>
    request<Brand>(`/api/v1/catalog/brands/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteBrand: (id: string) =>
    request<void>(`/api/v1/catalog/brands/${id}`, { method: "DELETE" }),

  hideReview: (id: string) =>
    request<{ success: boolean }>(`/api/v1/admin/reviews/${id}/hide`, { method: "PUT" }),
};
