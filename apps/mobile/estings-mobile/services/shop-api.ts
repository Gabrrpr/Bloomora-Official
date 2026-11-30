import {
  type Category,
  getCartSummary,
  type Product,
  type ProductColor,
  sampleCategories,
  sampleCreateOptions,
  sampleNotifications,
  sampleOrders,
  samplePromoSlides,
  sampleProducts,
  samplePromos,
} from '@/constants/shop';
import { ApiError, apiFetch } from '@/services/api-client';
import { getCartItems } from '@/services/cart-storage';

export type BackendProduct = {
  branch?: string | null;
  branch_name?: string | null;
  branches?: string[] | null;
  category?: string | null;
  created_at?: string | null;
  description?: string | null;
  care_guide?: string | string[] | null;
  id: string;
  image_url?: string | null;
  is_available?: boolean | null;
  is_customization_material?: boolean | null;
  is_visible?: boolean | null;
  flash_sale_discount_percent?: number | null;
  is_flash_sale?: boolean | null;
  is_promoted?: boolean | null;
  name: string;
  original?: number | null;
  original_price?: number | null;
  price: number;
  average_rating?: number | null;
  review_count?: number | null;
  product_group?: string | null;
  product_type?: string | null;
  status?: string | null;
  stock?: number | null;
};

type BackendProductColor = {
  hex?: string | null;
  id: string;
  name?: string | null;
};

type BackendProductReview = {
  comment?: string | null;
  created_at?: string | null;
  id: string;
  image_url?: string | null;
  profile_picture_url?: string | null;
  star_rating?: number | null;
  user_id?: string | null;
  user_name?: string | null;
};

type BackendProductRating = {
  average_rating?: number | null;
  review_count?: number | null;
};

export type ProductReview = {
  comment?: string;
  createdAt?: string;
  id: string;
  imageUrl?: string;
  profilePictureUrl?: string;
  rating: number;
  userName?: string;
};

export type ProductRatingSummary = {
  averageRating: number;
  reviewCount: number;
};

export type ShopHeroSlide = {
  accent?: string;
  cta?: string;
  ctaSecondary?: string;
  ctaSecondaryNav?: string;
  description: string;
  headline: string;
  id: number | string;
  image?: string | null;
  tag: string;
};

export type CategoryHierarchyGroup = {
  title: string;
  items: string[];
};

type CatalogRequestOptions = {
  branch?: 'all' | 'manila' | 'pampanga';
  forceRefresh?: boolean;
};

const productCacheDurationMs = 30_000;
const productCaches = new Map<string, { products: Product[]; storedAt: number }>();
const productRequests = new Map<string, Promise<Product[]>>();
let customizationMaterialCache: { ids: Set<string>; storedAt: number } | null = null;
let customizationMaterialRequest: Promise<Set<string>> | null = null;

function toCategoryId(category?: string | null) {
  return `cat-${(category || 'flowers').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

function toTitleCase(value: string) {
  return value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function normalizeImageUrl(imageUrl?: string | null) {
  const trimmedUrl = imageUrl?.trim();

  if (!trimmedUrl) {
    return undefined;
  }

  if (/^https?:\/\//i.test(trimmedUrl)) {
    return trimmedUrl;
  }

  return undefined;
}

function normalizeCareGuide(value?: string | string[] | null) {
  const entries = Array.isArray(value) ? value : value?.split(/\r?\n/);
  return entries?.map((entry) => entry.trim()).filter(Boolean) ?? [];
}

function normalizeBranch(branch?: string | null) {
  const normalizedBranch = branch?.trim().toLowerCase();

  if (!normalizedBranch) {
    return undefined;
  }

  if (normalizedBranch.includes('manila')) {
    return 'manila';
  }

  if (normalizedBranch.includes('pampanga')) {
    return 'pampanga';
  }

  if (normalizedBranch === 'all') {
    return 'all';
  }

  return normalizedBranch;
}

function normalizeHexColor(hex?: string | null) {
  const trimmedHex = hex?.trim();

  if (!trimmedHex) {
    return '#E5E7EB';
  }

  return trimmedHex.startsWith('#') ? trimmedHex : `#${trimmedHex}`;
}

