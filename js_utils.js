// js/utils.js — Pure helpers: IST dates, XSS escaping, CSV safety, mobile validation

export function todayIST() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date()); // YYYY-MM-DD in IST
}

export function addDaysIST(days) {
  const base = new Date(`${todayIST()}T12:00:00+05:30`);
  base.setDate(base.getDate() + Number(days || 0));
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(base);
}

export function formatTimeIST(dateObj = new Date()) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short"
  }).format(dateObj);
}

export function escapeHTML(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function csvSafe(value) {
  const s = String(value ?? "").replace(/\r?\n/g, " ");
  const guarded = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${guarded.replace(/"/g, '""')}"`;
}

export function validateIndianMobile(raw) {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return /^[6-9]\d{9}$/.test(digits.slice(2)) ? digits.slice(2) : null;
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return /^[6-9]\d{9}$/.test(digits.slice(1)) ? digits.slice(1) : null;
  }
  return digits.length === 10 && /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

export function extractIndianMobiles(raw) {
  const matches = String(raw ?? "").match(/[6-9]\d{9}/g) || [];
  const unique = [...new Set(matches)];
  return { primary: unique[0] || "", alt: unique.slice(1).join(", ") };
}

export function formatINR(n) {
  return "₹" + Math.round(Number(n) || 0).toLocaleString("en-IN");
}

export function loadExternalScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
}
