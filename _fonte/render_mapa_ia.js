// Pulso · visualização "mapa-ia": seis quadros que se atualizam ao vivo
const RENDER = window.RENDER || {};
RENDER["mapa-ia"] = (() => {
  const CORES = ["#E5662C", "#B04A1C", "#B5781E", "#7A4E6D", "#4E6E8E", "#5E7D52", "#2F6B6F", "#4A3F37", "#C9A24D"];
  const Q = [
    ["areas", "Quem respondeu", "Por área", '<div class="barras" id="q_areas"></div><div class="legenda">Sócios e áreas com menos de três respostas aparecem em “Outras áreas”.</div>'],
    ["desps", "Onde a energia se dissipa", "As formas mais citadas", '<div class="barras" id="q_desps"></div>'],
    ["doms", "Domínios de uso", "Que tipo de tarefa a IA pode apoiar", '<div class="barras" id="q_doms"></div>'],
    ["tri", "“Nesta tarefa, o que mais pesa?”", "Todas as respostas no triângulo", '<svg class="fig" id="q_tri" viewBox="0 0 340 304"></svg>'],
    ["quad", "Frequência e efeito de um erro", "A carteira de usos imediatos", '<svg class="fig" id="q_quad" viewBox="0 0 420 240"></svg><div class="legenda">Em laranja, os usos imediatos: tarefas diárias com erro pequeno e fácil de corrigir. Em ocre, os usos com revisão.</div>'],
    ["niveis", "Nível de delegação", "Quanto a IA assume", '<div class="niveis" id="q_niveis"></div>']
  ];
  const TOM = {areas: "#2F6B6F", desps: "#E5662C", doms: "#4E6E8E", tri: "#B5781E", quad: "#B04A1C", niveis: "#7A4E6D"};
  const ICO = window.ICONES_PULSO || {};
  let antes = {};
  const $ = s => document.querySelector(s);
  function barras(el, itens, cor) {
    const max = Math.max(1, ...itens.map(i => i[1]));
    if (!itens.length) { el.innerHTML = '<p class="vazio">Aguardando as primeiras respostas.</p>'; return; }
    const novo = el.querySelector(".barra") === null || el.children.length !== itens.length || [...el.querySelectorAll(".barra span:first-child")].some((s, k) => s.textContent !== itens[k][0]);
    if (novo) {
      el.innerHTML = itens.map(([n], k) => `<div class="barra${k === 0 ? " top" : ""}"><span>${n}</span><span class="tr"><i style="width:0;background:${cor || CORES[k % CORES.length]}"></i></span><b>0</b></div>`).join("");
      void el.offsetWidth;
    }
    [...el.querySelectorAll(".barra")].forEach((b, k) => { b.querySelector("i").style.width = (itens[k][1] / max * 100) + "%"; b.querySelector("b").textContent = itens[k][1]; });
  }
  const A = [170, 38], B = [22, 262], C = [318, 262];
  function tri(pts) {
    let s = `<polygon points="170,38 22,262 318,262" fill="#FDF0E8" stroke="#E5662C" stroke-width="2"/>
    <text x="170" y="24" text-anchor="middle" font-size="14" font-weight="700" fill="#2A211C">Volume e repetição</text>
    <text x="6" y="282" font-size="14" font-weight="700" fill="#2A211C">Conhecimento</text><text x="6" y="298" font-size="14" font-weight="700" fill="#2A211C">técnico</text>
    <text x="334" y="282" text-anchor="end" font-size="14" font-weight="700" fill="#2A211C">Relacionamento</text><text x="334" y="298" text-anchor="end" font-size="14" font-weight="700" fill="#2A211C">e confiança</text>`;
    pts.forEach((w, k) => { const x = w[0] * A[0] + w[1] * B[0] + w[2] * C[0], y = w[0] * A[1] + w[1] * B[1] + w[2] * C[1];
      const novo = k >= (antes.triN || 0);
      s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="#E5662C" fill-opacity=".55" stroke="#B04A1C" stroke-width="1">${novo ? '<animate attributeName="r" values="0;13;7" dur=".9s"/>' : ""}</circle>`; });
    $("#q_tri").innerHTML = s;
  }
  function quad(m) {
    const L = 112, T = 6, W = 300, H = 204, cw = W / 4, ch = H / 3, max = Math.max(1, ...m.flat());
    let s = "";
    for (let e = 0; e < 3; e++) for (let f = 0; f < 4; f++) {
      const x = L + f * cw, y = T + (2 - e) * ch, v = m[e][f], imediato = e === 0 && f >= 2, revisao = e === 1 && f >= 2;
      const base = imediato ? "#E5662C" : revisao ? "#B5781E" : "#8A7D72", op = 0.1 + 0.75 * v / max;
      s += `<rect x="${x + 2}" y="${y + 2}" width="${cw - 4}" height="${ch - 4}" rx="9" fill="${base}" fill-opacity="${op}" stroke="${imediato ? "#B04A1C" : revisao ? "#B5781E" : "#E3DAD0"}" stroke-width="${imediato || revisao ? 2 : 1}" style="transition:fill-opacity .8s"/>`;
      s += `<text x="${x + cw / 2}" y="${y + ch / 2 + 8}" text-anchor="middle" font-size="24" font-weight="700" fill="${op > 0.55 ? "#fff" : "#2A211C"}">${v}</text>`;
    }
    ["Pequeno", "Moderado", "Grande"].forEach((t, e) => { s += `<text x="${L - 10}" y="${T + (2 - e) * ch + ch / 2 + 6}" text-anchor="end" font-size="16" font-weight="700" fill="#2A211C">${t}</text>`; });
    ["Mensal", "Semanal", "Diária", "Várias/dia"].forEach((t, f) => { s += `<text x="${L + f * cw + cw / 2}" y="${T + H + 24}" text-anchor="middle" font-size="15" font-weight="700" fill="#2A211C">${t}</text>`; });
    $("#q_quad").innerHTML = s;
  }
  function niveis(n) {
    const itens = [["executa", "#E5662C", "6 e 7 · A IA executa, a pessoa supervisiona"], ["apoia", "#B5781E", "2 a 5 · A IA apoia, a pessoa decide"], ["faz", "#2A211C", "1 · A pessoa faz"]];
    const tot = Math.max(1, itens.reduce((a, [k]) => a + (n[k] || 0), 0)), el = $("#q_niveis");
    if (!el.children.length) el.innerHTML = itens.map(([k, c, t]) => `<div class="nv" data-k="${k}"><span class="c" style="background:${c}">0%</span><span><b>${t}</b><span class="tr"><i style="width:0;background:${c}"></i></span></span><span class="num">0</span></div>`).join("");
    itens.forEach(([k]) => { const r = el.querySelector(`[data-k="${k}"]`), v = n[k] || 0;
      r.querySelector(".c").textContent = Math.round(v / tot * 100) + "%"; r.querySelector("i").style.width = (v / tot * 100) + "%"; r.querySelector(".num").textContent = v; });
  }
  const nome = (lista, id) => (lista.find(x => x.id === id) || {}).nome || id;
  function marcar(chave, valor) {
    const j = JSON.stringify(valor);
    if (antes[chave] !== undefined && antes[chave] !== j) { const c = document.getElementById("c_" + chave); c.classList.add("mudou"); setTimeout(() => c.classList.remove("mudou"), 2200); }
    antes[chave] = j;
  }
  return {
    montar(el) {
      el.innerHTML = Q.map(([k, h3, h2, corpo], i) => `<section class="card" id="c_${k}" style="--tom:${TOM[k]}"><span class="n">${i + 1}</span><span class="ic">${ICO[k]}</span><h3>${h3}</h3><h2>${h2}</h2>${corpo}</section>`).join("");
      tri([]); quad([[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]); niveis({});
      barras($("#q_areas"), []); barras($("#q_desps"), []); barras($("#q_doms"), []);
    },
    desenhar(d) {
      const D = EV.dados;
      barras($("#q_areas"), d.areas, "#2F6B6F"); marcar("areas", d.areas);
      const ds = d.desps.map(([i, v]) => [nome(D.desperdicios, i), v]); barras($("#q_desps"), ds); marcar("desps", ds);
      const dm = d.doms.map(([i, v]) => [nome(D.dominios, i), v]); barras($("#q_doms"), dm, "#4E6E8E"); marcar("doms", dm);
      tri(d.tri); marcar("tri", d.tri.length); antes.triN = d.tri.length;
      quad(d.quad); marcar("quad", d.quad); niveis(d.niveis); marcar("niveis", d.niveis);
    }
  };
})();
window.RENDER = RENDER;
