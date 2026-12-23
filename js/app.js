// js/app.js — NEXA FINCARE DSA Loan Desk (Auth, RBAC, Sync, Outcomes, Templates, Lazy Excel/OCR, Reports)
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  getFirestore, collection, doc, getDoc, addDoc, updateDoc, deleteDoc,
  onSnapshot, query, orderBy, where, serverTimestamp, runTransaction, writeBatch
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import {
  OFFICE_NAME, firebaseConfig, CALL_OUTCOMES, LOAN_PRODUCTS,
  resolveProduct, CALL_SCRIPTS, COMMON_QNA, GLOSSARY_TERMS
} from "./config.js";
import {
  todayIST, addDaysIST, escapeHTML, csvSafe,
  validateIndianMobile, extractIndianMobiles, formatINR, loadExternalScript
} from "./utils.js";
import {
  calculateEMIExact, flatToReducingAnnual, calculateFOIR
} from "./calculators.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let currentUser = null;
let userRole = "telecaller";
let leads = [];
let unsubscribeLeads = null;
let currentFilter = "TODAY";
let searchQuery = "";
let reportRange = "ALL";
let pendingBulkRows = [];
let pendingLeadForMsg = null;

// ==================== UI HELPERS ====================
const $ = (id) => document.getElementById(id);

function showToast(msg, isError = false) {
  const el = $("toastBox");
  el.textContent = msg;
  el.className = `fixed top-16 left-1/2 -translate-x-1/2 z-50 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg max-w-xs text-center ${isError ? "bg-rose-700" : "bg-slate-900"}`;
  el.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.add("hidden"), 3000);
}

function setSyncStatus(msg) {
  $("syncStatus").textContent = msg;
}

function populateLoanSelects() {
  const options = LOAN_PRODUCTS.map((p) => `<option value="${escapeHTML(p.name)}">${escapeHTML(p.name)}</option>`).join("");
  ["calcLoanType", "mLoanType", "eLoanType", "cmLoanType"].forEach((id) => {
    const el = $(id);
    if (el) el.innerHTML = options;
  });
}

function renderGuide() {
  $("guideProducts").innerHTML = LOAN_PRODUCTS.map((p) => `
    <details class="border border-slate-200 rounded-xl p-3 bg-slate-50">
      <summary class="font-bold text-sm text-blue-900 cursor-pointer">${escapeHTML(p.name)} (${escapeHTML(p.rateRange)})</summary>
      <div class="mt-2 space-y-1.5 text-xs text-slate-700">
        <p><strong>What:</strong> ${escapeHTML(p.what)}</p>
        <p><strong>Who:</strong> ${escapeHTML(p.who)}</p>
        <p><strong>Eligibility:</strong> ${escapeHTML(p.eligibility)}</p>
        <p><strong>Tenure:</strong> ${escapeHTML(p.tenureRange)}</p>
        <p><strong>Tip:</strong> ${escapeHTML(p.tips)}</p>
        <p class="pt-1 font-semibold text-slate-800">Documents:</p>
        <ul class="list-disc pl-4 space-y-0.5">${p.docsEN.map((d) => `<li>${escapeHTML(d.replace(/^\d+\.\s*/, ""))}</li>`).join("")}</ul>
      </div>
    </details>
  `).join("");

  $("guideScripts").innerHTML = CALL_SCRIPTS.map((s) => `
    <div class="border rounded-xl p-3 bg-white space-y-1">
      <p class="font-bold text-xs text-blue-800">${escapeHTML(s.title)}</p>
      <p class="text-xs text-slate-800">${escapeHTML(s.en)}</p>
      <p class="text-xs text-emerald-800 font-medium">${escapeHTML(s.ta)}</p>
    </div>
  `).join("");

  $("guideQnA").innerHTML = COMMON_QNA.map((item) => `
    <div class="pt-2">
      <p class="font-bold text-xs text-slate-900">${escapeHTML(item.q)}</p>
      <p class="text-xs text-slate-600 mt-0.5">${escapeHTML(item.a)}</p>
    </div>
  `).join("");

  $("guideTerms").innerHTML = GLOSSARY_TERMS.map(([term, def]) => `
    <div class="pt-2 text-xs"><span class="font-bold text-blue-800">${escapeHTML(term)}:</span> ${escapeHTML(def)}</div>
  `).join("");
}

