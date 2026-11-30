import { useCallback, useEffect, useRef, useState } from 'react';
import type { Product } from '@/constants/shop';
import { shopApi } from '@/services/shop-api';
import type { StoreBranch } from '@/services/branch-preference';

export function useProductPages(branch: StoreBranch | undefined, enabled: boolean, category = '') {
  const [firstPageSize, setFirstPageSize] = useState(0);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const cursor = useRef<number | null>(null);
  const revision = useRef(0);
  const busy = useRef(false);

  const load = useCallback(async (mode: 'first' | 'refresh' | 'more') => {
    if (!enabled) return;
    const offset = mode === 'more' ? cursor.current : 0;
    if (offset === null || (mode === 'more' && busy.current)) return;
    const version = ++revision.current;
    busy.current = true;
    setLoadingMore(mode === 'more');
    setMoreError(false);
    if (mode === 'first') {
      setProducts([]);
      setIsLoading(true);
      setError(null);
    }
    setIsRefreshing(mode === 'refresh');
    try {
      let page = await shopApi.getProductPage(branch, offset, category);
      while (version === revision.current && !page.products.length && page.next !== null) {
        page = await shopApi.getProductPage(branch, page.next, category);
      }
      if (version !== revision.current) return;
      cursor.current = page.next;
      if (mode !== 'more') setFirstPageSize(page.products.length);
      setProducts(previous => mode === 'more'
        ? [...previous, ...page.products.filter(product => !previous.some(item => item.id === product.id))]
        : page.products);
      setError(null);
    } catch (cause) {
      if (version !== revision.current) return;
      if (mode === 'more') setMoreError(true);
      else setError(cause instanceof Error ? cause.message : 'Products are unavailable.');
    } finally {
      if (version === revision.current) {
        busy.current = false;
        setLoadingMore(false);
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [branch, category, enabled]);

  useEffect(() => {
    cursor.current = null;
    void load('first');
    return () => { revision.current++; };
  }, [load]);

  return { products, firstPageSize, isLoading, isRefreshing, error, moreError, loadingMore, hasMore: cursor.current !== null, load };
}
