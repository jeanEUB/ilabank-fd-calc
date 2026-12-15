// Pulls the BHD fixed deposit rates out of the visible text of ilabank.com/FixedDeposit.
// Expected order per tier: 1 month, 3 months, 6 months, 1 year at maturity, 1 year monthly.
export const TIERS = ["classic", "premium"];
export const KEYS = ["1", "3", "6", "12", "12m"];
const PCT = /(\d{1,2}(?:\.\d{1,3})?)\s*%/g;

function tierRates(text, tier) {
  const marks = [...text.matchAll(/\b(classic|premium)\b/gi)];
  for (let n = 0; n < marks.length; n++) {
    if (marks[n][1].toLowerCase() !== tier) continue;
    const from = marks[n].index;
    const to = n + 1 < marks.length ? marks[n + 1].index : text.length;
    const nums = [...text.slice(from, to).matchAll(PCT)].map((m) => parseFloat(m[1]));
    if (nums.length >= KEYS.length) return nums.slice(0, KEYS.length);
  }
  return null;
}

// Throws if anything looks wrong, so the caller keeps the old rates.
export function parseRates(text, previous) {
  const anchor = text.search(/Rates for Fixed Deposit in BHD/i);
  const body = anchor >= 0 ? text.slice(anchor) : text;
  const out = {};
  for (const tier of TIERS) {
    const nums = tierRates(body, tier);
    if (!nums) throw new Error("Could not find " + KEYS.length + " rates for " + tier);
    out[tier] = {};
    KEYS.forEach((k, i) => {
      const v = nums[i];
      if (!(v > 0 && v <= 20)) throw new Error("Rate out of range for " + tier + " " + k + ": " + v);
      const old = previous && previous[tier] && previous[tier][k];
      if (typeof old === "number" && Math.abs(v - old) > 3) {
        throw new Error("Rate for " + tier + " " + k + " moved from " + old + " to " + v + ", which looks wrong");
      }
      out[tier][k] = v;
    });
  }
  return out;
}
