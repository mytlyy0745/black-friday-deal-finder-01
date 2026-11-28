// PriceProof bootstrap: state, URL-driven initial state, event wiring,
// live rendering of the grid, count line, filter chips and the deal modal.
// Deals load from ./deals.json as a JSON module — no fetch, no network.

import deals from './deals.json' with { type: 'json' };
import { moneyWhole, fmtTimeOnly } from './format.js';
import { DISCOUNT_OPTIONS, SORTS, defaultState, applyFilters, buildGroups, categoryList, storeList } from './filters.js';
import { cardHtml, modalHtml, activeChipsHtml, emptyStateHtml, escapeHtml } from './render.js';

const groups = buildGroups(deals);
const categories = categoryList(deals);
const stores = storeList(deals);
const state = defaultState();

const grid = document.getElementById('grid');
const emptyBox = document.getElementById('empty');
const countLine = document.getElementById('countLine');
const activeChips = document.getElementById('activeChips');
const searchInput = document.getElementById('search');
const searchClear = document.getElementById('searchClear');
const modalOverlay = document.getElementById('modalOverlay');
const modal = document.getElementById('modal');
const filterSheet = document.getElementById('filterSheet');
const filtersBtn = document.getElementById('filtersBtn');
const sheetCount = document.getElementById('sheetCount');
const phoneCount = document.getElementById('phoneCount');

let lastFocus = null;

// ---- static facts, computed from the data (never hard-coded) ----

function renderSummary() {
  const total = deals.length;
  const storeCount = stores.length;
  const latest = deals.map((d) => d.checkedAt).sort().pop();
  const bestSaving = Math.max(...deals.map((d) => d.usualPrice - d.salePrice));
  const summary = `${total} deals · ${storeCount} stores · Checked today ${fmtTimeOnly(latest)} CST · Best saving ${moneyWhole(bestSaving)}`;
  document.getElementById('summaryBar').textContent = summary;
  document.getElementById('headerCount').textContent = `${total} deals · checked Nov 28, 2026`;
  const earliest = deals.map((d) => d.checkedAt).sort()[0];
  const windowText = `All deals checked Nov 28, 2026, between ${fmtTimeOnly(earliest)} and ${fmtTimeOnly(latest)} CST. Prices can change — check the store page before buying.`;
  document.getElementById('checkWindow').textContent = windowText;
}

// ---- filter controls (desktop toolbar + phone sheet share one state) ----

function renderFilterControls() {
  for (const root of document.querySelectorAll('[data-cat-chips]')) {
    root.innerHTML =
      `<button type="button" class="chip${state.category === 'All' ? ' active' : ''}" data-cat="All" aria-pressed="${state.category === 'All'}">All</button>` +
      categories
        .map(
          (c) =>
            `<button type="button" class="chip${state.category === c.name ? ' active' : ''}" data-cat="${escapeHtml(c.name)}" aria-pressed="${state.category === c.name}">${escapeHtml(c.name)} (${c.count})</button>`,
        )
        .join('');
  }
  for (const root of document.querySelectorAll('[data-store-pills]')) {
    root.innerHTML = stores
      .map(
        (s) =>
          `<label class="store-pill${state.stores.has(s.name) ? ' active' : ''}"><input type="checkbox" data-store="${escapeHtml(s.name)}"${state.stores.has(s.name) ? ' checked' : ''}><span>${escapeHtml(s.name)} (${s.count})</span></label>`,
      )
      .join('');
  }
  for (const root of document.querySelectorAll('[data-min-seg]')) {
    root.innerHTML = DISCOUNT_OPTIONS.map((pct) => {
      const label = pct === 0 ? 'Any' : `${pct}%+`;
      return `<button type="button" class="seg${state.minPct === pct ? ' active' : ''}" data-min="${pct}" aria-pressed="${state.minPct === pct}">${label}</button>`;
    }).join('');
  }
  for (const toggle of document.querySelectorAll('[data-steals-toggle]')) {
    toggle.checked = state.steals;
  }
  for (const select of document.querySelectorAll('[data-sort-select]')) {
    if (select.options.length === 0) {
      select.innerHTML = SORTS.map((s) => `<option value="${s.value}">${escapeHtml(s.label)}</option>`).join('');
    }
    select.value = state.sort;
  }
  const activeCount =
    (state.category !== 'All' ? 1 : 0) +
    state.stores.size +
    (state.minPct > 0 ? 1 : 0) +
    (state.steals ? 1 : 0) +
    (state.q.trim() !== '' ? 1 : 0);
  filtersBtn.textContent = activeCount > 0 ? `Filters • ${activeCount}` : 'Filters';
}

