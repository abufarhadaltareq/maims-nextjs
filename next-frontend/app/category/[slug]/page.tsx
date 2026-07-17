"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link"; 

interface CategoryMetaData {
  id: number;
  name: string;
  slug: string;
  children?: CategoryMetaData[];
}

interface CurrencyPriceData {
  currency: string;
  price: string;
  original_price: string | null;
  discount_percentage: number;
}

interface ProductMediaData {
  id: number;
  media_type: string;
  title: string;
  url: string;
  order: number;
}

interface ProductCatalogItem {
  id: number;
  name: string;
  slug: string;
  brand_name?: string;
  get_thumbnail: string;
  get_image: string;
  fabric_type?: string;
  stitching_type?: string;
  prices: CurrencyPriceData[]; 
  media: ProductMediaData[];   
}

export default function CategoryProductListingPage() {
  const { slug } = useParams();
  
  const [categoryInfo, setCategoryInfo] = useState<CategoryMetaData | null>(null);
  const [products, setProducts] = useState<ProductCatalogItem[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<ProductCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [fabricFilter, setFabricFilter] = useState("all");
  const [stitchingFilter, setStitchingFilter] = useState("all");

  const getDisplayPriceInfo = (product: ProductCatalogItem, targetCurrency: string = "USD") => {
    let tier = product.prices?.find((c) => c.currency.toUpperCase() === targetCurrency.toUpperCase());
    if (!tier && product.prices && product.prices.length > 0) tier = product.prices[0];
    if (tier) {
      return {
        currency: tier.currency.toUpperCase(),
        price: parseFloat(tier.price).toFixed(2),
        original_price: tier.original_price ? parseFloat(tier.original_price).toFixed(2) : null,
        discount_percentage: tier.discount_percentage,
      };
    }
    return { currency: targetCurrency.toUpperCase(), price: "0.00", original_price: null, discount_percentage: 0 };
  };

  const getDisplayImage = (product: ProductCatalogItem) => {
    const primaryMedia = product.media?.find((m) => m.media_type === "image");
    if (primaryMedia?.url) return primaryMedia.url.startsWith("http") ? primaryMedia.url : `http://127.0.0.1:8000${primaryMedia.url}`;
    if (product.get_thumbnail) return product.get_thumbnail.startsWith("http") ? product.get_thumbnail : `http://127.0.0.1:8000${product.get_thumbnail}`;
    return "https://placehold.co/400x533?text=No+Image";
  };

  useEffect(() => {
    async function loadListingData() {
      try {
        setLoading(true);
        
        const catRes = await fetch(`http://127.0.0.1:8000/api/v1/categories/`);
        const catData = await catRes.json();
        
        const findCategoryDeep = (list: any[], targetSlug: string): any => {
          for (const item of list) {
            if (item.slug === targetSlug) return item;
            if (item.children && item.children.length > 0) {
              const found = findCategoryDeep(item.children, targetSlug);
              if (found) return found;
            }
          }
          return null;
        };

        const currentCat = findCategoryDeep(catData, slug as string);
        setCategoryInfo(currentCat || { name: slug, slug: slug, id: 0, children: [] });

        // Gather parent slug + all underlying dynamic child branch slugs to aggregate all items
        const targetSlugs: string[] = [slug as string];
        const collectSlugs = (cat: any) => {
          if (cat?.children) {
            cat.children.forEach((child: any) => {
              targetSlugs.push(child.slug);
              collectSlugs(child);
            });
          }
        };
        collectSlugs(currentCat);

        // Fetch products combining listings matching collected categories
        const promises = targetSlugs.map(s => 
          fetch(`http://127.0.0.1:8000/api/v1/products/?category=${s}`).then(r => r.json())
        );
        const resolvedProductsArrays = await Promise.all(promises);
        
        // Flatten and unique check array output
        const combinedProducts: ProductCatalogItem[] = Array.prototype.concat.apply([], resolvedProductsArrays);
        const uniqueProducts = combinedProducts.filter((v, i, a) => a.findIndex(t => t.id === v.id) === i);

        setProducts(uniqueProducts);
        setFilteredProducts(uniqueProducts);
      } catch (err) {
        console.error("Listing population error:", err);
      } finally {
        setLoading(false);
      }
    }
    if (slug) loadListingData();
  }, [slug]);

  useEffect(() => {
    let result = [...products];
    if (fabricFilter !== "all") result = result.filter((p) => p.fabric_type === fabricFilter);
    if (stitchingFilter !== "all") result = result.filter((p) => p.stitching_type === stitchingFilter);
    setFilteredProducts(result);
  }, [fabricFilter, stitchingFilter, products]);

  if (loading) {
    return (
      <div className="flex-1 p-8 animate-pulse space-y-6">
        <div className="h-8 bg-gray-100 rounded w-1/4"></div>
        <div className="grid grid-cols-4 gap-6"><div className="h-64 bg-gray-50 rounded-xl"></div></div>
      </div>
    );
  }

  return (
    <main className="flex-1 min-h-screen bg-white px-6 sm:px-10 py-8 text-slate-900 font-brand min-w-0 w-full overflow-hidden">
      
      {/* HEADER SECTION */}
      <div className="mb-4">
        <h1 className="text-3xl font-black tracking-tight capitalize">{categoryInfo?.name || "Catalog"}</h1>
        <div className="text-xs text-slate-400 font-semibold mt-1">
          {filteredProducts.length} Elegant Items Found
        </div>
      </div>

      {/* FILTERING ENGINE BAR */}
      <section className="flex flex-wrap items-center gap-3 border-y border-slate-100 py-4 mb-8">
        <select 
          value={fabricFilter} 
          onChange={(e) => setFabricFilter(e.target.value)}
          className="border border-slate-200 rounded-xl text-xs font-bold px-3 py-2 bg-white cursor-pointer hover:border-black transition"
        >
          <option value="all">Fabric: All Types</option>
          <option value="lawn">Lawn</option>
          <option value="silk">Silk</option>
          <option value="organza">Organza</option>
          <option value="velvet">Velvet</option>
        </select>

        <select 
          value={stitchingFilter} 
          onChange={(e) => setStitchingFilter(e.target.value)}
          className="border border-slate-200 rounded-xl text-xs font-bold px-3 py-2 bg-white cursor-pointer hover:border-black transition"
        >
          <option value="all">Stitching: All</option>
          <option value="unstitched">Unstitched</option>
          <option value="ready_to_wear">Ready to Wear</option>
        </select>
      </section>

      {/* PRODUCT GRID */}
      <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10 w-full max-w-full">
        {filteredProducts.map((product) => {
          const targetPrice = getDisplayPriceInfo(product, "SEK");
          const targetImage = getDisplayImage(product);
          
          return (
            <Link 
              key={product.id} 
              href={`/products/${product.slug}`} 
              className="group relative flex flex-col cursor-pointer min-w-0 w-full"
            >
              <div className="aspect-[3/4] w-full max-w-full rounded-2xl bg-slate-50 overflow-hidden mb-3 relative border border-slate-100">
                <img 
                  src={targetImage} 
                  alt={product.name} 
                  className="w-full h-full object-cover object-top transition duration-500 group-hover:scale-[1.03]"
                />
                {targetPrice.original_price && targetPrice.discount_percentage > 0 && (
                  <span className="absolute top-3 left-3 bg-red-500 text-white font-black text-[10px] px-2 py-0.5 rounded-md tracking-wider shadow-sm">
                    -{targetPrice.discount_percentage}% OFF
                  </span>
                )}
              </div>

              <div className="px-1 flex-1 flex flex-col justify-between min-w-0">
                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1 truncate">
                    {product.brand_name || "Maims Original"}
                  </span>
                  <h3 className="text-xs font-bold text-slate-800 group-hover:text-black tracking-wide leading-tight line-clamp-1 mb-2">
                    {product.name}
                  </h3>
                </div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-sm font-black text-red-600">
                    {targetPrice.price} {targetPrice.currency}
                  </span>
                  {targetPrice.original_price && (
                    <span className="text-xs font-medium text-slate-400 line-through">
                      {targetPrice.original_price} {targetPrice.currency}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </section>
    </main>
  );
}