function mapBackendProductColor(color: BackendProductColor): ProductColor {
  return {
    hex: normalizeHexColor(color.hex),
    id: color.id,
    name: color.name?.trim() || 'Color',
  };
}

function mapBackendProductReview(review: BackendProductReview): ProductReview {
  return {
    comment: review.comment?.trim() || undefined,
    createdAt: review.created_at || undefined,
    id: review.id,
    imageUrl: normalizeImageUrl(review.image_url),
    profilePictureUrl: normalizeImageUrl(review.profile_picture_url),
    rating: Number(review.star_rating ?? 0),
    userName: review.user_name?.trim() || undefined,
  };
}

export function mapBackendProduct(product: BackendProduct): Product {
  const category = product.category || 'Flowers';
  const productGroup = product.product_group || undefined;
  const normalizedBranches = (product.branches ?? [])
    .map((value) => normalizeBranch(value))
    .filter((value): value is string => Boolean(value));
  const branch = normalizeBranch(product.branch_name ?? product.branch) ?? normalizedBranches[0];
  const originalPrice = Number(product.original_price ?? product.original ?? 0);
  const price = Number(product.price || 0);

  return {
    averageRating: Number(product.average_rating ?? 0),
    branch,
    branches: normalizedBranches,
    categoryId: toCategoryId(category),
    categoryName: toTitleCase(category),
    catalogCategory: category,
    createdAt: product.created_at || undefined,
    description: product.description || undefined,
    careGuide: normalizeCareGuide(product.care_guide),
    id: product.id,
    imageUrl: normalizeImageUrl(product.image_url),
    isActive: product.is_available !== false,
    isVisible: product.is_visible === true,
    flashSaleDiscountPercent: Number(product.flash_sale_discount_percent ?? 0),
    isFlashSale: product.is_flash_sale === true,
    isPromoted: product.is_promoted === true,
    name: product.name,
    originalPriceCents: originalPrice > price ? Math.round(originalPrice * 100) : undefined,
    priceCents: Math.round(price * 100),
    productGroup: productGroup ? toTitleCase(productGroup) : undefined,
    productType: product.product_type ? toTitleCase(product.product_type) : undefined,
    stock: Number(product.stock ?? 0),
    reviewCount: Number(product.review_count ?? 0),
    tag: toTitleCase(category),
  };
}

function isCustomerCatalogProduct(product: BackendProduct) {
  const category = product.category?.trim().toLowerCase();
  const status = product.status?.trim().toLowerCase();

  return (
    product.is_customization_material !== true &&
    product.is_visible === true &&
    category !== 'advertisement' &&
    status !== 'inactive'
  );
}

async function getCustomizationMaterialIds(forceRefresh = false) {
  const now = Date.now();

  if (
    !forceRefresh &&
    customizationMaterialCache &&
    now - customizationMaterialCache.storedAt < productCacheDurationMs
  ) {
    return customizationMaterialCache.ids;
  }

  if (!forceRefresh && customizationMaterialRequest) {
    return customizationMaterialRequest;
  }

  const request = apiFetch<Array<Pick<BackendProduct, 'id' | 'is_customization_material'>>>(
    '/products/customization/all',
  )
    .then((products) => {
      const ids = new Set(
        products
          .filter((product) => product.is_customization_material === true)
          .map((product) => product.id),
      );
      customizationMaterialCache = { ids, storedAt: Date.now() };
      return ids;
    })
    .finally(() => {
      customizationMaterialRequest = null;
    });

  customizationMaterialRequest = request;
  return request;
}

