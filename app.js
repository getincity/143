// ─────────────────────────────────────────────────────────────────────────────
// app.js  –  GIC Broadband main website logic
// ─────────────────────────────────────────────────────────────────────────────

import { watchAuth, logout } from "./firebase.js";

// ── PLAN DATA ─────────────────────────────────────────────────────────────────
export const PLANS = [
  // HOME PLANS
  {
    id: "home_30", type: "Home", speed: "30 Mbps",
    prices: { Monthly: "₹500", "6 Months": "₹2,700", "12 Months": "₹5,700" }
  },
  {
    id: "home_50", type: "Home", speed: "50 Mbps", popular: true,
    prices: { Monthly: "₹600", "6 Months": "₹3,300", "12 Months": "₹6,900" }
  },
  {
    id: "home_100", type: "Home", speed: "100 Mbps",
    prices: { Monthly: "₹800", "6 Months": "₹4,200", "12 Months": "₹8,400" }
  },
  // CORPORATE PLANS
  {
    id: "corp_150", type: "Corporate", speed: "150 Mbps",
    prices: { Monthly: "₹1,200", "6 Months": "₹6,600", "12 Months": "₹13,200" }
  },
  {
    id: "corp_300", type: "Corporate", speed: "300 Mbps",
    prices: { Monthly: "₹1,800", "6 Months": "₹9,600", "12 Months": "₹19,200" }
  },
  {
    id: "corp_500", type: "Corporate", speed: "500 Mbps",
    prices: { Monthly: "₹2,500", "6 Months": "₹13,500", "12 Months": "₹27,000" }
  },
  // LEASE
  {
    id: "lease_1g", type: "Lease Line", speed: "1 Gbps",
    prices: { Quote: "Custom Pricing" }
  }
];

export let selectedPlan = null;
export let selectedDuration = null;

// ── STATE MANAGEMENT ──────────────────────────────────────────────────────────
export function selectPlan(planId, duration) {
  selectedPlan     = PLANS.find(p => p.id === planId);
  selectedDuration = duration;
  sessionStorage.setItem("gic_plan",     JSON.stringify(selectedPlan));
  sessionStorage.setItem("gic_duration", duration);
}

export function getStoredPlan() {
  try {
    return {
      plan:     JSON.parse(sessionStorage.getItem("gic_plan")),
      duration: sessionStorage.getItem("gic_duration")
    };
  } catch { return { plan: null, duration: null }; }
}

// ── TOAST ─────────────────────────────────────────────────────────────────────
export function showToast(msg, type = "info", duration = 3500) {
  let t = document.getElementById("gicToast");
  if (!t) { t = document.createElement("div"); t.id = "gicToast"; t.className = "toast"; document.body.appendChild(t); }
  t.textContent = msg;
  t.className = `toast ${type} show`;
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove("show"), duration);
}

// ── LOADING ────────────────────────────────────────────────────────────────────
export function showLoading(show) {
  let el = document.getElementById("gicLoader");
  if (!el) {
    el = document.createElement("div"); el.id = "gicLoader"; el.className = "loading-overlay";
    el.innerHTML = '<div class="spinner"></div>';
    document.body.appendChild(el);
  }
  el.classList.toggle("show", show);
}

// ── DEVICE INFO ───────────────────────────────────────────────────────────────
export function getDeviceInfo() {
  const ua = navigator.userAgent;
  let device  = "Desktop";
  let browser = "Unknown";
  if (/Mobi|Android|iPhone|iPad/i.test(ua)) device = /iPad/i.test(ua) ? "Tablet" : "Mobile";
  if (/Firefox/i.test(ua))      browser = "Firefox";
  else if (/Edg/i.test(ua))     browser = "Edge";
  else if (/Chrome/i.test(ua))  browser = "Chrome";
  else if (/Safari/i.test(ua))  browser = "Safari";
  return { device, browser };
}

// ── AUTO LOCATION (by IP + GPS) ───────────────────────────────────────────────
export async function detectLocation() {
  return new Promise(resolve => {
    if (!navigator.geolocation) return resolve({ city: "Aurangabad", state: "Maharashtra", pincode: "", lat: "", lng: "" });
    navigator.geolocation.getCurrentPosition(
      async pos => {
        const { latitude: lat, longitude: lng } = pos.coords;
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
          const d   = await res.json();
          const a   = d.address || {};
          resolve({
            lat, lng,
            city:    a.city || a.town || a.village || "Aurangabad",
            state:   a.state || "Maharashtra",
            pincode: a.postcode || ""
          });
        } catch { resolve({ lat, lng, city: "Aurangabad", state: "Maharashtra", pincode: "" }); }
      },
      () => resolve({ city: "Aurangabad", state: "Maharashtra", pincode: "", lat: "", lng: "" }),
      { timeout: 8000 }
    );
  });
}

