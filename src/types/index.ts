export interface User {
  id: string;
  email: string;
  name: string;
  role: "customer" | "seller" | "admin" | "staff";
  tier?: MemberTier;
  emailVerified: boolean;
  avatar?: string;
  phone?: string;
  createdAt: string;
}

export interface Address {
  id: string;
  name: string;
  phone: string;
  street: string;
  ward: string;
  district: string;
  city: string;
  isDefault: boolean;
}

export interface PickupAddress {
  name: string;
  phone: string;
  street: string;
  ward: string;
  city: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  icon?: string;
  parentId?: string;
  children?: Category[];
  productCount: number;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  description?: string;
  logoUrl?: string;
  productCount: number;
}

export interface ProductImage {
  id: string;
  url: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface ProductVariant {
  id: string;
  name: string;
  sku: string;
  price: number;
  originalPrice?: number;
  stock: number;
  imageUrl?: string;
  attributes: Record<string, string>;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription?: string;
  metaTitle?: string;
  metaDescription?: string;
  thumbnailUrl?: string;
  galleryUrls?: string;
  videoUrl?: string;
  specifications?: string;
  dimensions?: string;
  weight?: number;
  origin?: string;
  warranty?: string;
  barcode?: string;
  sku?: string;
  category: Category;
  brand?: Brand;
  images: ProductImage[];
  variants: ProductVariant[];
  minPrice: number;
  maxPrice: number;
  priceSegment?: PriceSegment;
  rating: number;
  reviewCount: number;
  status: string;
  rejectReason?: string;
  sellerId: string;
  sellerName: string;
  createdAt: string;
}

export interface ProductListItem {
  id: string;
  name: string;
  slug: string;
  thumbnailUrl?: string;
  minPrice: number;
  maxPrice: number;
  /** Optional reference price for showing a discount on cards. */
  originalPrice?: number;
  soldCount?: number;
  priceSegment?: PriceSegment;
  rating: number;
  reviewCount: number;
  status?: string;
  rejectReason?: string;
  category?: Category;
  brand?: Brand;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type PriceSegment = "binh-dan" | "trung-binh" | "cao-cap";

export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

// ─── Cart ──────────────────────────────────────────────────
export interface CartItem {
  id: string;
  productId: string;
  variantId?: string;
  productName: string;
  thumbnailUrl?: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  sellerId?: string;
}

export interface Cart {
  id: string;
  couponCode?: string;
  discountAmount?: number;
  shippingFee: number;
  estimatedTax: number;
  subtotal: number;
  total: number;
  items: CartItem[];
}

export interface AddToCartResult {
  success: boolean;
  cartId: string;
  itemCount: number;
}

// ─── Order ─────────────────────────────────────────────────
export type OrderStatus =
  | "Pending" | "WaitingPayment" | "Paid" | "Preparing"
  | "Shipping" | "Delivered" | "Completed" | "Cancelled" | "Refunded"
  | "WaitingReview";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  Pending: "Chờ xác nhận",
  WaitingPayment: "Chờ thanh toán",
  Paid: "Đã thanh toán",
  Preparing: "Đang chuẩn bị",
  Shipping: "Đang giao",
  Delivered: "Đã giao",
  Completed: "Hoàn thành",
  Cancelled: "Đã hủy",
  Refunded: "Đã hoàn tiền",
  WaitingReview: "Chờ đánh giá",
};

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  Pending: "bg-yellow-50 text-warning",
  WaitingPayment: "bg-yellow-50 text-warning",
  Paid: "bg-blue-50 text-accent",
  Preparing: "bg-blue-50 text-accent",
  Shipping: "bg-blue-50 text-accent",
  Delivered: "bg-green-50 text-success",
  Completed: "bg-green-50 text-success",
  Cancelled: "bg-red-50 text-red-600",
  Refunded: "bg-gray-50 text-ink-secondary",
  WaitingReview: "bg-purple-50 text-purple-600",
};

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  thumbnailUrl?: string;
  sku?: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  sellerId?: string;
}

