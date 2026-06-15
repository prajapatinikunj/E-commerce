/**
 * Extract a product array from an axios response body (handles multiple API shapes).
 */
export function extractProductArrayFromAxiosData(body) {
  if (body == null) return [];
  if (Array.isArray(body)) return body;
  if (Array.isArray(body.data)) return body.data;
  if (Array.isArray(body.products)) return body.products;
  if (body.data && Array.isArray(body.data.data)) return body.data.data;
  return [];
}

/**
 * Normalize list payloads from Promise.allSettled + axios (fulfilled value = AxiosResponse).
 */
export function normalizeListFromSettled(settled) {
  if (!settled || settled.status !== 'fulfilled') return [];
  const body = settled.value?.data;
  return extractProductArrayFromAxiosData(body);
}

/** GET /products/home-promotions → { data: { adminAds, inventoryPromotions } } */
export function normalizeHomePromotionsFromSettled(settled) {
  const empty = { adminAds: [], inventoryPromotions: [] };
  if (!settled || settled.status !== 'fulfilled') return empty;
  const wrapped = settled.value?.data;
  const payload = wrapped?.data !== undefined ? wrapped.data : wrapped;
  if (!payload || typeof payload !== 'object') return empty;
  return {
    adminAds: Array.isArray(payload.adminAds) ? payload.adminAds : [],
    inventoryPromotions: Array.isArray(payload.inventoryPromotions)
      ? payload.inventoryPromotions
      : [],
  };
}

/** GET /products with pagination → { data: [...] } */
export function normalizePagedProductsFromSettled(settled) {
  return normalizeListFromSettled(settled);
}
