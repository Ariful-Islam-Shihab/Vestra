import type {
  Category,
  Conversation,
  ChatMessage,
  Coupon,
  Order,
  Product,
  RecommendationEvent,
  ReportItem,
  Review,
  SellerApplication,
  SellerOrder,
  Shop,
  UserInteraction,
} from '../types/vestra';

// High-fidelity generated studio photography assets (exact paths from Phase 1 generate_image turn)
export const IMG_HERO = '/src/assets/images/hero_vestra_campaign_1797613207866.jpg';
export const IMG_WOMENS = '/src/assets/images/product_womens_linen_blazer_1797613209916.jpg';
export const IMG_MENS = '/src/assets/images/product_mens_oversized_shirt_1797613208336.jpg';
export const IMG_TRADITIONAL = '/src/assets/images/product_traditional_jamdani_1797613209537.jpg';
export const IMG_STREETWEAR = '/src/assets/images/product_streetwear_hoodie_1797613210295.jpg';
export const IMG_ACCESSORIES = '/src/assets/images/product_leather_accessories_1797613210189.jpg';

const daysAgo = (days: number): string =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

export const SEED_CATEGORIES: Category[] = [
  {
    slug: 'womenswear',
    name: 'Womenswear',
    description: 'Tailored linen, relaxed silhouettes, and quiet modern staples.',
    featured: true,
    imageUrl: IMG_WOMENS,
  },
  {
    slug: 'menswear',
    name: 'Menswear',
    description: 'Architectural shirting, pleated trousers, and refined layers.',
    featured: true,
    imageUrl: IMG_MENS,
  },
  {
    slug: 'traditional',
    name: 'Traditional & Heritage',
    description: 'Contemporary handloom Jamdani, muslin, and artisanal weaves.',
    featured: true,
    imageUrl: IMG_TRADITIONAL,
  },
  {
    slug: 'streetwear',
    name: 'Streetwear',
    description: 'Heavyweight fleece, boxy tees, and wide-leg raw denim.',
    featured: true,
    imageUrl: IMG_STREETWEAR,
  },
  {
    slug: 'accessories',
    name: 'Accessories',
    description: 'Full-grain leather totes, belts, and everyday carry goods.',
    featured: true,
    imageUrl: IMG_ACCESSORIES,
  },
  {
    slug: 'footwear',
    name: 'Footwear',
    description: 'Suede penny loafers, minimal trainers, and handmade sandals.',
    featured: true,
    imageUrl: IMG_ACCESSORIES,
  },
  {
    slug: 'kidswear',
    name: 'Kidswear',
    description: 'Breathable organic cotton essentials crafted for comfort.',
    featured: false,
    imageUrl: IMG_STREETWEAR,
  },
];

export const SEED_SHOPS: Shop[] = [
  {
    id: 'shop-soraia',
    ownerId: 'seller-soraia',
    slug: 'soraia-studio',
    name: 'Soraia Studio',
    description:
      'Independent Dhaka atelier crafting unhurried tailored womenswear from breathable Belgian linen and hand-finished cotton.',
    category: 'Womenswear',
    city: 'Dhaka',
    contactEmail: 'atelier@soraiastudio.example',
    contactPhone: '+880 1711-000101',
    policies: '7-day size exchange on unworn garments with original tags attached.',
    bannerUrl: IMG_WOMENS,
    status: 'active',
    rating: 4.9,
    reviewCount: 142,
    featured: true,
    createdAt: daysAgo(120),
    updatedAt: daysAgo(4),
  },
  {
    id: 'shop-monolith',
    ownerId: 'seller-monolith',
    slug: 'monolith-menswear',
    name: 'Monolith Menswear',
    description:
      'Architectural essentials built around relaxed proportions, crisp poplin shirting, and tonal neutral palettes.',
    category: 'Menswear',
    city: 'Dhaka',
    contactEmail: 'care@monolithmens.example',
    contactPhone: '+880 1711-000102',
    policies: 'Free alterations within Dhaka and 10-day easy returns.',
    bannerUrl: IMG_MENS,
    status: 'active',
    rating: 4.8,
    reviewCount: 198,
    featured: true,
    createdAt: daysAgo(140),
    updatedAt: daysAgo(3),
  },
  {
    id: 'shop-dhaka-loom',
    ownerId: 'seller-dhaka-loom',
    slug: 'dhaka-loom',
    name: 'Dhaka Loom',
    description:
      'Direct-from-weaver heritage garments reinterpreting classic Narayanganj Jamdani and silk-cotton textiles for modern wardrobes.',
    category: 'Traditional & Heritage',
    city: 'Narayanganj',
    contactEmail: 'weavers@dhakaloom.example',
    contactPhone: '+880 1711-000103',
    policies: 'Authenticity certificate included with every handloom weave.',
    bannerUrl: IMG_TRADITIONAL,
    status: 'active',
    rating: 4.9,
    reviewCount: 116,
    featured: true,
    createdAt: daysAgo(160),
    updatedAt: daysAgo(2),
  },
  {
    id: 'shop-kora',
    ownerId: 'seller-kora',
    slug: 'kora-street',
    name: 'Kora Street',
    description:
      'Heavyweight 420 GSM fleece, garment-dyed oversized silhouettes, and raw ecru denim designed for everyday campus and city wear.',
    category: 'Streetwear',
    city: 'Chattogram',
    contactEmail: 'studio@korastreet.example',
    contactPhone: '+880 1711-000104',
    policies: '7-day exchange for unused items across Bangladesh.',
    bannerUrl: IMG_STREETWEAR,
    status: 'active',
    rating: 4.7,
    reviewCount: 174,
    featured: true,
    createdAt: daysAgo(95),
    updatedAt: daysAgo(1),
  },
  {
    id: 'shop-mati',
    ownerId: 'seller-mati',
    slug: 'mati-goods',
    name: 'Mati Goods',
    description:
      'Small-batch leatherwork and suede footwear handcrafted with vegetable-tanned hides and brushed bronze hardware.',
    category: 'Accessories',
    city: 'Dhaka',
    contactEmail: 'craft@matigoods.example',
    contactPhone: '+880 1711-000105',
    policies: '1-year hardware and stitching repair guarantee.',
    bannerUrl: IMG_ACCESSORIES,
    status: 'active',
    rating: 4.8,
    reviewCount: 93,
    featured: true,
    createdAt: daysAgo(110),
    updatedAt: daysAgo(6),
  },
  {
    id: 'shop-little-weave',
    ownerId: 'seller-little-weave',
    slug: 'little-weave',
    name: 'Little Weave',
    description:
      'Soft, undyed organic cotton clothing for children designed to move comfortably through every season.',
    category: 'Kidswear',
    city: 'Sylhet',
    contactEmail: 'hello@littleweave.example',
    contactPhone: '+880 1711-000106',
    policies: '14-day hassle-free exchange on all children’s sizes.',
    bannerUrl: IMG_HERO,
    status: 'active',
    rating: 4.8,
    reviewCount: 64,
    featured: false,
    createdAt: daysAgo(85),
    updatedAt: daysAgo(5),
  },
];

interface ProductBlueprint {
  shopIndex: number;
  title: string;
  categorySlug: string;
  subcategory: string;
  gender: Product['gender'];
  styles: Product['styles'];
  colors: string[];
  sizes: string[];
  price: number;
  discountPrice?: number;
  stock: number;
  material: string;
  image: string;
  imageTone?: string;
  featured?: boolean;
  rating: number;
  sales: number;
  views: number;
}

