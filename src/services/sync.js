import { storeAPI, productAPI, saleAPI, categoryAPI } from './api';
import useAuthStore from '../store/useAuthStore';
import useProductStore from '../store/useProductStore';
import useSaleStore from '../store/useSaleStore';
import useStoreStore from '../store/useStoreStore';

/**
 * Sync service — uploads local data to Daftar backend.
 * One-way: local → server. Non-blocking. Fails silently if offline.
 */

// ==================== STORE RESOLUTION ====================

/**
 * Get the backend store ID to use for this sync session.
 * Tries GET /stores first; if empty, creates one from local active store.
 * Returns null if there's no local store to create from.
 */
async function resolveServerStoreId() {
  // Try to fetch existing stores from backend
  const listRes = await storeAPI.list();
  const serverStores = listRes.data?.stores || listRes.data || [];

  if (Array.isArray(serverStores) && serverStores.length > 0) {
    const id = serverStores[0].id;
    console.log('[sync] Using existing server store:', id);
    return id;
  }

  // No stores on server — create one from local active store
  const localStore = useStoreStore.getState().getActiveStore();
  if (!localStore) {
    console.log('[sync] No local store found, skipping sync');
    return null;
  }

  console.log('[sync] Creating server store from local:', localStore.name);
  const createRes = await storeAPI.create({
    name: localStore.name,
    type: localStore.type || 'other',
    address: localStore.address || '',
  });

  const created = createRes.data?.store || createRes.data;
  if (!created?.id) {
    console.log('[sync] Failed to create server store');
    return null;
  }

  console.log('[sync] Created server store:', created.id);
  return created.id;
}

// ==================== CATEGORIES ====================

/**
 * Upload all local categories to the server.
 * Skips categories that already exist (matched by name, case-insensitive).
 */
export async function syncCategories(storeId) {
  const { categories } = useProductStore.getState();
  if (!categories || categories.length === 0) {
    console.log('[sync] No local categories to sync');
    return;
  }

  // Fetch existing server categories to avoid duplicates
  let serverCategories = [];
  try {
    const res = await categoryAPI.list(storeId);
    serverCategories = res.data?.categories || res.data || [];
  } catch {
    // Can't fetch — proceed anyway, server may reject duplicates
    console.log('[sync] Could not fetch server categories, will try to upload all');
  }

  const serverNames = new Set(
    serverCategories.map((c) => (c.name || '').toLowerCase())
  );

  let synced = 0;
  let skipped = 0;

  for (const category of categories) {
    const catName = typeof category === 'string' ? category : category.name;
    const name = (catName || '').toLowerCase();
    if (serverNames.has(name)) {
      skipped++;
      continue;
    }
    try {
      await categoryAPI.create(storeId, {
        name: catName,
        color: (typeof category === 'object' ? category.color : null) || null,
      });
      synced++;
      console.log('[sync] Category uploaded:', catName);
    } catch (err) {
      // 409 conflict = already exists, ignore
      if (err.response?.status !== 409) {
        console.log('[sync] Category upload failed:', catName, err.message);
      }
    }
  }

  console.log(`[sync] Categories — synced: ${synced}, skipped: ${skipped}`);
}

// ==================== PRODUCTS ====================

/**
 * Upload all local products to the server.
 * Upsert logic: check by barcode first, then by name.
 */
