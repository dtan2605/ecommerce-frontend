"use client";

import { useState, useEffect, useMemo, useSyncExternalStore } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { catalogApi, recommendApi, flashDealApi } from "@/lib/api";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { ProductImage } from "@/components/ui/ProductImage";
import { RatingStars } from "@/components/ui/RatingStars";
import { ProductGrid } from "@/components/product/ProductGrid";
import { ReviewSection } from "@/components/product/ReviewSection";
import { SegmentBadge } from "@/components/product/SegmentBadge";
import { FlashCountdown } from "@/components/flash/FlashCountdown";
import {
  ensureWishlist,
  getWishlistServerSnapshot,
  getWishlistSnapshot,
  subscribeWishlist,
  toggleWishlist,
} from "@/lib/wishlist-store";
import { rememberViewed } from "@/lib/recently-viewed";
import { discountPercent, formatPrice, cn } from "@/lib/utils";
import toast from "react-hot-toast";
import type { Product, ProductListItem, RecommendedProduct, FlashDeal } from "@/types";

function toListItemFromRecommended(r: RecommendedProduct): ProductListItem {
  return {
    id: r.productId,
    name: r.name,
    slug: r.slug || "",
    thumbnailUrl: r.thumbnailUrl,
    minPrice: r.price,
    maxPrice: r.price,
    originalPrice: r.originalPrice,
    soldCount: r.soldCount,
    rating: r.rating,
    reviewCount: r.reviewCount,
  };
}

