// js/calculators.js — Pure financial math: exact EMI, Flat↔Reducing IRR, configurable FOIR

export function calculateEMIExact(principal, annualRatePct, tenureMonths) {
  const P = Number(principal);
  const annual = Number(annualRatePct);
  const n = Math.floor(Number(tenureMonths));

  if (!Number.isFinite(P) || P <= 0) return { error: "Enter a loan amount greater than ₹0." };
  if (!Number.isFinite(annual) || annual < 0) return { error: "Interest rate cannot be negative." };
  if (!Number.isFinite(n) || n < 1) return { error: "Tenure must be at least 1 whole month." };

  const r = annual / 12 / 100;
  const emi = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);

  let balance = P;
  let totalInterest = 0;
  const schedule = [];

  for (let m = 1; m <= n; m++) {
    const opening = balance;
    const interest = r === 0 ? 0 : opening * r;
    const isLast = m === n;
    const principalPaid = isLast ? opening : Math.min(opening, emi - interest);
    const instalment = principalPaid + interest;
    const closing = isLast ? 0 : Math.max(0, opening - principalPaid);
    totalInterest += interest;
    schedule.push({ month: m, opening, instalment, principalPaid, interest, closing });
    balance = closing;
  }

  return {
    emi,
    totalInterest,
    totalRepayment: P + totalInterest,
    paisaPer100PerMonth: annual / 12,
    schedule
  };
}

export function flatToReducingAnnual(flatRatePct, tenureMonths) {
  const f = Number(flatRatePct) / 100;
  const n = Math.floor(Number(tenureMonths));
  if (!Number.isFinite(f) || f <= 0 || !Number.isFinite(n) || n < 1) return 0;

  const P = 100;
  const emi = (P * (1 + f * (n / 12))) / n;

  // Bisection on monthly reducing rate r in [0, 0.25] (0% to 300% p.a.)
  let lo = 0;
  let hi = 0.25;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    const pv = mid === 0 ? emi * n : emi * ((1 - Math.pow(1 + mid, -n)) / mid);
    if (pv > P) lo = mid;
    else hi = mid;
  }
  return ((lo + hi) / 2) * 12 * 100;
}

export function calculateFOIR(monthlyIncome, existingEMI, foirPct, annualRatePct, tenureMonths) {
  const inc = Math.max(0, Number(monthlyIncome) || 0);
  const exist = Math.max(0, Number(existingEMI) || 0);
  const foir = Math.min(90, Math.max(10, Number(foirPct) || 50)) / 100;
  const n = Math.max(1, Math.floor(Number(tenureMonths) || 1));
  const r = Math.max(0, Number(annualRatePct) || 0) / 12 / 100;

  const availableEMI = Math.max(0, inc * foir - exist);
  const maxLoan = r === 0
    ? availableEMI * n
    : availableEMI * ((Math.pow(1 + r, n) - 1) / (r * Math.pow(1 + r, n)));
  return { availableEMI, maxLoan };
}
