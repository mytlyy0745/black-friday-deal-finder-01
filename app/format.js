// Money, percentage and check-time formatting for PriceProof.
// Every number shown comes from the deal data; nothing here invents a price.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Format a USD amount exactly as the store recorded it: whole dollars stay
// whole ($499), cents stay two decimals ($799.99). Thousands get a comma.
export function money(amount) {
  const rounded = Math.round(amount * 100) / 100;
  const text = rounded.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return '$' + text;
}

// Whole-dollar saving, e.g. 1700 -> "$1,700". Used in the hero summary bar.
export function moneyWhole(amount) {
  return '$' + Math.round(amount).toLocaleString('en-US');
}

// Discount percent, computed from the two prices (never typed by hand).
export function discountPct(usualPrice, salePrice) {
  return Math.round(((usualPrice - salePrice) / usualPrice) * 100);
}

// Dollar saving, rounded to the cent so float maths never shows $100.989999.
export function saving(usualPrice, salePrice) {
  return Math.round((usualPrice - salePrice) * 100) / 100;
}

// Check time in CST (Asia/Shanghai), 12-hour clock:
// "Nov 28, 2026, 9:40 AM CST". The data stores UTC; the page never prints UTC.
const cstParts = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Shanghai',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

export function fmtChecked(isoString) {
  const parts = {};
  for (const part of cstParts.formatToParts(new Date(isoString))) {
    parts[part.type] = part.value;
  }
  return `${parts.month} ${parts.day}, ${parts.year}, ${parts.hour}:${parts.minute} ${parts.dayPeriod} CST`;
}

// Short form for the compare table: "Nov 28, 9:47 AM CST".
export function fmtCheckedShort(isoString) {
  const parts = {};
  for (const part of cstParts.formatToParts(new Date(isoString))) {
    parts[part.type] = part.value;
  }
  return `${parts.month} ${parts.day}, ${parts.hour}:${parts.minute} ${parts.dayPeriod} CST`;
}

// Time only, e.g. "9:52 AM", for the hero summary bar.
export function fmtTimeOnly(isoString) {
  const parts = {};
  for (const part of cstParts.formatToParts(new Date(isoString))) {
    parts[part.type] = part.value;
  }
  return `${parts.hour}:${parts.minute} ${parts.dayPeriod}`;
}

export { MONTHS };
