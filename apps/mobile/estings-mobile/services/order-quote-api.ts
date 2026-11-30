import type { CartItem } from '@/constants/shop';
import { apiFetch } from '@/services/api-client';
import type { StoreBranch } from '@/services/branch-preference';

type BackendOrderQuote = {
  bundle_campaign?: {
    discount_percent?: number | null;
    eligible_category?: string | null;
    id: string;
    minimum_quantity?: number | null;
    name?: string | null;
  } | null;
  bundle_discount?: number | null;
  subtotal?: number | null;
  total_after_bundle?: number | null;
};

export type OrderBundleQuote = {
  bundleCampaign?: {
    discountPercent: number;
    eligibleCategory?: string | null;
    id: string;
    minimumQuantity: number;
    name: string;
  } | null;
  bundleDiscount: number;
  subtotal: number;
  totalAfterBundle: number;
};

export async function getOrderBundleQuote({
  branch,
  items,
}: {
  branch: StoreBranch;
  items: CartItem[];
}) {
  const response = await apiFetch<BackendOrderQuote>('/orders/quote', {
    body: JSON.stringify({
      branch_name: branch,
      items: items.map((item) => ({
        id: item.product.id,
        qty: item.quantity,
        add_ons: (item.addOns ?? []).map((addOn) => ({ id: addOn.id, qty: 1 })),
      })),
    }),
    method: 'POST',
  });

  return {
    bundleCampaign: response.bundle_campaign
      ? {
          discountPercent: Number(response.bundle_campaign.discount_percent ?? 0),
          eligibleCategory: response.bundle_campaign.eligible_category,
          id: response.bundle_campaign.id,
          minimumQuantity: Number(response.bundle_campaign.minimum_quantity ?? 0),
          name: response.bundle_campaign.name || 'Bundle discount',
        }
      : null,
    bundleDiscount: Number(response.bundle_discount ?? 0),
    subtotal: Number(response.subtotal ?? 0),
    totalAfterBundle: Number(response.total_after_bundle ?? 0),
  } satisfies OrderBundleQuote;
}
