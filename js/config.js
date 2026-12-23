// js/config.js — Centralized Firebase config, 9 Loan Products, Checklists (EN/TA), Scripts & Glossary

export const OFFICE_NAME = "NEXA FINCARE";

export const firebaseConfig = {
  apiKey: "AIzaSyDAebpEFb8zurOv3jzVHFkIgJnaA--p7Kg",
  authDomain: "dsa-loan-desk.firebaseapp.com",
  projectId: "dsa-loan-desk",
  storageBucket: "dsa-loan-desk.firebasestorage.app",
  messagingSenderId: "819916646114",
  appId: "1:819916646114:web:6f8805ff632ab68f69e0bb"
};

export const CALL_OUTCOMES = [
  { id: "New", label: "New", days: 0, color: "bg-slate-100 text-slate-700" },
  { id: "Not Answered", label: "Not Answered", days: 1, color: "bg-slate-600 text-white" },
  { id: "Interested", label: "Interested", days: 1, color: "bg-emerald-600 text-white" },
  { id: "Decide Later", label: "Decide Later", days: 3, color: "bg-amber-400 text-amber-950" },
  { id: "Future Requirement", label: "Future Req", days: 30, color: "bg-sky-500 text-white" },
  { id: "Not Interested", label: "Not Interested", days: 0, color: "bg-rose-500 text-white" },
  { id: "Documents Received", label: "Docs Received", days: 1, color: "bg-emerald-100 text-emerald-900" },
  { id: "Logged In", label: "Logged In", days: 2, color: "bg-indigo-100 text-indigo-900" },
  { id: "Sanctioned", label: "Sanctioned", days: 2, color: "bg-violet-100 text-violet-900" },
  { id: "Disbursed", label: "Disbursed", days: 0, color: "bg-purple-600 text-white" },
  { id: "Closed", label: "Closed", days: 0, color: "bg-slate-200 text-slate-700" }
];