// ==================== AUTH & SYNC ====================
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    currentUser = null;
    if (unsubscribeLeads) { unsubscribeLeads(); unsubscribeLeads = null; }
    $("loginScreen").classList.remove("hidden");
    $("appShell").classList.add("hidden");
    return;
  }

  try {
    const uSnap = await getDoc(doc(db, "users", user.uid));
    const uData = uSnap.exists() ? uSnap.data() : { role: "telecaller", active: true };
    if (uData.active === false) {
      await signOut(auth);
      showToast("Your account is deactivated. Contact Admin.", true);
      return;
    }
    currentUser = user;
    userRole = uData.role === "admin" ? "admin" : "telecaller";
    $("userRoleBadge").textContent = `${userRole.toUpperCase()}`;
    $("loginScreen").classList.add("hidden");
    $("appShell").classList.remove("hidden");
    setSyncStatus(`Live Cloud Sync (${userRole})`);
    startLeadsListener();
  } catch (err) {
    console.error(err);
    showToast("Could not verify user role. Check Firestore rules.", true);
  }
});

function startLeadsListener() {
  if (unsubscribeLeads) unsubscribeLeads();
  const baseCol = collection(db, "dsa_leads");
  const q = userRole === "admin"
    ? query(baseCol, orderBy("updatedAt", "desc"))
    : query(baseCol, where("assignedTo", "==", currentUser.uid), orderBy("updatedAt", "desc"));

  unsubscribeLeads = onSnapshot(q, (snap) => {
    leads = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((l) => l.softDeleted !== true);
    renderLeads();
    renderReport();
  }, (err) => {
    console.error(err);
    // Fallback for Telecaller if composite index not yet created
    setSyncStatus("Sync warning — check connection/index");
    showToast("Could not load leads. Check Firestore rules or index.", true);
  });
}

$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = $("loginEmail").value.trim();
  const pass = $("loginPassword").value;
  const btn = $("loginBtn");
  btn.disabled = true;
  btn.textContent = "Signing in...";
  try {
    await signInWithEmailAndPassword(auth, email, pass);
  } catch (err) {
  console.error("Login error:", err);
  showToast(err.code || err.message, true);
  } finally {
    btn.disabled = false;
    btn.textContent = "Sign In";
  }
});

$("logoutBtn").addEventListener("click", async () => {
  await signOut(auth);
});

