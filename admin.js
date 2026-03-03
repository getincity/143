// ─────────────────────────────────────────────────────────────────────────────
// admin.js  –  GIC Broadband Admin Panel logic
// ─────────────────────────────────────────────────────────────────────────────

import { db } from "./firebase.js";
import {
  collection, onSnapshot, doc, updateDoc,
  query, orderBy, getDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ── LOCAL AUTH ────────────────────────────────────────────────────────────────
const ADMIN_USER = "admin";
const ADMIN_PASS = "gic@99";
let isLoggedIn   = sessionStorage.getItem("gicAdmin") === "1";

export function checkAdminLogin() {
  if (!isLoggedIn) showLoginScreen();
}

export function attemptLogin(user, pass) {
  if (user === ADMIN_USER && pass === ADMIN_PASS) {
    sessionStorage.setItem("gicAdmin", "1");
    isLoggedIn = true;
    return true;
  }
  return false;
}

export function adminLogout() {
  sessionStorage.removeItem("gicAdmin");
  window.location.reload();
}

function showLoginScreen() {
  document.getElementById("adminApp").style.display    = "none";
  document.getElementById("loginScreen").style.display = "flex";
}
function hideLoginScreen() {
  document.getElementById("loginScreen").style.display = "none";
  document.getElementById("adminApp").style.display    = "flex";
}

// ── DATA STATE ────────────────────────────────────────────────────────────────
let allCustomers = [];
let filtered     = [];

export function initDataListener(onUpdate) {
  const q = query(collection(db, "customers"), orderBy("createdAt", "desc"));
  return onSnapshot(q, snap => {
    allCustomers = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    filtered     = [...allCustomers];
    if (onUpdate) onUpdate(allCustomers);
  }, err => console.error("Firestore error:", err));
}

// ── FILTERING ─────────────────────────────────────────────────────────────────
export function applyFilters({ search = "", status = "", plan = "", router = "" }) {
  filtered = allCustomers.filter(c => {
    const s  = (search || "").toLowerCase();
    const ms = !s || (c.name||"").toLowerCase().includes(s) || (c.email||"").toLowerCase().includes(s) || (c.phone||"").includes(s);
    const mst = !status || c.status === status;
    const mp  = !plan   || (c.plan||"").includes(plan);
    const mr  = !router || c.router === router;
    return ms && mst && mp && mr;
  });
  return filtered;
}

// ── UPDATE STATUS ─────────────────────────────────────────────────────────────
export async function updateCustomerStatus(id, status) {
  await updateDoc(doc(db, "customers", id), { status, updatedAt: serverTimestamp() });
}

// ── CSV EXPORT ────────────────────────────────────────────────────────────────
export function exportCSV(data) {
  const headers = ["Name","Email","Phone","Address","Pincode","City","State","Plan","Duration","Price","Router","Status","Device","Browser","Date"];
  const rows    = data.map(c => [
    c.name, c.email, c.phone, c.address, c.pincode, c.city, c.state,
    c.plan, c.duration, c.price, c.router, c.status,
    c.device, c.browser,
    c.createdAt?.toDate?.()?.toLocaleDateString("en-IN") || ""
  ].map(v => `"${String(v||"").replace(/"/g,'""')}"`).join(","));
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href = url; a.download = `gic-customers-${Date.now()}.csv`;
  a.click(); URL.revokeObjectURL(url);
}

// ── INVOICE GENERATOR ─────────────────────────────────────────────────────────
export function generateInvoice(c) {
  const date    = new Date().toLocaleDateString("en-IN", { day:"2-digit", month:"long", year:"numeric" });
  const invNo   = "GIC-" + Date.now().toString().slice(-8);
  const price   = parseFloat((c.price||"0").replace(/[^\d.]/g,"")) || 0;
  const gst     = +(price * 0.18).toFixed(2);
  const total   = +(price + gst).toFixed(2);

  const html = `
<!DOCTYPE html><html><head>
<meta charset="UTF-8">
<style>
  body { font-family:'Segoe UI',sans-serif; padding:40px; color:#1a1a2e; margin:0; }
  .header { background:linear-gradient(135deg,#00c8b4,#0b0d1f); color:#fff; padding:32px; border-radius:12px; display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:32px; }
  .logo { font-size:1.5rem; font-weight:900; letter-spacing:1px; }
  .company-info { font-size:.8rem; opacity:.85; margin-top:.4rem; line-height:1.6; }
  .inv-label { font-size:.75rem; opacity:.8; }
  .inv-no { font-size:1.25rem; font-weight:800; }
  .section { margin-bottom:24px; }
  .label { font-size:.7rem; text-transform:uppercase; letter-spacing:.5px; color:#888; margin-bottom:.4rem; }
  .value { font-size:.95rem; font-weight:600; }
  table { width:100%; border-collapse:collapse; }
  th { background:#f0fafe; padding:10px 14px; text-align:left; font-size:.78rem; text-transform:uppercase; letter-spacing:.5px; color:#555; }
  td { padding:12px 14px; border-bottom:1px solid #e8edf2; font-size:.9rem; }
  .total-row td { border-bottom:none; font-weight:700; font-size:.95rem; }
  .grand { background:linear-gradient(135deg,#00c8b4,#0b0d1f); color:#fff; border-radius:8px; padding:16px 20px; display:flex; justify-content:space-between; align-items:center; margin-top:16px; }
  .grand-label { font-size:.85rem; opacity:.85; }
  .grand-amount { font-size:1.5rem; font-weight:900; }
  .footer { margin-top:40px; border-top:1px solid #e8edf2; padding-top:20px; font-size:.78rem; color:#888; display:flex; justify-content:space-between; }
  .status-badge { display:inline-block; padding:4px 12px; border-radius:50px; background:#fff3cd; color:#856404; font-size:.75rem; font-weight:700; border:1px solid #ffc107; }
</style>
</head><body>
<div class="header">
  <div>
    <div class="logo">GIC Broadband</div>
    <div class="company-info">Arif Colony, Aurangabad, Maharashtra<br>support@getincity.com &nbsp;|&nbsp; +91 70280 99480</div>
  </div>
  <div style="text-align:right">
    <div class="inv-label">INVOICE</div>
    <div class="inv-no">${invNo}</div>
    <div style="font-size:.78rem;opacity:.8;margin-top:.3rem">${date}</div>
  </div>
</div>

<div style="display:grid;grid-template-columns:1fr 1fr;gap:32px;margin-bottom:32px">
  <div class="section">
    <div class="label">Bill To</div>
    <div class="value">${c.name||"—"}</div>
    <div style="font-size:.85rem;color:#555;margin-top:.25rem">${c.address||""}, ${c.city||""} – ${c.pincode||""}</div>
    <div style="font-size:.85rem;color:#555">${c.email||""}</div>
    <div style="font-size:.85rem;color:#555">${c.phone||""}</div>
  </div>
  <div class="section">
    <div class="label">Plan Details</div>
    <div class="value">${c.plan||"—"} – ${c.planType||"Plan"}</div>
    <div style="font-size:.85rem;color:#555;margin-top:.25rem">Duration: ${c.duration||"Monthly"}</div>
    <div style="font-size:.85rem;color:#555">Router: ${c.router||"No"}</div>
    <div style="margin-top:.75rem"><span class="status-badge">${c.status||"Pending"}</span></div>
  </div>
</div>

<table>
  <thead><tr><th>Description</th><th>Amount</th></tr></thead>
  <tbody>
    <tr><td>Internet Plan – ${c.plan||"—"} (${c.duration||"Monthly"})</td><td>₹${price.toFixed(2)}</td></tr>
    ${c.router==="Yes" ? `<tr><td>Wi-Fi Router</td><td>₹0.00</td></tr>` : ""}
    <tr><td>GST @ 18%</td><td>₹${gst.toFixed(2)}</td></tr>
  </tbody>
</table>
<div class="grand">
  <div><div class="grand-label">Total Amount Due</div></div>
  <div class="grand-amount">₹${total.toFixed(2)}</div>
</div>

<div class="footer">
  <div>This is a computer-generated invoice. No signature required.</div>
  <div>Thank you for choosing GIC Broadband!</div>
</div>
</body></html>`;

  const win = window.open("", "_blank");
  win.document.write(html);
  win.document.close();
  setTimeout(() => win.print(), 500);
}

// ── SEND WHATSAPP TO CUSTOMER ─────────────────────────────────────────────────
export function sendWhatsAppToCustomer(c, message) {
  const phone = (c.phone || "").replace(/\D/g, "").slice(-10);
  const msg   = encodeURIComponent(message || `Hi ${c.name}, your GIC Broadband connection request is being processed! Our team will contact you shortly. – GIC Broadband Team`);
  window.open(`https://wa.me/91${phone}?text=${msg}`, "_blank");
}

export { allCustomers, filtered };