// ---- grid, count line, chips ----

function render() {
  const visible = applyFilters(deals, state);
  grid.innerHTML = visible.map((deal) => cardHtml(deal, groups)).join('');
  const total = deals.length;
  const shown = visible.length;
  countLine.innerHTML = `Showing <b>${shown}</b> of <b>${total}</b> deals`;
  phoneCount.textContent = `${shown} deals`;
  sheetCount.textContent = `Show ${shown} deals`;
  activeChips.innerHTML = activeChipsHtml(state);
  if (shown === 0) {
    emptyBox.innerHTML = emptyStateHtml(state);
    emptyBox.hidden = false;
  } else {
    emptyBox.hidden = true;
    emptyBox.innerHTML = '';
  }
  renderFilterControls();
  searchClear.hidden = searchInput.value === '';
}

// ---- reset ----

function clearAll() {
  Object.assign(state, defaultState());
  searchInput.value = '';
  render();
}

// ---- modal ----

function openDeal(id) {
  const deal = deals.find((d) => d.id === id);
  if (!deal) return;
  lastFocus = document.activeElement;
  modal.innerHTML = `${modalHtml(deal, groups)}<button type="button" class="modal-close" id="modalClose" aria-label="Close">✕</button>`;
  modalOverlay.hidden = false;
  document.body.classList.add('no-scroll');
  document.getElementById('modalClose').focus();
}

function closeDeal() {
  if (modalOverlay.hidden) return;
  modalOverlay.hidden = true;
  document.body.classList.remove('no-scroll');
  modal.innerHTML = '';
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
}

