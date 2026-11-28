// The "is it really a deal" verdict system (PM spec section 5, five levels).
// Verdicts are assigned by the researcher in the data; this file only maps
// each level to its badge label, sort rank and inline-SVG icon.

export const VERDICTS = {
  'new-low': { label: '★ NEW LOW', rank: 5, icon: 'star' },
  strong: { label: 'STRONG DEAL', rank: 4, icon: 'arrow' },
  decent: { label: 'DECENT', rank: 3, icon: 'check' },
  routine: { label: 'ROUTINE SALE', rank: 2, icon: 'dash' },
  inflated: { label: '⚠ INFLATED', rank: 1, icon: 'warn' },
};

export function verdictOf(deal) {
  return VERDICTS[deal.verdict] ?? VERDICTS.routine;
}

// Inline SVG marks, stroke 2px, 14x14. No emoji anywhere in the UI.
export function verdictIcon(name) {
  const common = 'width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  switch (name) {
    case 'star':
      return `<svg ${common} fill="currentColor" stroke="none"><polygon points="12,2.5 14.9,8.6 21.5,9.4 16.7,13.9 18,20.5 12,17.2 6,20.5 7.3,13.9 2.5,9.4 9.1,8.6"/></svg>`;
    case 'arrow':
      return `<svg ${common}><circle cx="12" cy="12" r="9"/><path d="M12 7v10M8 13l4 4 4-4"/></svg>`;
    case 'check':
      return `<svg ${common}><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.5 2.5L16 9.5"/></svg>`;
    case 'dash':
      return `<svg ${common}><path d="M5 12h14"/></svg>`;
    case 'warn':
      return `<svg ${common}><path d="M12 3 2.5 20h19L12 3z"/><path d="M12 10v4M12 17.5v.5"/></svg>`;
    default:
      return '';
  }
}
