import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
import { parseRates } from "./parse-rates.mjs";

const PAGE_URL = "https://ilabank.com/FixedDeposit";
const FILE = new URL("../rates.json", import.meta.url);

const previous = JSON.parse(readFileSync(FILE, "utf8"));
const browser = await chromium.launch();
let text = "";
try {
  const page = await browser.newPage({ locale: "en-US" });
  await page.goto(PAGE_URL, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(3000);
  text = await page.evaluate(() => document.body.innerText);
} finally {
  await browser.close();
}

let rates;
try {
  rates = parseRates(text, previous.rates);
} catch (err) {
  console.error("Update failed, keeping the old rates: " + err.message);
  const i = text.search(/Rates for Fixed Deposit/i);
  console.error("--- page text near the rate table ---");
  console.error(text.slice(Math.max(i, 0), Math.max(i, 0) + 2000));
  process.exit(1);
}

if (JSON.stringify(rates) === JSON.stringify(previous.rates)) {
  console.log("Rates unchanged.");
} else {
  const next = { updated: new Date().toISOString().slice(0, 10), source: PAGE_URL, rates };
  writeFileSync(FILE, JSON.stringify(next, null, 2) + "\n");
  console.log("Rates updated:", JSON.stringify(rates));
}