const PRODUCT_BLUEPRINTS: ProductBlueprint[] = [
  // Soraia Studio (Womenswear) — 10 items
  { shopIndex: 0, title: 'Ivory Double-Breasted Linen Blazer', categorySlug: 'womenswear', subcategory: 'Blazers', gender: 'women', styles: ['minimalist', 'formal', 'luxury'], colors: ['White', 'Beige'], sizes: ['XS', 'S', 'M', 'L'], price: 6800, discountPrice: 5900, stock: 18, material: '100% Belgian Flax Linen', image: IMG_WOMENS, featured: true, rating: 4.9, sales: 42, views: 640 },
  { shopIndex: 0, title: 'Relaxed Wide-Leg Tailored Trouser', categorySlug: 'womenswear', subcategory: 'Trousers', gender: 'women', styles: ['minimalist', 'smart-casual', 'formal'], colors: ['Beige', 'Gray'], sizes: ['XS', 'S', 'M', 'L'], price: 3400, stock: 26, material: 'Linen-Cotton Twill', image: IMG_WOMENS, imageTone: 'contrast-[1.03] saturate-[0.9]', featured: true, rating: 4.8, sales: 37, views: 520 },
  { shopIndex: 0, title: 'Draped Poplin Wrap Shirt', categorySlug: 'womenswear', subcategory: 'Shirts', gender: 'women', styles: ['minimalist', 'casual', 'smart-casual'], colors: ['White', 'Blue'], sizes: ['S', 'M', 'L'], price: 2450, stock: 30, material: 'Crisp Organic Poplin', image: IMG_WOMENS, imageTone: 'brightness-[1.02] sepia-[0.06]', rating: 4.7, sales: 29, views: 410 },
  { shopIndex: 0, title: 'Structured Taupe Column Dress', categorySlug: 'womenswear', subcategory: 'Dresses', gender: 'women', styles: ['luxury', 'formal', 'minimalist'], colors: ['Brown', 'Beige'], sizes: ['XS', 'S', 'M', 'L'], price: 5600, discountPrice: 4950, stock: 12, material: 'Tencel-Linen Blend', image: IMG_WOMENS, imageTone: 'brightness-[0.95] sepia-[0.14]', rating: 4.9, sales: 24, views: 380 },
  { shopIndex: 0, title: 'Fine Knit Merino Cardigan', categorySlug: 'womenswear', subcategory: 'Knitwear', gender: 'women', styles: ['minimalist', 'casual'], colors: ['Gray', 'Black'], sizes: ['S', 'M', 'L'], price: 4200, stock: 4, material: 'Extra-Fine Merino Blend', image: IMG_WOMENS, imageTone: 'saturate-[0.65] brightness-[0.93]', rating: 4.8, sales: 31, views: 440 },
  { shopIndex: 0, title: 'Pleated High-Waist Midi Skirt', categorySlug: 'womenswear', subcategory: 'Skirts', gender: 'women', styles: ['smart-casual', 'vintage', 'minimalist'], colors: ['Beige', 'Black'], sizes: ['XS', 'S', 'M', 'L'], price: 3100, stock: 20, material: 'Brushed Cotton Gabardine', image: IMG_WOMENS, imageTone: 'contrast-[1.05] sepia-[0.08]', rating: 4.6, sales: 19, views: 270 },
  { shopIndex: 0, title: 'Sleeveless Boat-Neck Linen Top', categorySlug: 'womenswear', subcategory: 'Tops', gender: 'women', styles: ['minimalist', 'casual'], colors: ['White', 'Pastels'], sizes: ['XS', 'S', 'M', 'L'], price: 1850, stock: 34, material: 'Washed Midweight Linen', image: IMG_WOMENS, imageTone: 'brightness-[1.04]', rating: 4.7, sales: 45, views: 590 },
  { shopIndex: 0, title: 'Belted Trench Overcoat', categorySlug: 'womenswear', subcategory: 'Outerwear', gender: 'women', styles: ['luxury', 'formal', 'smart-casual'], colors: ['Beige', 'Brown'], sizes: ['S', 'M', 'L'], price: 9800, stock: 6, material: 'Water-Repellent Cotton Twill', image: IMG_HERO, imageTone: 'object-left brightness-[0.98]', rating: 4.9, sales: 14, views: 310 },
  { shopIndex: 0, title: 'Tonal Linen Co-Ord Set', categorySlug: 'womenswear', subcategory: 'Sets', gender: 'women', styles: ['minimalist', 'smart-casual'], colors: ['Beige', 'White'], sizes: ['S', 'M', 'L'], price: 5400, discountPrice: 4600, stock: 15, material: '100% Natural Linen', image: IMG_WOMENS, imageTone: 'sepia-[0.05] contrast-[1.02]', rating: 4.8, sales: 28, views: 470 },
  { shopIndex: 0, title: 'Relaxed Evening Silk Camisole', categorySlug: 'womenswear', subcategory: 'Tops', gender: 'women', styles: ['luxury', 'minimalist'], colors: ['Black', 'White'], sizes: ['XS', 'S', 'M'], price: 2950, stock: 22, material: 'Matte Mulberry Silk', image: IMG_WOMENS, imageTone: 'brightness-[0.92] contrast-[1.08]', rating: 4.7, sales: 21, views: 295 },

  // Monolith Menswear — 10 items
  { shopIndex: 1, title: 'Oversized Stone-Gray Organic Shirt', categorySlug: 'menswear', subcategory: 'Shirts', gender: 'men', styles: ['minimalist', 'casual', 'smart-casual'], colors: ['Gray', 'Beige'], sizes: ['S', 'M', 'L', 'XL'], price: 2250, discountPrice: 1950, stock: 28, material: '100% Organic Cotton Oxford', image: IMG_MENS, featured: true, rating: 4.9, sales: 64, views: 890 },
  { shopIndex: 1, title: 'Charcoal Double-Pleated Trouser', categorySlug: 'menswear', subcategory: 'Trousers', gender: 'men', styles: ['minimalist', 'formal', 'smart-casual'], colors: ['Black', 'Gray'], sizes: ['30', '32', '34', '36'], price: 3200, stock: 24, material: 'Tropical Wool-Blend Twill', image: IMG_MENS, imageTone: 'contrast-[1.08] brightness-[0.95]', featured: true, rating: 4.8, sales: 51, views: 710 },
  { shopIndex: 1, title: 'Relaxed Band-Collar Linen Shirt', categorySlug: 'menswear', subcategory: 'Shirts', gender: 'men', styles: ['casual', 'minimalist'], colors: ['White', 'Beige'], sizes: ['S', 'M', 'L', 'XL'], price: 2400, stock: 19, material: 'Slub Flax Linen', image: IMG_MENS, imageTone: 'brightness-[1.03] sepia-[0.07]', rating: 4.7, sales: 38, views: 540 },
  { shopIndex: 1, title: 'Heavyweight Charcoal Crewneck Tee', categorySlug: 'menswear', subcategory: 'T-Shirts', gender: 'men', styles: ['casual', 'minimalist', 'streetwear'], colors: ['Black', 'Gray'], sizes: ['S', 'M', 'L', 'XL'], price: 1150, stock: 45, material: '280 GSM Combed Cotton', image: IMG_MENS, imageTone: 'saturate-[0.7] brightness-[0.9]', rating: 4.8, sales: 72, views: 920 },
  { shopIndex: 1, title: 'Unstructured Slate Suit Jacket', categorySlug: 'menswear', subcategory: 'Blazers', gender: 'men', styles: ['formal', 'smart-casual', 'luxury'], colors: ['Gray', 'Blue'], sizes: ['M', 'L', 'XL'], price: 7800, discountPrice: 6900, stock: 9, material: 'Italian Cotton-Wool', image: IMG_HERO, imageTone: 'brightness-[0.96]', rating: 4.9, sales: 18, views: 360 },
  { shopIndex: 1, title: 'Cropped Relaxed Chino Pant', categorySlug: 'menswear', subcategory: 'Trousers', gender: 'men', styles: ['casual', 'smart-casual'], colors: ['Beige', 'Brown'], sizes: ['30', '32', '34', '36'], price: 2650, stock: 3, material: 'Stretch Brushed Twill', image: IMG_MENS, imageTone: 'sepia-[0.14] brightness-[0.98]', rating: 4.7, sales: 33, views: 480 },
  { shopIndex: 1, title: 'Boxy Striped Camp Shirt', categorySlug: 'menswear', subcategory: 'Shirts', gender: 'men', styles: ['casual', 'vintage'], colors: ['White', 'Blue'], sizes: ['S', 'M', 'L', 'XL'], price: 2100, stock: 22, material: 'Breathable Cotton Poplin', image: IMG_MENS, imageTone: 'brightness-[1.02] contrast-[1.04]', rating: 4.6, sales: 27, views: 350 },
  { shopIndex: 1, title: 'Merino Fine-Gauge Polo Knit', categorySlug: 'menswear', subcategory: 'Knitwear', gender: 'men', styles: ['smart-casual', 'minimalist'], colors: ['Black', 'Brown'], sizes: ['M', 'L', 'XL'], price: 3600, stock: 16, material: 'Soft Knit Viscose-Wool', image: IMG_MENS, imageTone: 'brightness-[0.91] sepia-[0.09]', rating: 4.8, sales: 25, views: 390 },
  { shopIndex: 1, title: 'Architectural Ivory Overshirt', categorySlug: 'menswear', subcategory: 'Outerwear', gender: 'men', styles: ['minimalist', 'streetwear', 'smart-casual'], colors: ['White', 'Beige'], sizes: ['S', 'M', 'L', 'XL'], price: 3850, stock: 14, material: 'Heavy Canvas Twill', image: IMG_MENS, imageTone: 'brightness-[1.05] contrast-[0.97]', rating: 4.9, sales: 29, views: 430 },
  { shopIndex: 1, title: 'University Everyday Oxford Shirt', categorySlug: 'menswear', subcategory: 'Shirts', gender: 'men', styles: ['casual', 'smart-casual', 'minimalist'], colors: ['White', 'Blue', 'Gray'], sizes: ['S', 'M', 'L', 'XL'], price: 1650, discountPrice: 1390, stock: 38, material: 'Washed Oxford Cotton', image: IMG_MENS, imageTone: 'saturate-[0.85]', rating: 4.8, sales: 58, views: 810 },

  // Dhaka Loom (Traditional & Heritage) — 10 items
  { shopIndex: 2, title: 'Ivory & Bronze Handloom Jamdani Tunic', categorySlug: 'traditional', subcategory: 'Jamdani', gender: 'women', styles: ['traditional', 'luxury', 'minimalist'], colors: ['Beige', 'Brown'], sizes: ['XS', 'S', 'M', 'L'], price: 8900, discountPrice: 7800, stock: 10, material: 'Handwoven Silk-Cotton Jamdani', image: IMG_TRADITIONAL, featured: true, rating: 5.0, sales: 31, views: 620 },
  { shopIndex: 2, title: 'Contemporary Muslin Panjabi', categorySlug: 'traditional', subcategory: 'Panjabi', gender: 'men', styles: ['traditional', 'formal', 'minimalist'], colors: ['White', 'Beige'], sizes: ['S', 'M', 'L', 'XL'], price: 4200, stock: 18, material: 'Pure Endi Silk-Cotton', image: IMG_TRADITIONAL, imageTone: 'brightness-[1.02] contrast-[1.02]', featured: true, rating: 4.9, sales: 44, views: 580 },
  { shopIndex: 2, title: 'Minimal Geometric Jamdani Saree', categorySlug: 'traditional', subcategory: 'Saree', gender: 'women', styles: ['traditional', 'luxury'], colors: ['Beige', 'Brown', 'White'], sizes: ['Free Size'], price: 16500, discountPrice: 14800, stock: 5, material: '84-Count Handloom Cotton', image: IMG_TRADITIONAL, imageTone: 'sepia-[0.12] contrast-[1.06]', rating: 5.0, sales: 16, views: 490 },
  { shopIndex: 2, title: 'Khadi Textured Everyday Kurta', categorySlug: 'traditional', subcategory: 'Kurta', gender: 'women', styles: ['traditional', 'casual', 'minimalist'], colors: ['Beige', 'Pastels'], sizes: ['S', 'M', 'L'], price: 2450, stock: 24, material: 'Comilla Handspun Khadi', image: IMG_TRADITIONAL, imageTone: 'saturate-[0.82] brightness-[0.98]', rating: 4.8, sales: 35, views: 420 },
  { shopIndex: 2, title: 'Bronze-Bordered Silk Dupatta', categorySlug: 'traditional', subcategory: 'Dupatta', gender: 'women', styles: ['traditional', 'luxury'], colors: ['Brown', 'Beige'], sizes: ['Free Size'], price: 3200, stock: 15, material: 'Mulberry Silk Organza', image: IMG_TRADITIONAL, imageTone: 'sepia-[0.18]', rating: 4.9, sales: 22, views: 310 },
  { shopIndex: 2, title: 'Tonal Embroidered Heritage Panjabi', categorySlug: 'traditional', subcategory: 'Panjabi', gender: 'men', styles: ['traditional', 'formal'], colors: ['Black', 'Gray'], sizes: ['M', 'L', 'XL'], price: 4850, stock: 12, material: 'Handwoven Cotton-Silk', image: IMG_TRADITIONAL, imageTone: 'saturate-[0.45] brightness-[0.88]', rating: 4.8, sales: 26, views: 375 },
  { shopIndex: 2, title: 'Festive Handloom Salwar Set', categorySlug: 'traditional', subcategory: 'Sets', gender: 'women', styles: ['traditional', 'smart-casual'], colors: ['White', 'Pastels'], sizes: ['S', 'M', 'L', 'XL'], price: 6400, stock: 9, material: 'Fine Dhakai Cotton', image: IMG_TRADITIONAL, imageTone: 'brightness-[1.04] sepia-[0.04]', rating: 4.9, sales: 20, views: 340 },
  { shopIndex: 2, title: 'Classic Katan Waistcoat (Mujib Coat)', categorySlug: 'traditional', subcategory: 'Outerwear', gender: 'men', styles: ['traditional', 'formal'], colors: ['Black', 'Brown'], sizes: ['M', 'L', 'XL'], price: 3900, stock: 4, material: 'Matte Silk Katan', image: IMG_TRADITIONAL, imageTone: 'contrast-[1.08] brightness-[0.9]', rating: 4.7, sales: 15, views: 255 },
  { shopIndex: 2, title: 'Everyday Block-Print Linen Kurti', categorySlug: 'traditional', subcategory: 'Kurta', gender: 'women', styles: ['traditional', 'casual'], colors: ['Beige', 'Blue'], sizes: ['XS', 'S', 'M', 'L'], price: 1950, stock: 28, material: 'Natural Indigo & Linen', image: IMG_TRADITIONAL, imageTone: 'hue-rotate-15 saturate-[0.85]', rating: 4.7, sales: 41, views: 480 },
  { shopIndex: 2, title: 'Artisanal Handwoven Shawl', categorySlug: 'traditional', subcategory: 'Shawls', gender: 'unisex', styles: ['traditional', 'vintage', 'luxury'], colors: ['Brown', 'Beige'], sizes: ['Free Size'], price: 3750, stock: 14, material: 'Brushed Wool-Cotton', image: IMG_TRADITIONAL, imageTone: 'sepia-[0.22] brightness-[0.94]', rating: 4.9, sales: 19, views: 290 },

  // Kora Street (Streetwear) — 10 items
  { shopIndex: 3, title: 'Heavyweight Washed Taupe Hoodie', categorySlug: 'streetwear', subcategory: 'Hoodies', gender: 'unisex', styles: ['streetwear', 'casual', 'minimalist'], colors: ['Brown', 'Beige'], sizes: ['S', 'M', 'L', 'XL'], price: 2850, discountPrice: 2450, stock: 26, material: '420 GSM Loopback Fleece', image: IMG_STREETWEAR, featured: true, rating: 4.9, sales: 69, views: 980 },
  { shopIndex: 3, title: 'Wide-Leg Raw Ecru Denim Jeans', categorySlug: 'streetwear', subcategory: 'Denim', gender: 'unisex', styles: ['streetwear', 'casual', 'minimalist'], colors: ['White', 'Beige'], sizes: ['28', '30', '32', '34', '36'], price: 2600, stock: 22, material: '13.5 oz Unwashed Denim', image: IMG_STREETWEAR, imageTone: 'brightness-[1.03] contrast-[1.05]', featured: true, rating: 4.8, sales: 54, views: 740 },
  { shopIndex: 3, title: 'Boxy Garment-Dyed Oversized Tee', categorySlug: 'streetwear', subcategory: 'T-Shirts', gender: 'unisex', styles: ['streetwear', 'casual'], colors: ['Black', 'Gray', 'Brown'], sizes: ['S', 'M', 'L', 'XL'], price: 1190, stock: 48, material: '260 GSM Heavy Jersey', image: IMG_STREETWEAR, imageTone: 'contrast-[1.06] saturate-[0.8]', rating: 4.7, sales: 84, views: 1020 },
  { shopIndex: 3, title: 'Relaxed Utility Cargo Trouser', categorySlug: 'streetwear', subcategory: 'Trousers', gender: 'unisex', styles: ['streetwear', 'casual'], colors: ['Black', 'Beige'], sizes: ['30', '32', '34', '36'], price: 2750, stock: 18, material: 'Cotton Ripstop Canvas', image: IMG_STREETWEAR, imageTone: 'brightness-[0.9] saturate-[0.75]', rating: 4.7, sales: 41, views: 560 },
  { shopIndex: 3, title: 'Vintage Washed Charcoal Sweatshirt', categorySlug: 'streetwear', subcategory: 'Sweatshirts', gender: 'unisex', styles: ['streetwear', 'vintage', 'casual'], colors: ['Black', 'Gray'], sizes: ['S', 'M', 'L', 'XL'], price: 2350, stock: 20, material: '380 GSM Brushed Fleece', image: IMG_STREETWEAR, imageTone: 'saturate-[0.4] brightness-[0.92]', rating: 4.8, sales: 37, views: 495 },
  { shopIndex: 3, title: 'Campus Oversized Flannel Shirt', categorySlug: 'streetwear', subcategory: 'Shirts', gender: 'unisex', styles: ['streetwear', 'casual', 'vintage'], colors: ['Brown', 'Black', 'Gray'], sizes: ['S', 'M', 'L', 'XL'], price: 1950, stock: 25, material: 'Brushed Yarn-Dyed Cotton', image: IMG_STREETWEAR, imageTone: 'sepia-[0.15]', rating: 4.6, sales: 46, views: 610 },
  { shopIndex: 3, title: 'Dropped-Shoulder Zip Hoodie', categorySlug: 'streetwear', subcategory: 'Hoodies', gender: 'unisex', styles: ['streetwear', 'casual'], colors: ['Gray', 'Black'], sizes: ['M', 'L', 'XL'], price: 3100, stock: 3, material: '400 GSM Heavy Fleece', image: IMG_STREETWEAR, imageTone: 'brightness-[0.94] contrast-[1.08]', rating: 4.8, sales: 33, views: 470 },
  { shopIndex: 3, title: 'Selvedge Relaxed Black Jeans', categorySlug: 'streetwear', subcategory: 'Denim', gender: 'men', styles: ['streetwear', 'casual', 'minimalist'], colors: ['Black'], sizes: ['30', '32', '34', '36'], price: 2900, stock: 21, material: '14 oz Cotton Selvedge', image: IMG_STREETWEAR, imageTone: 'saturate-[0.2] contrast-[1.12]', rating: 4.9, sales: 49, views: 690 },
  { shopIndex: 3, title: 'Minimalist Nylon Coach Jacket', categorySlug: 'streetwear', subcategory: 'Outerwear', gender: 'unisex', styles: ['streetwear', 'minimalist'], colors: ['Black', 'Beige'], sizes: ['S', 'M', 'L', 'XL'], price: 3450, stock: 11, material: 'Matte Recycled Nylon', image: IMG_STREETWEAR, imageTone: 'contrast-[1.04] sepia-[0.06]', rating: 4.7, sales: 22, views: 340 },
  { shopIndex: 3, title: 'Neutral Cotton University Cap', categorySlug: 'accessories', subcategory: 'Headwear', gender: 'unisex', styles: ['streetwear', 'casual'], colors: ['Beige', 'Black', 'Brown'], sizes: ['Free Size'], price: 850, stock: 40, material: 'Washed Cotton Twill', image: IMG_STREETWEAR, imageTone: 'brightness-[0.98]', rating: 4.6, sales: 63, views: 720 },

  // Mati Goods (Accessories & Footwear) — 10 items
  { shopIndex: 4, title: 'Structured Espresso Leather Tote', categorySlug: 'accessories', subcategory: 'Bags', gender: 'unisex', styles: ['minimalist', 'luxury', 'formal'], colors: ['Brown', 'Black'], sizes: ['One Size'], price: 7400, discountPrice: 6500, stock: 14, material: 'Full-Grain Vegetable-Tanned Leather', image: IMG_ACCESSORIES, featured: true, rating: 4.9, sales: 38, views: 630 },
  { shopIndex: 4, title: 'Warm Taupe Suede Penny Loafers', categorySlug: 'footwear', subcategory: 'Loafers', gender: 'unisex', styles: ['minimalist', 'smart-casual', 'luxury'], colors: ['Brown', 'Beige'], sizes: ['38', '39', '40', '41', '42', '43'], price: 5200, stock: 16, material: 'Hand-Lasted Cowhide Suede', image: IMG_ACCESSORIES, imageTone: 'contrast-[1.04]', featured: true, rating: 4.9, sales: 46, views: 710 },
  { shopIndex: 4, title: 'Brushed-Bronze Buckle Dress Belt', categorySlug: 'accessories', subcategory: 'Belts', gender: 'unisex', styles: ['minimalist', 'formal', 'smart-casual'], colors: ['Brown', 'Black'], sizes: ['32', '34', '36', '38'], price: 1650, stock: 32, material: 'Bridle Leather & Solid Brass', image: IMG_ACCESSORIES, imageTone: 'sepia-[0.12]', rating: 4.8, sales: 52, views: 540 },
  { shopIndex: 4, title: 'Minimalist Leather Cardholder', categorySlug: 'accessories', subcategory: 'Wallets', gender: 'unisex', styles: ['minimalist', 'casual'], colors: ['Black', 'Brown'], sizes: ['One Size'], price: 1250, stock: 40, material: 'Full-Grain Pull-Up Leather', image: IMG_ACCESSORIES, imageTone: 'brightness-[0.95] contrast-[1.06]', rating: 4.8, sales: 68, views: 660 },
  { shopIndex: 4, title: 'Everyday Canvas & Leather Crossbody', categorySlug: 'accessories', subcategory: 'Bags', gender: 'unisex', styles: ['casual', 'minimalist'], colors: ['Beige', 'Brown'], sizes: ['One Size'], price: 3900, stock: 19, material: 'Waxed Canvas & Saddle Leather', image: IMG_ACCESSORIES, imageTone: 'brightness-[1.03] saturate-[0.88]', rating: 4.7, sales: 29, views: 410 },
  { shopIndex: 4, title: 'Obsidian Leather Chelsea Boot', categorySlug: 'footwear', subcategory: 'Boots', gender: 'men', styles: ['formal', 'minimalist', 'luxury'], colors: ['Black'], sizes: ['40', '41', '42', '43', '44'], price: 6900, stock: 5, material: 'Calfskin Leather, Rubber Sole', image: IMG_ACCESSORIES, imageTone: 'saturate-[0.3] brightness-[0.86]', rating: 4.9, sales: 24, views: 430 },
  { shopIndex: 4, title: 'Minimalist Ecru Court Sneaker', categorySlug: 'footwear', subcategory: 'Sneakers', gender: 'unisex', styles: ['casual', 'streetwear', 'minimalist'], colors: ['White', 'Beige'], sizes: ['38', '39', '40', '41', '42', '43'], price: 4400, discountPrice: 3850, stock: 20, material: 'Nappa Leather Upper', image: IMG_ACCESSORIES, imageTone: 'brightness-[1.05] saturate-[0.75]', rating: 4.8, sales: 41, views: 590 },
  { shopIndex: 4, title: 'Handcrafted Leather Slide Sandal', categorySlug: 'footwear', subcategory: 'Sandals', gender: 'women', styles: ['casual', 'minimalist'], colors: ['Brown', 'Beige'], sizes: ['36', '37', '38', '39', '40'], price: 2450, stock: 24, material: 'Soft Vegetable-Tanned Leather', image: IMG_ACCESSORIES, imageTone: 'sepia-[0.16] brightness-[0.98]', rating: 4.7, sales: 36, views: 445 },
  { shopIndex: 4, title: 'Weekender Structured Duffle Bag', categorySlug: 'accessories', subcategory: 'Bags', gender: 'unisex', styles: ['luxury', 'smart-casual'], colors: ['Brown', 'Black'], sizes: ['One Size'], price: 11200, stock: 7, material: 'Oil-Tanned Full-Grain Leather', image: IMG_ACCESSORIES, imageTone: 'contrast-[1.08] brightness-[0.93]', rating: 5.0, sales: 13, views: 320 },
  { shopIndex: 4, title: 'Sculptural Leather Laptop Sleeve', categorySlug: 'accessories', subcategory: 'Tech Carry', gender: 'unisex', styles: ['minimalist', 'smart-casual'], colors: ['Black', 'Brown'], sizes: ['14 inch', '16 inch'], price: 2650, stock: 21, material: 'Pebbled Cowhide, Suede Lining', image: IMG_ACCESSORIES, imageTone: 'saturate-[0.65]', rating: 4.8, sales: 27, views: 365 },

  // Little Weave (Kidswear) — 10 items
  { shopIndex: 5, title: 'Organic Cotton Relaxed Kids Shirt', categorySlug: 'kidswear', subcategory: 'Shirts', gender: 'kids', styles: ['casual', 'minimalist'], colors: ['White', 'Beige'], sizes: ['4Y', '6Y', '8Y', '10Y'], price: 1250, stock: 26, material: '100% GOTS Organic Cotton', image: IMG_MENS, imageTone: 'brightness-[1.04] sepia-[0.06]', rating: 4.8, sales: 23, views: 275 },
  { shopIndex: 5, title: 'Soft Fleece Everyday Kids Hoodie', categorySlug: 'kidswear', subcategory: 'Hoodies', gender: 'kids', styles: ['casual', 'streetwear'], colors: ['Beige', 'Gray'], sizes: ['4Y', '6Y', '8Y', '10Y', '12Y'], price: 1650, stock: 22, material: 'Organic Cotton Loopback', image: IMG_STREETWEAR, imageTone: 'brightness-[1.03] saturate-[0.82]', rating: 4.9, sales: 31, views: 360 },
  { shopIndex: 5, title: 'Woven Cotton Linen Kids Kurta', categorySlug: 'kidswear', subcategory: 'Traditional', gender: 'kids', styles: ['traditional', 'casual'], colors: ['White', 'Pastels'], sizes: ['4Y', '6Y', '8Y', '10Y'], price: 1850, stock: 18, material: 'Breathable Handloom Cotton', image: IMG_TRADITIONAL, imageTone: 'brightness-[1.03]', rating: 4.9, sales: 28, views: 340 },
  { shopIndex: 5, title: 'Relaxed Drawstring Linen Shorts', categorySlug: 'kidswear', subcategory: 'Bottoms', gender: 'kids', styles: ['casual', 'minimalist'], colors: ['Beige', 'Brown'], sizes: ['4Y', '6Y', '8Y', '10Y'], price: 980, stock: 30, material: 'Soft Washed Linen', image: IMG_WOMENS, imageTone: 'brightness-[1.02] sepia-[0.08]', rating: 4.7, sales: 34, views: 390 },
  { shopIndex: 5, title: 'Undyed Knit Cardigan for Kids', categorySlug: 'kidswear', subcategory: 'Knitwear', gender: 'kids', styles: ['minimalist', 'vintage'], colors: ['Beige', 'White'], sizes: ['4Y', '6Y', '8Y'], price: 1950, stock: 14, material: 'Pure Combed Cotton Knit', image: IMG_WOMENS, imageTone: 'saturate-[0.75] brightness-[1.02]', rating: 4.8, sales: 19, views: 260 },
  { shopIndex: 5, title: 'Striped Organic Cotton Tee', categorySlug: 'kidswear', subcategory: 'T-Shirts', gender: 'kids', styles: ['casual'], colors: ['White', 'Blue'], sizes: ['4Y', '6Y', '8Y', '10Y', '12Y'], price: 850, stock: 35, material: 'Soft Single Jersey Cotton', image: IMG_STREETWEAR, imageTone: 'saturate-[0.9] brightness-[1.02]', rating: 4.7, sales: 42, views: 440 },
  { shopIndex: 5, title: 'Pleated Chambray Kids Pinafore', categorySlug: 'kidswear', subcategory: 'Dresses', gender: 'kids', styles: ['casual', 'vintage'], colors: ['Blue', 'Beige'], sizes: ['4Y', '6Y', '8Y'], price: 1750, stock: 16, material: 'Lightweight Cotton Chambray', image: IMG_WOMENS, imageTone: 'hue-rotate-15 saturate-[0.8]', rating: 4.8, sales: 21, views: 280 },
  { shopIndex: 5, title: 'Easy-Fit Corduroy Kids Pant', categorySlug: 'kidswear', subcategory: 'Bottoms', gender: 'kids', styles: ['casual', 'vintage'], colors: ['Brown', 'Beige'], sizes: ['4Y', '6Y', '8Y', '10Y'], price: 1550, stock: 19, material: 'Fine-Wale Cotton Corduroy', image: IMG_MENS, imageTone: 'sepia-[0.18]', rating: 4.8, sales: 25, views: 305 },
  { shopIndex: 5, title: 'Kids Festive Jamdani Vest Set', categorySlug: 'kidswear', subcategory: 'Traditional', gender: 'kids', styles: ['traditional', 'formal'], colors: ['Beige', 'Brown'], sizes: ['4Y', '6Y', '8Y', '10Y'], price: 2950, stock: 11, material: 'Handloom Silk-Cotton', image: IMG_TRADITIONAL, imageTone: 'sepia-[0.1]', rating: 4.9, sales: 17, views: 295 },
  { shopIndex: 5, title: 'Organic Cotton Travel Set', categorySlug: 'kidswear', subcategory: 'Sets', gender: 'kids', styles: ['casual', 'minimalist'], colors: ['Gray', 'Beige'], sizes: ['4Y', '6Y', '8Y', '10Y'], price: 2250, stock: 4, material: 'Brushed Organic Jersey', image: IMG_STREETWEAR, imageTone: 'brightness-[0.98] saturate-[0.7]', rating: 4.8, sales: 27, views: 325 },
];

