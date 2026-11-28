// DOM rendering for PriceProof: deal cards, the detail modal, the compare
// table, active-filter chips and the empty state. All strings come from the
// deal data or the copy pack; nothing is invented here.

import { money, discountPct, saving, fmtChecked, fmtTimeOnly } from './format.js';
import { verdictOf, verdictIcon } from './verdict.js';
import { groupFor, SORTS } from './filters.js';

export function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Category tile: a tinted tile with a large category initial and a small
// inline SVG glyph. Fixed mapping per category, never random.
const TILE_TINTS = {
  Audio: 'tile-d',
  Gaming: 'tile-e',
  TVs: 'tile-a',
  Tech: 'tile-c',
  Laptops: 'tile-b',
  Appliances: 'tile-f',
  'Smart Home': 'tile-d',
  Wearables: 'tile-e',
  Toys: 'tile-a',
};

function glyphFor(category) {
  const svg = (inner) =>
    `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  switch (category) {
    case 'Audio':
      return svg('<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13" width="4" height="7" rx="2"/><rect x="17" y="13" width="4" height="7" rx="2"/>');
    case 'Gaming':
      return svg('<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7.5 10.5v3.5M5.8 12.2h3.4"/><circle cx="16" cy="11" r="1" fill="currentColor" stroke="none"/><circle cx="18.3" cy="14" r="1" fill="currentColor" stroke="none"/>');
    case 'TVs':
      return svg('<rect x="2" y="5" width="20" height="13" rx="2"/><path d="M9 21h6"/>');
    case 'Tech':
      return svg('<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="10" y="10" width="4" height="4"/><path d="M9 6V3M15 6V3M9 21v-3M15 21v-3M6 9H3M6 15H3M21 9h-3M21 15h-3"/>');
    case 'Laptops':
      return svg('<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19.5h20"/>');
    case 'Appliances':
      return svg('<path d="M13 2 5 13h5l-1 9 8-11h-5l1-9z"/>');
    case 'Smart Home':
      return svg('<path d="M3 11 12 3l9 8"/><path d="M6 9.5V20h12V9.5"/>');
    case 'Wearables':
      return svg('<rect x="7" y="7" width="10" height="11" rx="3"/><path d="M10 7V3.5h4V7M10 21v-3h4v3"/><circle cx="12" cy="12.5" r="2"/>');
    case 'Toys':
      return svg('<rect x="3" y="13" width="7" height="7" rx="1"/><rect x="14" y="13" width="7" height="7" rx="1"/><rect x="8.5" y="4" width="7" height="7" rx="1"/>');
    default:
      return svg('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>');
  }
}

function tileHtml(deal) {
  const tint = TILE_TINTS[deal.category] ?? 'tile-f';
  const initial = escapeHtml(deal.category.charAt(0));
  return `<div class="tile ${tint}" aria-hidden="true"><span class="tile-initial">${initial}</span>${glyphFor(deal.category)}</div>`;
}

function verdictBadge(deal) {
  const v = verdictOf(deal);
  return `<span class="verdict v-${deal.verdict}">${verdictIcon(v.icon)}<span>${escapeHtml(v.label)}</span></span>`;
}

function discountBadge(deal) {
  return `<span class="discount">−${discountPct(deal.usualPrice, deal.salePrice)}%</span>`;
}

// One line under the price: "Also at Walmart for $149 · 3 stores — compare"
// or "Best price of 3 stores" when this card is the cheapest in its group.
function compareLine(deal, group) {
  if (!group) return '';
  const others = group.members.filter((d) => d.id !== deal.id);
  const cheapestOther = others.reduce((a, b) => (a.salePrice <= b.salePrice ? a : b));
  if (deal.salePrice <= group.cheapest) {
    return `<p class="compare-line"><button type="button" class="compare-btn" data-open-deal="${escapeHtml(deal.id)}">Best price of ${group.members.length} stores</button></p>`;
  }
  return `<p class="compare-line"><button type="button" class="compare-btn" data-open-deal="${escapeHtml(deal.id)}">Also at ${escapeHtml(cheapestOther.store)} for ${money(cheapestOther.salePrice)} · ${group.members.length} stores — compare</button></p>`;
}

export function cardHtml(deal, groups) {
  const group = groupFor(deal, groups);
  const isCheapest = group !== null && deal.salePrice <= group.cheapest;
  const save = saving(deal.usualPrice, deal.salePrice);
  return `<article class="card" data-deal-id="${escapeHtml(deal.id)}" tabindex="0" aria-label="${escapeHtml(deal.product)} at ${escapeHtml(deal.store)}">
  <div class="tile-wrap">${tileHtml(deal)}${verdictBadge(deal)}${discountBadge(deal)}</div>
  <div class="card-body">
    <h3 class="card-title" title="${escapeHtml(deal.product)}">${escapeHtml(deal.product)}</h3>
    <p class="store-row"><span class="store-badge">${escapeHtml(deal.store)}</span><span class="cat-label">${escapeHtml(deal.category.toUpperCase())}</span>${isCheapest ? '<span class="lowest-tag">Lowest price</span>' : ''}</p>
    <p class="price-row"><span class="sale">${money(deal.salePrice)}</span><span class="usual">${money(deal.usualPrice)}</span><span class="save">Save ${money(save)}</span></p>
    <p class="evidence">${verdictIcon(verdictOf(deal).icon)}<span>${escapeHtml(deal.verdictNote)}</span></p>
    <p class="meta">Checked ${fmtChecked(deal.checkedAt)} · ${escapeHtml(deal.source)}</p>
    ${deal.condition ? `<p class="condition">${escapeHtml(deal.condition)}</p>` : ''}
    ${compareLine(deal, group)}
    <div class="card-actions">
      <a class="cta" href="${escapeHtml(deal.storeUrl)}" target="_blank" rel="noopener" aria-label="View at ${escapeHtml(deal.store)} (opens ${escapeHtml(deal.store)} in a new tab)">View at ${escapeHtml(deal.store)} ↗</a>
      <button type="button" class="details-btn" data-open-deal="${escapeHtml(deal.id)}">Details</button>
    </div>
  </div>
</article>`;
}

// Compare-across-stores table for the modal. Cheapest row highlighted;
// the current store's row is marked "You're viewing".
export function compareTableHtml(deal, group) {
  if (!group) {
    return `<p class="single-store">Only found at ${escapeHtml(deal.store)} so far.</p>`;
  }
  const rows = [...group.members].sort((a, b) => a.salePrice - b.salePrice || a.store.localeCompare(b.store));
  const body = rows
    .map((member) => {
      const isCheapest = member.salePrice <= group.cheapest;
      const isCurrent = member.id === deal.id;
      const tags = [isCheapest ? '<span class="row-tag best">Best price</span>' : '', isCurrent ? '<span class="row-tag viewing">You&rsquo;re viewing</span>' : '']
        .filter(Boolean)
        .join(' ');
      return `<tr class="${isCheapest ? 'cheapest' : ''}${isCurrent ? ' current' : ''}">
        <td>${escapeHtml(member.store)} ${tags}</td>
        <td class="num">${money(member.salePrice)}</td>
        <td class="num">${money(member.usualPrice)}</td>
        <td class="num">−${discountPct(member.usualPrice, member.salePrice)}%</td>
        <td>${escapeHtml(verdictOf(member).label)}</td>
        <td class="num">${fmtTimeOnly(member.checkedAt)} CST</td>
        <td><a href="${escapeHtml(member.storeUrl)}" target="_blank" rel="noopener">View →</a></td>
      </tr>`;
    })
    .join('');
  return `<table class="compare-table">
    <caption>Same product at other stores</caption>
    <thead><tr><th>Store</th><th>Sale price</th><th>Usual</th><th>−%</th><th>Verdict</th><th>Checked</th><th></th></tr></thead>
    <tbody>${body}</tbody>
  </table>`;
}

export function modalHtml(deal, groups) {
  const group = groupFor(deal, groups);
  const pct = discountPct(deal.usualPrice, deal.salePrice);
  const save = saving(deal.usualPrice, deal.salePrice);
  return `
  <div class="modal-tile-wrap">${tileHtml(deal)}${verdictBadge(deal)}${discountBadge(deal)}</div>
  <div class="modal-body">
    <p class="store-row"><span class="store-badge">${escapeHtml(deal.store)}</span><span class="cat-label">${escapeHtml(deal.category.toUpperCase())}</span></p>
    <h2 class="modal-title">${escapeHtml(deal.product)}</h2>
    <p class="modal-price"><span class="sale">${money(deal.salePrice)}</span><span class="usual">${money(deal.usualPrice)}</span><span class="save">Save ${money(save)} (${pct}%)</span></p>
    <div class="verdict-block">${verdictBadge(deal)}<p>${escapeHtml(deal.verdictNote)}</p></div>
    <p class="modal-checked">Checked ${fmtChecked(deal.checkedAt)} at ${escapeHtml(deal.store)}</p>
    <p class="modal-source">Price read at <a href="${escapeHtml(deal.sourceUrl)}" target="_blank" rel="noopener">${escapeHtml(deal.source)}</a></p>
    ${compareTableHtml(deal, group)}
    ${deal.condition ? `<p class="modal-condition">${escapeHtml(deal.condition)}</p>` : ''}
    ${deal.code ? `<p class="modal-code">Code ${escapeHtml(deal.code)} <button type="button" class="copy-code-btn" data-code="${escapeHtml(deal.code)}">Copy code</button></p>` : ''}
    <div class="modal-actions">
      <a class="cta" href="${escapeHtml(deal.storeUrl)}" target="_blank" rel="noopener">View at ${escapeHtml(deal.store)} ↗</a>
      <button type="button" class="copy-link-btn" data-link="${escapeHtml(deal.storeUrl)}">Copy link</button>
    </div>
    <p class="modal-fineprint">Prices change — confirm the price at the store before buying.</p>
  </div>`;
}

// Removable active-filter chips + Clear all, shown above the grid whenever
// any search, filter or sort differs from the default.
export function activeChipsHtml(state) {
  const chips = [];
  if (state.q.trim() !== '') {
    chips.push(`<button type="button" class="chip-remove" data-clear="q" aria-label="Remove search ${escapeHtml(state.q)}">✕ &ldquo;${escapeHtml(state.q.trim())}&rdquo;</button>`);
  }
  if (state.category !== 'All') {
    chips.push(`<button type="button" class="chip-remove" data-clear="category" aria-label="Remove category filter">✕ Category: ${escapeHtml(state.category)}</button>`);
  }
  for (const store of state.stores) {
    chips.push(`<button type="button" class="chip-remove" data-clear-store="${escapeHtml(store)}" aria-label="Remove store filter ${escapeHtml(store)}">✕ Store: ${escapeHtml(store)}</button>`);
  }
  if (state.minPct > 0) {
    chips.push(`<button type="button" class="chip-remove" data-clear="minPct" aria-label="Remove discount filter">✕ ${state.minPct}%+</button>`);
  }
  if (state.steals) {
    chips.push(`<button type="button" class="chip-remove" data-clear="steals" aria-label="Remove real steals filter">✕ Real steals only</button>`);
  }
  if (state.sort !== 'best') {
    const sortLabel = SORTS.find((s) => s.value === state.sort)?.label ?? state.sort;
    chips.push(`<button type="button" class="chip-remove" data-clear="sort" aria-label="Reset sort">✕ Sort: ${escapeHtml(sortLabel)}</button>`);
  }
  if (chips.length === 0) return '';
  return `${chips.join('')}<button type="button" class="clear-all" data-clear="all">Clear all filters</button>`;
}

// Designed empty state: never a blank grid, always with a reset button.
export function emptyStateHtml(state) {
  let body;
  if (state.q.trim() !== '') {
    body = `Nothing matches &ldquo;${escapeHtml(state.q.trim())}&rdquo; right now.`;
  } else if (state.category !== 'All' && state.minPct > 0) {
    body = `Nothing in ${escapeHtml(state.category)} at ${state.minPct}%+ off right now.`;
  } else if (state.category !== 'All') {
    body = `Nothing in ${escapeHtml(state.category)} right now.`;
  } else if (state.minPct > 0) {
    body = `Nothing at ${state.minPct}%+ off right now.`;
  } else {
    body = `Try a different word, or clear a filter — every deal we checked is still here once you reset.`;
  }
  const heading = state.q.trim() !== '' ? 'No deals match that search.' : 'No deals match those filters.';
  return `<h2>${heading}</h2><p>${body}</p><p>Try a lower discount, another store, or a shorter search.</p><button type="button" class="cta empty-reset" data-clear="all">Clear all filters</button>`;
}