function DetailSkeleton() {
  return (
    <div className="container-shop py-4">
      <div className="skeleton mb-3 h-4 w-72" />
      <div className="rounded bg-white p-4 shadow-card">
        <div className="grid gap-6 md:grid-cols-[420px_minmax(0,1fr)] lg:grid-cols-[460px_minmax(0,1fr)]">
          <div className="skeleton aspect-square w-full" />
          <div className="space-y-4">
            <div className="skeleton h-7 w-3/4" />
            <div className="skeleton h-4 w-1/2" />
            <div className="skeleton h-16 w-full" />
            <div className="skeleton h-9 w-2/3" />
            <div className="skeleton h-10 w-40" />
            <div className="flex gap-2.5">
              <div className="skeleton h-11 w-44" />
              <div className="skeleton h-11 w-32" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [buying, setBuying] = useState(false);
  const [flashDeal, setFlashDeal] = useState<FlashDeal | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<ProductListItem[]>([]);
  const [similarProducts, setSimilarProducts] = useState<ProductListItem[]>([]);
  const [wishPending, setWishPending] = useState(false);

  const wished = useSyncExternalStore(subscribeWishlist, getWishlistSnapshot, getWishlistServerSnapshot).has(id);

  useEffect(() => {
    if (user) ensureWishlist(user.id);
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setProduct(null);
    setFlashDeal(null);
    setSelectedImage(0);
    setSelectedVariant(null);
    setQuantity(1);
    setRelatedProducts([]);
    setSimilarProducts([]);

    async function load() {
      try {
        const data = await catalogApi.getProductById(id);
        if (cancelled) return;
        setProduct(data);
        const firstAvailable = data.variants.find((v) => v.stock > 0) || data.variants[0];
        setSelectedVariant(firstAvailable?.id ?? null);
        rememberViewed({
          id: data.id,
          name: data.name,
          minPrice: data.minPrice,
          maxPrice: data.maxPrice,
          thumbnailUrl: data.images.find((img) => img.isPrimary)?.url || data.images[0]?.url,
          rating: data.rating,
          reviewCount: data.reviewCount,
          categorySlug: data.category?.slug,
        });
        recommendApi.track({ productId: data.id, actionType: "View" });
        flashDealApi
          .getActive({ productId: data.id })
          .then((deals) => {
            if (!cancelled && deals.length > 0) setFlashDeal(deals[0]);
          })
          .catch(() => {});
        loadRecommendations(data);
      } catch {
        if (!cancelled) {
          toast.error("Không thể tải thông tin sản phẩm");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    async function loadRecommendations(data: Product) {
      // Same category: served straight from the catalogue so the section works
      // even when the search index is unavailable.
      if (data.category?.id) {
        try {
          const res = await catalogApi.getProducts({ categoryId: data.category.id, pageSize: 8 });
          if (!cancelled) {
            setRelatedProducts(res.items.filter((p) => p.id !== data.id).slice(0, 5));
          }
        } catch {
          // ignore
        }
      }

      try {
        const similar = await recommendApi.getSimilar(data.id, 10);
        if (!cancelled) {
          setSimilarProducts(similar.filter((r) => r.productId !== data.id).slice(0, 5).map(toListItemFromRecommended));
        }
      } catch {
        // ignore
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const variant = useMemo(
    () => product?.variants.find((v) => v.id === selectedVariant) || null,
    [product, selectedVariant]
  );

  const dealApplies = !!flashDeal && (!flashDeal.variantId || flashDeal.variantId === selectedVariant);
  const basePrice = variant?.price ?? product?.minPrice ?? 0;
  const currentPrice = dealApplies ? flashDeal!.flashPrice : basePrice;
  const originalPrice = dealApplies ? (flashDeal!.originalPrice && flashDeal!.originalPrice > basePrice ? flashDeal!.originalPrice : basePrice) : variant?.originalPrice;
  const discount = discountPercent(originalPrice, currentPrice);
  const stock = variant?.stock;
  const soldOut = stock !== undefined && stock <= 0;
  const maxQuantity = stock !== undefined ? Math.max(1, stock) : 99;

  const handleWishlist = async () => {
    if (!product) return;
    if (!user) {
      toast.error("Vui lòng đăng nhập để lưu sản phẩm yêu thích");
      return;
    }
    setWishPending(true);
    try {
      const added = await toggleWishlist(product.id, {
        productName: product.name,
        slug: product.slug,
        thumbnailUrl: product.images[0]?.url,
        minPrice: product.minPrice,
      });
      toast.success(added ? "Đã thêm vào yêu thích" : "Đã xóa khỏi yêu thích");
    } catch {
      toast.error("Không thể thực hiện, vui lòng thử lại");
    } finally {
      setWishPending(false);
    }
  };

  const buildCartPayload = () => {
    if (!product) throw new Error("missing product");
    const imageUrl = product.images.find((img) => img.isPrimary)?.url || product.images[0]?.url || variant?.imageUrl;
    return {
      productId: product.id,
      variantId: selectedVariant || undefined,
      productName: variant ? `${product.name} - ${variant.name}` : product.name,
      thumbnailUrl: imageUrl,
      unitPrice: currentPrice,
      quantity,
      sellerId: product.sellerId,
    };
  };

  const handleAddToCart = async () => {
    if (!product || soldOut) return;
    setAdding(true);
    try {
      await addToCart(buildCartPayload());
      toast.success("Đã thêm vào giỏ hàng");
    } catch {
      toast.error("Không thể thêm vào giỏ hàng, vui lòng thử lại");
    } finally {
      setAdding(false);
    }
  };

  const handleBuyNow = async () => {
    if (!product || soldOut) return;
    setBuying(true);
    try {
      await addToCart(buildCartPayload());
      router.push("/checkout");
    } catch {
      toast.error("Không thể thêm vào giỏ hàng, vui lòng thử lại");
      setBuying(false);
    }
  };

  if (loading) return <DetailSkeleton />;

  if (!product) {
    return (
      <div className="container-shop py-4">
        <div className="flex flex-col items-center justify-center rounded bg-white px-4 py-20 text-center shadow-card">
          <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-100 text-ink-muted">
            <Icon name="package" className="h-7 w-7" />
          </span>
          <h1 className="text-lg font-semibold text-ink-primary">Không tìm thấy sản phẩm</h1>
          <p className="mt-1 text-sm text-ink-secondary">Sản phẩm không tồn tại hoặc đã ngừng kinh doanh.</p>
          <Link
            href="/products"
            className="mt-5 inline-flex h-9 items-center rounded-sm bg-primary px-5 text-sm font-medium text-white transition-colors hover:bg-primary-600"
          >
            Tiếp tục mua sắm
          </Link>
        </div>
      </div>
    );
  }

  const gallery = product.images.length > 0 ? product.images : [];
  const activeImageUrl = gallery[selectedImage]?.url || gallery.find((img) => img.isPrimary)?.url;
  const categoryHref = `/categories/${product.category?.slug || ""}`;

  const specRows: { label: string; value: string }[] = [
    ...(product.brand?.name ? [{ label: "Thương hiệu", value: product.brand.name }] : []),
    ...(product.category?.name ? [{ label: "Danh mục", value: product.category.name }] : []),
    ...(product.sku ? [{ label: "SKU", value: product.sku }] : []),
    ...(product.origin ? [{ label: "Xuất xứ", value: product.origin }] : []),
    ...(product.warranty ? [{ label: "Bảo hành", value: product.warranty }] : []),
    ...(product.dimensions ? [{ label: "Kích thước", value: product.dimensions }] : []),
    ...(product.weight ? [{ label: "Trọng lượng", value: `${product.weight} g` }] : []),
    ...(product.specifications ? [{ label: "Thông số", value: product.specifications }] : []),
  ];

  return (
    <div className="container-shop py-4">
      {/* Breadcrumb */}
      <nav className="mb-2.5 flex items-center gap-1.5 text-xs text-ink-secondary" aria-label="Breadcrumb">
        <Link href="/" className="shrink-0 transition-colors hover:text-primary">
          Trang chủ
        </Link>
        <Icon name="chevron-right" className="h-3 w-3 shrink-0 text-ink-muted" />
        {product.category && (
          <>
            <Link href={categoryHref} className="shrink-0 transition-colors hover:text-primary">
              {product.category.name}
            </Link>
            <Icon name="chevron-right" className="h-3 w-3 shrink-0 text-ink-muted" />
          </>
        )}
        <span className="truncate text-ink-primary">{product.name}</span>
      </nav>

      {/* Main product card */}
      <div className="rounded bg-white p-4 shadow-card md:p-5">
        <div className="grid gap-6 md:grid-cols-[400px_minmax(0,1fr)] lg:grid-cols-[440px_minmax(0,1fr)] lg:gap-8">
          {/* Gallery */}
          <div>
            <div className="overflow-hidden rounded-sm border border-surface-100">
              <ProductImage
                src={activeImageUrl}
                alt={product.name}
                categorySlug={product.category?.slug}
                className="aspect-square w-full"
                iconClassName="h-28 w-28"
                eager
              />
            </div>
            {gallery.length > 1 && (
              <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
                {gallery.map((img, i) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedImage(i)}
                    aria-label={`Xem ảnh ${i + 1}`}
                    className={cn(
                      "h-16 w-16 shrink-0 overflow-hidden rounded-sm border-2 transition-colors",
                      i === selectedImage ? "border-primary" : "border-transparent hover:border-surface-300"
                    )}
                  >
                    <ProductImage src={img.url} alt="" className="h-full w-full" iconClassName="h-6 w-6" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {product.category && (
                <Link
                  href={categoryHref}
                  className="rounded-sm bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary transition-colors hover:bg-primary-100"
                >
                  {product.category.name}
                </Link>
              )}
              {product.brand && (
                <Link
                  href={`/search?brandId=${product.brand.id}`}
                  className="rounded-sm bg-surface-100 px-2 py-0.5 text-xs font-medium text-ink-secondary transition-colors hover:text-primary"
                >
                  {product.brand.name}
                </Link>
              )}
              <SegmentBadge segment={product.priceSegment} />
            </div>

            <h1 className="mt-2.5 text-lg font-semibold leading-snug text-ink-primary md:text-xl">
              {product.name}
            </h1>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
              <a href="#reviews" className="inline-flex items-center gap-1.5">
                <span className="font-semibold text-primary">{product.reviewCount > 0 ? product.rating.toFixed(1) : "--"}</span>
                <RatingStars value={product.rating || 0} />
              </a>
              <span className="h-4 w-px bg-surface-300" />
              <a href="#reviews" className="text-ink-secondary transition-colors hover:text-primary">
                {product.reviewCount > 0 ? `${product.reviewCount} đánh giá` : "Chưa có đánh giá"}
              </a>
              <span className="h-4 w-px bg-surface-300" />
              <span className="text-ink-secondary">
                Mã sản phẩm: <span className="font-medium text-ink-primary">{product.sku || product.id.slice(0, 8)}</span>
              </span>
            </div>

            {/* Price */}
            <div className="mt-4 rounded-sm bg-primary-50/70 px-4 py-3.5">
              <div className="flex flex-wrap items-baseline gap-2.5">
                {discount > 0 && originalPrice && (
                  <span className="text-base text-ink-muted line-through">{formatPrice(originalPrice)}</span>
                )}
                <span className={cn("text-[28px] font-bold leading-none", dealApplies ? "text-primary" : "text-primary")}>
                  {formatPrice(currentPrice)}
                </span>
                {discount > 0 && (
                  <span className="rounded-sm bg-primary px-1.5 py-0.5 text-xs font-bold leading-none text-white">
                    -{discount}%
                  </span>
                )}
                {dealApplies && <span className="text-xs font-semibold text-primary">Flash Sale</span>}
              </div>
              {dealApplies && flashDeal && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-1 text-xs font-medium text-primary">
                    <Icon name="zap" filled className="h-3.5 w-3.5" strokeWidth={0} />
                    Kết thúc sau
                  </span>
                  <FlashCountdown endAt={flashDeal.endAt} size="sm" />
                </div>
              )}
            </div>

            {/* Variants */}
            {product.variants.length > 1 && (
              <div className="mt-4">
                <p className="mb-2 text-sm text-ink-secondary">Phân loại</p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v) => {
                    const active = selectedVariant === v.id;
                    const unavailable = v.stock <= 0;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        disabled={unavailable}
                        onClick={() => {
                          setSelectedVariant(v.id);
                          setQuantity(1);
                        }}
                        className={cn(
                          "relative h-9 min-w-[72px] rounded-sm border px-4 text-sm transition-colors",
                          active
                            ? "border-primary bg-primary-50 font-medium text-primary"
                            : "border-surface-300 bg-white text-ink-primary hover:border-primary hover:text-primary",
                          unavailable && "cursor-not-allowed border-dashed text-ink-muted line-through hover:border-surface-300 hover:text-ink-muted"
                        )}
                      >
                        {v.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="text-sm text-ink-secondary">Số lượng</span>
              <div className="flex h-9 items-stretch overflow-hidden rounded-sm border border-surface-300">
                <button
                  type="button"
                  aria-label="Giảm số lượng"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex w-9 items-center justify-center text-ink-secondary transition-colors hover:bg-surface-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Icon name="minus" className="h-4 w-4" />
                </button>
                <span className="flex w-11 items-center justify-center border-x border-surface-300 text-sm font-medium">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Tăng số lượng"
                  disabled={quantity >= maxQuantity}
                  onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                  className="flex w-9 items-center justify-center text-ink-secondary transition-colors hover:bg-surface-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Icon name="plus" className="h-4 w-4" />
                </button>
              </div>
              {stock !== undefined && (
                <span className={cn("text-xs", soldOut ? "font-medium text-red-600" : "text-ink-secondary")}>
                  {soldOut ? "Tạm hết hàng" : `Còn ${stock} sản phẩm`}
                </span>
              )}
            </div>

            {/* Actions */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <Button
                variant="outline"
                size="lg"
                className="h-11 min-w-[180px] px-5"
                loading={adding}
                disabled={soldOut || buying}
                onClick={handleAddToCart}
              >
                {!adding && <Icon name="cart" className="h-[18px] w-[18px]" />}
                Thêm vào giỏ hàng
              </Button>
              <Button
                size="lg"
                className="h-11 min-w-[130px] px-6"
                loading={buying}
                disabled={soldOut || adding}
                onClick={handleBuyNow}
              >
                Mua ngay
              </Button>
              <button
                type="button"
                onClick={handleWishlist}
                disabled={wishPending}
                aria-pressed={wished}
                className={cn(
                  "flex h-11 items-center gap-2 rounded-sm border px-4 text-sm font-medium transition-colors",
                  wished
                    ? "border-primary bg-primary-50 text-primary"
                    : "border-surface-300 bg-white text-ink-primary hover:border-primary hover:text-primary"
                )}
              >
                <Icon name="heart" filled={wished} className="h-[18px] w-[18px]" />
                {wished ? "Đã yêu thích" : "Yêu thích"}
              </button>
            </div>

            {/* Assurances */}
            <div className="mt-5 grid gap-2 border-t border-surface-100 pt-4 text-[13px] text-ink-secondary sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <Icon name="truck" className="h-4 w-4 shrink-0 text-primary" />
                Giao hàng toàn quốc, theo dõi đơn hàng
              </div>
              <div className="flex items-center gap-2">
                <Icon name="wallet" className="h-4 w-4 shrink-0 text-primary" />
                Thanh toán COD hoặc VNPay
              </div>
              <div className="flex items-center gap-2">
                <Icon name="star" className="h-4 w-4 shrink-0 text-primary" />
                Đánh giá thật từ người đã mua
              </div>
              <div className="flex items-center gap-2">
                <Icon name="shield" className="h-4 w-4 shrink-0 text-primary" />
                Xác nhận đơn hàng trước khi giao
              </div>
            </div>

            {/* Seller */}
            <div className="mt-4 flex items-center gap-3 border-t border-surface-100 pt-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary">
                <Icon name="store" className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-ink-secondary">Người bán</p>
                <p className="truncate text-sm font-semibold text-ink-primary">{product.sellerName || "E-Commerce Seller"}</p>
              </div>
              <Link
                href={`/search?q=${encodeURIComponent(product.category?.name || product.name)}`}
                className="ml-auto inline-flex h-8 shrink-0 items-center gap-1 rounded-sm border border-primary px-3 text-xs font-medium text-primary transition-colors hover:bg-primary-50"
              >
                Xem sản phẩm khác
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Description + specifications */}
      <div className="mt-3 rounded bg-white shadow-card">
        <div className="border-b border-surface-100 px-4 py-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink-primary">Mô tả sản phẩm</h2>
        </div>
        <div className="p-4">
          {product.shortDescription && (
            <p className="mb-3 rounded-sm bg-surface-50 px-3 py-2 text-sm font-medium text-ink-primary">
              {product.shortDescription}
            </p>
          )}
          <div className="rich-text">{product.description || "Sản phẩm chưa có mô tả chi tiết."}</div>

          {specRows.length > 0 && (
            <div className="mt-5">
              <h3 className="mb-2 text-sm font-semibold text-ink-primary">Thông tin sản phẩm</h3>
              <dl className="overflow-hidden rounded-sm border border-surface-200 text-sm">
                {specRows.map((row, index) => (
                  <div
                    key={row.label}
                    className={cn(
                      "grid grid-cols-[130px_minmax(0,1fr)] sm:grid-cols-[180px_minmax(0,1fr)]",
                      index % 2 === 0 ? "bg-surface-50" : "bg-white"
                    )}
                  >
                    <dt className="border-r border-surface-200 px-3 py-2 text-ink-secondary">{row.label}</dt>
                    <dd className="px-3 py-2 text-ink-primary">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      <div id="reviews" className="mt-3 scroll-mt-4 rounded bg-white p-4 shadow-card">
        <ReviewSection productId={product.id} />
      </div>

      {/* Same category */}
      {relatedProducts.length > 0 && (
        <section className="mt-3 rounded bg-white p-4 shadow-card">
          <div className="mb-3 flex items-end justify-between gap-3">
            <h2 className="text-base font-bold uppercase tracking-tight text-ink-primary">Sản phẩm cùng danh mục</h2>
            <Link
              href={`/categories/${product.category?.slug || ""}`}
              className="flex items-center gap-0.5 text-xs font-medium text-primary hover:text-primary-700"
            >
              Xem tất cả
              <Icon name="chevron-right" className="h-3.5 w-3.5" />
            </Link>
          </div>
          <ProductGrid products={relatedProducts} />
        </section>
      )}

      {/* Similar */}
      {similarProducts.length > 0 && (
        <section className="mt-3 rounded bg-white p-4 shadow-card">
          <div className="mb-3 flex items-end justify-between gap-3">
            <h2 className="text-base font-bold uppercase tracking-tight text-ink-primary">Sản phẩm tương tự</h2>
            <Link
              href={`/search?q=${encodeURIComponent(product.name.split(" ").slice(0, 3).join(" "))}`}
              className="flex items-center gap-0.5 text-xs font-medium text-primary hover:text-primary-700"
            >
              Xem thêm
              <Icon name="chevron-right" className="h-3.5 w-3.5" />
            </Link>
          </div>
          <ProductGrid products={similarProducts} />
        </section>
      )}
    </div>
  );
}