export const SEED_PRODUCTS: Product[] = PRODUCT_BLUEPRINTS.map((bp, idx) => {
  const shop = SEED_SHOPS[bp.shopIndex];
  const createdDays = 90 - (idx % 60);
  return {
    id: `prod-${String(idx + 1).padStart(3, '0')}`,
    sellerId: shop.ownerId,
    shopId: shop.id,
    shopSlug: shop.slug,
    shopName: shop.name,
    title: bp.title,
    description: `${bp.title} crafted by ${shop.name} in ${shop.city}. Constructed from ${bp.material.toLowerCase()} with an emphasis on breathable drape, durable stitching, and timeless everyday versatility.`,
    categorySlug: bp.categorySlug,
    subcategory: bp.subcategory,
    gender: bp.gender,
    styles: bp.styles,
    colors: bp.colors,
    sizes: bp.sizes,
    price: bp.price,
    discountPrice: bp.discountPrice,
    stock: bp.stock,
    images: [bp.image, bp.image === IMG_WOMENS ? IMG_HERO : IMG_ACCESSORIES],
    imageTone: bp.imageTone,
    material: bp.material,
    sku: `VST-${shop.slug.slice(0, 3).toUpperCase()}-${String(idx + 101)}`,
    featured: Boolean(bp.featured),
    rating: bp.rating,
    reviewCount: Math.max(4, Math.floor(bp.sales * 0.4)),
    viewsCount: bp.views,
    salesCount: bp.sales,
    status: 'active',
    isSeeded: true,
    createdAt: daysAgo(createdDays),
    updatedAt: daysAgo(Math.max(1, createdDays - 10)),
  };
});

