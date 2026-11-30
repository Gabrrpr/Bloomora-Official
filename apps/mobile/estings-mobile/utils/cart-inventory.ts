import type { CartItem, Product } from '@/constants/shop';

export function isAiArrangementCartItem(item: CartItem) {
  const productType = item.product.productType?.toLowerCase();
  const categoryName = item.product.categoryName?.toLowerCase();
  const productGroup = item.product.productGroup?.toLowerCase();
  return (
    item.product.id.startsWith('ai-arr-') ||
    productType === 'ai arrangement' ||
    productType === 'custom arrangement' ||
    categoryName === 'custom ai arrangement' ||
    productGroup === 'custom ai arrangement' ||
    item.product.categoryId === 'cat-ai-arrangement' ||
    item.product.categoryId === 'cat-custom-ai-arrangement'
  );
}

export function regularProductIds(items: CartItem[]) {
  return items.filter(item => !isAiArrangementCartItem(item)).map(item => item.product.id);
}

export function hydrateCartItemsFromInventory(
  items: CartItem[],
  products: Product[],
  options: { removeUnavailable?: boolean } = {},
) {
  const liveProductsById = new Map(products.map((product) => [product.id, product]));

  return items.flatMap((item) => {
    if (isAiArrangementCartItem(item)) {
      return [{ ...item, quantity: 1 }];
    }

    const liveProduct = liveProductsById.get(item.product.id);

    if (!liveProduct || liveProduct.isActive === false) {
      return options.removeUnavailable ? [] : [item];
    }

    if (options.removeUnavailable && (liveProduct.stock ?? 0) <= 0) {
      return [];
    }

    const quantity = liveProduct.stock && liveProduct.stock > 0 ? Math.min(item.quantity, liveProduct.stock) : item.quantity;

    if (quantity <= 0) {
      return [];
    }

    return [
      {
        ...item,
        product: liveProduct,
        quantity,
      },
    ];
  });
}
