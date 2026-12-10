"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { catalogApi, wishlistApi, searchApi, recommendApi, flashDealApi } from "@/lib/api";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { ProductGrid } from "@/components/product/ProductGrid";
import { FlashCountdown } from "@/components/flash/FlashCountdown";
import { formatPrice } from "@/lib/utils";
import { ReviewSection } from "@/components/product/ReviewSection";
import toast from "react-hot-toast";
import type { Product, ProductListItem, SearchHit, RecommendedProduct, FlashDeal } from "@/types";

function toProductListItem(hit: SearchHit): ProductListItem {
  return {
    id: hit.productId,
    name: hit.name,
    slug: hit.slug || "",
    thumbnailUrl: hit.thumbnailUrl,
    minPrice: hit.minPrice,
    maxPrice: hit.maxPrice,
    rating: hit.rating,
    reviewCount: hit.reviewCount,
  };
}

function toRecommendedListItem(r: RecommendedProduct): ProductListItem {
  return {
    id: r.productId,
    name: r.name,
    slug: r.slug || "",
    thumbnailUrl: r.thumbnailUrl,
    minPrice: r.price,
    maxPrice: r.price,
    rating: r.rating,
    reviewCount: r.reviewCount,
  };
}

const ADS = [
  {
    bg: "from-blue-600 to-blue-800",
    text: "🚀 Miễn phí vận chuyển cho đơn hàng trên 500.000đ",
    sub: "Áp dụng cho tất cả sản phẩm. Mua ngay hôm nay!",
  },
  {
    bg: "from-purple-600 to-pink-600",
    text: "🎉 Giảm 20% cho sản phẩm đầu tiên",
    sub: "Dành cho khách hàng mới. Nhập mã FIRST20 khi thanh toán.",
  },
];

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<Set<string>>(new Set());
  const [relatedProducts, setRelatedProducts] = useState<ProductListItem[]>([]);
  const [similarProducts, setSimilarProducts] = useState<ProductListItem[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<ProductListItem[]>([]);
  const [flashDeal, setFlashDeal] = useState<FlashDeal | null>(null);
  const [adIndex] = useState(() => Math.floor(Math.random() * ADS.length));
  const { addToCart } = useCart();
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    wishlistApi.getMyWishlist().then((items) => {
      setWishlistIds(new Set(items.map((i) => i.productId)));
    }).catch(() => {});
  }, [user]);

  const toggleWishlist = async (productId: string) => {
    try {
      if (wishlistIds.has(productId)) {
        await wishlistApi.remove(productId);
        setWishlistIds((prev) => { const n = new Set(prev); n.delete(productId); return n; });
        toast.success("Đã xóa khỏi yêu thích");
      } else {
        await wishlistApi.add(productId, { productName: product!.name, slug: product!.slug, thumbnailUrl: product!.images[0]?.url, minPrice: product!.minPrice });
        setWishlistIds((prev) => new Set(prev).add(productId));
        toast.success("Đã thêm vào yêu thích");
      }
    } catch {
      toast.error("Không thể thực hiện");
    }
  };

  useEffect(() => {
    async function load() {
      try {
        const data = await catalogApi.getProductById(id);
        setProduct(data);
        if (data.variants.length > 0) setSelectedVariant(data.variants[0].id);
        loadRecommendations(data.category?.id);
        recommendApi.track({ productId: id, actionType: "View" });
        flashDealApi.getActive({ productId: id }).then((deals) => {
          if (deals.length > 0) setFlashDeal(deals[0]);
        }).catch(() => {});
      } catch {
        toast.error("Không thể tải thông tin sản phẩm");
      }
      setLoading(false);
    }
    load();
  }, [id]);

  async function loadRecommendations(categoryId?: string) {
    try {
      if (categoryId) {
        const sameCatRes = await searchApi.search({ categoryId, pageSize: 6, sort: "-soldCount" });
        setRelatedProducts(sameCatRes.data.filter((h) => h.productId !== id).slice(0, 6).map(toProductListItem));
      }
    } catch {}
    try {
      const similar = await recommendApi.getSimilar(id, 10);
      setSimilarProducts(similar.filter((r) => r.productId !== id).slice(0, 6).map(toRecommendedListItem));
    } catch {}
    try {
      const featured = await catalogApi.getFeaturedProducts();
      setFeaturedProducts(featured.filter((p) => p.id !== id).slice(0, 6));
    } catch {}
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid md:grid-cols-2 gap-8">
          <Skeleton className="aspect-square rounded-2xl" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-10 w-1/3" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <div className="text-5xl mb-4">🔍</div>
        <h2 className="text-xl font-bold text-text-primary mb-2">Không tìm thấy sản phẩm</h2>
        <p className="text-text-secondary">Sản phẩm không tồn tại hoặc đã bị xóa.</p>
      </div>
    );
  }

  const variant = product.variants.find((v) => v.id === selectedVariant);
  const basePrice = variant?.price ?? product.minPrice;
  const dealApplies = !!flashDeal && (!flashDeal.variantId || flashDeal.variantId === selectedVariant);
  const currentPrice = dealApplies ? flashDeal!.flashPrice : basePrice;
  const originalPrice = dealApplies ? basePrice : variant?.originalPrice;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="grid md:grid-cols-2 gap-8">
        {/* Images */}
        <div>
          <div className="aspect-square rounded-2xl overflow-hidden bg-surface-100 mb-3">
            <img
              src={product.images[selectedImage]?.url || product.images[0]?.url || "/placeholder.svg"}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-2">
              {product.images.map((img, i) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImage(i)}
                  className={`w-16 h-16 rounded-lg overflow-hidden border-2 shrink-0 transition-colors ${
                    i === selectedImage ? "border-primary" : "border-transparent hover:border-gray-200"
                  }`}
                >
                  <img src={img.url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <div className="flex items-start gap-2 mb-2">
            <span className="text-xs px-2 py-0.5 rounded-full bg-primary-50 text-primary font-medium">
              {product.category.name}
            </span>
            {product.brand && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-surface-100 text-text-secondary">
                {product.brand.name}
              </span>
            )}
          </div>

          <h1 className="text-2xl font-bold text-text-primary mb-2">{product.name}</h1>

          <div className="flex items-center gap-3 mb-4">
            <div className="flex items-center gap-1">
              <span className="text-yellow-500">★</span>
              <span className="text-sm font-medium">{product.rating.toFixed(1)}</span>
            </div>
            <span className="text-sm text-text-secondary">({product.reviewCount} đánh giá)</span>
          </div>

          {/* Price */}
          <div className="mb-6">
            {dealApplies && (
              <div className="inline-flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 rounded-lg px-3 py-1.5 mb-2">
                <span className="text-xs font-bold uppercase">⚡ Flash Sale</span>
                <span className="text-xs text-red-400">· Giảm {flashDeal!.discountPercent}%</span>
              </div>
            )}
            <div className="flex items-baseline gap-3">
              <span className={`text-3xl font-bold ${dealApplies ? "text-red-500" : "text-primary"}`}>
                {formatPrice(currentPrice)}
              </span>
              {originalPrice && originalPrice > currentPrice && (
                <span className="text-lg text-text-secondary line-through">
                  {formatPrice(originalPrice)}
                </span>
              )}
              {dealApplies && (
                <FlashCountdown endAt={flashDeal!.endAt} size="sm" />
              )}
            </div>
          </div>

          {/* Variants */}
          {product.variants.length > 1 && (
            <div className="mb-6">
              <h3 className="text-sm font-medium text-text-primary mb-2">Phân loại</h3>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => { setSelectedVariant(v.id); setQuantity(1); }}
                    className={`px-4 py-2 rounded-lg text-sm border-2 transition-all ${
                      selectedVariant === v.id
                        ? "border-primary bg-primary-50 text-primary font-medium"
                        : "border-gray-200 text-text-secondary hover:border-gray-300"
                    }`}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity */}
          <div className="mb-6">
            <h3 className="text-sm font-medium text-text-primary mb-2">Số lượng</h3>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-surface-100 transition-colors"
              >
                −
              </button>
              <span className="w-10 text-center font-medium">{quantity}</span>
              <button
                onClick={() => setQuantity(quantity + 1)}
                className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-surface-100 transition-colors"
              >
                +
              </button>
              {variant && <span className="text-xs text-text-secondary">{variant.stock} sản phẩm có sẵn</span>}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <Button
              size="lg"
              className="flex-1"
              loading={adding}
              onClick={async () => {
                setAdding(true);
                try {
                  const thumb = product.images[0]?.url || variant?.imageUrl;
                  await addToCart({
                    productId: product.id,
                    variantId: selectedVariant || undefined,
                    productName: variant ? `${product.name} - ${variant.name}` : product.name,
                    thumbnailUrl: thumb,
                    unitPrice: currentPrice,
                    quantity,
                    sellerId: product.sellerId,
                  });
                  toast.success("Đã thêm vào giỏ hàng");
                } catch {
                  toast.error("Không thể thêm vào giỏ hàng");
                } finally {
                  setAdding(false);
                }
              }}
            >
              Thêm vào giỏ hàng
            </Button>
            <Button size="lg" variant="secondary" className="flex-1">Mua ngay</Button>
            {user && (
              <button
                onClick={() => toggleWishlist(product.id)}
                className={`w-12 h-12 flex items-center justify-center rounded-lg border-2 transition-colors shrink-0 ${
                  wishlistIds.has(product.id)
                    ? "border-red-200 bg-red-50 text-red-500"
                    : "border-gray-200 text-text-secondary hover:border-red-200 hover:text-red-400"
                }`}
              >
                <svg className="w-5 h-5" fill={wishlistIds.has(product.id) ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </button>
            )}
          </div>

          {/* Description */}
          <Card className="mt-6">
            <h3 className="font-medium text-text-primary mb-2">Mô tả sản phẩm</h3>
            <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          </Card>
        </div>
      </div>

      {/* Ad Banner */}
      <div className={`mt-10 rounded-2xl bg-gradient-to-r ${ADS[adIndex].bg} p-6 text-white`}>
        <p className="text-lg font-bold">{ADS[adIndex].text}</p>
        <p className="text-sm text-white/80 mt-1">{ADS[adIndex].sub}</p>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-text-primary">Sản phẩm cùng danh mục</h2>
            <Link href={`/search?categoryId=${product.category?.id}`} className="text-sm text-primary hover:underline">
              Xem thêm →
            </Link>
          </div>
          <ProductGrid products={relatedProducts} />
        </section>
      )}

      {/* Sản phẩm tương tự */}
      {(similarProducts.length > 0 || featuredProducts.length > 0) && (
        <section className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-text-primary">Sản phẩm tương tự</h2>
            {product.category && (
              <Link href={`/search?categoryId=${product.category.id}`} className="text-sm text-primary hover:underline">
                Xem thêm →
              </Link>
            )}
          </div>
          <ProductGrid products={similarProducts.length > 0 ? similarProducts : featuredProducts} />
        </section>
      )}

      <ReviewSection productId={product.id} />
    </div>
  );
}
