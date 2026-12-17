const usd2 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const usd0 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const int = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** $1,234.56 — for line items. */
export const money = (n: number) => usd2.format(n);
/** $1,235 — for headline figures. */
export const moneyRounded = (n: number) => usd0.format(n);
/** 40,000 */
export const count = (n: number) => int.format(n);
