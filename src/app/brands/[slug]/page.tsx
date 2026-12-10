"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { catalogApi } from "@/lib/api";
import { ProductGrid } from "@/components/product/ProductGrid";
import { Skeleton } from "@/components/ui/Skeleton";
import type { Brand, ProductListItem } from "@/types";

export default function BrandPage() {
  const { slug } = useParams<{ slug: string }>();
  const [brand, setBrand] = useState<Brand | null>(null);
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const br = await catalogApi.getBrandBySlug(slug);
        setBrand(br);
        const prods = await catalogApi.getProducts({ brandId: br.id, pageSize: 40 });
        setProducts(prods.items);
      } catch {
        // handle error
      }
      setLoading(false);
    }
    load();
  }, [slug]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {loading ? (
        <>
          <Skeleton className="h-8 w-48 mb-6" />
          <ProductGrid loading={true} />
        </>
      ) : (
        <>
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-text-primary">{brand?.name}</h1>
            {brand?.description && (
              <p className="text-sm text-text-secondary mt-1">{brand.description}</p>
            )}
          </div>
          <ProductGrid products={products} />
        </>
      )}
    </div>
  );
}