// ==================== LEADS RENDER & FILTER ====================
function renderLeads() {
  const container = $("leadList");
  const today = todayIST();
  const q = searchQuery.trim().toLowerCase();

  const filtered = leads.filter((l) => {
    if (q) {
      const hay = `${l.name || ""} ${l.phone || ""} ${l.location || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (currentFilter === "TODAY") {
      return !l.dnd && !["Disbursed", "Closed", "Not Interested"].includes(l.status) &&
        (!l.nextFollowup || l.nextFollowup <= today);
    }
    if (currentFilter === "OVERDUE") {
      return !l.dnd && !["Disbursed", "Closed", "Not Interested"].includes(l.status) &&
        l.nextFollowup && l.nextFollowup < today;
    }
    if (currentFilter === "UPCOMING") {
      return !l.dnd && !["Disbursed", "Closed", "Not Interested"].includes(l.status) &&
        l.nextFollowup && l.nextFollowup > today;
    }
    if (currentFilter === "NEW") return l.status === "New";
    if (currentFilter === "NOT_ANSWERED") return l.status === "Not Answered";
    if (currentFilter === "INTERESTED") return l.status === "Interested";
    if (currentFilter === "DOCS") return l.status === "Documents Received" || l.status === "Docs Received";
    if (currentFilter === "DND") return l.dnd === true;
    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = `<div class="bg-white rounded-2xl p-6 text-center text-slate-500 text-sm">No leads match this view.</div>`;
    return;
  }

  container.innerHTML = filtered.map((l) => {
    const prod = resolveProduct(l.loanType);
    const isDnd = l.dnd === true;
    const isOverdue = !isDnd && l.nextFollowup && l.nextFollowup < today && !["Disbursed", "Closed", "Not Interested"].includes(l.status);
    const cleanNum = escapeHTML(l.phone || "");

    return `
      <div class="bg-white rounded-2xl p-4 shadow-sm border ${isDnd ? "border-rose-300 bg-rose-50/40" : isOverdue ? "border-amber-400" : "border-slate-200"} space-y-3" data-lead-id="${escapeHTML(l.id)}">
        <div class="flex justify-between items-start gap-2">
          <div>
            <h3 class="text-base font-extrabold text-slate-900 flex items-center gap-2 flex-wrap">
              <span>${escapeHTML(l.name || "Unnamed")}</span>
              <button data-action="edit" class="text-xs font-semibold text-blue-600 underline">Edit</button>
              ${isDnd ? '<span class="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-600 text-white">DND</span>' : ""}
              ${isOverdue ? '<span class="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500 text-white">OVERDUE</span>' : ""}
            </h3>
            <p class="text-xs font-semibold text-blue-700">${escapeHTML(prod.name)} • ${formatINR(l.amount)} ${l.bank ? "• " + escapeHTML(l.bank) : ""}</p>
            <p class="text-xs text-slate-500 mt-0.5">${escapeHTML(l.notes || "No remarks yet")}</p>
          </div>
          <span class="text-[11px] font-bold px-2 py-1 rounded-lg bg-slate-100 text-slate-700 shrink-0">${escapeHTML(l.status || "New")}</span>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <button data-action="call" ${isDnd ? "disabled" : ""} class="${isDnd ? "bg-slate-300 text-slate-500 cursor-not-allowed" : "bg-blue-600 text-white active:scale-95"} font-bold py-2.5 rounded-xl text-sm">
            ${isDnd ? "Call Blocked (DND)" : "Call " + cleanNum}
          </button>
          <button data-action="docs" ${isDnd ? "disabled" : ""} class="${isDnd ? "bg-slate-300 text-slate-500 cursor-not-allowed" : "bg-green-600 text-white active:scale-95"} font-bold py-2.5 rounded-xl text-sm">
            Send Docs List
          </button>
        </div>

        <div class="grid grid-cols-3 gap-1.5">
          <button data-action="wa-reminder" ${isDnd ? "disabled" : ""} class="py-1.5 rounded-lg text-xs font-semibold border ${isDnd ? "bg-slate-100 text-slate-400" : "bg-green-50 text-green-800 border-green-200"}">Reminder</button>
          <button data-action="wa-callback" ${isDnd ? "disabled" : ""} class="py-1.5 rounded-lg text-xs font-semibold border ${isDnd ? "bg-slate-100 text-slate-400" : "bg-slate-50 text-slate-700"}">WA Msg</button>
          <button data-action="sms-callback" ${isDnd ? "disabled" : ""} class="py-1.5 rounded-lg text-xs font-semibold border ${isDnd ? "bg-slate-100 text-slate-400" : "bg-blue-50 text-blue-800 border-blue-200"}">SMS Msg</button>
        </div>

        <div class="grid grid-cols-3 sm:grid-cols-5 gap-1.5 pt-1">
          <button data-action="outcome" data-status="Interested" data-days="1" class="bg-emerald-600 text-white font-bold py-2 rounded-lg text-[11px] active:scale-95">Interested</button>
          <button data-action="outcome" data-status="Not Answered" data-days="1" class="bg-slate-600 text-white font-bold py-2 rounded-lg text-[11px] active:scale-95">Not Answered</button>
          <button data-action="outcome" data-status="Decide Later" data-days="3" class="bg-amber-400 text-amber-950 font-bold py-2 rounded-lg text-[11px] active:scale-95">Decide (3d)</button>
          <button data-action="outcome" data-status="Future Requirement" data-days="30" class="bg-sky-500 text-white font-bold py-2 rounded-lg text-[11px] active:scale-95">Future (30d)</button>
          <button data-action="outcome" data-status="Not Interested" data-days="0" class="bg-rose-500 text-white font-bold py-2 rounded-lg text-[11px] active:scale-95">Not Interested</button>
        </div>

        <div class="flex justify-between items-center text-[11px] text-slate-500 pt-1 border-t">
          <span>Follow-up: <b>${escapeHTML(l.nextFollowup || "—")}</b> • Attempts: <b>${Number(l.attemptCount || 0)}</b></span>
          ${isDnd
            ? (userRole === "admin" ? `<button data-action="remove-dnd" class="text-blue-600 font-semibold">Lift DND</button>` : `<span class="text-rose-600 font-semibold">Consent Opt-out</span>`)
            : `<button data-action="mark-dnd" class="text-rose-600 font-semibold">Mark DND</button>`}
        </div>
      </div>
    `;
  }).join("");
}

// Delegated click handler on leadList (no inline onclick strings!)
$("leadList").addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const card = btn.closest("[data-lead-id]");
  const id = card?.dataset.leadId;
  const l = leads.find((x) => x.id === id);
  if (!l) return;

  const action = btn.dataset.action;
  if (action === "edit") return openEditLeadModal(l);
  if (action === "call") {
    if (l.dnd) return showToast("Communication blocked: customer is DND.", true);
    window.location.href = `tel:+91${l.phone}`;
    return;
  }
  if (action === "docs") return openMessagePreview(l, "DOCS");
  if (action === "wa-reminder") return openMessagePreview(l, "REMINDER");
  if (action === "wa-callback") return openMessagePreview(l, "CALLBACK_WA");
  if (action === "sms-callback") return openMessagePreview(l, "CALLBACK_SMS");
  if (action === "mark-dnd") return openDndModal(l);
  if (action === "remove-dnd") {
    await updateLead(l.id, { dnd: false, dndLiftReason: "Admin lifted", dndUpdatedAt: serverTimestamp() });
    showToast("DND lifted by Admin");
    return;
  }
  if (action === "outcome") {
    const status = btn.dataset.status;
    const days = Number(btn.dataset.days || 0);
    await handleOutcome(l, status, days);
  }
});

async function updateLead(id, patch) {
  await updateDoc(doc(db, "dsa_leads", id), {
    ...patch,
    updatedAt: serverTimestamp(),
    modifiedBy: currentUser?.uid || ""
  });
}

async function handleOutcome(l, status, daysAhead) {
  if (status === "Not Answered") {
    const attempts = Number(l.attemptCount || 0) + 1;
    await updateLead(l.id, {
      status: "Not Answered",
      attemptCount: attempts,
      nextFollowup: addDaysIST(daysAhead)
    });
    showToast(`Not Answered (Attempt #${attempts})`);
    if (!l.dnd) openMessagePreview(l, "CALLBACK_WA");
    return;
  }
  if (status === "Not Interested") {
    await updateLead(l.id, { status: "Not Interested", nextFollowup: "" });
    showToast("Marked Not Interested");
    return;
  }
  if (status === "Interested") {
    openInterestedModal(l, daysAhead);
    return;
  }
  const follow = addDaysIST(daysAhead);
  await updateLead(l.id, { status, nextFollowup: follow });
  showToast(`Marked ${status} (Next: ${follow})`);
}

// ==================== MODALS: INTERESTED / EDIT / DND / MESSAGE PREVIEW ====================
let activeModalLead = null;

function openInterestedModal(l, daysAhead) {
  activeModalLead = { lead: l, daysAhead };
  const prod = resolveProduct(l.loanType);
  $("cmLoanType").value = prod.name;
  $("cmLoanAmount").value = l.amount || "";
  $("cmFollowup").value = addDaysIST(daysAhead);
  $("cmNote").value = "";
  $("interestedModal").classList.remove("hidden");
}

$("interestedCancelBtn").addEventListener("click", () => $("interestedModal").classList.add("hidden"));
$("interestedSaveBtn").addEventListener("click", async () => {
  if (!activeModalLead) return;
  const { lead } = activeModalLead;
  const note = $("cmNote").value.trim();
  const patch = {
    status: "Interested",
    loanType: $("cmLoanType").value,
    amount: Number($("cmLoanAmount").value) || 0,
    nextFollowup: $("cmFollowup").value || addDaysIST(1)
  };
  if (note) patch.notes = lead.notes ? `${lead.notes} | ${note}` : note;
  await updateLead(lead.id, patch);
  $("interestedModal").classList.add("hidden");
  showToast("Saved as Interested");
});

function openDndModal(l) {
  activeModalLead = l;
  $("dndReason").value = "";
  $("dndModal").classList.remove("hidden");
}
$("dndCancelBtn").addEventListener("click", () => $("dndModal").classList.add("hidden"));
$("dndConfirmBtn").addEventListener("click", async () => {
  if (!activeModalLead) return;
  await updateLead(activeModalLead.id, {
    dnd: true,
    dndDate: todayIST(),
    dndReason: $("dndReason").value.trim() || "Customer requested opt-out"
  });
  $("dndModal").classList.add("hidden");
  showToast("Customer marked DND (independent of status)");
});

function openEditLeadModal(l) {
  $("eLeadId").value = l.id;
  $("eName").value = l.name || "";
  $("ePhone").value = l.phone || "";
  $("eLocation").value = l.location || "";
  $("eLoanType").value = resolveProduct(l.loanType).name;
  $("eStatus").value = l.status || "New";
  $("eFollowup").value = l.nextFollowup || todayIST();
  $("eAmount").value = l.amount || 0;
  $("eSanctioned").value = l.sanctionedAmount || 0;
  $("eDisbursed").value = l.disbursedAmount || 0;
  $("eBank").value = l.bank || "";
  $("eNotes").value = l.notes || "";
  $("editLeadModal").classList.remove("hidden");
}
$("editCancelBtn").addEventListener("click", () => $("editLeadModal").classList.add("hidden"));
$("editSaveBtn").addEventListener("click", async () => {
  const id = $("eLeadId").value;
  const name = $("eName").value.trim();
  const phone = validateIndianMobile($("ePhone").value);
  if (!name || !phone) return showToast("Enter a valid name and 10-digit Indian mobile.", true);
  // Note: NEVER overwrite l.dnd here — DND is managed independently!
  await updateLead(id, {
    name,
    phone,
    location: $("eLocation").value.trim(),
    loanType: $("eLoanType").value,
    status: $("eStatus").value,
    nextFollowup: $("eFollowup").value || "",
    amount: Number($("eAmount").value) || 0,
    sanctionedAmount: Number($("eSanctioned").value) || 0,
    disbursedAmount: Number($("eDisbursed").value) || 0,
    bank: $("eBank").value.trim(),
    notes: $("eNotes").value.trim()
  });
  $("editLeadModal").classList.add("hidden");
  showToast("Lead updated");
});

$("editDeleteBtn").addEventListener("click", async () => {
  const id = $("eLeadId").value;
  if (!id) return;
  // Soft delete for safety
  await updateLead(id, { softDeleted: true, deletedAt: serverTimestamp(), deletedBy: currentUser.uid });
  $("editLeadModal").classList.add("hidden");
  showToast("Lead moved to trash (soft-deleted)");
});

// Add New Lead (with atomic phoneRegistry duplicate lock)
$("openAddLeadBtn").addEventListener("click", () => $("leadModal").classList.remove("hidden"));
$("addLeadCancelBtn").addEventListener("click", () => $("leadModal").classList.add("hidden"));
$("addLeadSaveBtn").addEventListener("click", async () => {
  const name = $("mName").value.trim();
  const phone = validateIndianMobile($("mPhone").value);
  if (!name || !phone) return showToast("Enter a valid customer name and 10-digit mobile.", true);

  const btn = $("addLeadSaveBtn");
  btn.disabled = true;
  try {
    await runTransaction(db, async (tx) => {
      const phoneRef = doc(db, "dsa_phone_index", phone);
      const phoneSnap = await tx.get(phoneRef);
      if (phoneSnap.exists() && phoneSnap.data().active !== false) {
        throw new Error("DUPLICATE_PHONE");
      }
      const newRef = doc(collection(db, "dsa_leads"));
      tx.set(newRef, {
        name,
        phone,
        location: $("mLocation").value.trim(),
        loanType: $("mLoanType").value,
        amount: Number($("mAmount").value) || 0,
        bank: $("mBank").value.trim(),
        notes: $("mNotes").value.trim(),
        status: "New",
        dnd: false,
        attemptCount: 0,
        nextFollowup: todayIST(),
        assignedTo: currentUser.uid,
        createdBy: currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        softDeleted: false
      });
      tx.set(phoneRef, { leadId: newRef.id, active: true, updatedAt: serverTimestamp() });
    });
    ["mName", "mPhone", "mLocation", "mAmount", "mBank", "mNotes"].forEach((id) => ($(id).value = ""));
    $("leadModal").classList.add("hidden");
    showToast("Lead saved");
  } catch (err) {
    if (err.message === "DUPLICATE_PHONE") showToast("Duplicate! This mobile number already exists.", true);
    else showToast("Could not save lead. Check internet connection.", true);
  } finally {
    btn.disabled = false;
  }
});

// ==================== WHATSAPP / SMS MESSAGE PREVIEW ====================
function buildMessageText(l, mode, lang = "EN") {
  const prod = resolveProduct(l.loanType);
  if (mode === "DOCS") {
    const list = (lang === "TA" ? prod.docsTA : prod.docsEN).join("\n");
    return lang === "TA"
      ? `வணக்கம் ${l.name}, *${OFFICE_NAME}* சார்பாக தொடர்பு கொள்கிறோம்.\n\nஉங்கள் *${prod.name}* (${formatINR(l.amount)}) விண்ணப்பத்திற்கு தேவையான ஆவணங்கள்:\n\n${list}`
      : `Vanakkam ${l.name}, greetings from *${OFFICE_NAME}*.\n\nPlease share these documents for your *${prod.name}* (${formatINR(l.amount)}):\n\n${list}`;
  }
  if (mode === "REMINDER") {
    return lang === "TA"
      ? `வணக்கம் ${l.name}, *${OFFICE_NAME}* நினைவூட்டல்: உங்கள் *${prod.name}* ஆவணங்களை அனுப்பினால் உடனே பரிசீலனை தொடங்கலாம்.`
      : `Vanakkam ${l.name}, gentle reminder from *${OFFICE_NAME}* to share your pending documents for your *${prod.name}* application.`;
  }
  return lang === "TA"
    ? `வணக்கம் ${l.name}, *${OFFICE_NAME}* சார்பாக லோன் தேவைக்காக அழைத்தோம். மீண்டும் அழைக்க உங்களுக்கு வசதியான நேரத்தை தெரிவிக்கவும்.`
    : `Vanakkam ${l.name}, we are calling from ${OFFICE_NAME} regarding your loan requirements. Please provide your convenient time to call back and we will call you again.`;
}

function openMessagePreview(l, mode) {
  if (l.dnd) return showToast("Communication blocked: customer is DND.", true);
  pendingLeadForMsg = { lead: l, mode, lang: "EN" };
  $("msgModalTitle").textContent = `${mode.includes("SMS") ? "SMS" : "WhatsApp"} Preview — ${l.name}`;
  $("msgPreviewText").value = buildMessageText(l, mode, "EN");
  $("msgModal").classList.remove("hidden");
}

$("msgLangEN").addEventListener("click", () => {
  if (!pendingLeadForMsg) return;
  pendingLeadForMsg.lang = "EN";
  $("msgPreviewText").value = buildMessageText(pendingLeadForMsg.lead, pendingLeadForMsg.mode, "EN");
});
$("msgLangTA").addEventListener("click", () => {
  if (!pendingLeadForMsg) return;
  pendingLeadForMsg.lang = "TA";
  $("msgPreviewText").value = buildMessageText(pendingLeadForMsg.lead, pendingLeadForMsg.mode, "TA");
});
$("msgCancelBtn").addEventListener("click", () => $("msgModal").classList.add("hidden"));
$("msgSendWA").addEventListener("click", () => {
  if (!pendingLeadForMsg) return;
  const text = $("msgPreviewText").value;
  const phone = pendingLeadForMsg.lead.phone;
  $("msgModal").classList.add("hidden");
  window.open(`https://wa.me/91${phone}?text=${encodeURIComponent(text)}`, "_blank");
});
$("msgSendSMS").addEventListener("click", () => {
  if (!pendingLeadForMsg) return;
  const text = $("msgPreviewText").value;
  const phone = pendingLeadForMsg.lead.phone;
  $("msgModal").classList.add("hidden");
  window.location.href = `sms:+91${phone}?body=${encodeURIComponent(text)}`;
});

// ==================== CALCULATORS ====================
function updateEMICalc() {
  const res = calculateEMIExact($("emiAmount").value, $("emiRate").value, $("emiMonths").value);
  if (res.error) {
    $("outEMI").textContent = "—";
    $("outInterest").textContent = "—";
    $("outTotal").textContent = "—";
    $("outPaisa").textContent = res.error;
    $("scheduleBody").innerHTML = "";
    return;
  }
  $("outEMI").textContent = formatINR(res.emi);
  $("outInterest").textContent = formatINR(res.totalInterest);
  $("outTotal").textContent = formatINR(res.totalRepayment);
  $("outPaisa").textContent = `₹${res.paisaPer100PerMonth.toFixed(2)} (${Math.round(res.paisaPer100PerMonth * 100)} Paisa)`;
  $("scheduleBody").innerHTML = res.schedule.map((r) => `
    <tr>
      <td class="p-2 text-left">${r.month}</td>
      <td class="p-2">${Math.round(r.opening).toLocaleString("en-IN")}</td>
      <td class="p-2">${Math.round(r.principalPaid).toLocaleString("en-IN")}</td>
      <td class="p-2">${Math.round(r.interest).toLocaleString("en-IN")}</td>
      <td class="p-2 font-semibold">${Math.round(r.closing).toLocaleString("en-IN")}</td>
    </tr>
  `).join("");
  updateFOIRCalc();
}

function updateFOIRCalc() {
  const { availableEMI, maxLoan } = calculateFOIR(
    $("foirIncome").value, $("foirExisting").value, $("foirPct").value,
    $("emiRate").value, $("emiMonths").value
  );
  $("outFoirEMI").textContent = `${formatINR(availableEMI)} / mo`;
  $("outFoirLoan").textContent = formatINR(maxLoan);
}

function updateFlatConv() {
  const red = flatToReducingAnnual($("flatRate").value, $("emiMonths").value);
  $("outReducing").textContent = `${red.toFixed(2)}%`;
}

$("calcLoanType").addEventListener("change", () => {
  const p = resolveProduct($("calcLoanType").value);
  $("emiAmount").value = p.defaultAmount;
  $("emiRate").value = p.defaultRate;
  $("emiMonths").value = p.defaultMonths;
  updateEMICalc();
  updateFlatConv();
});
["emiAmount", "emiRate", "emiMonths"].forEach((id) => $(id).addEventListener("input", () => {
  updateEMICalc();
  updateFlatConv();
}));
["foirIncome", "foirExisting", "foirPct"].forEach((id) => $(id).addEventListener("input", updateFOIRCalc));
$("flatRate").addEventListener("input", updateFlatConv);
$("toggleScheduleBtn").addEventListener("click", () => $("scheduleWrap").classList.toggle("hidden"));
$("shareEmiBtn").addEventListener("click", () => {
  const msg = `${OFFICE_NAME} — Indicative Loan Estimate (${$("calcLoanType").value})\nAmount: ${formatINR($("emiAmount").value)}\nRate: ${$("emiRate").value}% p.a. (${$("outPaisa").textContent})\nTenure: ${$("emiMonths").value} months\nApprox. EMI: ${$("outEMI").textContent}/month\n\nNote: Final approval & rate depend on lender policy & CIBIL.`;
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
});

// ==================== REPORT & SAFE CSV EXPORT ====================
function renderReport() {
  const today = todayIST();
  const total = leads.length;
  const newCnt = leads.filter((l) => l.status === "New").length;
  const interested = leads.filter((l) => l.status === "Interested").length;
  const notAns = leads.filter((l) => l.status === "Not Answered").length;
  const notInt = leads.filter((l) => l.status === "Not Interested").length;
  const overdue = leads.filter((l) => !l.dnd && l.nextFollowup && l.nextFollowup < today && !["Disbursed", "Closed", "Not Interested"].includes(l.status)).length;
  const docs = leads.filter((l) => ["Documents Received", "Docs Received"].includes(l.status)).length;
  const logged = leads.filter((l) => ["Logged In", "Sanctioned"].includes(l.status)).length;
  const disbLeads = leads.filter((l) => l.status === "Disbursed");
  const actualDisbSum = disbLeads.reduce((s, l) => s + (Number(l.disbursedAmount) || 0), 0);
  const convPct = total > 0 ? ((disbLeads.length / total) * 100).toFixed(1) : "0.0";

  $("reportCards").innerHTML = `
    <div class="bg-slate-50 border rounded-xl p-3"><p class="text-xs text-slate-600">Total Leads</p><p class="text-2xl font-extrabold">${total}</p></div>
    <div class="bg-blue-50 border border-blue-200 rounded-xl p-3"><p class="text-xs text-blue-800">New</p><p class="text-2xl font-extrabold text-blue-900">${newCnt}</p></div>
    <div class="bg-amber-50 border border-amber-300 rounded-xl p-3"><p class="text-xs text-amber-800">Overdue</p><p class="text-2xl font-extrabold text-amber-900">${overdue}</p></div>
    <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-3"><p class="text-xs text-emerald-800">Interested</p><p class="text-2xl font-extrabold text-emerald-900">${interested}</p></div>
    <div class="bg-slate-100 border border-slate-300 rounded-xl p-3"><p class="text-xs text-slate-700">Not Answered</p><p class="text-2xl font-extrabold text-slate-900">${notAns}</p></div>
    <div class="bg-rose-50 border border-rose-200 rounded-xl p-3"><p class="text-xs text-rose-800">Not Interested</p><p class="text-2xl font-extrabold text-rose-900">${notInt}</p></div>
    <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-3"><p class="text-xs text-emerald-800">Docs Recd</p><p class="text-2xl font-extrabold text-emerald-900">${docs}</p></div>
    <div class="bg-indigo-50 border border-indigo-200 rounded-xl p-3"><p class="text-xs text-indigo-800">Logged In</p><p class="text-2xl font-extrabold text-indigo-900">${logged}</p></div>
    <div class="col-span-2 bg-purple-50 border border-purple-200 rounded-xl p-3 flex justify-between items-center">
      <div><p class="text-xs text-purple-800 font-semibold">Disbursed (${disbLeads.length} • ${convPct}%)</p><p class="text-[11px] text-purple-700">Actual disbursed sum</p></div>
      <p class="text-lg font-extrabold text-purple-900">${formatINR(actualDisbSum)}</p>
    </div>
  `;
}

$("exportCsvBtn").addEventListener("click", () => {
  if (userRole !== "admin") return showToast("Only Admin can export CSV backups.", true);
  const headers = ["Name", "Phone", "Location", "Loan Type", "Requested Amount", "Sanctioned Amount", "Disbursed Amount", "Bank", "Status", "DND", "Next Followup", "Notes"];
  const rows = leads.map((l) => [
    l.name, l.phone, l.location, l.loanType, l.amount || 0, l.sanctionedAmount || 0, l.disbursedAmount || 0,
    l.bank, l.status, l.dnd ? "YES" : "NO", l.nextFollowup, l.notes
  ].map(csvSafe).join(","));
  const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `nexa_fincare_leads_${todayIST()}.csv`;
  a.click();
});

// ==================== LAZY-LOADED EXCEL / CSV / OCR IMPORT ====================
$("sampleExcelBtn").addEventListener("click", async () => {
  await loadExternalScript("https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js");
  const sample = [
    { "Customer Name": "MUTHURAMALINGAM", "Contact No": "8248675141", "Location": "MADURAI", "Loan Type": "Personal Loan", "Amount": "300000" }
  ];
  const ws = window.XLSX.utils.json_to_sheet(sample);
  const wb = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(wb, ws, "Lead Master");
  window.XLSX.writeFile(wb, "NEXA_FINCARE_Lead_Template.xlsx");
});

$("bulkFileInput").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    $("importStatus").textContent = "Loading Excel reader...";
    $("importStatus").classList.remove("hidden");
    await loadExternalScript("https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js");
    const buf = await file.arrayBuffer();
    const wb = window.XLSX.read(new Uint8Array(buf), { type: "array" });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = window.XLSX.utils.sheet_to_json(sheet, { defval: "" });
    const existing = new Set(leads.map((l) => l.phone));
    const seen = new Set();
    pendingBulkRows = [];
    let dups = 0, invalid = 0;

    rows.forEach((r) => {
      const lower = {};
      Object.keys(r).forEach((k) => { lower[k.trim().toLowerCase()] = String(r[k]).trim(); });
      const name = lower["customer name"] || lower["name"] || "";
      const rawPhone = lower["contact no"] || lower["phone"] || lower["mobile"] || "";
      const { primary: phone } = extractIndianMobiles(rawPhone);
      if (!phone || !validateIndianMobile(phone)) { invalid++; return; }
      if (existing.has(phone) || seen.has(phone)) { dups++; return; }
      seen.add(phone);
      const prod = resolveProduct(lower["loan type"] || lower["product"]);
      pendingBulkRows.push({
        name: name || `Customer ${phone.slice(-4)}`,
        phone,
        location: lower["location"] || lower["area"] || "",
        loanType: prod.name,
        amount: Number(String(lower["amount"] || "0").replace(/[^\d.]/g, "")) || 0
      });
    });

    $("importStatus").textContent = `Ready: ${pendingBulkRows.length} new | ${dups} duplicates skipped | ${invalid} invalid skipped`;
    $("bulkConfirmBtn").classList.toggle("hidden", pendingBulkRows.length === 0);
  } catch (err) {
    showToast("Could not read file.", true);
  } finally {
    e.target.value = "";
  }
});