export const LOAN_PRODUCTS = [
  {
    id: "pl",
    name: "Personal Loan",
    short: "PL",
    aliases: ["personal loan (pl)", "personal loan", "pl"],
    defaultAmount: 300000,
    defaultRate: 14,
    defaultMonths: 36,
    rateRange: "10.5% – 24% p.a. (indicative)",
    tenureRange: "12 – 60 months",
    what: "Unsecured loan for personal, medical, marriage, or emergency needs without collateral.",
    who: "Salaried employees with regular bank salary credit.",
    eligibility: "Minimum 6–12 months job stability, bank salary, acceptable CIBIL score.",
    tips: "Never promise approval before checking salary, existing EMIs, and CIBIL score.",
    docsEN: [
      "1. Aadhaar Card", "2. PAN Card", "3. Photograph",
      "4. Salary Slips – Last 6 Months", "5. Salary Bank Account Statement – Last 1 Year",
      "6. Personal Email ID", "7. Official Email ID", "8. Mobile Number",
      "9. Reference Person's Contact Number", "10. Company ID Card",
      "11. Company Appointment Letter", "12. Employment Vintage Proof"
    ],
    docsTA: [
      "1. ஆதார் அட்டை", "2. பான் அட்டை", "3. புகைப்படம்",
      "4. கடந்த 6 மாத சம்பள ரசீதுகள்", "5. கடந்த 1 வருட சம்பள வங்கி அறிக்கை",
      "6. தனிப்பட்ட மின்னஞ்சல் முகவரி", "7. அலுவலக மின்னஞ்சல் முகவரி", "8. கைபேசி எண்",
      "9. பரிந்துரையாளர் தொடர்பு எண்", "10. நிறுவன அடையாள அட்டை",
      "11. பணி நியமனக் கடிதம்", "12. பணி அனுபவச் சான்று"
    ]
  },
  {
    id: "bl",
    name: "Business Loan",
    short: "BL",
    aliases: ["business / sme loan", "business loan", "sme loan", "bl"],
    defaultAmount: 500000,
    defaultRate: 15,
    defaultMonths: 36,
    rateRange: "13% – 24% p.a. (indicative)",
    tenureRange: "12 – 60 months",
    what: "Working capital or expansion loan for shops, traders, and MSMEs.",
    who: "Self-employed business owners with GST/Udyam registration.",
    eligibility: "2–3 years business vintage, active bank turnover, ITR & GST returns.",
    tips: "Ask about monthly turnover and current account banking before quoting eligibility.",
    docsEN: [
      "1. Applicant Aadhaar Card", "2. PAN Card", "3. Photograph",
      "4. Udyam Registration Certificate", "5. GST Registration Certificate",
      "6. GST Returns – Last 2 Years", "7. Income Tax Returns (ITR) – Last 3 Years",
      "8. Current Account Bank Statement", "9. Savings Account Bank Statement"
    ],
    docsTA: [
      "1. விண்ணப்பதாரர் ஆதார் அட்டை", "2. பான் அட்டை", "3. புகைப்படம்",
      "4. உதயம் பதிவுச் சான்றிதழ்", "5. ஜி.எஸ்.டி பதிவுச் சான்றிதழ்",
      "6. கடந்த 2 வருட ஜி.எஸ்.டி ரிட்டன்ஸ்", "7. கடந்த 3 வருட வருமான வரி கணக்கு (ITR)",
      "8. நடப்பு கணக்கு வங்கி அறிக்கை", "9. சேமிப்பு கணக்கு வங்கி அறிக்கை"
    ]
  },
  {
    id: "hl",
    name: "Housing Loan",
    short: "HL",
    aliases: ["home loan (hl)", "housing loan", "home loan", "hl"],
    defaultAmount: 2500000,
    defaultRate: 9.0,
    defaultMonths: 240,
    rateRange: "8.5% – 11.5% p.a. (indicative)",
    tenureRange: "5 – 30 years",
    what: "Long-term loan to construct, renovate, or buy a residential house.",
    who: "Salaried and self-employed individuals with clear property title.",
    eligibility: "Stable income, good CIBIL, approved plan, clear EC & parent documents.",
    tips: "Clarify that LTV is typically ~75%–90% of property value depending on lender.",
    docsEN: [
      "1. Applicant Aadhaar Card", "2. PAN Card", "3. Photographs – 2 Nos.",
      "4. Bank Statement – Last 1 Year", "5. Building Plan Approval",
      "6. Property Documents", "7. Chain Documents (Parent Documents)",
      "8. Patta", "9. FMS", "10. Pathway Document",
      "11. Encumbrance Certificate (EC) – From 01.01.1987 to Date",
      "12. Business Proof / Salary Proof"
    ],
    docsTA: [
      "1. விண்ணப்பதாரர் ஆதார் அட்டை", "2. பான் அட்டை", "3. புகைப்படங்கள் – 2",
      "4. கடந்த 1 வருட வங்கி அறிக்கை", "5. கட்டிட வரைபட அனுமதி",
      "6. சொத்து ஆவணங்கள்", "7. மூல ஆவணங்கள் / தாய் பத்திரம்",
      "8. பட்டா", "9. எப்.எம்.எஸ் / எப்.எம்.பி", "10. பாதை ஆவணம்",
      "11. வில்லங்கச் சான்றிதழ் (EC) – 01.01.1987 முதல் இன்று வரை",
      "12. தொழில் சான்று / சம்பளச் சான்று"
    ]
  },
  {
    id: "purchase",
    name: "Purchase Loan",
    short: "PUR",
    aliases: ["purchase loan", "property purchase"],
    defaultAmount: 1500000,
    defaultRate: 10.5,
    defaultMonths: 120,
    rateRange: "9.0% – 13.0% p.a. (indicative)",
    tenureRange: "3 – 20 years",
    what: "Loan for purchasing an existing residential/commercial property from a seller.",
    who: "Salaried or business buyers with a co-applicant and sale agreement.",
    eligibility: "Clear seller title, co-applicant KYC, tax receipt, and down-payment capacity.",
    tips: "Always confirm seller Aadhaar/PAN and latest property tax receipt are available.",
    docsEN: [
      "1. Applicant Aadhaar Card", "2. Co-applicant Aadhaar Card", "3. Photographs",
      "4. Seller's Aadhaar Card and PAN Card", "5. Latest Property Tax Receipt",
      "6. Business Proof", "7. Seller's Property Documents",
      "8. Bank Statement – Last 1 Year", "9. Sale Agreement",
      "10. Chain Documents (Parent Documents)", "11. Patta",
      "12. Field Measurement Book (FMB)",
      "13. Encumbrance Certificate (EC) – From 01.01.1987 to Date"
    ],
    docsTA: [
      "1. விண்ணப்பதாரர் ஆதார் அட்டை", "2. இணை விண்ணப்பதாரர் ஆதார் அட்டை", "3. புகைப்படங்கள்",
      "4. விற்பனையாளர் ஆதார் மற்றும் பான் அட்டை", "5. சமீபத்திய சொத்து வரி ரசீது",
      "6. தொழில் சான்று", "7. விற்பனையாளர் சொத்து ஆவணங்கள்",
      "8. கடந்த 1 வருட வங்கி அறிக்கை", "9. விற்பனை ஒப்பந்தம்",
      "10. மூல ஆவணங்கள் / தாய் பத்திரம்", "11. பட்டா", "12. நில அளவை புத்தகம் (FMB)",
      "13. வில்லங்கச் சான்றிதழ் (EC) – 01.01.1987 முதல் இன்று வரை"
    ]
  },
  {
    id: "lap",
    name: "Loan Against Property",
    short: "LAP",
    aliases: ["loan against property (lap)", "loan against property", "lap"],
    defaultAmount: 1500000,
    defaultRate: 11.0,
    defaultMonths: 120,
    rateRange: "9.5% – 14.5% p.a. (indicative)",
    tenureRange: "5 – 15 years",
    what: "Secured loan against an existing owned house or commercial property.",
    who: "Business owners or salaried individuals needing higher loan amounts.",
    eligibility: "Owned property with clear title; LTV is typically ~50%–65% of market value.",
    tips: "Funds can be used for business expansion, debt consolidation, or major expenses.",
    docsEN: [
      "1. Applicant Aadhaar Card", "2. Co-applicant Aadhaar Card", "3. Photographs – 2 Nos.",
      "4. Latest Property Tax Receipt", "5. Bank Statement – Last 1 Year",
      "6. Udyam Registration Certificate", "7. GST Registration Certificate",
      "8. GST Returns – Last 2 Years", "9. Income Tax Returns (ITR) – Last 2 Years",
      "10. Property Documents", "11. Chain Documents (Parent Documents)",
      "12. Patta and FMB", "13. Encumbrance Certificate (EC) – From 01.01.1987 to Date",
      "14. Company ID Card", "15. Appointment Letter",
      "16. Salary Slips – Last 6 Months", "17. Form 16"
    ],
    docsTA: [
      "1. விண்ணப்பதாரர் ஆதார் அட்டை", "2. இணை விண்ணப்பதாரர் ஆதார் அட்டை", "3. புகைப்படங்கள் – 2",
      "4. சமீபத்திய சொத்து வரி ரசீது", "5. கடந்த 1 வருட வங்கி அறிக்கை",
      "6. உதயம் பதிவுச் சான்றிதழ்", "7. ஜி.எஸ்.டி பதிவுச் சான்றிதழ்",
      "8. கடந்த 2 வருட ஜி.எஸ்.டி ரிட்டன்ஸ்", "9. கடந்த 2 வருட வருமான வரி கணக்கு (ITR)",
      "10. சொத்து ஆவணங்கள்", "11. மூல ஆவணங்கள் / தாய் பத்திரம்",
      "12. பட்டா மற்றும் எப்.எம்.பி",
      "13. வில்லங்கச் சான்றிதழ் (EC) – 01.01.1987 முதல் இன்று வரை",
      "14. நிறுவன அடையாள அட்டை", "15. பணி நியமனக் கடிதம்",
      "16. கடந்த 6 மாத சம்பள ரசீதுகள்", "17. படிவம் 16 (Form 16)"
    ]
  },
  {
    id: "land",
    name: "Vacant Land Loan",
    short: "LAND",
    aliases: ["loan against vacant land", "vacant land loan", "land loan", "plot loan"],
    defaultAmount: 1000000,
    defaultRate: 10.5,
    defaultMonths: 120,
    rateRange: "9.5% – 13.5% p.a. (indicative)",
    tenureRange: "3 – 15 years",
    what: "Loan against or for approved vacant residential/commercial land plots.",
    who: "Owners or buyers of clear-title plots with pathway access.",
    eligibility: "Clear patta/FMB, pathway document, and EC from 01.01.1981.",
    tips: "Highlight that EC from 01.01.1981 and pathway document are checked early.",
    docsEN: [
      "1. Applicant Aadhaar Card", "2. Co-applicant Aadhaar Card", "3. Photographs – 2 Nos.",
      "4. Latest Property Tax Receipt", "5. Vacant Land Documents",
      "6. Chain Documents (Parent Documents)", "7. Business Proof",
      "8. GST Registration Certificate", "9. GST Returns – Last 2 Years",
      "10. Income Tax Returns (ITR) – Last 2 Years", "11. Patta",
      "12. Field Measurement Book (FMB)",
      "13. Encumbrance Certificate (EC) – From 01.01.1981 to Date",
      "14. Pathway Document"
    ],
    docsTA: [
      "1. விண்ணப்பதாரர் ஆதார் அட்டை", "2. இணை விண்ணப்பதாரர் ஆதார் அட்டை", "3. புகைப்படங்கள் – 2",
      "4. சமீபத்திய சொத்து வரி ரசீது", "5. காலி மனை ஆவணங்கள்",
      "6. மூல ஆவணங்கள் / தாய் பத்திரம்", "7. தொழில் சான்று",
      "8. ஜி.எஸ்.டி பதிவுச் சான்றிதழ்", "9. கடந்த 2 வருட ஜி.எஸ்.டி ரிட்டன்ஸ்",
      "10. கடந்த 2 வருட வருமான வரி கணக்கு (ITR)", "11. பட்டா",
      "12. நில அளவை புத்தகம் (FMB)",
      "13. வில்லங்கச் சான்றிதழ் (EC) – 01.01.1981 முதல் இன்று வரை",
      "14. பாதை ஆவணம்"
    ]
  },
  {
    id: "new_vehicle",
    name: "New Vehicle Loan",
    short: "NVL",
    aliases: ["new vehicle loan", "vehicle loan"],
    defaultAmount: 700000,
    defaultRate: 9.5,
    defaultMonths: 60,
    rateRange: "8.5% – 12.5% p.a. (indicative)",
    tenureRange: "12 – 84 months",
    what: "Loan to purchase a brand-new car or two-wheeler from an authorized dealer.",
    who: "Salaried or self-employed individuals with valid KYC and income proof.",
    eligibility: "Dealer proforma invoice, 6 months bank statement, acceptable CIBIL.",
    tips: "Remind customers to compare bank reducing rate vs dealer flat rate.",
    docsEN: [
      "1. Applicant Aadhaar Card", "2. PAN Card", "3. Photographs – 2 Nos.",
      "4. Bank Statement – Last 6 Months", "5. Dealer Quotation / Proforma Invoice",
      "6. Income Proof (Salary Slips / ITR)"
    ],
    docsTA: [
      "1. விண்ணப்பதாரர் ஆதார் அட்டை", "2. பான் அட்டை", "3. புகைப்படங்கள் – 2",
      "4. கடந்த 6 மாத வங்கி அறிக்கை", "5. டீலர் விலைப் பட்டியல் (Quotation)",
      "6. வருமானச் சான்று (சம்பள ரசீது / ITR)"
    ]
  },
  {
    id: "used_car",
    name: "Used Car Loan",
    short: "UCL",
    aliases: ["used car loan", "pre-owned car"],
    defaultAmount: 400000,
    defaultRate: 14.5,
    defaultMonths: 48,
    rateRange: "12.0% – 18.0% p.a. (indicative)",
    tenureRange: "12 – 60 months",
    what: "Loan to buy a pre-owned car or refinance an existing owned car.",
    who: "Individuals and business owners needing vehicle finance.",
    eligibility: "Valid RC book, insurance, vehicle age within lender norms.",
    tips: "Ask vehicle model year and RC ownership details during the call.",
    docsEN: [
      "1. Applicant Aadhaar Card", "2. PAN Card", "3. Photographs – 2 Nos.",
      "4. Bank Statement – Last 6 Months",
      "5. Vehicle Registration Certificate (RC Book)", "6. Business Proof"
    ],
    docsTA: [
      "1. விண்ணப்பதாரர் ஆதார் அட்டை", "2. பான் அட்டை", "3. புகைப்படங்கள் – 2",
      "4. கடந்த 6 மாத வங்கி அறிக்கை",
      "5. வாகனப் பதிவுச் சான்றிதழ் (RC Book)", "6. தொழில் சான்று"
    ]
  },
  {
    id: "cv",
    name: "Commercial Vehicle Loan",
    short: "CVL",
    aliases: ["commercial vehicle loan", "cv loan", "commercial vehicle"],
    defaultAmount: 1200000,
    defaultRate: 13.5,
    defaultMonths: 60,
    rateRange: "11.5% – 17.5% p.a. (indicative)",
    tenureRange: "12 – 84 months",
    what: "Financing for trucks, tippers, autos, vans, or transport fleet vehicles.",
    who: "Transporters, fleet owners, and commercial drivers with own house proof.",
    eligibility: "Own house proof, valid RC book, bank statement showing cash flow.",
    tips: "Own house proof significantly improves approval odds for CV loans.",
    docsEN: [
      "1. Applicant Aadhaar Card", "2. PAN Card", "3. Photographs – 2 Nos.",
      "4. Bank Statement – Last 6 Months", "5. Own House Proof",
      "6. Vehicle Registration Certificate (RC Book)"
    ],
    docsTA: [
      "1. விண்ணப்பதாரர் ஆதார் அட்டை", "2. பான் அட்டை", "3. புகைப்படங்கள் – 2",
      "4. கடந்த 6 மாத வங்கி அறிக்கை", "5. சொந்த வீடு சான்று",
      "6. வாகனப் பதிவுச் சான்றிதழ் (RC Book)"
    ]
  }
];