function getCategoriesFromProducts(products: Product[]): Category[] {
  const counts = new Map<string, { count: number; name: string; productGroup?: string; totalStock: number }>();

  for (const product of products) {
    const current = counts.get(product.categoryId);
    counts.set(product.categoryId, {
      count: (current?.count ?? 0) + 1,
      name: current?.name ?? product.categoryName ?? product.tag,
      productGroup: current?.productGroup ?? product.productGroup,
      totalStock: (current?.totalStock ?? 0) + (product.stock ?? 0),
    });
  }

  return Array.from(counts, ([id, value]) => ({
    id,
    itemCount: value.count,
    name: value.name,
    productGroup: value.productGroup,
    totalStock: value.totalStock,
  })).sort((a, b) => a.name.localeCompare(b.name));
}

function normalizeCategoryHierarchyGroup(value: unknown): CategoryHierarchyGroup | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const group = value as Partial<{ items: unknown; title: unknown }>;
  const title = typeof group.title === 'string' ? group.title.trim() : '';
  const items = Array.isArray(group.items)
    ? group.items
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .filter(Boolean)
    : [];

  if (!title || items.length === 0) {
    return null;
  }

  return { title, items };
}

function getCategoryHierarchyFromProducts(products: Product[]): CategoryHierarchyGroup[] {
  const groupedCategories = new Map<string, Set<string>>();

  for (const product of products) {
    const category = product.categoryName?.trim() || product.tag?.trim();

    if (!category || /^add[\s-]?on$/i.test(category)) {
      continue;
    }

    const group = product.productGroup?.trim() || (isLikelyNonFloralCategory(category) ? 'Non-Floral' : 'Floral');
    const categories = groupedCategories.get(group) ?? new Set<string>();
    categories.add(category);
    groupedCategories.set(group, categories);
  }

  return Array.from(groupedCategories, ([title, items]) => ({
    title: toTitleCase(title),
    items: Array.from(items).sort((a, b) => a.localeCompare(b)),
  })).sort(compareCategoryGroups);
}

function compareCategoryGroups(first: CategoryHierarchyGroup, second: CategoryHierarchyGroup) {
  return getCategoryGroupPriority(first.title) - getCategoryGroupPriority(second.title) || first.title.localeCompare(second.title);
}

function getCategoryGroupPriority(title: string) {
  const normalizedTitle = title.toLowerCase();

  if (normalizedTitle.includes('floral') && !normalizedTitle.includes('non')) {
    return 0;
  }

  if (normalizedTitle.includes('non')) {
    return 1;
  }

  return 2;
}

function isLikelyNonFloralCategory(category: string) {
  return /\b(non[\s-]?floral|accessory|basket|candle|card|gift|pot|ribbon|tool|vase|wrapper|wrapping)\b/i.test(category);
}

function buildCatalogPath(options: CatalogRequestOptions = {}) {
  const params = new URLSearchParams({ include_sold_out: 'true' });

  if (options.branch && options.branch !== 'all') {
    params.set('branch', options.branch);
  }

  const query = params.toString();

  return query ? `/products/?${query}` : '/products/';
}

async function fetchBackendProducts(options: CatalogRequestOptions = {}) {
  const products = await apiFetch<BackendProduct[]>(buildCatalogPath(options));
  return products.filter(isCustomerCatalogProduct)
    .map(mapBackendProduct)
    .sort((first, second) => {
      const imagePriority = Number(Boolean(second.imageUrl)) - Number(Boolean(first.imageUrl));

      if (imagePriority !== 0) {
        return imagePriority;
      }

      return first.name.localeCompare(second.name);
    });
}

async function getBackendProducts(options: CatalogRequestOptions = {}) {
  const key = options.branch ?? 'all';
  const cached = productCaches.get(key);
  if (!options.forceRefresh && cached && Date.now() - cached.storedAt < productCacheDurationMs) return cached.products;
  const pending = productRequests.get(key);
  if (pending) return pending;
  const request = fetchBackendProducts(options).then(products => {
    productCaches.set(key, { products, storedAt: Date.now() });
    return products;
  }).finally(() => productRequests.delete(key));
  productRequests.set(key, request);
  return request;
}