export async function syncProducts(storeId) {
  const { products } = useProductStore.getState();
  if (!products || products.length === 0) {
    console.log('[sync] No local products to sync');
    return;
  }

  // Fetch existing server products for upsert check
  let serverProducts = [];
  try {
    const res = await productAPI.list(storeId, { limit: 1000 });
    serverProducts = res.data?.products || res.data || [];
  } catch {
    console.log('[sync] Could not fetch server products, will try to upload all');
  }

  // Build lookup maps
  const serverByBarcode = new Map();
  const serverByName = new Map();
  for (const p of serverProducts) {
    if (p.barcode) serverByBarcode.set(p.barcode, p);
    if (p.name) serverByName.set((p.name || '').toLowerCase(), p);
  }

  let created = 0;
  let updated = 0;
  let failed = 0;

  for (const product of products) {
    try {
      // Find matching server product
      const byBarcode = product.barcode ? serverByBarcode.get(product.barcode) : null;
      const byName = serverByName.get((product.name || '').toLowerCase());
      const existing = byBarcode || byName;

      const payload = {
        name: product.name,
        barcode: product.barcode || null,
        selling_price: Number(product.selling_price) || 0,
        purchase_price: Number(product.purchase_price) || 0,
        quantity: Number(product.quantity) || 0,
        unit: product.unit || 'шт',
        min_quantity: Number(product.min_quantity) || 0,
        category_name: product.category || null,
      };

      if (existing) {
        await productAPI.update(existing.id, payload);
        updated++;
        console.log('[sync] Product updated:', product.name);
      } else {
        await productAPI.create(storeId, payload);
        created++;
        console.log('[sync] Product created:', product.name);
      }
    } catch (err) {
      failed++;
      console.log('[sync] Product upload failed:', product.name, err.message);
    }
  }

  console.log(`[sync] Products — created: ${created}, updated: ${updated}, failed: ${failed}`);
}

// ==================== SALES ====================

/**
 * Upload unsynced sales to the server.
 * Marks each sale as synced locally after successful upload.
 */
export async function syncSales(storeId) {
  const { sales } = useSaleStore.getState();
  if (!sales || sales.length === 0) {
    console.log('[sync] No local sales to sync');
    return;
  }

  const unsynced = sales.filter((s) => !s.synced);
  if (unsynced.length === 0) {
    console.log('[sync] All sales already synced');
    return;
  }

  console.log(`[sync] Uploading ${unsynced.length} unsynced sale(s)`);

  let synced = 0;
  let failed = 0;
  const syncedIds = new Set();

  for (const sale of unsynced) {
    try {
      const items = (sale.items || []).map((item) => ({
        product_id: item.product_id,
        product_name: item.product_name,
        quantity: Number(item.quantity) || 1,
        selling_price: Number(item.selling_price) || 0,
        purchase_price: Number(item.purchase_price) || 0,
      }));

      await saleAPI.create(storeId, items);
      syncedIds.add(sale.id);
      synced++;
      console.log('[sync] Sale uploaded:', sale.id);
    } catch (err) {
      failed++;
      console.log('[sync] Sale upload failed:', sale.id, err.message);
    }
  }

  // Mark successfully synced sales in local store
  if (syncedIds.size > 0) {
    const updatedSales = useSaleStore.getState().sales.map((s) =>
      syncedIds.has(s.id) ? { ...s, synced: true } : s
    );
    useSaleStore.getState().setSales(updatedSales);
    useSaleStore.getState()._save();
  }

  console.log(`[sync] Sales — synced: ${synced}, failed: ${failed}`);
}

// ==================== PULL (future use) ====================

/**
 * Pull data from server and replace local state.
 * Not used in current one-way sync, reserved for future bidirectional sync.
 */
export async function pullFromServer(storeId) {
  console.log('[sync] pullFromServer — not yet implemented for storeId:', storeId);
  // Future: fetch products, categories, sales from server and update local stores
}

// ==================== MAIN SYNC ====================

/**
 * Main sync entry point. Uploads all local data to the server.
 * Safe to call from anywhere — never throws, never blocks UI.
 */
export async function syncToServer() {
  try {
    // 1. Check authentication
    const { token, isAuthenticated } = useAuthStore.getState();
    if (!token || !isAuthenticated) {
      console.log('[sync] Not authenticated, skipping sync');
      return;
    }

    console.log('[sync] Starting sync...');

    // 2. Resolve (or create) the backend store
    const storeId = await resolveServerStoreId();
    if (!storeId) {
      console.log('[sync] No server store available, aborting sync');
      return;
    }

    // 3. Sync in order: categories → products → sales
    await syncCategories(storeId);
    await syncProducts(storeId);
    await syncSales(storeId);

    // 4. Update lastSyncedAt timestamp on local stores
    const now = new Date().toISOString();
    useProductStore.setState({ lastSyncedAt: now });
    useSaleStore.setState({ lastSyncedAt: now });
    useStoreStore.setState({ lastSyncedAt: now });

    console.log('[sync] Sync complete at', now);
  } catch (err) {
    // Top-level safety net — sync must never crash the app
    console.log('[sync] Sync failed (non-fatal):', err.message);
  }
}
