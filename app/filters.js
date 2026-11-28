// Search, filter, sort and cross-store grouping for PriceProof.
// Pure functions over the shipped deal data; no network, no side effects.

import { discountPct, saving } from './format.js';
import { verdictOf } from './verdict.js';

// Sort options in the order the sort control shows them.
export const SORTS = [
  { value: 'best', label: 'Best deals' },
  { value: 'discount', label: 'Biggest discount %' },
  { value: 'saving', label: 'Biggest $ saving' },
  { value: 'price-asc', label: 'Lowest price' },
  { value: 'price-desc', label: 'Highest price' },
  { value: 'newest', label: 'Newest checked' },
];

// Discount thresholds in the segmented control.
export const DISCOUNT_OPTIONS = [0, 20, 30, 40, 50];

// Default (unfiltered) state.
export function defaultState() {
  return { q: '', category: 'All', stores: new Set(), minPct: 0, steals: false, sort: 'best' };
}

// Text search: case-insensitive substring, every query word must match (AND
// across words). Matches product name, store name and category name only —
// never prices, discount %, check time, verdict label or promo codes.
export function searchMatch(deal, query) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = `${deal.product} ${deal.store} ${deal.category}`.toLowerCase();
  return words.every((word) => haystack.includes(word));
}

// "Real steals only": only NEW LOW and STRONG DEAL verdicts.
export function stealsMatch(deal, stealsOn) {
  if (!stealsOn) return true;
  return deal.verdict === 'new-low' || deal.verdict === 'strong';
}

export function applyFilters(deals, state) {
  const visible = deals.filter((deal) => {
    if (!searchMatch(deal, state.q)) return false;
    if (state.category !== 'All' && deal.category !== state.category) return false;
    if (state.stores.size > 0 && !state.stores.has(deal.store)) return false;
    if (discountPct(deal.usualPrice, deal.salePrice) < state.minPct) return false;
    if (!stealsMatch(deal, state.steals)) return false;
    return true;
  });
  return sortDeals(visible, state.sort);
}

// Sort definitions (PM spec section 6 + copy pack section 8).
export function sortDeals(deals, sortKey) {
  const ranked = [...deals];
  const pct = (d) => discountPct(d.usualPrice, d.salePrice);
  const save = (d) => saving(d.usualPrice, d.salePrice);
  const bestRank = (d) => verdictOf(d).rank;
  const checked = (d) => new Date(d.checkedAt).getTime();
  switch (sortKey) {
    case 'discount':
      ranked.sort((a, b) => pct(b) - pct(a) || save(b) - save(a));
      break;
    case 'saving':
      ranked.sort((a, b) => save(b) - save(a) || pct(b) - pct(a));
      break;
    case 'price-asc':
      ranked.sort((a, b) => a.salePrice - b.salePrice || pct(b) - pct(a));
      break;
    case 'price-desc':
      ranked.sort((a, b) => b.salePrice - a.salePrice || pct(b) - pct(a));
      break;
    case 'newest':
      ranked.sort((a, b) => checked(b) - checked(a) || bestRank(b) - bestRank(a));
      break;
    case 'best':
    default:
      // Best deals first: verdict rank, then discount %, then $ saving,
      // then lowest sale price, then most recently checked (PM section 6).
      ranked.sort(
        (a, b) =>
          bestRank(b) - bestRank(a) ||
          pct(b) - pct(a) ||
          save(b) - save(a) ||
          a.salePrice - b.salePrice ||
          checked(b) - checked(a),
      );
      break;
  }
  return ranked;
}

// Same product at more than one store: group by the first three words of the
// normalised product name ("Apple AirPods Pro 3" at Walmart, Amazon, Target).
// Groups need at least 2 stores; a product at one store only has no group.
function groupKey(product) {
  return product
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .join(' ');
}

export function buildGroups(deals) {
  const byKey = new Map();
  for (const deal of deals) {
    const key = groupKey(deal.product);
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push(deal);
  }
  const groups = new Map();
  for (const [key, members] of byKey) {
    if (members.length < 2) continue;
    const cheapest = Math.min(...members.map((d) => d.salePrice));
    groups.set(key, { members, cheapest });
  }
  return groups;
}

export function groupFor(deal, groups) {
  return groups.get(groupKey(deal.product)) ?? null;
}

// Category list in display order: deal count descending, then alphabetical.
export function categoryList(deals) {
  const counts = new Map();
  for (const deal of deals) counts.set(deal.category, (counts.get(deal.category) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => ({ name, count }));
}

// Store list in display order: deal count descending, then alphabetical.
export function storeList(deals) {
  const counts = new Map();
  for (const deal of deals) counts.set(deal.store, (counts.get(deal.store) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => ({ name, count }));
}