function toCatalogError(error: unknown) {
  if (error instanceof ApiError && error.status === 0) {
    return error;
  }

  return new Error('Unable to reach catalog (E-CATALOG-001). Check your connection and try again.');
}

export const shopSnapshot = {
  cartItems: [],
  cartSummary: getCartSummary([]),
  categories: sampleCategories,
  createOptions: sampleCreateOptions,
  featuredProducts: sampleProducts,
  notifications: sampleNotifications,
  orders: sampleOrders,
  promoSlides: samplePromoSlides,
  promos: samplePromos,
};

export const shopApi = {
  async getProductPage(branch: CatalogRequestOptions['branch'], offset: number, category = '') {
    const params = new URLSearchParams({ include_sold_out: 'true', limit: '8', offset: String(offset), paginated: 'true', sort: 'latest' });
    if (branch && branch !== 'all') params.set('branch', branch);
    if (category) params.set('category', category);
    const page = await apiFetch<{ items: BackendProduct[]; has_more: boolean }>(`/products/?${params}`);
    return {
      products: page.items.filter(isCustomerCatalogProduct).map(mapBackendProduct),
      next: page.has_more && page.items.length ? offset + page.items.length : null,
    };
  },
  async getSuggestions(branch: 'manila' | 'pampanga', categories: string[], excluded: Set<string>) {
    const names = [...new Set(categories.map(name => name.trim().toLowerCase()).filter(Boolean))];
    async function candidates(category: string) {
      let offset: number | null = 0;
      while (offset !== null) {
        const page = await shopApi.getProductPage(branch, offset, category);
        const matches = page.products.filter(product => !excluded.has(product.id) && (product.stock ?? 0) > 0);
        if (matches.length) return matches;
        offset = page.next;
      }
      return [];
    }
    const matches = (await Promise.all(names.map(candidates))).flat();
    return matches.length ? matches : candidates('');
  },
  async getProductDetails(id: string, branch: 'manila' | 'pampanga') {
    const row = await apiFetch<BackendProduct>(`/products/${encodeURIComponent(id)}?branch=${branch}`);
    if (row.is_visible !== true || row.is_customization_material || row.status === 'inactive') return undefined;
    return mapBackendProduct(row);
  },
  async getProductsById(ids: string[], branch: 'manila' | 'pampanga') {
    const products: Product[] = [];
    const uniqueIds = Array.from(new Set(ids));
    for (let index = 0; index < uniqueIds.length; index += 4) {
      const batch = await Promise.all(uniqueIds.slice(index, index + 4).map(async (id) => {
        try {
          const product = await apiFetch<BackendProduct>(`/products/${encodeURIComponent(id)}?branch=${branch}`);
          return isCustomerCatalogProduct(product) ? mapBackendProduct(product) : null;
        } catch (error) {
          if (error instanceof ApiError && error.status === 404) return null;
          throw error;
        }
      }));
      products.push(...batch.filter((product): product is Product => product !== null));
    }
    return products;
  },
  async getProducts(options?: CatalogRequestOptions) {
    try {
      return await getBackendProducts(options);
    } catch (error) {
      console.warn('Failed to load catalog products.', error);
      throw toCatalogError(error);
    }
  },
  async getProductColors(productId: string) {
    try {
      const colors = await apiFetch<BackendProductColor[]>(`/products/${encodeURIComponent(productId)}/colors`);
      return colors.map(mapBackendProductColor);
    } catch {
      return [];
    }
  },
  async getAddOns(options?: CatalogRequestOptions) {
    const query = options?.branch ? `?branch=${options.branch}` : '';
    const products = await apiFetch<BackendProduct[]>(`/products/add-ons${query}`);
    return products.filter(product => isCustomerCatalogProduct(product) && product.is_available !== false).map(mapBackendProduct);
  },
  async getProductRating(productId: string): Promise<ProductRatingSummary> {
    try {
      const rating = await apiFetch<BackendProductRating>(`/reviews/product/${encodeURIComponent(productId)}/rating`);
      return {
        averageRating: Number(rating.average_rating ?? 0),
        reviewCount: Number(rating.review_count ?? 0),
      };
    } catch {
      return { averageRating: 0, reviewCount: 0 };
    }
  },
  async getProductReviews(productId: string) {
    try {
      const reviews = await apiFetch<BackendProductReview[]>(`/reviews/product/${encodeURIComponent(productId)}`);
      return reviews.map(mapBackendProductReview);
    } catch {
      return [];
    }
  },
  async getFeaturedProducts(options?: CatalogRequestOptions) {
    try {
      return await getBackendProducts(options);
    } catch (error) {
      console.warn('Failed to load featured products.', error);
      throw toCatalogError(error);
    }
  },
  async getRecommendations(limit = 12, options?: CatalogRequestOptions) {
    const params = new URLSearchParams({ limit: String(limit) });
    if (options?.branch && options.branch !== 'all') {
      params.set('branch', options.branch);
    }
    const [products, customizationMaterialIds] = await Promise.all([
      apiFetch<BackendProduct[]>(`/recommendations/home?${params.toString()}`),
      getCustomizationMaterialIds(),
    ]);
    const mappedProducts = products
      .filter((product) => (
        isCustomerCatalogProduct(product) && !customizationMaterialIds.has(product.id)
      ))
      .map(mapBackendProduct);
    if (!options?.branch || options.branch === 'all') {
      return mappedProducts;
    }
    return mappedProducts.filter((product) => product.branches?.length ? product.branches.includes(options.branch!) : product.branch === options.branch);
  },
  async getCategories(options?: CatalogRequestOptions) {
    try {
      const products = await getBackendProducts(options);
      return getCategoriesFromProducts(products);
    } catch (error) {
      console.warn('Failed to load catalog categories.', error);
      throw toCatalogError(error);
    }
  },
  async getCategoryHierarchy(options?: CatalogRequestOptions) {
    const products = await getBackendProducts(options);
    const visibleCategories = new Set(
      products
        .map((product) => product.categoryName?.trim().toLowerCase())
        .filter((category): category is string => Boolean(category)),
    );

    try {
      const hierarchy = await apiFetch<unknown[]>('/products/categories/hierarchy');
      const normalizedHierarchy = hierarchy
        .map(normalizeCategoryHierarchyGroup)
        .filter((group): group is CategoryHierarchyGroup => Boolean(group))
        .map((group) => ({
          ...group,
          items: group.items.filter((item) => visibleCategories.has(item.trim().toLowerCase())),
        }))
        .filter((group) => group.items.length > 0)
        .sort(compareCategoryGroups);

      if (normalizedHierarchy.length > 0) {
        return normalizedHierarchy;
      }
    } catch (error) {
      console.warn('Failed to load category hierarchy.', error);
    }

    return getCategoryHierarchyFromProducts(products);
  },
  async getCatalog(options?: CatalogRequestOptions) {
    try {
      const products = await getBackendProducts(options);

      return {
        categories: getCategoriesFromProducts(products),
        products,
      };
    } catch (error) {
      console.warn('Failed to load catalog.', error);
      throw toCatalogError(error);
    }
  },
  async getCart() {
    const items = await getCartItems();

    return {
      items,
      summary: getCartSummary(items),
    };
  },
  async getOrders() {
    return sampleOrders;
  },
  async getNotifications() {
    return sampleNotifications;
  },
  async getPromoSlides() {
    return samplePromoSlides;
  },
  async getCreateOptions() {
    return sampleCreateOptions;
  },
  async getHeroSlides() {
    return apiFetch<{ slides: ShopHeroSlide[] }>('/site-customization/hero');
  },
};
