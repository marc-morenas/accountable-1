/** Money is whole cents everywhere except on screen and in form fields. */

const whole = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 });
const exact = new Intl.NumberFormat("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatMoney(cents: number): string {
  return `€${(cents % 100 === 0 ? whole : exact).format(cents / 100)}`;
}

/** The same amount as someone would type it: "1250" or "1250.50". */
export function centsToInput(cents: number): string {
  const euros = String(Math.floor(cents / 100));
  return cents % 100 === 0 ? euros : `${euros}.${String(cents % 100).padStart(2, "0")}`;
}

// 1250, 1250.5, 1250,50 or 1,250.50
const AMOUNT = /^(\d+|\d{1,3}(?:,\d{3})+)(?:[.](\d{1,2}))?$/;
const COMMA_DECIMALS = /^(\d+),(\d{1,2})$/;

/** Typed euros as cents, or null if it isn't an amount with up to 2 decimals. */
export function parseMoney(text: string): number | null {
  const typed = text.replace(/^\s*€\s*|\s+$/g, "").trim();
  const match = COMMA_DECIMALS.exec(typed) ?? AMOUNT.exec(typed);
  if (!match) return null;
  const euros = Number(match[1]!.replaceAll(",", ""));
  if (euros >= 1e10) return null;
  // Whole numbers only, so 4.35 can't become 434.99999.
  return euros * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}