export interface Order {
  id: string;
  orderCode: string;
  customerId: string;
  sellerId?: string;
  status: OrderStatus;
  customerName?: string;
  customerPhone?: string;
  shippingAddress: string;
  note?: string;
  couponCode?: string;
  discountAmount?: number;
  shippingFee: number;
  taxAmount: number;
  subtotal: number;
  totalAmount: number;
  paymentMethod?: string;
  createdAt: string;
  paidAt?: string;
  shippedAt?: string;
  deliveredAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
  trackingNumber?: string;
  items: OrderItem[];
}

export interface OrderList {
  orders: Order[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  street: string;
  ward?: string;
  district?: string;
  city: string;
  country?: string;
}

export interface CreateOrderItemDto {
  productId: string;
  productName: string;
  thumbnailUrl?: string;
  sku?: string;
  unitPrice: number;
  quantity: number;
  sellerId?: string;
}

export interface CreateOrderRequest {
  shippingAddress: ShippingAddress;
  note?: string;
  couponCode?: string;
  discountAmount?: number;
  shippingFee: number;
  taxAmount: number;
  paymentMethod?: string;
  returnUrl?: string;
  cancelUrl?: string;
  items: CreateOrderItemDto[];
}

export interface CreateOrderResult {
  success: boolean;
  orderId: string;
  orderCode: string;
  paymentId?: string;
  redirectUrl?: string;
  error?: string;
}

// ─── Inventory ─────────────────────────────────────────────
export interface Warehouse {
  id: string;
  name: string;
  address: string;
  city: string;
  isActive: boolean;
  createdAt: string;
}

export interface InventoryItem {
  id: string;
  productId: string;
  variantId?: string;
  warehouseId: string;
  warehouseName: string;
  quantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  lowStockThreshold: number;
  isLowStock: boolean;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  inventoryId: string;
  productId: string;
  variantId?: string;
  type: "Import" | "Export" | "Adjustment" | "Reserve" | "Release" | "Return";
  quantity: number;
  referenceId?: string;
  referenceType?: string;
  note?: string;
  createdBy: string;
  createdAt: string;
}

export interface LowStockItem {
  productId: string;
  variantId?: string;
  productName: string;
  warehouseId: string;
  warehouseName: string;
  currentStock: number;
  threshold: number;
}

export interface WarehouseOrder {
  orderId: string;
  productId: string;
  quantity: number;
  status: string;
  reservedAt: string;
}

export interface Shipment {
  id: string;
  orderId: string;
  carrier?: string;
  trackingNumber: string;
  status: "Pending" | "Shipping" | "Delivered";
  shippedAt?: string;
  deliveredAt?: string;
  estimatedDelivery?: string;
}

// ─── Review ────────────────────────────────────────────────
export interface Review {
  id: string;
  productId: string;
  orderId: string;
  variantId?: string;
  customerId: string;
  customerName?: string;
  rating: number;
  content: string;
  images: string[];
  videos: string[];
  isVerifiedPurchase: boolean;
  status: "Active" | "Hidden" | "Reported";
  likeCount: number;
  likedByMe: boolean;
  helpfulCount: number;
  helpfulByMe: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewListResult {
  items: Review[];
  totalCount: number;
  averageRating: number;
  page: number;
  pageSize: number;
}

export interface CreateReviewInput {
  productId: string;
  orderId: string;
  variantId?: string;
  rating: number;
  content: string;
  images?: string[];
  videos?: string[];
}

export interface LikeResult {
  liked: boolean;
  likeCount: number;
}

export interface HelpfulResult {
  helpful: boolean;
  helpfulCount: number;
}

// ─── Wishlist ──────────────────────────────────────────────
export interface WishlistItem {
  id: string;
  productId: string;
  productName: string;
  thumbnailUrl?: string;
  minPrice: number;
  maxPrice: number;
  addedAt: string;
}

// ─── Notification ──────────────────────────────────────────
export type NotificationType = "System" | "Order" | "Payment" | "Shipping" | "Review" | "Promotion";

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  referenceType?: string;
  referenceId?: string;
  channel: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
}

export interface NotificationListResult {
  items: Notification[];
  totalCount: number;
  unreadCount: number;
  page: number;
  pageSize: number;
}

export interface NotificationSetting {
  channel: string;
  type: string;
  isEnabled: boolean;
}

// ─── Search ──────────────────────────────────────────────
export interface SearchHit {
  productId: string;
  name: string;
  slug?: string;
  description?: string;
  categoryName?: string;
  /** Present when the hit comes from the catalogue fallback. */
  categorySlug?: string;
  brandName?: string;
  minPrice: number;
  maxPrice: number;
  priceSegment?: PriceSegment;
  thumbnailUrl?: string;
  rating: number;
  reviewCount: number;
  soldCount: number;
}

// ─── Recommendation ──────────────────────────────────────
export interface RecommendedProduct {
  productId: string;
  name: string;
  slug: string;
  thumbnailUrl?: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  soldCount: number;
  reason: string;
}

export interface SearchFacetValue {
  key: string;
  label?: string;
  count: number;
}

export interface SearchPriceRangeFacet {
  from: number;
  to?: number;
  label: string;
  count: number;
}

export interface SearchFacets {
  categories: SearchFacetValue[];
  brands: SearchFacetValue[];
  priceRanges: SearchPriceRangeFacet[];
  ratings: SearchFacetValue[];
  segments: SearchFacetValue[];
}

export interface SearchMeta {
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  facets: SearchFacets;
}

export interface SearchResult {
  data: SearchHit[];
  meta: SearchMeta;
}

export interface AutocompleteSuggestion {
  text: string;
  type: string;
  id?: string;
}

export interface AutocompleteResult {
  suggestions: AutocompleteSuggestion[];
}

// ─── Admin ─────────────────────────────────────────────────
export interface AdminDashboard {
  totalUsers: number;
  totalSellers: number;
  totalOrders: number;
  totalRevenue: number;
  pendingProducts: number;
  recentOrders: Order[];
}

export interface AdminRevenueData {
  date: string;
  revenue: number;
  orders: number;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  tier?: MemberTier;
  emailVerified: boolean;
  status: string;
  phoneNumber?: string;
  avatarUrl?: string;
  createdAt: string;
  updatedAt?: string;
  isLocked: boolean;
}

export interface AuditLog {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  performedBy: string;
  performedByName?: string;
  details?: string;
  createdAt: string;
}

export interface AuditLogList {
  items: AuditLog[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface SystemSetting {
  key: string;
  value: string;
  description?: string;
  updatedBy?: string;
  updatedAt?: string;
}

export type MemberTier = "Bronze" | "Silver" | "Gold" | "Platinum";

export const TIER_LABELS: Record<MemberTier, string> = {
  Bronze: "Đồng",
  Silver: "Bạc",
  Gold: "Vàng",
  Platinum: "Bạch kim",
};

export type FlashDealState = "active" | "upcoming" | "ended" | "inactive";

export interface FlashDealProduct {
  id: string;
  name: string;
  slug: string;
  thumbnailUrl?: string;
  minPrice: number;
  priceSegment?: PriceSegment;
}

export interface FlashDealVariant {
  id: string;
  name: string;
  sku: string;
  price: number;
  originalPrice?: number;
  stock: number;
}

export interface FlashDeal {
  id: string;
  productId: string;
  variantId?: string;
  sellerId: string;
  flashPrice: number;
  originalPrice?: number;
  quantity: number;
  soldCount: number;
  available: number;
  startAt: string;
  endAt: string;
  isActive: boolean;
  state: FlashDealState;
  discountPercent: number;
  product?: FlashDealProduct;
  variant?: FlashDealVariant;
}