$("ocrFileInput").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    $("importStatus").textContent = "Loading OCR engine (first time takes ~10s)...";
    $("importStatus").classList.remove("hidden");
    await loadExternalScript("https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js");
    const result = await window.Tesseract.recognize(file, "eng", {
      logger: (m) => {
        if (m.status === "recognizing text") {
          $("importStatus").textContent = `Scanning screenshot: ${Math.round(m.progress * 100)}%`;
        }
      }
    });
    const lines = result.data.text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const existing = new Set(leads.map((l) => l.phone));
    const seen = new Set();
    pendingBulkRows = [];
    lines.forEach((line) => {
      const { primary: phone } = extractIndianMobiles(line);
      if (!phone || existing.has(phone) || seen.has(phone)) return;
      seen.add(phone);
      let name = (line.split(phone)[0] || "")
        .replace(/\b\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}\b/g, " ")
        .replace(/[^A-Za-z\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      const words = name.split(" ");
      while (words.length > 1 && words[0].length <= 2) words.shift();
      name = words.join(" ").trim();
      pendingBulkRows.push({
        name: name.length >= 2 ? name : `Customer ${phone.slice(-4)}`,
        phone,
        location: "",
        loanType: "Personal Loan",
        amount: 0
      });
    });
    $("importStatus").textContent = `OCR ready: ${pendingBulkRows.length} leads found. Please verify names after upload.`;
    $("bulkConfirmBtn").classList.toggle("hidden", pendingBulkRows.length === 0);
  } catch (err) {
    showToast("OCR failed. Try a clearer image.", true);
  } finally {
    e.target.value = "";
  }
});

