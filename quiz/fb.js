import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { initializeFirestore } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
export const app = initializeApp({
  apiKey: 'AIzaSyA0wHwxDeVZZkEz8fR-klUBGwnf1JHtUiQ',
  authDomain: 'quiz-gino-terentim.firebaseapp.com',
  projectId: 'quiz-gino-terentim',
  storageBucket: 'quiz-gino-terentim.firebasestorage.app',
  messagingSenderId: '923686898739',
  appId: '1:923686898739:web:d039f625649222d2386746'
});
export const db = initializeFirestore(app, { experimentalForceLongPolling: true });
export const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F'];
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function fundo(tipo = 'hex') {
  const f = document.createElement('div'); f.className = 'fundo';
  let s = '';
  if (tipo === 'hex') {
    for (let y = -1; y < 14; y++) for (let x = -1; x < 22; x++) {
      if (Math.random() < .55) continue;
      const cx = x * 92 + (y % 2 ? 46 : 0), cy = y * 80, r = 38;
      const p = [...Array(6)].map((_, i) => { const a = Math.PI / 3 * i + Math.PI / 6; return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1); }).join(' ');
      s += `<polygon points="${p}" fill="none" stroke="#C9A24D" stroke-width="1.2"/>`;
    }
  }
  f.innerHTML = `<svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">${s}</svg>`;
  document.body.prepend(f);
}
export function anel(el, frac, seg) {
  const R = 60, C = 2 * Math.PI * R;
  if (!el.querySelector('svg')) el.innerHTML = `<svg viewBox="0 0 140 140"><circle class="t" cx="70" cy="70" r="${R}"/><circle class="v" cx="70" cy="70" r="${R}" stroke-dasharray="${C}" stroke-dashoffset="0"/></svg><div class="num"></div>`;
  const v = el.querySelector('.v'); v.style.strokeDashoffset = (C * (1 - Math.max(0, Math.min(1, frac)))).toFixed(1);
  v.style.stroke = frac < .2 ? '#C0453B' : frac < .45 ? '#C9A24D' : '#E5662C';
  el.querySelector('.num').innerHTML = `${Math.max(0, Math.ceil(seg))}<small>SEG</small>`;
}
