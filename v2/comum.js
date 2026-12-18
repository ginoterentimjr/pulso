// Pulso · funções comuns da página do participante, do painel e do relatório.
const PULSO = {
  base: "https://ginoterentimjr.github.io/pulso/",
  api: null,
  cores: ["#E5662C", "#2F6B6F", "#B5781E", "#4E6E8E", "#7A4E6D", "#5E7D52", "#B04A1C", "#8A6A55"],
  tipos: {
    multipla: "Múltipla escolha", varias: "Várias escolhas", nuvem: "Nuvem de palavras",
    escala5: "Escala de 1 a 5", escala10: "Escala de 0 a 10", aberta: "Pergunta aberta", ranking: "Ranking", triade: "Tríade de sensemaking", mapa: "Mapa de dois eixos"
  }
};
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const parametro = n => new URLSearchParams(location.search).get(n);

async function carregarApi() {
  if (PULSO.api) return PULSO.api;
  const r = await fetch(PULSO.base + "config.json?v=" + Date.now(), {cache: "no-store"});
  PULSO.api = (await r.json()).api;
  return PULSO.api;
}
async function chamar(corpo, tempo = 15000) {
  const api = await carregarApi();
  const ctl = new AbortController(), h = setTimeout(() => ctl.abort(), tempo);
  try {
    const r = await fetch(api, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify(corpo), signal: ctl.signal});
    return await r.json();
  } finally { clearTimeout(h); }
}
function qrSvg(texto, cor = "#1B1512") {
  const q = qrcode(0, "M"); q.addData(texto); q.make();
  const n = q.getModuleCount(); let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges"><rect x="-1" y="-1" width="${n + 2}" height="${n + 2}" fill="#fff"/><path d="${d}" fill="${cor}"/></svg>`;
}
function linkParticipante(id) { return PULSO.base + "r/?i=" + encodeURIComponent(id); }
function linkCurto(id) { return "ginoterentimjr.github.io/pulso/r/?i=" + id; }
function aparelho() {
  try { let v = localStorage.getItem("pulso_aparelho"); if (!v) { v = crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2); localStorage.setItem("pulso_aparelho", v); } return v; }
  catch (e) { return String(Date.now()) + Math.random().toString(16).slice(2); }
}
function plural(n, um, varios) { return n === 1 ? um : varios; }

// Sensemaking: geometria comum ao participante e ao painel.
const SENSE = {
  tri: {A: [150, 22], B: [18, 250], C: [282, 250]},
  // Pesos (a, b, c) do ponto p no triângulo; fora dele, o ponto é trazido para a borda.
  pesos(p) {
    const {A, B, C} = SENSE.tri, det = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]);
    let a = ((B[1] - C[1]) * (p[0] - C[0]) + (C[0] - B[0]) * (p[1] - C[1])) / det;
    let b = ((C[1] - A[1]) * (p[0] - C[0]) + (A[0] - C[0]) * (p[1] - C[1])) / det;
    let c = 1 - a - b;
    a = Math.max(0, a); b = Math.max(0, b); c = Math.max(0, c); const s = a + b + c || 1;
    return [a / s, b / s, c / s].map(v => Math.round(v * 1000) / 1000);
  },
  ponto(w) { const {A, B, C} = SENSE.tri; return [w[0] * A[0] + w[1] * B[0] + w[2] * C[0], w[0] * A[1] + w[1] * B[1] + w[2] * C[1]]; },
  rotMapa(op) {
    op = op || []; const q = {x0: op[0] || "Menos", x1: op[1] || "Mais", y0: op[2] || "Menos", y1: op[3] || "Mais"};
    q.quad = [op[4] || "", op[5] || "", op[6] || "", op[7] || ""]; return q;
  }
};