export const SEED_APPLICATIONS: SellerApplication[] = [
  {
    id: 'app-banyan',
    ownerId: 'applicant-banyan',
    fullName: 'Farhana Karim',
    email: 'farhana@banyanapparel.example',
    phone: '+880 1712-555201',
    shopName: 'Banyan Apparel',
    shopSlug: 'banyan-apparel',
    shopCategory: 'Womenswear',
    shopDescription: 'Breathable hand-loomed cotton dresses and relaxed co-ords made in Rajshahi.',
    businessAddress: 'House 14, Road 11, Banani, Dhaka 1213',
    businessContact: '+880 1712-555201',
    nidReference: 'NID-DOC-9941-VERIFICATION',
    tradeLicenseReference: 'TRAD/DNCC/2025/04821',
    authDocReference: 'OWNERSHIP-AUTH-BANYAN-2025',
    status: 'pending',
    history: [
      {
        status: 'pending',
        note: 'Initial application submitted with verification documents.',
        at: daysAgo(3),
        actor: 'Applicant',
      },
    ],
    createdAt: daysAgo(3),
    updatedAt: daysAgo(3),
  },
  {
    id: 'app-nokshi',
    ownerId: 'applicant-nokshi',
    fullName: 'Tariqul Islam',
    email: 'tariq@nokshimodern.example',
    phone: '+880 1819-334109',
    shopName: 'Nokshi Modern',
    shopSlug: 'nokshi-modern',
    shopCategory: 'Traditional & Heritage',
    shopDescription: 'Minimalist hand-stitched Kantha jackets and contemporary panjabi silhouettes.',
    businessAddress: 'Plot 28, Dhanmondi 27, Dhaka 1209',
    businessContact: '+880 1819-334109',
    nidReference: 'NID-DOC-7712-VERIFICATION',
    tradeLicenseReference: 'TRAD/DSCC/2025/11209',
    authDocReference: 'OWNERSHIP-AUTH-NOKSHI-2025',
    status: 'under_review',
    reviewNotes: 'Confirming textile trade license validity with district registry.',
    history: [
      {
        status: 'pending',
        note: 'Application received.',
        at: daysAgo(6),
        actor: 'Applicant',
      },
      {
        status: 'under_review',
        note: 'Assigned to marketplace trust & safety review.',
        at: daysAgo(2),
        actor: 'Admin',
      },
    ],
    createdAt: daysAgo(6),
    updatedAt: daysAgo(2),
  },
  {
    id: 'app-verve',
    ownerId: 'applicant-verve',
    fullName: 'Sadia Rahman',
    email: 'sadia@vervefootwear.example',
    phone: '+880 1911-889204',
    shopName: 'Verve Footwear',
    shopSlug: 'verve-footwear',
    shopCategory: 'Footwear',
    shopDescription: 'Small-batch minimalist loafers and leather sandals produced in Hazaribagh.',
    businessAddress: 'Level 4, Gulshan 1 Avenue, Dhaka 1212',
    businessContact: '+880 1911-889204',
    nidReference: 'NID-DOC-3309-VERIFICATION',
    tradeLicenseReference: 'Pending Upload',
    authDocReference: 'OWNERSHIP-AUTH-VERVE-2025',
    status: 'requires_info',
    reviewNotes: 'Please provide an updated copy of your active Trade License certificate.',
    history: [
      {
        status: 'pending',
        note: 'Application submitted.',
        at: daysAgo(10),
        actor: 'Applicant',
      },
      {
        status: 'requires_info',
        note: 'Requested active trade license documentation.',
        at: daysAgo(5),
        actor: 'Admin',
      },
    ],
    createdAt: daysAgo(10),
    updatedAt: daysAgo(5),
  },
];