// ── CLOCK ─────────────────────────────────────────────────────────────────────
export function startClock(elId) {
  const el = document.getElementById(elId);
  if (!el) return;
  const tick = () => { el.textContent = new Date().toLocaleTimeString("en-IN"); };
  tick(); setInterval(tick, 1000);
}

// ── MOBILE MENU ───────────────────────────────────────────────────────────────
export function initMobileMenu() {
  const btn  = document.getElementById("hamburger");
  const menu = document.getElementById("mobileMenu");
  if (!btn || !menu) return;
  btn.addEventListener("click", () => menu.classList.toggle("open"));
  document.addEventListener("click", e => {
    if (!btn.contains(e.target) && !menu.contains(e.target)) menu.classList.remove("open");
  });
}

// ── NAV AUTH STATE ────────────────────────────────────────────────────────────
export function initNavAuth() {
  watchAuth(user => {
    const loginBtn  = document.getElementById("navLoginBtn");
    const userArea  = document.getElementById("navUserArea");
    const logoutBtn = document.getElementById("navLogoutBtn");
    if (!loginBtn) return;
    if (user) {
      loginBtn.style.display  = "none";
      if (userArea) {
        userArea.style.display = "flex";
        const img = userArea.querySelector("img");
        const nm  = userArea.querySelector(".nav-uname");
        if (img) img.src = user.photoURL || "";
        if (nm)  nm.textContent = user.displayName?.split(" ")[0] || "User";
      }
    } else {
      loginBtn.style.display  = "";
      if (userArea) userArea.style.display = "none";
    }
    if (logoutBtn) logoutBtn.addEventListener("click", () => logout().then(() => location.reload()));
  });
}

// ── SCROLL ANIMATIONS ─────────────────────────────────────────────────────────
export function initScrollAnim() {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("visible"); obs.unobserve(e.target); } });
  }, { threshold: 0.1 });
  document.querySelectorAll("[data-animate]").forEach(el => {
    el.style.opacity = "0"; el.style.transform = "translateY(20px)";
    el.style.transition = "opacity .6s ease, transform .6s ease";
    obs.observe(el);
  });
  document.querySelectorAll(".visible").forEach(el => {
    el.style.opacity = "1"; el.style.transform = "none";
  });
}

// ── PLAN CARD RENDERER ────────────────────────────────────────────────────────
export function renderPlanCards(containerId, onSelect) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = PLANS.map(p => {
    const durations = Object.keys(p.prices);
    const defaultDur = durations[0];
    const isLease   = p.id === "lease_1g";
    return `
    <div class="plan-card ${p.popular ? "popular" : ""}" id="card_${p.id}" data-id="${p.id}">
      ${p.popular ? '<span class="plan-badge">Popular</span>' : ""}
      <div class="plan-speed">${p.speed}</div>
      <div class="plan-type">${p.type} Plan</div>
      <div class="plan-price-row">
        ${Object.entries(p.prices).map(([dur, price]) => `
          <div class="plan-price-item ${dur === "Monthly" ? "highlight" : ""}">
            <span class="dur">${dur}</span>
            <span class="price">${price}</span>
          </div>`).join("")}
      </div>
      ${!isLease ? `
      <div class="plan-duration-pills">
        ${durations.map(d => `<span class="plan-pill ${d === defaultDur ? "active" : ""}" data-dur="${d}" data-plan="${p.id}">${d}</span>`).join("")}
      </div>
      <button class="btn btn-primary" style="width:100%" onclick="window._planSelect('${p.id}', document.querySelector('.plan-pill.active[data-plan=\\'${p.id}\\']')?.dataset.dur || '${defaultDur}')">
        Get Started
      </button>` : `
      <a href="mailto:support@getincity.com" class="btn btn-outline" style="width:100%">Request Quote</a>`}
    </div>`;
  }).join("");

  // Duration pill toggle
  container.querySelectorAll(".plan-pill").forEach(pill => {
    pill.addEventListener("click", () => {
      const planId = pill.dataset.plan;
      container.querySelectorAll(`.plan-pill[data-plan="${planId}"]`).forEach(p2 => p2.classList.remove("active"));
      pill.classList.add("active");
    });
  });

  // Expose global select handler
  window._planSelect = (planId, dur) => {
    selectPlan(planId, dur || "Monthly");
    container.querySelectorAll(".plan-card").forEach(c => c.classList.remove("selected"));
    const card = document.getElementById(`card_${planId}`);
    if (card) card.classList.add("selected");
    if (onSelect) onSelect(PLANS.find(p => p.id === planId), dur);
  };
}