$("bulkConfirmBtn").addEventListener("click", async () => {
  if (!pendingBulkRows.length) return;
  const btn = $("bulkConfirmBtn");
  btn.disabled = true;
  btn.textContent = "Uploading...";
  let saved = 0;
  try {
    const batch = writeBatch(db);
    pendingBulkRows.forEach((r) => {
      const ref = doc(collection(db, "dsa_leads"));
      batch.set(ref, {
        ...r,
        bank: "",
        notes: "Imported",
        status: "New",
        dnd: false,
        attemptCount: 0,
        nextFollowup: todayIST(),
        assignedTo: currentUser.uid,
        createdBy: currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        softDeleted: false
      });
      saved++;
    });
    await batch.commit();
    pendingBulkRows = [];
    btn.classList.add("hidden");
    $("importStatus").textContent = `Uploaded ${saved} leads successfully.`;
    showToast(`Uploaded ${saved} leads`);
  } catch (err) {
    showToast("Bulk upload failed. Try again.", true);
  } finally {
    btn.disabled = false;
    btn.textContent = "Upload New Leads to Cloud";
  }
});

// ==================== NAV, FILTER & SEARCH ====================
document.querySelectorAll(".filter-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    currentFilter = btn.dataset.filter;
    document.querySelectorAll(".filter-chip").forEach((b) => {
      const active = b.dataset.filter === currentFilter;
      b.className = active
        ? "filter-chip shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold bg-blue-700 text-white"
        : "filter-chip shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold bg-white text-slate-700 border";
    });
    renderLeads();
  });
});

let searchTimer;
$("searchInput").addEventListener("input", (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    searchQuery = e.target.value;
    renderLeads();
  }, 150);
});

["calls", "emi", "guide", "report"].forEach((tab) => {
  $(`nav-${tab}`).addEventListener("click", () => {
    ["calls", "emi", "guide", "report"].forEach((t) => {
      $(`tab-${t}`).classList.toggle("hidden", t !== tab);
      $(`nav-${t}`).className = t === tab ? "tab-active py-2.5 text-xs font-bold" : "py-2.5 text-xs font-bold text-slate-600";
    });
  });
});

populateLoanSelects();
renderGuide();
updateEMICalc();
updateFlatConv();