export const SEED_COUPONS: Coupon[] = [
  {
    id: 'cpn-vestra10',
    code: 'VESTRA10',
    sellerId: 'platform',
    discountType: 'percentage',
    value: 10,
    minOrderAmount: 2000,
    maxUses: 500,
    usedCount: 42,
    expiresAt: new Date(Date.now() + 90 * 86400000).toISOString(),
    active: true,
    createdAt: daysAgo(40),
  },
  {
    id: 'cpn-loom500',
    code: 'LOOM500',
    sellerId: 'seller-dhaka-loom',
    shopId: 'shop-dhaka-loom',
    shopName: 'Dhaka Loom',
    discountType: 'fixed',
    value: 500,
    minOrderAmount: 3500,
    maxUses: 120,
    usedCount: 19,
    expiresAt: new Date(Date.now() + 45 * 86400000).toISOString(),
    active: true,
    createdAt: daysAgo(25),
  },
  {
    id: 'cpn-welcome15',
    code: 'WELCOME15',
    sellerId: 'platform',
    discountType: 'percentage',
    value: 15,
    minOrderAmount: 1500,
    maxUses: 200,
    usedCount: 68,
    expiresAt: new Date(Date.now() + 60 * 86400000).toISOString(),
    active: true,
    createdAt: daysAgo(50),
  },
];

