// ─────────────────────────────────────────────────────────────────────────────
// firebase.js  –  Shared Firebase config, auth helpers, Firestore helpers
// ─────────────────────────────────────────────────────────────────────────────
import { initializeApp }
  from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  getFirestore, collection, addDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ── CONFIG ────────────────────────────────────────────────────────────────────
const firebaseConfig = {
  apiKey:            "AIzaSyAsloVpyi_BGbsyCaJMsC5wgdr6OP2lnCc",
  authDomain:        "getincity-broadband.firebaseapp.com",
  projectId:         "getincity-broadband",
  storageBucket:     "getincity-broadband.firebasestorage.app",
  messagingSenderId: "229100419221",
  appId:             "1:229100419221:web:d2a7419ed86935b878c39c"
};

export const app            = initializeApp(firebaseConfig);
export const auth           = getAuth(app);
export const db             = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  client_id: "229100419221-7v066vd1im615s1qd8i6ui5madqeibtm.apps.googleusercontent.com"
});

// ── AUTH ──────────────────────────────────────────────────────────────────────
export const signInWithGoogle = ()  => signInWithPopup(auth, googleProvider);
export const logout           = ()  => signOut(auth);
export const watchAuth        = (cb)=> onAuthStateChanged(auth, cb);

// ── FIRESTORE ─────────────────────────────────────────────────────────────────
export const saveCustomer = (data) =>
  addDoc(collection(db, "customers"), { ...data, createdAt: serverTimestamp() });

// ── WHATSAPP NOTIFICATION ─────────────────────────────────────────────────────
export function sendWhatsAppNotification(data) {
  const msg = encodeURIComponent(
`🌐 *NEW CUSTOMER REGISTERED – GIC Broadband*

👤 *Name:*     ${data.name}
📧 *Email:*    ${data.email}
🔑 *UID:*      ${data.uid}
📱 *Phone:*    ${data.phone}
🏠 *Address:*  ${data.address}
📍 *Pincode:*  ${data.pincode}
🏙️ *City:*     ${data.city}
🗺️ *State:*    ${data.state}
📶 *Plan:*     ${data.plan}
🌐 *Speed:*    ${data.speed}
🔄 *Duration:* ${data.duration}
💰 *Price:*    ${data.price}
📦 *Router:*   ${data.router}
💻 *Device:*   ${data.device}
🌍 *Browser:*  ${data.browser}
⏰ *Time:*     ${new Date().toLocaleString('en-IN')}`);

  window.open(`https://wa.me/917028099480?text=${msg}`, "_blank");
}
