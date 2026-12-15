// Comemorações do quiz: oito efeitos diferentes, sorteados sem repetir o anterior.
const COR = ['#E5662C', '#C9A24D', '#F6F2EC', '#B04A1C', '#FFD08A', '#FFFFFF', '#F59A5B'];
const FRASES = [
  ['A maioria acertou!', 'Excelente leitura da turma'],
  ['Turma afiada!', 'Resposta certa para a maior parte'],
  ['Muito bem, turma!', 'O conceito está claro'],
  ['Resposta dominada!', 'A turma acertou em peso'],
  ['Ótimo resultado!', 'A maior parte marcou a certa'],
  ['Na mosca!', 'A turma acertou'],
  ['Brilhante!', 'Conhecimento consolidado'],
  ['Parabéns, turma!', 'A maioria acertou esta questão']
];
let cv, cx, parts = [], raf = 0, fim = 0;
function canvas() {
  if (!cv) { cv = document.createElement('canvas'); cv.id = 'fx'; document.body.appendChild(cv); cx = cv.getContext('2d'); }
  const d = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * d; cv.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0);
}
const r = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
function loop(t) {
  cx.clearRect(0, 0, innerWidth, innerHeight);
  const W = innerWidth, H = innerHeight;
  parts = parts.filter(p => p.vida > 0);
  for (const p of parts) {
    if (p.atraso > 0) { p.atraso--; continue; }
    p.vx *= p.ar || 0.99; p.vy = p.vy * (p.ar || 0.99) + (p.g ?? 0.18);
    p.x += p.vx; p.y += p.vy; p.rot += p.vr || 0; p.vida--;
    if (p.tipo === 'foguete' && p.vy >= -1.2 && !p.explodiu) { p.explodiu = true; p.vida = 0; explode(p.x, p.y, p.cor, 70); continue; }
    const a = Math.min(1, p.vida / 40) * (p.alfa ?? 1);
    cx.save(); cx.globalAlpha = a; cx.translate(p.x, p.y); cx.rotate(p.rot || 0); cx.fillStyle = p.cor; cx.strokeStyle = p.cor;
    switch (p.tipo) {
      case 'papel': cx.scale(1, Math.cos(p.rot * 3)); cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); break;
      case 'estrela': estrela(p.s); break;
      case 'brilho': cx.globalCompositeOperation = 'lighter'; cx.beginPath(); cx.arc(0, 0, p.s, 0, 7); cx.fill(); break;
      case 'balao': balao(p); break;
      case 'fita': cx.lineWidth = 3; cx.beginPath(); for (let i = 0; i < 6; i++) cx.lineTo(Math.sin(i + p.rot * 2) * 6, i * p.s / 6); cx.stroke(); break;
      case 'foguete': cx.beginPath(); cx.arc(0, 0, 2.4, 0, 7); cx.fill(); break;
      case 'texto': cx.font = `${p.s}px serif`; cx.textAlign = 'center'; cx.fillText(p.txt, 0, 0); break;
      case 'anel': cx.lineWidth = 3; cx.globalAlpha = a * 0.8; cx.beginPath(); cx.arc(0, 0, p.s += 9, 0, 7); cx.stroke(); break;
      default: cx.beginPath(); cx.arc(0, 0, p.s, 0, 7); cx.fill();
    }
    cx.restore();
    if (p.tipo === 'balao' && p.y < -80) p.vida = 0;
    if (p.y > H + 60 && p.vy > 0) p.vida = 0;
  }
  if (parts.length && performance.now() < fim) raf = requestAnimationFrame(loop); else { cx.clearRect(0, 0, W, H); raf = 0; parts = []; }
}
function estrela(s) { cx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, rr = i % 2 ? s * .45 : s; cx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } cx.closePath(); cx.fill(); }
function balao(p) { cx.beginPath(); cx.ellipse(0, 0, p.s * .8, p.s, 0, 0, 7); cx.fill(); cx.globalAlpha *= .35; cx.fillStyle = '#fff'; cx.beginPath(); cx.ellipse(-p.s * .3, -p.s * .35, p.s * .18, p.s * .3, -.5, 0, 7); cx.fill(); cx.globalAlpha /= .35; cx.strokeStyle = 'rgba(246,242,236,.6)'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(0, p.s); cx.quadraticCurveTo(8, p.s + 30, -4, p.s + 60); cx.stroke(); }
function explode(x, y, cor, n) { for (let i = 0; i < n; i++) { const a = r(0, 7), v = r(1.5, 6.5); parts.push({ tipo: 'brilho', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .06, ar: .975, s: r(1.4, 2.8), cor: Math.random() < .3 ? '#fff' : cor, vida: r(60, 100) }); } }
const W = () => innerWidth, H = () => innerHeight;
const EFEITOS = [
  function confete() { for (let i = 0; i < 260; i++) parts.push({ tipo: 'papel', x: W() / 2 + r(-40, 40), y: H() * .62, vx: r(-13, 13), vy: r(-22, -9), g: .32, ar: .985, s: r(8, 16), rot: r(0, 6), vr: r(-.3, .3), cor: pick(COR), vida: r(160, 240) }); },
  function canhoes() { for (const lado of [0, 1]) for (let i = 0; i < 160; i++) parts.push({ tipo: Math.random() < .5 ? 'papel' : 'fita', x: lado ? W() + 10 : -10, y: H() * .9, vx: (lado ? -1 : 1) * r(6, 17), vy: r(-21, -11), g: .3, ar: .985, s: r(8, 18), rot: r(0, 6), vr: r(-.3, .3), cor: pick(COR), vida: r(170, 250), atraso: r(0, 14) }); },
  function fogos() { for (let i = 0; i < 9; i++) parts.push({ tipo: 'foguete', x: r(W() * .15, W() * .85), y: H() + 10, vx: r(-1.4, 1.4), vy: r(-15, -11), g: .17, ar: 1, cor: pick(COR), vida: 400, atraso: i * 16 }); },
  function estrelas() { for (let i = 0; i < 140; i++) parts.push({ tipo: 'estrela', x: r(0, W()), y: r(-H() * .6, -10), vx: r(-.6, .6), vy: r(2, 5), g: .03, ar: 1, s: r(5, 13), rot: r(0, 6), vr: r(-.08, .08), cor: pick(['#C9A24D', '#FFD08A', '#F6F2EC', '#E5662C']), vida: 330 }); },
  function baloes() { for (let i = 0; i < 34; i++) parts.push({ tipo: 'balao', x: r(30, W() - 30), y: H() + r(40, 420), vx: r(-.5, .5), vy: r(-4.4, -2.6), g: -.01, ar: 1, s: r(22, 40), rot: r(-.2, .2), vr: r(-.004, .004), cor: pick(['#E5662C', '#C9A24D', '#B04A1C', '#F59A5B', '#F6F2EC']), alfa: .92, vida: 480 }); },
  function serpentinas() { for (let i = 0; i < 120; i++) parts.push({ tipo: 'fita', x: r(0, W()), y: r(-300, -10), vx: r(-1, 1), vy: r(2.5, 6), g: .05, ar: .995, s: r(26, 46), rot: r(0, 6), vr: r(-.12, .12), cor: pick(COR), vida: 320 }); },
  function emojis() { const E = ['🎉', '🏆', '✨', '👏', '🌟', '🙌']; for (let i = 0; i < 70; i++) parts.push({ tipo: 'texto', txt: pick(E), x: W() / 2 + r(-60, 60), y: H() * .7, vx: r(-10, 10), vy: r(-19, -8), g: .3, ar: .985, s: r(26, 46), rot: r(-.4, .4), vr: r(-.05, .05), cor: '#fff', vida: r(160, 220) }); },
  function ondas() { for (let k = 0; k < 6; k++) parts.push({ tipo: 'anel', x: W() / 2, y: H() / 2, vx: 0, vy: 0, g: 0, s: 10, cor: pick(['#E5662C', '#C9A24D', '#FFD08A']), vida: 70, atraso: k * 9 }); for (let i = 0; i < 220; i++) { const a = r(0, 7), v = r(3, 12); parts.push({ tipo: Math.random() < .5 ? 'estrela' : 'brilho', x: W() / 2, y: H() / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .05, ar: .97, s: r(2, 7), rot: r(0, 6), vr: .1, cor: pick(COR), vida: r(90, 150), atraso: r(0, 20) }); } }
];
export const NUM_EFEITOS = EFEITOS.length;
let ultimo = -1;
export function sortear() { let i; do { i = Math.floor(Math.random() * EFEITOS.length); } while (i === ultimo && EFEITOS.length > 1); ultimo = i; return i; }
export function comemorar(i, pct) {
  canvas(); if (i == null || i < 0) i = sortear();
  EFEITOS[i % EFEITOS.length]();
  fim = performance.now() + 7000; if (!raf) raf = requestAnimationFrame(loop);
  const f = FRASES[i % FRASES.length], el = document.createElement('div'); el.className = 'celebra';
  el.innerHTML = `<div>${f[0]}<small>${pct != null ? pct + '% de acerto · ' : ''}${f[1]}</small></div>`;
  document.body.appendChild(el); setTimeout(() => el.remove(), 3000);
}
addEventListener('resize', () => cv && canvas());