const makeSeedOrder = (
  idx: number,
  customerId: string,
  customerName: string,
  prodIndices: number[],
  status: Order['status'],
  days: number,
  discount = 0,
  paymentMethod: Order['paymentMethod'] = 'cod'
): { order: Order; sellerOrders: SellerOrder[] } => {
  const items = prodIndices.map((pIdx) => {
    const p = SEED_PRODUCTS[pIdx];
    const unit = p.discountPrice ?? p.price;
    return {
      productId: p.id,
      title: p.title,
      image: p.images[0],
      shopId: p.shopId,
      shopName: p.shopName,
      sellerId: p.sellerId,
      size: p.sizes[Math.min(1, p.sizes.length - 1)],
      color: p.colors[0],
      quantity: 1,
      unitPrice: unit,
      lineTotal: unit,
    };
  });
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const shippingCost = subtotal >= 5000 ? 0 : 120;
  const totalAmount = Math.max(0, subtotal - discount + shippingCost);
  const createdAt = daysAgo(days);
  const orderId = `ord-seed-${String(idx).padStart(3, '0')}`;
  const trackingId = `VST-${2100 + idx}-DK`;

  const bySeller = new Map<string, typeof items>();
  for (const item of items) {
    if (!bySeller.has(item.sellerId)) bySeller.set(item.sellerId, []);
    bySeller.get(item.sellerId)!.push(item);
  }

  const sellerOrders: SellerOrder[] = Array.from(bySeller.entries()).map(
    ([sellerId, sItems], sIdx) => {
      const sSubtotal = sItems.reduce((s, i) => s + i.lineTotal, 0);
      const sDiscount = Math.round(discount * (sSubtotal / Math.max(1, subtotal)));
      return {
        id: `sord-seed-${String(idx).padStart(3, '0')}-${sIdx}`,
        orderId,
        customerId,
        customerName,
        sellerId,
        shopId: sItems[0].shopId,
        shopName: sItems[0].shopName,
        trackingId,
        status,
        subtotal: sSubtotal,
        discountAmount: sDiscount,
        refundAmount: status === 'refunded' ? Math.max(0, sSubtotal - sDiscount) : 0,
        netTotal: Math.max(0, sSubtotal - sDiscount),
        itemsCount: sItems.reduce((s, i) => s + i.quantity, 0),
        items: sItems,
        isSeeded: true,
        createdAt,
        updatedAt: createdAt,
      };
    }
  );

  return {
    order: {
      id: orderId,
      customerId,
      customerName,
      customerPhone: '+880 1700-112233',
      shippingAddress: 'House 22, Road 7, Dhanmondi',
      city: 'Dhaka',
      postalCode: '1205',
      trackingId,
      status,
      paymentMethod,
      paymentStatus:
        status === 'refunded'
          ? 'refunded'
          : paymentMethod === 'simulated_online'
          ? 'simulated_paid'
          : status === 'delivered'
          ? 'simulated_paid'
          : 'pending',
      subtotal,
      discountAmount: discount,
      shippingCost,
      totalAmount,
      couponCode: discount > 0 ? 'VESTRA10' : undefined,
      items,
      itemsCount: items.reduce((s, i) => s + i.quantity, 0),
      timeline: [
        {
          status: 'order_placed',
          location: 'Dhaka Hub',
          note: 'Order placed on VESTRA marketplace.',
          timestamp: createdAt,
        },
        ...(status !== 'order_placed'
          ? [
              {
                status,
                location: status === 'delivered' ? 'Customer Address' : 'Central Dispatch',
                note: `Simulated courier status updated to ${status.replace(/_/g, ' ')}.`,
                timestamp: daysAgo(Math.max(0, days - 1)),
              },
            ]
          : []),
      ],
      attributedRecommendation: idx % 2 === 0,
      isSeeded: true,
      createdAt,
      updatedAt: createdAt,
    },
    sellerOrders,
  };
};

