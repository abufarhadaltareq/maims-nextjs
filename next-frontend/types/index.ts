export interface CurrencyPrice {
  currency: string;
  price: string;
  original_price: string | null;
  discount_percentage: number;
}

export interface ProductMedia {
  id: number;
  media_type: "image" | "video" | string;
  title: string;
  url: string;
  order: number;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  brand_name?: string;
  description?: string;
  fabric_type?: string;
  stitching_type?: string;
  color_type?: string;
  product_id_sku?: string;
  lining_attached?: string;
  disclaimer?: string;
  get_thumbnail?: string;
  get_image?: string;
  shipping_badge_text?: string;
  shipping_est_days?: number;
  prices: CurrencyPrice[];
  media: ProductMedia[];
}

export interface CategoryNode {
  id: number;
  name: string;
  slug: string;
  children?: CategoryNode[];
}
