// Public web config (safe to commit: access is guarded by firestore.rules).
export const firebaseConfig = {
  apiKey: "AIzaSyCLJr2OkD9pEQRkL1DgUWRQzCmpSprgwow",
  authDomain: "life-is-a-game-db2d8.firebaseapp.com",
  projectId: "life-is-a-game-db2d8",
  storageBucket: "life-is-a-game-db2d8.firebasestorage.app",
  messagingSenderId: "1070319961589",
  appId: "1:1070319961589:web:bf5dfec95df703c52e4cbc"
};

// First parent login seeds users/*, kids/{KID_ID} and default habits.
export const PARENT_UID = "Hl1GFWSN1qWFtlexeYa3jZ6pnhJ3";
export const KID_UID = "AXyxQD1ludd7Hr2n0DNdV9oXiV93";
export const KID_ID = "mark";

const V = "13.4.0";
export const loadSdk = async () => Object.assign({}, ...await Promise.all([
  import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
  import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`),
  import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`),
]));