// The hash is the modal's address: #deal=<id> opens it, Back closes it.
function readHash() {
  const match = location.hash.match(/^#deal=([\w-]+)/);
  if (match) {
    openDeal(match[1]);
  } else {
    closeDeal();
  }
}

// ---- phone filters sheet ----

function openSheet() {
  filterSheet.hidden = false;
  document.body.classList.add('no-scroll');
}

function closeSheet() {
  filterSheet.hidden = true;
  document.body.classList.remove('no-scroll');
}

// ---- initial state from the URL (so screenshot states are reproducible) ----

function readUrl() {
  const params = new URLSearchParams(location.search);
  const q = params.get('q');
  if (q) {
    state.q = q;
    searchInput.value = q;
  }
  const cat = params.get('cat');
  if (cat && categories.some((c) => c.name === cat)) state.category = cat;
  const storeParam = params.get('store');
  if (storeParam) {
    for (const name of storeParam.split(',')) {
      if (stores.some((s) => s.name === name)) state.stores.add(name);
    }
  }
  const min = Number(params.get('min'));
  if (DISCOUNT_OPTIONS.includes(min)) state.minPct = min;
  if (params.get('steals') === '1') state.steals = true;
  const sort = params.get('sort');
  if (SORTS.some((s) => s.value === sort)) state.sort = sort;
}

// ---- events ----

searchInput.addEventListener('input', () => {
  state.q = searchInput.value;
  render();
});

searchClear.addEventListener('click', () => {
  searchInput.value = '';
  state.q = '';
  searchInput.focus();
  render();
});

document.addEventListener('click', (event) => {
  const catBtn = event.target.closest('[data-cat]');
  if (catBtn) {
    state.category = catBtn.dataset.cat;
    render();
    return;
  }
  const minBtn = event.target.closest('[data-min]');
  if (minBtn) {
    state.minPct = Number(minBtn.dataset.min);
    render();
    return;
  }
  const clearBtn = event.target.closest('[data-clear]');
  if (clearBtn) {
    const which = clearBtn.dataset.clear;
    if (which === 'all') clearAll();
    else if (which === 'q') {
      state.q = '';
      searchInput.value = '';
    } else if (which === 'category') state.category = 'All';
    else if (which === 'minPct') state.minPct = 0;
    else if (which === 'steals') state.steals = false;
    else if (which === 'sort') state.sort = 'best';
    if (which !== 'all') render();
    return;
  }
  const clearStore = event.target.closest('[data-clear-store]');
  if (clearStore) {
    state.stores.delete(clearStore.dataset.clearStore);
    render();
    return;
  }
  const openBtn = event.target.closest('[data-open-deal]');
  if (openBtn) {
    location.hash = `deal=${openBtn.dataset.openDeal}`;
    return;
  }
  const copyLink = event.target.closest('[data-link]');
  if (copyLink) {
    const url = copyLink.dataset.link;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(
        () => {
          copyLink.textContent = 'Copied ✓';
          setTimeout(() => {
            copyLink.textContent = 'Copy link';
          }, 2000);
        },
        () => {},
      );
    }
    return;
  }
  const copyCode = event.target.closest('[data-code]');
  if (copyCode) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(copyCode.dataset.code).then(
        () => {
          copyCode.textContent = 'Copied ✓';
          setTimeout(() => {
            copyCode.textContent = 'Copy code';
          }, 2000);
        },
        () => {},
      );
    }
    return;
  }
});

document.addEventListener('change', (event) => {
  const storeBox = event.target.closest('[data-store]');
  if (storeBox) {
    if (storeBox.checked) state.stores.add(storeBox.dataset.store);
    else state.stores.delete(storeBox.dataset.store);
    render();
    return;
  }
  const steals = event.target.closest('[data-steals-toggle]');
  if (steals) {
    state.steals = steals.checked;
    render();
    return;
  }
  const sortSelect = event.target.closest('[data-sort-select]');
  if (sortSelect) {
    state.sort = sortSelect.value;
    render();
  }
});

// Card click (anywhere except the store link) opens the modal.
grid.addEventListener('click', (event) => {
  if (event.target.closest('a, button, input, label')) return;
  const card = event.target.closest('.card');
  if (card) location.hash = `deal=${card.dataset.dealId}`;
});

grid.addEventListener('keydown', (event) => {
  if ((event.key === 'Enter' || event.key === ' ') && event.target.classList.contains('card')) {
    event.preventDefault();
    location.hash = `deal=${event.target.dataset.dealId}`;
  }
});

modalOverlay.addEventListener('click', (event) => {
  if (event.target === modalOverlay || event.target.closest('#modalClose')) {
    history.replaceState(null, '', location.pathname + location.search);
    closeDeal();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (!modalOverlay.hidden) {
      history.replaceState(null, '', location.pathname + location.search);
      closeDeal();
    } else if (!filterSheet.hidden) {
      closeSheet();
    }
  }
});

window.addEventListener('hashchange', readHash);

filtersBtn.addEventListener('click', openSheet);
document.getElementById('navBest').addEventListener('click', () => {
  state.sort = 'best';
  render();
});
document.getElementById('sheetClose').addEventListener('click', closeSheet);
document.getElementById('sheetShow').addEventListener('click', closeSheet);
document.getElementById('sheetClear').addEventListener('click', () => {
  clearAll();
  closeSheet();
});
filterSheet.addEventListener('click', (event) => {
  if (event.target === filterSheet) closeSheet();
});

// ---- boot ----

renderSummary();
readUrl();
render();
readHash();