const SEED_ORDER_TUPLES = [
  makeSeedOrder(1, 'cust-ananya', 'Ananya Chowdhury', [0, 40], 'delivered', 24, 500, 'simulated_online'),
  makeSeedOrder(2, 'cust-rafid', 'Rafid Hasan', [10, 11], 'delivered', 21, 0, 'cod'),
  makeSeedOrder(3, 'cust-maliha', 'Maliha Karim', [20, 24], 'delivered', 18, 800, 'simulated_online'),
  makeSeedOrder(4, 'cust-tanvir', 'Tanvir Ahmed', [30, 31], 'delivered', 16, 0, 'cod'),
  makeSeedOrder(5, 'cust-ananya', 'Ananya Chowdhury', [1, 6], 'delivered', 14, 0, 'simulated_online'),
  makeSeedOrder(6, 'cust-rafid', 'Rafid Hasan', [13, 32], 'shipped', 9, 200, 'simulated_online'),
  makeSeedOrder(7, 'cust-maliha', 'Maliha Karim', [22], 'delivered', 11, 1480, 'simulated_online'),
  makeSeedOrder(8, 'cust-sami', 'Samiul Haque', [41, 42], 'processing', 4, 0, 'cod'),
  makeSeedOrder(9, 'cust-tanvir', 'Tanvir Ahmed', [30, 37], 'delivered', 7, 300, 'simulated_online'),
  makeSeedOrder(10, 'cust-nusaiba', 'Nusaiba Islam', [50, 51, 52], 'confirmed', 2, 0, 'cod'),
  makeSeedOrder(11, 'cust-ananya', 'Ananya Chowdhury', [40, 46], 'order_placed', 1, 400, 'simulated_online'),
  makeSeedOrder(12, 'cust-sami', 'Samiul Haque', [14], 'cancelled', 13, 0, 'cod'),
  makeSeedOrder(13, 'cust-rafid', 'Rafid Hasan', [19, 11], 'delivered', 28, 0, 'simulated_online'),
  makeSeedOrder(14, 'cust-maliha', 'Maliha Karim', [21, 25], 'refunded', 19, 0, 'simulated_online'),
  makeSeedOrder(15, 'cust-nusaiba', 'Nusaiba Islam', [2, 8], 'delivered', 5, 450, 'simulated_online'),
];

export const SEED_ORDERS: Order[] = SEED_ORDER_TUPLES.map((t) => t.order);
export const SEED_SELLER_ORDERS: SellerOrder[] = SEED_ORDER_TUPLES.flatMap((t) => t.sellerOrders);

export const SEED_REVIEWS: Review[] = [
  {
    id: 'rev-001',
    productId: 'prod-001',
    shopId: 'shop-soraia',
    authorId: 'cust-ananya',
    authorName: 'Ananya Chowdhury',
    orderId: 'ord-seed-001',
    rating: 5,
    comment: 'The drape and weave on this Belgian linen blazer feel genuinely tailored. Breathable even in humid Dhaka weather.',
    verifiedPurchase: true,
    createdAt: daysAgo(19),
  },
  {
    id: 'rev-002',
    productId: 'prod-011',
    shopId: 'shop-monolith',
    authorId: 'cust-rafid',
    authorName: 'Rafid Hasan',
    orderId: 'ord-seed-002',
    rating: 5,
    comment: 'Ideal relaxed fit for university and client presentations. The stone-gray tone pairs effortlessly with charcoal trousers.',
    verifiedPurchase: true,
    createdAt: daysAgo(16),
  },
  {
    id: 'rev-003',
    productId: 'prod-021',
    shopId: 'shop-dhaka-loom',
    authorId: 'cust-maliha',
    authorName: 'Maliha Karim',
    orderId: 'ord-seed-003',
    rating: 5,
    comment: 'Subtle bronze Jamdani weaving that feels modern rather than heavy. Arrived neatly wrapped with the weaver authenticity card.',
    verifiedPurchase: true,
    createdAt: daysAgo(12),
  },
  {
    id: 'rev-004',
    productId: 'prod-031',
    shopId: 'shop-kora',
    authorId: 'cust-tanvir',
    authorName: 'Tanvir Ahmed',
    orderId: 'ord-seed-004',
    rating: 5,
    comment: 'Heavy 420 GSM fleece with a structured boxy silhouette that holds its shape after washing.',
    verifiedPurchase: true,
    createdAt: daysAgo(10),
  },
  {
    id: 'rev-005',
    productId: 'prod-041',
    shopId: 'shop-mati',
    authorId: 'cust-ananya',
    authorName: 'Ananya Chowdhury',
    orderId: 'ord-seed-001',
    rating: 5,
    comment: 'Minimal stitching and generous capacity for a 14-inch laptop plus daily essentials. Worth every taka.',
    verifiedPurchase: true,
    createdAt: daysAgo(18),
  },
];