export function resolveProduct(raw) {
  const s = String(raw ?? "").trim().toLowerCase();
  if (!s) return LOAN_PRODUCTS[0];
  return (
    LOAN_PRODUCTS.find(
      (p) => p.id === s || p.name.toLowerCase() === s || p.aliases.includes(s)
    ) || LOAN_PRODUCTS[0]
  );
}

export const CALL_SCRIPTS = [
  { title: "Opening (அறிமுகம்)", en: "Vanakkam Sir/Madam, I am calling from NEXA FINCARE regarding your loan requirement. Is this a good time to talk for 2 minutes?", ta: "வணக்கம் சார்/மேடம், NEXA FINCARE-ல இருந்து லோன் சம்பந்தமா பேசுறேன். 2 நிமிஷம் பேசலாமா?" },
  { title: "Identify Requirement (தேவை)", en: "Are you looking for a fresh loan, top-up, or balance transfer? Which loan type do you need?", ta: "புதிய லோன் வேணுமா, டாப்-அப்பா, இல்லைனா பேலன்ஸ் டிரான்ஸ்ஃபரா? எந்த வகை லோன் தேவைப்படுது?" },
  { title: "Income & Existing EMIs", en: "To check approximate eligibility, may I know your monthly net income and total existing EMIs?", ta: "உங்களுக்கு எவ்வளவு லோன் கிடைக்கும்னு பார்க்க, மாச சம்பளம்/வருமானம் மற்றும் இப்போ கட்டுற EMI எவ்வளவுனு சொல்ல முடியுமா?" },
  { title: "Explaining Rate (வட்டி)", en: "Bank rates are Reducing Balance (interest drops as balance reduces) and depend on CIBIL score and lender policy.", ta: "வங்கி வட்டி குறைந்து கொண்டே வரும் வட்டி (Reducing Balance). சிபில் ஸ்கோர் மற்றும் வங்கி விதிப்படி இறுதி வட்டி மாறும்." },
  { title: "Requesting Documents", en: "I will send the exact document checklist on WhatsApp. Please share clear photos/PDFs to start eligibility check.", ta: "தேவையான ஆவணப் பட்டியலை வாட்ஸ்அப்பில் அனுப்புறேன். தெளிவான போட்டோ/PDF அனுப்பினால் உடனே சரிபார்க்கலாம்." },
  { title: "Scheduling Follow-up", en: "No problem, when is the best day and time for me to call you back?", ta: "பரவாயில்லை, எந்த நாள் எந்த நேரத்தில் கூப்பிட்டால் உங்களுக்கு வசதியாக இருக்கும்?" }
];

