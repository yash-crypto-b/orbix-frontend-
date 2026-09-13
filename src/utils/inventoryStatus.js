// Centralized inventory stock status rules.
// Single source of truth: items.totalStock. Status is always DERIVED from quantity —
// never stored alongside it — so every consumer (UI, reports, filters, alerts)
// computes identical status from the same authoritative value.

export const INVENTORY_STATUS = {
  IN_STOCK: 'IN_STOCK',
  OUT_OF_STOCK: 'OUT_OF_STOCK',
  NEGATIVE_STOCK: 'NEGATIVE_STOCK',
};

export const INVENTORY_STATUS_LABELS = {
  IN_STOCK: 'In Stock',
  OUT_OF_STOCK: 'Out of Stock',
  NEGATIVE_STOCK: 'Stock Discrepancy',
};

// Badge variants map onto the existing design-system badge colors.
export const INVENTORY_STATUS_BADGE = {
  IN_STOCK: 'in-stock',
  OUT_OF_STOCK: 'out-of-stock',
  NEGATIVE_STOCK: 'low-stock',
};

/**
 * Derive inventory status from the authoritative quantity.
 * Explicit comparisons only (no truthiness) so quantity === 0 is deterministic
 * and invalid values (null/undefined/NaN/non-finite) surface as NEGATIVE_STOCK
 * rather than being silently treated as out-of-stock.
 */
export function getInventoryStatus(quantity) {
  // null/undefined/'' coerce to 0 under Number() — treat them as invalid data
  // instead of silently reporting OUT_OF_STOCK. Numeric strings still coerce.
  if (quantity == null || quantity === '') {
    return INVENTORY_STATUS.NEGATIVE_STOCK;
  }

  const value = Number(quantity);

  if (!Number.isFinite(value)) {
    return INVENTORY_STATUS.NEGATIVE_STOCK;
  }
  if (value > 0) {
    return INVENTORY_STATUS.IN_STOCK;
  }
  if (value === 0) {
    return INVENTORY_STATUS.OUT_OF_STOCK;
  }
  return INVENTORY_STATUS.NEGATIVE_STOCK;
}

/**
 * Group items by derived status. Sections are mutually exclusive by
 * construction, so an item can never appear in two sections at once.
 * Expects an already-filtered (search/sort applied) list of items.
 */
export function groupInventoryByStatus(items = []) {
  const groups = {
    inStock: [],
    outOfStock: [],
    negativeStock: [],
  };

  for (const item of items) {
    const status = getInventoryStatus(item.totalStock);
    if (status === INVENTORY_STATUS.IN_STOCK) {
      groups.inStock.push(item);
    } else if (status === INVENTORY_STATUS.OUT_OF_STOCK) {
      groups.outOfStock.push(item);
    } else {
      groups.negativeStock.push(item);
    }
  }

  return groups;
}