export const SEED_INTERACTIONS: UserInteraction[] = [
  { id: 'int-1', userId: 'cust-ananya', productId: 'prod-001', eventType: 'purchase', categorySlug: 'womenswear', createdAt: daysAgo(24) },
  { id: 'int-2', userId: 'cust-ananya', productId: 'prod-041', eventType: 'purchase', categorySlug: 'accessories', createdAt: daysAgo(24) },
  { id: 'int-3', userId: 'cust-ananya', productId: 'prod-002', eventType: 'wishlist', categorySlug: 'womenswear', createdAt: daysAgo(10) },
  { id: 'int-4', userId: 'cust-rafid', productId: 'prod-011', eventType: 'purchase', categorySlug: 'menswear', createdAt: daysAgo(21) },
  { id: 'int-5', userId: 'cust-rafid', productId: 'prod-012', eventType: 'purchase', categorySlug: 'menswear', createdAt: daysAgo(21) },
  { id: 'int-6', userId: 'cust-rafid', productId: 'prod-031', eventType: 'cart', categorySlug: 'streetwear', createdAt: daysAgo(12) },
  { id: 'int-7', userId: 'cust-maliha', productId: 'prod-021', eventType: 'purchase', categorySlug: 'traditional', createdAt: daysAgo(18) },
  { id: 'int-8', userId: 'cust-tanvir', productId: 'prod-031', eventType: 'purchase', categorySlug: 'streetwear', createdAt: daysAgo(16) },
  { id: 'int-9', userId: 'cust-tanvir', productId: 'prod-032', eventType: 'purchase', categorySlug: 'streetwear', createdAt: daysAgo(16) },
  { id: 'int-10', userId: 'cust-tanvir', productId: 'prod-011', eventType: 'view', categorySlug: 'menswear', createdAt: daysAgo(15) },
];

export const SEED_REC_EVENTS: RecommendationEvent[] = [
  { id: 're-1', userId: 'cust-ananya', productId: 'prod-001', section: 'Recommended For You', eventType: 'impression', isNewUser: false, createdAt: daysAgo(25) },
  { id: 're-2', userId: 'cust-ananya', productId: 'prod-001', section: 'Recommended For You', eventType: 'click', isNewUser: false, createdAt: daysAgo(25) },
  { id: 're-3', userId: 'cust-ananya', productId: 'prod-001', section: 'Recommended For You', eventType: 'add_to_cart', isNewUser: false, createdAt: daysAgo(25) },
  { id: 're-4', userId: 'cust-ananya', productId: 'prod-001', section: 'Recommended For You', eventType: 'purchase', isNewUser: false, createdAt: daysAgo(24) },
  { id: 're-5', userId: 'cust-ananya', productId: 'prod-002', section: 'Recommended For You', eventType: 'impression', isNewUser: false, createdAt: daysAgo(10) },
  { id: 're-6', userId: 'cust-rafid', productId: 'prod-011', section: 'Your Preferred Styles', eventType: 'impression', isNewUser: true, createdAt: daysAgo(22) },
  { id: 're-7', userId: 'cust-rafid', productId: 'prod-011', section: 'Your Preferred Styles', eventType: 'click', isNewUser: true, createdAt: daysAgo(22) },
  { id: 're-8', userId: 'cust-rafid', productId: 'prod-011', section: 'Your Preferred Styles', eventType: 'purchase', isNewUser: true, createdAt: daysAgo(21) },
  { id: 're-9', userId: 'cust-tanvir', productId: 'prod-031', section: 'Trending in Your Favorite Categories', eventType: 'impression', isNewUser: true, createdAt: daysAgo(17) },
  { id: 're-10', userId: 'cust-tanvir', productId: 'prod-031', section: 'Trending in Your Favorite Categories', eventType: 'click', isNewUser: true, createdAt: daysAgo(17) },
  { id: 're-11', userId: 'cust-tanvir', productId: 'prod-031', section: 'Trending in Your Favorite Categories', eventType: 'add_to_cart', isNewUser: true, createdAt: daysAgo(17) },
  { id: 're-12', userId: 'cust-maliha', productId: 'prod-021', section: 'Discover Something New', eventType: 'impression', isNewUser: false, createdAt: daysAgo(19) },
  { id: 're-13', userId: 'cust-maliha', productId: 'prod-023', section: 'Discover Something New', eventType: 'impression', isNewUser: false, createdAt: daysAgo(19) },
  { id: 're-14', userId: 'cust-sami', productId: 'prod-041', section: 'Recommended For You', eventType: 'impression', isNewUser: true, createdAt: daysAgo(5) },
];

export const SEED_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-seed-1',
    customerId: 'cust-ananya',
    customerName: 'Ananya Chowdhury',
    sellerId: 'seller-soraia',
    shopId: 'shop-soraia',
    shopName: 'Soraia Studio',
    productId: 'prod-001',
    productTitle: 'Ivory Double-Breasted Linen Blazer',
    lastMessage: 'Yes, the Medium fits true to size with a slightly relaxed shoulder.',
    unreadByCustomer: true,
    unreadBySeller: false,
    createdAt: daysAgo(3),
    updatedAt: daysAgo(1),
  },
];

export const SEED_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-seed-1',
    conversationId: 'conv-seed-1',
    senderId: 'cust-ananya',
    senderRole: 'customer',
    senderName: 'Ananya Chowdhury',
    body: 'Hello, does the Ivory Double-Breasted Linen Blazer fit true to size for a relaxed tailored look?',
    createdAt: daysAgo(3),
  },
  {
    id: 'msg-seed-2',
    conversationId: 'conv-seed-1',
    senderId: 'seller-soraia',
    senderRole: 'seller',
    senderName: 'Soraia Studio',
    body: 'Yes, the Medium fits true to size with a slightly relaxed shoulder.',
    createdAt: daysAgo(1),
  },
];

export const SEED_REPORTS: ReportItem[] = [
  {
    id: 'rep-001',
    reporterId: 'cust-sami',
    reporterName: 'Samiul Haque',
    targetType: 'order',
    targetId: 'ord-seed-012',
    targetLabel: 'Order VST-2112-DK',
    reason: 'Delayed courier confirmation',
    details: 'Customer requested cancellation after awaiting dispatch confirmation for 48 hours.',
    status: 'resolved',
    resolutionNote: 'Order cancelled cleanly and stock released back to inventory.',
    createdAt: daysAgo(12),
    updatedAt: daysAgo(11),
  },
  {
    id: 'rep-002',
    reporterId: 'cust-nusaiba',
    reporterName: 'Nusaiba Islam',
    targetType: 'product',
    targetId: 'prod-037',
    targetLabel: 'Dropped-Shoulder Zip Hoodie',
    reason: 'Low stock inquiry',
    details: 'Shopper requested restock confirmation for Size M.',
    status: 'open',
    createdAt: daysAgo(2),
    updatedAt: daysAgo(2),
  },
];