export const COMMON_QNA = [
  { q: "What is the interest rate?", a: "Indicative rates vary by loan product, CIBIL score, and lender policy. I can share the current range once we check your profile." },
  { q: "How much loan can I get?", a: "It mainly depends on your monthly net income, existing EMIs (FOIR), credit score, and property/vehicle value (for secured loans)." },
  { q: "Can I get a loan with low CIBIL?", a: "Unsecured loans are harder with low CIBIL, though secured options (LAP/vehicle) or a co-applicant may help depending on the lender." },
  { q: "How long will approval take?", a: "Timelines vary by bank and document readiness. Complete paperwork helps avoid delays; we never promise guaranteed timelines." },
  { q: "Are there processing charges?", a: "Yes, lenders typically charge processing fees, stamp duty/MODT (for property), or insurance as per their schedule." },
  { q: "Send details on WhatsApp?", a: "Sure! I will send the NEXA FINCARE checklist and indicative EMI estimate right away." }
];

export const GLOSSARY_TERMS = [
  ["EMI", "Equated Monthly Instalment – fixed monthly repayment combining principal and interest."],
  ["CIBIL", "3-digit credit score reflecting repayment history. Higher scores (e.g., 750+) usually help approval."],
  ["FOIR", "Fixed Obligation to Income Ratio – % of monthly net income going to EMIs (often capped ~40%–50%)."],
  ["LTV", "Loan-to-Value – max % of property or vehicle value a lender will finance."],
  ["ROI", "Rate of Interest – annual percentage rate charged on the loan."],
  ["APR", "Annual Percentage Rate – effective yearly cost including interest plus applicable fees."],
  ["Processing Fee", "One-time fee charged by the lender to process and evaluate the application."],
  ["Flat Interest", "Interest calculated on the original loan amount for the full tenure (costlier than reducing)."],
  ["Reducing Balance", "Interest calculated only on the remaining unpaid principal each month."],
  ["Foreclosure", "Closing the entire loan before the end of the scheduled tenure."],
  ["Part Payment", "Paying an extra lump sum toward principal to reduce interest or tenure."],
  ["EC", "Encumbrance Certificate – official record checking past loans/claims on a property."],
  ["MODT", "Memorandum of Deposit of Title Deeds – statutory registration fee for property mortgage."],
  ["Hypothecation", "Lender's charge noted on a vehicle's RC book until the loan is fully repaid."],
  ["Sanction", "Formal written approval from the lender stating approved amount, rate, and terms."],
  ["Disbursement", "Actual transfer of loan money into the borrower's or seller's bank account."]
];
