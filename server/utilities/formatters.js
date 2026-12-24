/**
 * Shared JSON parsing & currency formatting utilities for the Budgeity AI backend.
 */

export function extractFirstJsonObject(raw) {
  if (typeof raw !== "string") return "";
  const start = raw.indexOf("{");
  if (start === -1) return raw.trim();

  let depth = 0;
  let inString = false;
  let escape = false;

  for (let i = start; i < raw.length; i++) {
    const ch = raw[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === "\\" && inString) {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;

    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        return raw.slice(start, i + 1);
      }
    }
  }

  return raw.slice(start).trim();
}

export function safeParseJson(raw) {
  const cleaned = extractFirstJsonObject(raw);
  return JSON.parse(cleaned);
}

const INDIAN_CURRENCIES = new Set(["INR", "PKR", "BDT", "NPR", "LKR"]);

export function getLocaleForSettings(settings = {}) {
  const language = settings.language || "en";
  const currency = (settings.currency || "INR").toUpperCase();
  const numberSystem = settings.numberSystem || "AUTO";

  if (
    numberSystem === "IN" ||
    (numberSystem === "AUTO" && INDIAN_CURRENCIES.has(currency))
  ) {
    return language === "hi" ? "hi-IN" : "en-IN";
  }

  if (language === "hi") return "hi-IN";
  if (language === "fr") return "fr-FR";
  return "en-US";
}

export function formatMoney(amount, settings = {}) {
  const num = Number(amount);
  const safeNum = Number.isFinite(num) ? num : 0;
  const currency = (settings.currency || "INR").toUpperCase();
  const locale = getLocaleForSettings(settings);

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safeNum);
  } catch {
    const symbol = currency === "INR" ? "₹" : currency === "EUR" ? "€" : currency === "GBP" ? "£" : "$";
    return `${symbol}${safeNum.toFixed(2)}`;
  }
}

export function getLanguageName(lang) {
  if (lang === "hi") return "Hindi";
  if (lang === "fr") return "French";
  return "English";
}

export function getUserLocalDate(settings = {}) {
  if (settings.localDate && /^\d{4}-\d{2}-\d{2}$/.test(settings.localDate)) {
    return settings.localDate;
  }
  const now = new Date();
  if (settings.timezone) {
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: settings.timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(now);
      const y = parts.find((p) => p.type === "year")?.value;
      const m = parts.find((p) => p.type === "month")?.value;
      const d = parts.find((p) => p.type === "day")?.value;
      if (y && m && d) return `${y}-${m}-${d}`;
    } catch {
      // fall through
    }
  }
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
