/**
 * Pulso · interação ao vivo com a plateia (Gino Terentim · Rethinking Learning)
 * Serviço único: eventos, interações, respostas, painel agregado, administração,
 * convidados da agenda, relatório em Google Slides (PDF) e envio por e-mail.
 *
 * Implantação: Implantar > Nova implantação > App da Web; executar como: eu; acesso: qualquer pessoa.
 * Primeira vez: executar a função configurar() no editor e autorizar; o token de administração aparece no registro.
 */
var VERSAO = '2026-12-19a';
var BASE = 'https://ginoterentimjr.github.io/pulso/';
var IMG = BASE + 'img/relatorio/';
var MODELO_IA = 'claude-opus-5-5';
var MODELO_IA_RESERVA = 'claude-haiku-5-5';
var TIPOS = ['multipla', 'varias', 'nuvem', 'escala5', 'escala10', 'aberta', 'ranking', 'triade', 'mapa'];
var NOME_TIPO = {multipla: 'Múltipla escolha', varias: 'Várias escolhas', nuvem: 'Nuvem de palavras', escala5: 'Escala de 1 a 5',
                 escala10: 'Escala de 0 a 10', aberta: 'Pergunta aberta', ranking: 'Ranking',
                 triade: 'Tríade de sensemaking', mapa: 'Mapa de dois eixos'};
var CAB = {
  Eventos: ['id', 'nome', 'cliente', 'data', 'compromisso', 'destinatarios', 'contexto', 'minimo', 'status', 'chave', 'enviado_em', 'pdf', 'apresentacao', 'criado', 'enviar_contratantes', 'enviar_participantes'],
  Interacoes: ['id', 'evento', 'ordem', 'titulo', 'pergunta', 'tipo', 'opcoes', 'status', 'estilo', 'criado'],
  Respostas: ['data', 'interacao', 'aparelho', 'resposta'],
  Envios: ['data', 'evento', 'versao', 'destinatarios', 'pdf', 'apresentacao', 'resultado'],
  Contatos: ['data', 'evento', 'email', 'enviado_em']
};
var AVISO_IA = 'Texto gerado por inteligência artificial durante a palestra, a partir das respostas anônimas da plateia, e pode conter imprecisões. ' +
  'A consultoria revisará este relatório e encaminhará eventuais correções; se identificar algo a ajustar, o cliente também pode solicitar.';

// ============================================================ entrada
function doGet() { return saida({ok: true, servico: 'pulso', versao: VERSAO}); }

function doPost(e) {
  var req = {};
  try { req = JSON.parse(e.postData.contents || '{}'); } catch (x) { return saida({ok: false, erro: 'json'}); }
  try {
    var a = req.acao;
    if (a === 'config') return saida(acaoConfig(req));
    if (a === 'sequencia') return saida(acaoSequencia(req));
    if (a === 'responder') return saida(acaoResponder(req));
    if (a === 'painel') return saida(acaoPainel(req));
    if (a === 'gatilho') return saida(acaoGatilho(req));
    if (a === 'contato') return saida(acaoContato(req));
    if (a === 'cert_pedir') return saida(acaoCertPedir(req));
    if (a === 'cert_status') return saida(acaoCertStatus(req));
    if (a === 'cert_verificar') return saida(acaoCertVerificar(req));
    if (!admin(req)) return saida({ok: false, erro: 'acesso'});
    if (a === 'estado') return saida(acaoEstado());
    if (a === 'salvar_evento') return saida(acaoSalvarEvento(req));
    if (a === 'salvar_interacao') return saida(acaoSalvarInteracao(req));
    if (a === 'ordenar') return saida(acaoOrdenar(req));
    if (a === 'excluir') return saida(acaoExcluir(req));
    if (a === 'duplicar') return saida(acaoDuplicar(req));
    if (a === 'resetar') return saida(acaoResetar(req));
    if (a === 'convidados') return saida(acaoConvidados(req));
    if (a === 'relatorio') return saida(acaoRelatorio(req));
    if (a === 'assistente') return saida(acaoAssistente(req));
    if (a === 'aplicar_questionario') return saida(acaoAplicarQuestionario(req));
    if (a === 'chave_ia') return saida(acaoChaveIA(req));
    if (a === 'cert_listar') return saida(acaoCertListar(req));
    if (a === 'cert_decidir') return saida(acaoCertDecidir(req));
    return saida({ok: false, erro: 'acao'});
  } catch (x) {
    console.error(x && x.stack || x);
    return saida({ok: false, erro: 'falha', detalhe: String(x && x.message || x)});
  }
}

function saida(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function props() { return PropertiesService.getScriptProperties(); }
function admin(req) { var t = props().getProperty('ADMIN'); return !!t && req.token === t; }
function agora() { return Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'dd/MM/yyyy HH:mm:ss'); }
function seguro(v, n) { v = String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 300); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function aleatorio(n, alfabeto) {
  alfabeto = alfabeto || 'abcdefghjkmnpqrstuvwxyz23456789'; var s = '';
  for (var i = 0; i < n; i++) s += alfabeto.charAt(Math.floor(Math.random() * alfabeto.length));
  return s;
}
function slug(t) {
  return String(t || 'evento').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'evento';
}

// ============================================================ configuração inicial
function configurar() {
  var p = props();
  if (!p.getProperty('ADMIN')) p.setProperty('ADMIN', aleatorio(24, 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'));
  planilha(); pasta();
  console.log('Token de administração do Pulso: ' + p.getProperty('ADMIN'));
  console.log('Planilha: ' + planilha().getUrl());
  console.log('Pasta dos relatórios: ' + pasta().getUrl());
  return p.getProperty('ADMIN');
}

// A planilha nunca é recriada quando já existe uma registrada: uma falha passageira do Google
// (comum com muitos acessos simultâneos) não pode trocar a base de dados no meio de uma aula.
var _PLANILHA = null;
function planilha() {
  if (_PLANILHA) return _PLANILHA;
  var p = props(), id = p.getProperty('PLANILHA');
  if (id) {
    for (var t = 0; t < 5; t++) {
      try { _PLANILHA = SpreadsheetApp.openById(id); return _PLANILHA; } catch (x) { Utilities.sleep(300 * (t + 1)); }
    }
    throw new Error('planilha_indisponivel');
  }
  _PLANILHA = SpreadsheetApp.create('Pulso · Dados');
  p.setProperty('PLANILHA', _PLANILHA.getId());
  try { DriveApp.getFileById(_PLANILHA.getId()).moveTo(pasta()); } catch (x) {}
  return _PLANILHA;
}

// Uso único: aponta o serviço de volta para a planilha original.
function restaurarPlanilha() {
  var id = '1ryiUubd2p1uioNRh9iT_9FqACtSEd40I7mETCQp19LI';
  SpreadsheetApp.openById(id);
  props().setProperty('PLANILHA', id);
  CacheService.getScriptCache().removeAll(['tab_Eventos', 'tab_Interacoes', 'tab_Respostas']);
  console.log('PLANILHA = ' + id);
}

function pasta() {
  var p = props(), id = p.getProperty('PASTA');
  if (id) { try { return DriveApp.getFolderById(id); } catch (x) {} }
  var f = DriveApp.createFolder('Pulso · Relatórios');
  p.setProperty('PASTA', f.getId());
  return f;
}

// ============================================================ planilha
function aba(nome) {
  var ss = planilha(), a = ss.getSheetByName(nome);
  if (!a) {
    a = ss.getSheetByName('Página1') || ss.getSheetByName('Sheet1');
    if (a && a.getLastRow() === 0 && nome === 'Eventos') a.setName(nome); else a = ss.insertSheet(nome);
    a.getRange(1, 1, 1, CAB[nome].length).setValues([CAB[nome]]).setFontWeight('bold').setBackground('#2A211C').setFontColor('#FBEEE5');
    a.setFrozenRows(1);
  }
  return a;
}

function ler(nome) {
  var a = aba(nome), n = a.getLastRow(), cab = CAB[nome];
  if (n < 2) return [];
  var v = a.getRange(2, 1, n - 1, cab.length).getValues();
  return v.map(function (r, i) {
    var o = {_linha: i + 2};
    cab.forEach(function (c, j) { o[c] = r[j] instanceof Date ? Utilities.formatDate(r[j], 'America/Sao_Paulo', 'yyyy-MM-dd') : r[j]; });
    return o;
  });
}

function linha(nome, o) { return CAB[nome].map(function (c) { return o[c] == null ? '' : o[c]; }); }
function limparCache(nome) { if (nome !== 'Respostas') { try { CacheService.getScriptCache().remove('tab_' + nome); } catch (x) {} } }
function inserir(nome, o) { aba(nome).appendRow(linha(nome, o)); limparCache(nome); }
function atualizar(nome, o) { aba(nome).getRange(o._linha, 1, 1, CAB[nome].length).setValues([linha(nome, o)]); limparCache(nome); }

function manterLinhas(nome, manter) {
  var a = aba(nome), todos = ler(nome), fica = todos.filter(manter);
  if (fica.length === todos.length) return 0;
  if (todos.length) a.getRange(2, 1, todos.length, CAB[nome].length).clearContent();
  if (fica.length) a.getRange(2, 1, fica.length, CAB[nome].length).setValues(fica.map(function (o) { return linha(nome, o); }));
  limparCache(nome);
  return todos.length - fica.length;
}

function acharEvento(id) { return ler('Eventos').filter(function (e) { return e.id === id; })[0] || null; }
function lerRapido(nome) {
  var c = CacheService.getScriptCache(), k = 'tab_' + nome, g = c.get(k);
  if (g) { try { return JSON.parse(g); } catch (x) {} }
  var v = ler(nome); try { c.put(k, JSON.stringify(v), 10); } catch (x) {}
  return v;
}
function acharInteracaoRapida(id) { return lerRapido('Interacoes').filter(function (i) { return i.id === id; })[0] || null; }
function acharEventoRapido(id) { return lerRapido('Eventos').filter(function (e) { return e.id === id; })[0] || null; }
function acharInteracao(id) { return ler('Interacoes').filter(function (i) { return i.id === id; })[0] || null; }
function interacoesDe(eid) {
  return ler('Interacoes').filter(function (i) { return i.evento === eid; })
    .sort(function (a, b) { return (Number(a.ordem) || 0) - (Number(b.ordem) || 0); });
}
function opcoesDe(it) { try { var o = JSON.parse(it.opcoes || '[]'); return Array.isArray(o) ? o : []; } catch (x) { return []; } }

function publica(it, ev) {
  return {id: it.id, evento: it.evento, titulo: it.titulo || (ev ? ev.nome : ''), pergunta: it.pergunta, tipo: it.tipo,
          opcoes: opcoesDe(it), status: it.status, estilo: it.estilo || 'Claro',
          eventoNome: ev ? ev.nome : '', cliente: ev ? ev.cliente : '', pedeEmail: !!ev && ev.enviar_participantes === 'sim'};
}

// ============================================================ ações públicas
function acaoConfig(req) {
  var it = acharInteracaoRapida(String(req.i || ''));
  if (!it) return {ok: false, erro: 'nao_encontrada'};
  return {ok: true, interacao: publica(it, acharEventoRapido(it.evento))};
}

function acaoSequencia(req) {
  var ev = acharEventoRapido(String(req.e || ''));
  if (!ev) return {ok: false, erro: 'nao_encontrado'};
  var its = lerRapido('Interacoes').filter(function (i) { return i.evento === ev.id; })
    .sort(function (a, b) { return (Number(a.ordem) || 0) - (Number(b.ordem) || 0); }).filter(function (i) { return i.status === 'Ativa'; }).map(function (i) { return publica(i, ev); });
  return {ok: true, evento: {id: ev.id, nome: ev.nome, cliente: ev.cliente, pedeEmail: ev.enviar_participantes === 'sim'}, interacoes: its};
}

function sim(v, padrao) { return v === '' || v == null ? padrao : v === 'sim'; }
function querContratantes(ev) { return sim(ev.enviar_contratantes, true); }
function querParticipantes(ev) { return sim(ev.enviar_participantes, false); }
function contatosDe(eid) { return ler('Contatos').filter(function (c) { return c.evento === eid; }); }

// O participante deixa o e-mail para receber o relatório; se o relatório já saiu, recebe na hora.
function acaoContato(req) {
  var ev = acharEvento(String(req.e || ''));
  if (!ev || !querParticipantes(ev)) return {ok: false, erro: 'indisponivel'};
  var m = normalizarEmails(req.email)[0];
  if (!m) return {ok: false, erro: 'email'};
  var trava = LockService.getScriptLock(); trava.waitLock(20000);
  var c;
  try {
    c = contatosDe(ev.id).filter(function (x) { return x.email === m; })[0];
    if (!c) { inserir('Contatos', {data: agora(), evento: ev.id, email: m, enviado_em: ''}); c = contatosDe(ev.id).filter(function (x) { return x.email === m; })[0]; }
  } finally { trava.releaseLock(); }
  if (ev.enviado_em && ev.pdf && !c.enviado_em) {
    try { enviarParticipantes(ev, [c], null, arquivoPDF(ev)); } catch (x) { console.error(x); }
  }
  return {ok: true};
}

function validar(it, r) {
  var op = opcoesDe(it), t = it.tipo, n = op.length;
  if (t === 'multipla') { r = Number(r); return r >= 0 && r < n && Math.floor(r) === r ? r : null; }
  if (t === 'varias') { if (!Array.isArray(r)) return null; r = r.map(Number).filter(function (x, i, a) { return x >= 0 && x < n && a.indexOf(x) === i; }); return r.length ? r : null; }
  if (t === 'ranking') { if (!Array.isArray(r) || r.length !== n) return null; r = r.map(Number); var ok = r.slice().sort(function (a, b) { return a - b; }).every(function (x, i) { return x === i; }); return ok ? r : null; }
  if (t === 'escala5') { r = Number(r); return r >= 1 && r <= 5 && Math.floor(r) === r ? r : null; }
  if (t === 'escala10') { r = Number(r); return r >= 0 && r <= 10 && Math.floor(r) === r ? r : null; }
  if (t === 'nuvem') { if (!Array.isArray(r)) return null; r = r.map(function (p) { return seguro(p, 30).replace(/^'/, ''); }).filter(Boolean).slice(0, 3); return r.length ? r : null; }
  if (t === 'aberta') { r = seguro(r, 400).replace(/^'/, ''); return r.length > 1 ? r : null; }
  if (t === 'triade') {
    if (!Array.isArray(r) || r.length !== 3) return null; r = r.map(Number);
    if (r.some(function (x) { return !(x >= 0 && x <= 1); })) return null;
    var s3 = r.reduce(sum, 0); if (s3 < 0.97 || s3 > 1.03) return null;
    return r.map(function (x) { return Math.round(x / s3 * 1000) / 1000; });
  }
  if (t === 'mapa') {
    if (!Array.isArray(r) || r.length !== 2) return null; r = r.map(Number);
    if (r.some(function (x) { return !(x >= 0 && x <= 100); })) return null;
    return r.map(function (x) { return Math.round(x * 10) / 10; });
  }
  return null;
}

function acaoResponder(req) {
  var it = acharInteracaoRapida(String(req.i || ''));
  if (!it) return {ok: false, erro: 'nao_encontrada'};
  if (it.status !== 'Ativa') return {ok: false, erro: 'encerrada'};
  var ap = seguro(req.aparelho, 80);
  var r = validar(it, req.resposta);
  if (!ap || r === null) return {ok: false, erro: 'dados'};
  // Carga alta: cada resposta é só acrescentada (appendRow é atômico), sem reler a planilha nem esperar trava.
  // Nas perguntas de resposta única, a agregação considera a última resposta de cada aparelho.
  if (it.tipo === 'nuvem' || it.tipo === 'aberta') {
    var c = CacheService.getScriptCache(), k = 'n_' + it.id + '_' + ap, n = Number(c.get(k) || 0);
    if (n >= 5) return {ok: false, erro: 'limite'};
    c.put(k, String(n + 1), 21600);
  }
  // Plateias grandes: a resposta entra numa fila em cache sob uma trava de milissegundos;
  // a fila é descarregada na planilha em lote (a cada 40 respostas, ao abrir o painel ou o relatório).
  var n = enfileirar(linha('Respostas', {data: agora(), interacao: it.id, aparelho: ap, resposta: JSON.stringify(r)}));
  if (n < 0) return {ok: false, erro: 'ocupado'};
  if (n >= 40) { try { descarregar(); } catch (x) { console.error(x); } }
  CacheService.getScriptCache().remove('p_' + it.id);
  return {ok: true};
}

function agregar(it, linhas) {
  var op = opcoesDe(it), t = it.tipo, d = {ok: true, tipo: t, total: 0};
  var rs = linhas.map(function (x) { try { return {ap: x.aparelho, r: JSON.parse(x.resposta)}; } catch (e) { return null; } }).filter(Boolean);
  if (t !== 'nuvem' && t !== 'aberta') {
    var ultima = {}; rs.forEach(function (x) { ultima[x.ap] = x; });
    rs = Object.keys(ultima).map(function (k) { return ultima[k]; });
  }
  var pessoas = {}; rs.forEach(function (x) { pessoas[x.ap] = 1; });
  d.pessoas = Object.keys(pessoas).length;
  if (t === 'multipla' || t === 'varias') {
    d.contagens = op.map(function () { return 0; });
    rs.forEach(function (x) { [].concat(x.r).forEach(function (i) { if (d.contagens[i] != null) d.contagens[i]++; }); });
    d.total = rs.length;
  } else if (t === 'ranking') {
    d.pontos = op.map(function () { return 0; });
    rs.forEach(function (x) { x.r.forEach(function (oi, pos) { if (d.pontos[oi] != null) d.pontos[oi] += op.length - pos; }); });
    d.total = rs.length;
  } else if (t === 'escala5' || t === 'escala10') {
    var ini = t === 'escala5' ? 1 : 0, fim = t === 'escala5' ? 5 : 10, soma = 0;
    d.dist = []; for (var v = ini; v <= fim; v++) d.dist.push(0);
    rs.forEach(function (x) { d.dist[x.r - ini]++; soma += x.r; });
    d.total = rs.length; d.media = d.total ? Math.round(soma / d.total * 10) / 10 : 0;
    if (t === 'escala10' && d.total) {
      var pro = d.dist.slice(9).reduce(sum, 0), det = d.dist.slice(0, 7).reduce(sum, 0);
      d.nps = Math.round((pro - det) / d.total * 100);
    }
  } else if (t === 'nuvem') {
    var cont = {}, forma = {};
    rs.forEach(function (x) { x.r.forEach(function (p) { var k = p.toLowerCase().trim(); if (!k) return; cont[k] = (cont[k] || 0) + 1; if (!forma[k]) forma[k] = p.trim(); }); });
    d.palavras = Object.keys(cont).map(function (k) { return [forma[k], cont[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 80);
    d.total = rs.length;
  } else if (t === 'aberta') {
    d.notas = rs.map(function (x) { return x.r; }).reverse();
    d.total = rs.length;
  } else if (t === 'triade') {
    // Cada marca é o peso de cada vértice (soma 1). Zonas: o vértice que pesa mais; "equilíbrio" quando nenhum passa de 45%.
    d.marcas = rs.map(function (x) { return x.r; }).filter(function (r) { return Array.isArray(r) && r.length === 3; });
    d.total = d.marcas.length;
    d.media = [0, 1, 2].map(function (i) { return d.total ? Math.round(d.marcas.reduce(function (a, r) { return a + r[i]; }, 0) / d.total * 1000) / 1000 : 0; });
    d.zonas = [0, 0, 0, 0];
    d.marcas.forEach(function (r) { var m = Math.max(r[0], r[1], r[2]); d.zonas[m < 0.45 ? 3 : r.indexOf(m)]++; });
  } else if (t === 'mapa') {
    // Marcas de 0 a 100 nos dois eixos. Quadrantes: 0 alto-esquerda, 1 alto-direita, 2 baixo-esquerda, 3 baixo-direita.
    d.marcas = rs.map(function (x) { return x.r; }).filter(function (r) { return Array.isArray(r) && r.length === 2; });
    d.total = d.marcas.length;
    d.media = [0, 1].map(function (i) { return d.total ? Math.round(d.marcas.reduce(function (a, r) { return a + r[i]; }, 0) / d.total * 10) / 10 : 0; });
    d.quadrantes = [0, 0, 0, 0];
    d.marcas.forEach(function (r) { d.quadrantes[(r[1] >= 50 ? 0 : 2) + (r[0] >= 50 ? 1 : 0)]++; });
  }
  return d;
}
function sum(a, b) { return a + b; }

function enfileirar(lin) {
  var trava = LockService.getScriptLock();
  if (!trava.tryLock(15000)) return -1;
  try {
    var c = CacheService.getScriptCache(), fila = JSON.parse(c.get('fila_respostas') || '[]');
    fila.push(lin); c.put('fila_respostas', JSON.stringify(fila), 21600);
    return fila.length;
  } finally { trava.releaseLock(); }
}
function descarregar() {
  var trava = LockService.getScriptLock();
  if (!trava.tryLock(20000)) return 0;
  try {
    var c = CacheService.getScriptCache(), fila = JSON.parse(c.get('fila_respostas') || '[]');
    if (!fila.length) return 0;
    var a = aba('Respostas');
    a.getRange(a.getLastRow() + 1, 1, fila.length, CAB.Respostas.length).setValues(fila);
    SpreadsheetApp.flush();
    c.remove('fila_respostas');
    return fila.length;
  } finally { trava.releaseLock(); }
}

function acaoPainel(req) {
  var id = String(req.i || ''), c = CacheService.getScriptCache(), k = 'p_' + id, guardado = c.get(k);
  if (guardado) return JSON.parse(guardado);
  try { descarregar(); } catch (x) {}
  var it = acharInteracaoRapida(id);
  if (!it) return {ok: false, erro: 'nao_encontrada'};
  var d = agregar(it, ler('Respostas').filter(function (x) { return x.interacao === id; }));
  try { c.put(k, JSON.stringify(d), 3); } catch (x) {}
  return d;
}

// O suplemento do PowerPoint chama o gatilho quando o slide de envio aparece.
function acaoGatilho(req) {
  try { descarregar(); } catch (x) {}
  var ev = acharEvento(String(req.e || ''));
  if (!ev || !ev.chave || req.chave !== ev.chave) return {ok: false, erro: 'acesso'};
  if (ev.enviado_em) return {ok: true, situacao: 'ja_enviado', em: ev.enviado_em};
  var dados = dadosRelatorio(ev);
  var minimo = Number(ev.minimo) || 10;
  if (dados.pessoas < minimo) return {ok: true, situacao: 'poucas_respostas', pessoas: dados.pessoas, minimo: minimo};
  var temContr = querContratantes(ev) && destinatarios(ev).length, temPart = querParticipantes(ev) && contatosDe(ev.id).length;
  if (!temContr && !temPart) return {ok: true, situacao: 'sem_destinatarios'};
  var fila = JSON.parse(props().getProperty('FILA') || '[]');
  if (fila.indexOf(ev.id) < 0) fila.push(ev.id);
  props().setProperty('FILA', JSON.stringify(fila));
  ScriptApp.newTrigger('processarFila').timeBased().after(2000).create();
  return {ok: true, situacao: 'agendado', pessoas: dados.pessoas};
}

function processarFila() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'processarFila') ScriptApp.deleteTrigger(t); });
  var trava = LockService.getScriptLock(); if (!trava.tryLock(5000)) return;
  try {
    var fila = JSON.parse(props().getProperty('FILA') || '[]');
    props().setProperty('FILA', '[]');
    fila.forEach(function (id) {
      var ev = acharEvento(id);
      if (ev && !ev.enviado_em) { try { gerarEEnviar(ev, {enviar: true}); } catch (x) { registrarEnvio(ev, 'falha', [], null, null, String(x && x.message || x)); } }
    });
  } finally { trava.releaseLock(); }
}

// ============================================================ administração
function acaoEstado() {
  try { descarregar(); } catch (x) {}
  var evs = ler('Eventos'), its = ler('Interacoes'), rs = ler('Respostas'), envios = ler('Envios');
  var cont = {}, pess = {};
  rs.forEach(function (r) { cont[r.interacao] = (cont[r.interacao] || 0) + 1; });
  var porEvento = {};
  its.forEach(function (i) { (porEvento[i.evento] = porEvento[i.evento] || []).push(i); });
  var mapaIt = {}; its.forEach(function (i) { mapaIt[i.id] = i.evento; });
  rs.forEach(function (r) { var e = mapaIt[r.interacao]; if (e) { (pess[e] = pess[e] || {})[r.aparelho] = 1; } });
  return {
    ok: true, versao: VERSAO, temChaveIA: !!props().getProperty('ANTHROPIC'), erroIA: props().getProperty('ERRO_IA') || '', modeloIA: MODELO_IA, modeloReserva: MODELO_IA_RESERVA, ultimoModeloIA: props().getProperty('ULTIMO_MODELO_IA') || '', dono: Session.getEffectiveUser().getEmail(),
    planilha: planilha().getUrl(), pastaRelatorios: pasta().getUrl(),
    eventos: evs.map(function (e) {
      var lista = (porEvento[e.id] || []).sort(function (a, b) { return (Number(a.ordem) || 0) - (Number(b.ordem) || 0); });
      return {id: e.id, nome: e.nome, cliente: e.cliente, data: e.data, compromisso: e.compromisso, destinatarios: e.destinatarios,
              contexto: e.contexto, minimo: Number(e.minimo) || 10, status: e.status || 'Rascunho', chave: e.chave,
              enviado_em: e.enviado_em, pdf: e.pdf, apresentacao: e.apresentacao, criado: e.criado,
              pessoas: Object.keys(pess[e.id] || {}).length, contatos: contatosDe(e.id).length,
              enviar_contratantes: querContratantes(e), enviar_participantes: querParticipantes(e),
              interacoes: lista.map(function (i) { var o = publica(i, e); o.ordem = Number(i.ordem) || 0; o.respostas = cont[i.id] || 0; return o; }),
              envios: envios.filter(function (x) { return x.evento === e.id; }).map(function (x) { return {data: x.data, versao: x.versao, destinatarios: x.destinatarios, pdf: x.pdf, apresentacao: x.apresentacao, resultado: x.resultado}; })};
    })
  };
}

function acaoSalvarEvento(req) {
  var d = req.evento || {}, ev = d.id ? acharEvento(d.id) : null, novo = !ev;
  if (novo) ev = {id: slug(d.nome) + '-' + aleatorio(4), criado: agora(), status: 'Rascunho', chave: aleatorio(12), minimo: 10};
  ['nome', 'cliente', 'data', 'compromisso', 'contexto', 'status'].forEach(function (c) { if (d[c] != null) ev[c] = seguro(d[c], c === 'contexto' ? 3000 : 300); });
  if (d.destinatarios != null) ev.destinatarios = normalizarEmails(d.destinatarios).join(', ');
  if (d.minimo != null) ev.minimo = Math.max(1, Math.min(500, Number(d.minimo) || 10));
  if (d.enviar_contratantes != null) ev.enviar_contratantes = d.enviar_contratantes ? 'sim' : 'nao';
  if (d.enviar_participantes != null) ev.enviar_participantes = d.enviar_participantes ? 'sim' : 'nao';
  if (novo) { ev.enviar_contratantes = ev.enviar_contratantes || 'sim'; ev.enviar_participantes = ev.enviar_participantes || 'nao'; }
  if (novo) inserir('Eventos', ev); else atualizar('Eventos', ev);
  return {ok: true, id: ev.id};
}

function normalizarEmails(v) {
  var lista = String(v || '').toLowerCase().match(/[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}/g) || [];
  return lista.filter(function (x, i, a) { return a.indexOf(x) === i; });
}
function destinatarios(ev) { return normalizarEmails(ev.destinatarios); }

function acaoSalvarInteracao(req) {
  var d = req.interacao || {}, it = d.id ? acharInteracao(d.id) : null, novo = !it;
  if (novo) {
    if (!acharEvento(d.evento)) return {ok: false, erro: 'evento'};
    it = {id: aleatorio(6), evento: d.evento, ordem: interacoesDe(d.evento).length + 1, criado: agora(), status: 'Rascunho', estilo: 'Claro'};
  }
  if (d.tipo != null) { if (TIPOS.indexOf(d.tipo) < 0) return {ok: false, erro: 'tipo'}; it.tipo = d.tipo; }
  ['titulo', 'pergunta', 'status', 'estilo'].forEach(function (c) { if (d[c] != null) it[c] = seguro(d[c], c === 'pergunta' ? 300 : 120); });
  if (d.opcoes != null) it.opcoes = JSON.stringify((Array.isArray(d.opcoes) ? d.opcoes : String(d.opcoes).split('\n')).map(function (o) { return seguro(o, 120).replace(/^'/, ''); }).filter(Boolean).slice(0, 12));
  if (!it.tipo) it.tipo = 'multipla';
  if (novo) inserir('Interacoes', it); else atualizar('Interacoes', it);
  CacheService.getScriptCache().remove('p_' + it.id);
  return {ok: true, id: it.id};
}

function acaoOrdenar(req) {
  var ids = req.ids || [];
  ler('Interacoes').forEach(function (i) { var k = ids.indexOf(i.id); if (i.evento === req.evento && k >= 0 && Number(i.ordem) !== k + 1) { i.ordem = k + 1; atualizar('Interacoes', i); } });
  return {ok: true};
}

function acaoExcluir(req) {
  try { descarregar(); } catch (x) {}
  if (req.tipo === 'interacao') {
    manterLinhas('Respostas', function (r) { return r.interacao !== req.id; });
    manterLinhas('Interacoes', function (i) { return i.id !== req.id; });
  } else if (req.tipo === 'evento') {
    var ids = interacoesDe(req.id).map(function (i) { return i.id; });
    manterLinhas('Respostas', function (r) { return ids.indexOf(r.interacao) < 0; });
    manterLinhas('Interacoes', function (i) { return i.evento !== req.id; });
    manterLinhas('Eventos', function (e) { return e.id !== req.id; });
  }
  return {ok: true};
}

function acaoDuplicar(req) {
  if (req.tipo === 'interacao') {
    var it = acharInteracao(req.id); if (!it) return {ok: false, erro: 'nao_encontrada'};
    var c = JSON.parse(JSON.stringify(it)); delete c._linha;
    c.id = aleatorio(6); c.titulo = it.titulo; c.status = 'Rascunho'; c.ordem = interacoesDe(it.evento).length + 1; c.criado = agora();
    inserir('Interacoes', c); return {ok: true, id: c.id};
  }
  var ev = acharEvento(req.id); if (!ev) return {ok: false, erro: 'nao_encontrado'};
  var n = JSON.parse(JSON.stringify(ev)); delete n._linha;
  n.id = slug(ev.nome) + '-' + aleatorio(4); n.nome = ev.nome + ' (cópia)'; n.status = 'Rascunho'; n.chave = aleatorio(12);
  n.enviado_em = ''; n.pdf = ''; n.apresentacao = ''; n.criado = agora(); n.destinatarios = ''; n.compromisso = '';
  inserir('Eventos', n);
  interacoesDe(ev.id).forEach(function (i) {
    var c = JSON.parse(JSON.stringify(i)); delete c._linha; c.id = aleatorio(6); c.evento = n.id; c.status = 'Rascunho'; c.criado = agora();
    inserir('Interacoes', c);
  });
  return {ok: true, id: n.id};
}

function acaoResetar(req) {
  try { descarregar(); } catch (x) {}
  var ids = req.tipo === 'interacao' ? [req.id] : interacoesDe(req.id).map(function (i) { return i.id; });
  var n = manterLinhas('Respostas', function (r) { return ids.indexOf(r.interacao) < 0; });
  ids.forEach(function (id) { CacheService.getScriptCache().remove('p_' + id); });
  if (req.tipo === 'evento') { var ev = acharEvento(req.id); if (ev) { ev.enviado_em = ''; atualizar('Eventos', ev); } manterLinhas('Contatos', function (c) { return c.evento !== req.id; }); }
  return {ok: true, removidas: n};
}

function acaoChaveIA(req) {
  var v = String(req.valor || '').trim();
  if (!v) { props().deleteProperty('ANTHROPIC'); return {ok: true, temChaveIA: false}; }
  if (!/^sk-ant-/.test(v)) return {ok: false, erro: 'formato'};
  props().setProperty('ANTHROPIC', v);
  return {ok: true, temChaveIA: true};
}

// Convidados de um compromisso da agenda do dono do serviço.
function acaoConvidados(req) {
  var dono = Session.getEffectiveUser().getEmail().toLowerCase(), dominio = dono.split('@')[1];
  var ini = req.data ? new Date(req.data + 'T00:00:00-03:00') : new Date();
  var fim = new Date(ini.getTime() + (Number(req.dias) || 1) * 86400000);
  if (!req.data) { ini = new Date(ini.getTime() - 30 * 86400000); fim = new Date(fim.getTime() + 120 * 86400000); }
  var opc = req.termo ? {search: String(req.termo)} : {};
  var evs = CalendarApp.getDefaultCalendar().getEvents(ini, fim, opc).slice(0, 25);
  return {ok: true, compromissos: evs.map(function (e) {
    var conv = e.getGuestList(true).map(function (g) { return String(g.getEmail()).toLowerCase(); })
      .filter(function (m) { return m && m !== dono && m.split('@')[1] !== dominio && m.indexOf('calendar.google.com') < 0; });
    return {id: e.getId(), titulo: e.getTitle(), inicio: Utilities.formatDate(e.getStartTime(), 'America/Sao_Paulo', 'dd/MM/yyyy HH:mm'),
            convidados: conv.filter(function (x, i, a) { return a.indexOf(x) === i; })};
  })};
}

function acaoRelatorio(req) {
  try { descarregar(); } catch (x) {}
  var ev = acharEvento(String(req.e || ''));
  if (!ev) return {ok: false, erro: 'nao_encontrado'};
  var r = gerarEEnviar(ev, {enviar: !!req.enviar, revisado: !!req.revisado});
  return r;
}

function rotulosMapa(op) {
  op = op || [];
  var q = {x0: op[0] || 'Menos', x1: op[1] || 'Mais', y0: op[2] || 'Menos', y1: op[3] || 'Mais'};
  q.quad = [op[4] || (q.y1 + ' e ' + q.x0), op[5] || (q.y1 + ' e ' + q.x1), op[6] || (q.y0 + ' e ' + q.x0), op[7] || (q.y0 + ' e ' + q.x1)];
  return q;
}
function triadeSlides(p, a, op, tom, y) {
  var lado = 210, hT = lado * 0.866, x0 = (W - lado) / 2, top = y + 20, base = top + hT;
  var A = [x0 + lado / 2, top], B = [x0, base], C = [x0 + lado, base];
  p.forma(x0, top, lado, hT, claro(tom, 0.85), {forma: 'TRIANGLE', borda: tom, esp: 1.2});
  a.marcas.slice(0, 300).forEach(function (r) {
    var px = r[0] * A[0] + r[1] * B[0] + r[2] * C[0], py = r[0] * A[1] + r[1] * B[1] + r[2] * C[1];
    p.forma(px - 3.5, py - 3.5, 7, 7, tom, {forma: 'ELLIPSE', alfa: 0.6});
  });
  var mx = a.media[0] * A[0] + a.media[1] * B[0] + a.media[2] * C[0], my = a.media[0] * A[1] + a.media[1] * B[1] + a.media[2] * C[1];
  p.forma(mx - 8, my - 8, 16, 16, null, {forma: 'ELLIPSE', borda: COR.tinta, esp: 2});
  p.texto(A[0] - 110, top - 20, 220, 14, [[cortar(op[0] || 'A', 50), {t: 9.5, neg: true, cor: COR.tinta}]], {al: 'CENTER'});
  p.texto(B[0] - 130, base - 10, 122, 30, [[cortar(op[1] || 'B', 50), {t: 9.5, neg: true, cor: COR.tinta}]], {al: 'END'});
  p.texto(C[0] + 8, base - 10, 122, 30, [[cortar(op[2] || 'C', 50), {t: 9.5, neg: true, cor: COR.tinta}]]);
  var cw = (W - 2 * M - 20) / 2, ly = base + 22, l1 = ly, l2 = ly, nomes = ['Perto de ' + (op[0] || 'A'), 'Perto de ' + (op[1] || 'B'), 'Perto de ' + (op[2] || 'C'), 'No equilíbrio'];
  p.texto(M, l1, cw, 12, [['MÉDIA DA PLATEIA', {t: 8, neg: true, cor: tom}]]); l1 += 16;
  [0, 1, 2].forEach(function (i) { p.texto(M, l1, cw, 26, [[Math.round(a.media[i] * 100) + '%  ', {t: 12, neg: true, cor: tom}], [cortar(op[i] || '', 60), {t: 9.5, cor: COR.corpo}]]); l1 += 26; });
  p.texto(M + cw + 20, l2, cw, 12, [['ONDE AS PESSOAS SE POSICIONARAM', {t: 8, neg: true, cor: tom}]]); l2 += 16;
  nomes.forEach(function (n, i) { p.texto(M + cw + 20, l2, cw, 26, [[a.zonas[i] + '  ', {t: 12, neg: true, cor: tom}], [cortar(n, 60), {t: 9.5, cor: COR.corpo}]]); l2 += 26; });
  return Math.max(l1, l2) + 8;
}
function mapaSlides(p, a, op, tom, y) {
  var q = rotulosMapa(op), lado = 230, x0 = M + 70, top = y + 10, mid = lado / 2;
  [[0, 0, 0.82], [mid, 0, 0.74], [0, mid, 0.9], [mid, mid, 0.8]].forEach(function (c) { p.forma(x0 + c[0], top + c[1], mid, mid, claro(tom, c[2])); });
  p.forma(x0, top, lado, lado, null, {borda: tom, esp: 1.2});
  a.marcas.slice(0, 300).forEach(function (r) { var px = x0 + r[0] / 100 * lado, py = top + (1 - r[1] / 100) * lado; p.forma(px - 3.5, py - 3.5, 7, 7, tom, {forma: 'ELLIPSE', alfa: 0.75}); });
  var mx = x0 + a.media[0] / 100 * lado, my = top + (1 - a.media[1] / 100) * lado; p.forma(mx - 8, my - 8, 16, 16, null, {forma: 'ELLIPSE', borda: COR.tinta, esp: 2});
  p.texto(x0, top + lado + 6, mid, 14, [['← ' + cortar(q.x0, 28), {t: 8.5, cor: COR.muted}]]);
  p.texto(x0 + mid, top + lado + 6, mid, 14, [[cortar(q.x1, 28) + ' →', {t: 8.5, cor: COR.muted}]], {al: 'END'});
  p.texto(x0 - 66, top, 60, 30, [[cortar(q.y1, 30) + ' ↑', {t: 8.5, cor: COR.muted}]], {al: 'END'});
  p.texto(x0 - 66, top + lado - 28, 60, 30, [[cortar(q.y0, 30) + ' ↓', {t: 8.5, cor: COR.muted}]], {al: 'END'});
  var lx = x0 + lado + 50, ly = top + 4;
  p.texto(lx, ly, W - lx - M, 14, [['QUADRANTES', {t: 8, neg: true, cor: tom}]]); ly += 18;
  q.quad.forEach(function (n, i) { var pc = a.total ? Math.round(a.quadrantes[i] / a.total * 100) : 0; p.texto(lx, ly, W - lx - M, 30, [[pc + '%  ', {t: 13, neg: true, cor: tom}], [cortar(n, 60), {t: 10.5, cor: COR.corpo}]]); ly += 24; });
  return top + lado + 34;
}

// ============================================================ relatório: dados
function dadosRelatorio(ev) {
  var its = interacoesDe(ev.id), rs = ler('Respostas'), pessoas = {}, total = 0;
  var lista = its.map(function (it) {
    var minhas = rs.filter(function (x) { return x.interacao === it.id; });
    minhas.forEach(function (x) { pessoas[x.aparelho] = 1; });
    total += minhas.length;
    return {it: it, opcoes: opcoesDe(it), agg: agregar(it, minhas)};
  }).filter(function (x) { return x.agg.total > 0; });
  return {interacoes: lista, pessoas: Object.keys(pessoas).length, respostas: total};
}

function resumoParaIA(ev, dados) {
  return {
    evento: ev.nome, cliente: ev.cliente, data: ev.data, contexto: ev.contexto,
    pessoas: dados.pessoas, respostas: dados.respostas,
    interacoes: dados.interacoes.map(function (x, k) {
      var a = x.agg, o = {id: x.it.id, ordem: k + 1, tipo: NOME_TIPO[x.it.tipo], pergunta: x.it.pergunta, respostas: a.total};
      if (a.contagens) o.resultado = x.opcoes.map(function (op, i) { return {opcao: op, votos: a.contagens[i], pct: a.total ? Math.round(a.contagens[i] / a.total * 100) : 0}; });
      if (a.pontos) o.resultado = x.opcoes.map(function (op, i) { return {opcao: op, pontos: a.pontos[i]}; }).sort(function (p, q) { return q.pontos - p.pontos; });
      if (a.dist) { o.media = a.media; o.distribuicao = a.dist; o.extremos = x.opcoes; if (a.nps != null) o.nps = a.nps; }
      if (a.palavras) o.palavras = a.palavras.slice(0, 40);
      if (a.notas) o.respostas_abertas = a.notas.slice(0, 80);
      if (a.marcas && x.it.tipo === 'triade') { o.vertices = x.opcoes.slice(0, 3); o.media_pct = a.media.map(function (v, i) { return {vertice: x.opcoes[i], pct: Math.round(v * 100)}; }); o.zonas = ['perto de ' + (x.opcoes[0] || 'A'), 'perto de ' + (x.opcoes[1] || 'B'), 'perto de ' + (x.opcoes[2] || 'C'), 'no equilíbrio'].map(function (z, i) { return {zona: z, pessoas: a.zonas[i]}; }); o.nota = 'Tríade de sensemaking: cada pessoa marca um ponto no triângulo; a posição indica o peso relativo de cada vértice na experiência dela.'; }
      if (a.marcas && x.it.tipo === 'mapa') { var q = rotulosMapa(x.opcoes); o.eixos = {x: [q.x0, q.x1], y: [q.y0, q.y1]}; o.media = {x: a.media[0], y: a.media[1]}; o.quadrantes = q.quad.map(function (n, i) { return {quadrante: n, pessoas: a.quadrantes[i]}; }); o.nota = 'Mapa de dois eixos de 0 a 100; cada pessoa marca um ponto.'; }
      return o;
    })
  };
}

// ============================================================ relatório: texto pela IA
var VETADAS = ['cruzar', 'cruzamento', 'mindset', 'zona de', 'ensaio', 'desperdício', 'desperdicio', 'autópsia', 'retardar', 'por cada', 'dono ', 'virar ', 'travar', 'puxar', 'botar', 'fatiar', 'chato'];

function erroIA(m) { console.error('IA ' + m); props().setProperty('ERRO_IA', agora() + ' · ' + String(m).slice(0, 600)); }

function textoIA(ev, dados) {
  var chave = props().getProperty('ANTHROPIC');
  if (!chave) return textoPadrao(ev, dados);
  var sistema = [
    'Você escreve relatórios executivos para Gino Terentim (Rethinking Learning), consultor e palestrante brasileiro.',
    'O relatório resume, logo após uma palestra, as respostas anônimas que a plateia deu no aplicativo Pulso, e será enviado ao cliente durante a própria palestra.',
    'Escreva em português do Brasil, em registro executivo, elegante e preciso, de consultoria sóbria: frases afirmativas, densas de conteúdo, sem rebuscamento vazio.',
    'Tom positivo e construtivo: descreva onde a organização pode ganhar (capacidade a ganhar, oportunidades), nunca culpe áreas nem julgue rotinas; não faça o leitor se sentir mal.',
    'Nunca identifique pessoas: não cite nomes, não associe respostas abertas a áreas ou cargos quando isso permitir identificar alguém.',
    'Regras de estilo obrigatórias: nunca use travessão (—); nunca use a construção "não é X, é Y" nem "X entrou, Y saiu"; nada de clichês de IA ("é importante ressaltar", "nesse sentido", "jornada transformadora", "desbloquear potencial");',
    'não use as palavras: cruzar, cruzamento, mindset, zona, ensaio, desperdício, autópsia, retardar, "por cada", dono, virar, travar, puxar, botar, fatiar, chato; nada de afirmações infladas ou superlativos.',
    'Títulos objetivos de consultoria, nunca metafóricos nem de manchete. Cada título tem duas partes que formam uma única frase: a segunda parte continua a primeira e começa com letra minúscula (salvo nome próprio ou sigla). Nunca cite o nome do aplicativo (Pulso) em títulos, na capa ou no texto. Use os números reais fornecidos, sem inventar dados.',
    'Toda recomendação traz um exemplo de aplicação, que você escreve como exemplo hipotético (o sistema já acrescenta o rótulo "Exemplo, apenas ilustrativo").',
    'Responda somente com um objeto JSON válido, sem comentários e sem texto fora do JSON, respeitando os limites de caracteres indicados.'
  ].join(' ');
  var esquema = {
    capa_titulo: ['primeira parte do título da capa, até 34 caracteres', 'fechamento do título, até 34 caracteres'],
    capa_lede: 'até 260 caracteres',
    visao_titulo: ['até 36 caracteres', 'até 40 caracteres'],
    visao_lede: 'até 330 caracteres',
    visao_grande: 'número de destaque curto, até 12 caracteres',
    visao_legenda: 'até 90 caracteres',
    destaques: [{numero: 'até 8 caracteres, por exemplo 63%', texto: 'até 64 caracteres'}],
    leituras: [{id: 'id da interação', grande: 'número de destaque, até 10 caracteres', legenda: 'até 90 caracteres', titulo: ['até 34 caracteres', 'até 40 caracteres'],
                texto: 'leitura do resultado, até 480 caracteres', citacoes: ['somente para perguntas abertas ou nuvens: até 4 respostas literais curtas e representativas, cada uma até 140 caracteres, sem dado que identifique alguém']}],
    frentes_titulo: ['até 34 caracteres', 'até 40 caracteres'],
    frentes: [{titulo: 'até 64 caracteres', texto: 'até 210 caracteres', exemplo: 'até 140 caracteres'}],
    proximos_titulo: ['até 34 caracteres', 'até 40 caracteres'],
    proximos_lede: 'até 280 caracteres',
    passos: [{prazo: 'por exemplo 30 dias', texto: 'até 190 caracteres'}],
    email: {assunto: 'até 90 caracteres', abertura: 'até 240 caracteres', pontos: ['três pontos, cada um até 170 caracteres'], fechamento: 'até 200 caracteres'}
  };
  var pedido = 'Dados da dinâmica (JSON):\n' + JSON.stringify(resumoParaIA(ev, dados)) +
    '\n\nProduza o JSON no formato abaixo. "destaques" tem exatamente 4 itens; "leituras" tem um item para cada interação, na mesma ordem e com o mesmo id; "frentes" tem 3 ou 4 itens; "passos" tem exatamente 3 itens (30, 60 e 90 dias). ' +
    'As frentes e os passos são recomendações da consultoria, derivadas das respostas e do contexto do cliente.\n' + JSON.stringify(esquema);
  for (var tentativa = 0; tentativa < 2; tentativa++) {
    var modelo = tentativa === 0 ? MODELO_IA : MODELO_IA_RESERVA;
    try {
      var resp = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        headers: {'x-api-key': chave, 'anthropic-version': '2023-06-01'},
        payload: JSON.stringify({model: modelo, max_tokens: 16000, system: sistema, messages: [{role: 'user', content: pedido}]})
      });
      if (resp.getResponseCode() !== 200) { erroIA(modelo + ' ' + resp.getResponseCode() + ' ' + resp.getContentText().slice(0, 300)); continue; }
      var corpo = JSON.parse(resp.getContentText()), txt = (corpo.content || []).map(function (c) { return c.text || ''; }).join('');
      if (corpo.stop_reason === 'max_tokens') { erroIA(modelo + ' resposta cortada pelo limite de tamanho'); continue; }
      var j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
      props().deleteProperty('ERRO_IA'); props().setProperty('ULTIMO_MODELO_IA', modelo);
      return completar(titulos(limpar(j), ev), textoPadrao(ev, dados));
    } catch (x) { erroIA(modelo + ' ' + x + (x && x.stack ? ' ' + String(x.stack).slice(0, 300) : '')); }
  }
  return textoPadrao(ev, dados);
}

// Títulos em duas partes formam uma frase: sem o nome do aplicativo e com a continuação em minúscula (nomes do evento e do cliente preservados).
function titulos(tx, ev) {
  var nomes = (String(ev.nome || '') + ' ' + String(ev.cliente || '')).split(/\s+/);
  var ajustar = function (par) {
    if (!Array.isArray(par) || par.length < 2) return par;
    var a = String(par[0] || '').replace(/^Pulso\s*[:·\-]\s*/i, ''), b = String(par[1] || '').replace(/^Pulso\s*[:·\-]\s*/i, '');
    var w = (b.match(/^\S+/) || [''])[0].replace(/[^\wÀ-ú]/g, '');
    if (/^[A-ZÀ-Ý][a-zà-ÿ]/.test(b) && nomes.indexOf(w) < 0) b = b.charAt(0).toLowerCase() + b.slice(1);
    return [a, b];
  };
  ['capa_titulo', 'visao_titulo', 'frentes_titulo', 'proximos_titulo'].forEach(function (k) { if (tx[k]) tx[k] = ajustar(tx[k]); });
  (tx.leituras || []).forEach(function (l) { if (l.titulo) l.titulo = ajustar(l.titulo); });
  return tx;
}

function limpar(o) {
  if (typeof o === 'string') {
    var s = o.replace(/\s*[—–]\s*/g, ', ').replace(/\s+,/g, ',').replace(/\s{2,}/g, ' ').trim();
    return s;
  }
  if (Array.isArray(o)) return o.map(limpar);
  if (o && typeof o === 'object') { var r = {}; Object.keys(o).forEach(function (k) { r[k] = limpar(o[k]); }); return r; }
  return o;
}
function cortar(s, n) {
  s = String(s || ''); if (s.length <= n) return s;
  var t = s.slice(0, n), p = Math.max(t.lastIndexOf('. '), t.lastIndexOf('; '));
  return p > n * 0.55 ? t.slice(0, p + 1) : t.replace(/\s+\S*$/, '') + '.';
}
function completar(j, base) {
  Object.keys(base).forEach(function (k) { if (j[k] == null || (Array.isArray(base[k]) && !Array.isArray(j[k]))) j[k] = base[k]; });
  var porId = {}; (j.leituras || []).forEach(function (l) { porId[l.id] = l; });
  j.leituras = base.leituras.map(function (b) { var l = porId[b.id] || {}; Object.keys(b).forEach(function (k) { if (l[k] == null) l[k] = b[k]; }); l.id = b.id; return l; });
  while (j.destaques.length < 4) j.destaques.push(base.destaques[j.destaques.length] || {numero: '', texto: ''});
  j.destaques = j.destaques.slice(0, 4); j.frentes = (j.frentes.length ? j.frentes : base.frentes).slice(0, 4); j.passos = (j.passos.length === 3 ? j.passos : base.passos);
  return j;
}

function textoPadrao(ev, dados) {
  var pct = function (a, b) { return b ? Math.round(a / b * 100) + '%' : '0%'; };
  var leituras = dados.interacoes.map(function (x) {
    var a = x.agg, l = {id: x.it.id, titulo: ['O que a plateia respondeu', 'nesta pergunta.'], citacoes: []};
    if (a.contagens) {
      var m = 0; a.contagens.forEach(function (v, i) { if (v > a.contagens[m]) m = i; });
      l.grande = pct(a.contagens[m], a.total); l.legenda = 'escolheram "' + cortar(x.opcoes[m], 60) + '".';
      l.texto = 'A opção mais escolhida foi "' + x.opcoes[m] + '", com ' + a.contagens[m] + ' de ' + a.total + ' respostas.';
    } else if (a.pontos) {
      var mx = 0; a.pontos.forEach(function (v, i) { if (v > a.pontos[mx]) mx = i; });
      l.grande = '1º'; l.legenda = cortar(x.opcoes[mx], 80); l.texto = '"' + x.opcoes[mx] + '" ficou no topo da ordem de prioridade da plateia.';
    } else if (a.dist) {
      l.grande = String(a.media).replace('.', ','); l.legenda = 'média das ' + a.total + ' respostas.'; l.texto = 'A média das respostas foi ' + String(a.media).replace('.', ',') + '.';
    } else if (a.palavras) {
      l.grande = String(a.palavras.length); l.legenda = 'palavras diferentes citadas.'; l.texto = 'As palavras mais citadas foram ' + a.palavras.slice(0, 5).map(function (p) { return '"' + p[0] + '"'; }).join(', ') + '.';
    } else if (a.notas) {
      l.grande = String(a.total); l.legenda = 'respostas abertas.'; l.texto = 'As respostas abertas aparecem abaixo, sem identificação.'; l.citacoes = a.notas.slice(0, 4).map(function (n) { return cortar(n, 140); });
    }
    return l;
  });
  return {
    capa_titulo: [cortar(ev.nome, 34), 'a voz da plateia.'],
    capa_lede: 'O retrato das respostas anônimas dadas no aplicativo durante a palestra, com a leitura de cada interação.',
    visao_titulo: ['Quem respondeu', 'e o que o conjunto revela.'],
    visao_lede: dados.pessoas + ' pessoas responderam a ' + dados.interacoes.length + ' interações, sem identificação.',
    visao_grande: dados.pessoas + ' pessoas', visao_legenda: 'responderam no celular, sem nome e sem e-mail.',
    destaques: [{numero: String(dados.pessoas), texto: 'pessoas responderam'}, {numero: String(dados.interacoes.length), texto: 'interações durante a palestra'},
                {numero: String(dados.respostas), texto: 'respostas registradas'}, {numero: '100%', texto: 'anônimas'}],
    leituras: leituras,
    frentes_titulo: ['Próximos passos', 'sugeridos pela consultoria.'],
    frentes: [{titulo: 'Revisar os resultados com a liderança', texto: 'Uma conversa curta sobre o que a plateia respondeu ajuda a transformar o retrato em decisões.', exemplo: 'uma reunião de 30 minutos para escolher uma prioridade.'}],
    proximos_titulo: ['Os próximos noventa dias', 'a partir das respostas.'], proximos_lede: 'Uma sugestão de cadência para manter o tema vivo depois da palestra.',
    passos: [{prazo: '30 dias', texto: 'Compartilhar o relatório com as equipes.'}, {prazo: '60 dias', texto: 'Escolher uma prioridade e acompanhar.'}, {prazo: '90 dias', texto: 'Medir o avanço e ajustar.'}],
    email: {assunto: 'Relatório da interação · ' + ev.nome, abertura: 'Segue o relatório com o retrato das respostas da plateia, gerado durante a palestra.', pontos: [], fechamento: 'Fico à disposição para conversarmos sobre os próximos passos.'}
  };
}

// ============================================================ relatório: Google Slides (A4 retrato) e PDF
var W = 595.28, H = 841.89, M = 51;
var COR = {tinta: '#2A211C', corpo: '#4A3F37', muted: '#8A7D72', regra: '#E3DAD0', papel: '#F6F2EC', cartao: '#FFFDF9', laranja: '#E5662C', terra: '#B04A1C', escuro: '#1B1512', creme: '#FBEEE5', ouro: '#C9A24D'};
var TONS = ['#B04A1C', '#4E6E8E', '#2F6B6F', '#5E7D52', '#7A4E6D', '#B5781E', '#8E3B50', '#35608F'];
var ICONE_TIPO = {multipla: 'check', varias: 'layers', nuvem: 'sparkles', escala5: 'gauge', escala10: 'gauge', aberta: 'message-square-text', ranking: 'trending-up', triade: 'compass', mapa: 'target'};

function rgb(h) { h = h.replace('#', ''); return {red: parseInt(h.substr(0, 2), 16) / 255, green: parseInt(h.substr(2, 2), 16) / 255, blue: parseInt(h.substr(4, 2), 16) / 255}; }
function claro(h, k) { var c = rgb(h); var f = function (v) { return Math.round((v + (1 - v) * k) * 255); }; return '#' + [f(c.red), f(c.green), f(c.blue)].map(function (n) { return ('0' + n.toString(16)).slice(-2); }).join(''); }

function Pagina(pres, fundo) {
  this.id = 'pg' + aleatorio(10); this.req = []; this.n = 0;
  this.req.push({createSlide: {objectId: this.id, slideLayoutReference: {predefinedLayout: 'BLANK'}}});
  this.req.push({updatePageProperties: {objectId: this.id, pageProperties: {pageBackgroundFill: {solidFill: {color: {rgbColor: rgb(fundo)}}}}, fields: 'pageBackgroundFill.solidFill.color'}});
}
Pagina.prototype.oid = function () { return this.id + '_' + (this.n++); };
Pagina.prototype.props = function (x, y, w, h) {
  return {pageObjectId: this.id, size: {width: {magnitude: w, unit: 'PT'}, height: {magnitude: h, unit: 'PT'}},
          transform: {scaleX: 1, scaleY: 1, translateX: x, translateY: y, unit: 'PT'}};
};
Pagina.prototype.forma = function (x, y, w, h, cor, opc) {
  opc = opc || {}; var id = this.oid();
  this.req.push({createShape: {objectId: id, shapeType: opc.forma || 'RECTANGLE', elementProperties: this.props(x, y, w, h)}});
  var sp = {outline: {propertyState: opc.borda ? 'RENDERED' : 'NOT_RENDERED'}}, f = 'outline.propertyState';
  if (cor) { sp.shapeBackgroundFill = {solidFill: {color: {rgbColor: rgb(cor)}, alpha: opc.alfa == null ? 1 : opc.alfa}}; f += ',shapeBackgroundFill.solidFill.color,shapeBackgroundFill.solidFill.alpha'; }
  else { sp.shapeBackgroundFill = {propertyState: 'NOT_RENDERED'}; f += ',shapeBackgroundFill.propertyState'; }
  if (opc.borda) { sp.outline.outlineFill = {solidFill: {color: {rgbColor: rgb(opc.borda)}}}; sp.outline.weight = {magnitude: opc.esp || 0.75, unit: 'PT'}; f += ',outline.outlineFill.solidFill.color,outline.weight'; }
  this.req.push({updateShapeProperties: {objectId: id, shapeProperties: sp, fields: f}});
  return id;
};
// Texto: partes = [[texto, {t, cor, neg}]] ; opc: {al, va, ls, esp}
Pagina.prototype.texto = function (x, y, w, h, partes, opc) {
  opc = opc || {}; if (typeof partes === 'string') partes = [[partes, {}]];
  var id = this.oid(), tudo = partes.map(function (p) { return p[0]; }).join('');
  if (!tudo) return id;
  this.req.push({createShape: {objectId: id, shapeType: 'TEXT_BOX', elementProperties: this.props(x - 7.2, y - 7.2, w + 14.4, h + 14.4)}});
  this.req.push({insertText: {objectId: id, text: tudo, insertionIndex: 0}});
  if (opc.va) this.req.push({updateShapeProperties: {objectId: id, shapeProperties: {contentAlignment: opc.va}, fields: 'contentAlignment'}});
  var pos = 0, self = this;
  partes.forEach(function (p) {
    var s = p[1] || {}, fim = pos + p[0].length;
    if (fim > pos) self.req.push({updateTextStyle: {objectId: id, textRange: {type: 'FIXED_RANGE', startIndex: pos, endIndex: fim},
      style: {weightedFontFamily: {fontFamily: s.fonte || 'Poppins', weight: s.neg ? 700 : (s.med ? 500 : 400)}, fontSize: {magnitude: s.t || 11, unit: 'PT'},
              foregroundColor: {opaqueColor: {rgbColor: rgb(s.cor || COR.corpo)}}, italic: !!s.it},
      fields: 'weightedFontFamily,fontSize,foregroundColor,italic'}});
    pos = fim;
  });
  this.req.push({updateParagraphStyle: {objectId: id, textRange: {type: 'ALL'}, style: {alignment: opc.al || 'START', lineSpacing: opc.ls || 112, spaceAbove: {magnitude: 0, unit: 'PT'}, spaceBelow: {magnitude: opc.esp || 0, unit: 'PT'}},
    fields: 'alignment,lineSpacing,spaceAbove,spaceBelow'}});
  return id;
};
Pagina.prototype.imagem = function (url, x, y, w, h) {
  var id = this.oid();
  this.req.push({createImage: {objectId: id, url: url, elementProperties: this.props(x, y, w, h)}});
  return id;
};
Pagina.prototype.disco = function (icone, x, y, d, cor, corIcone) {
  this.forma(x, y, d, d, cor, {forma: 'ELLIPSE'});
  var i = d * 0.56; this.imagem(IMG + 'ic/' + icone + '_' + (corIcone || 'branco') + '.png', x + (d - i) / 2, y + (d - i) / 2, i, i);
};

// Medida aproximada da Poppins: largura média do caractere em relação ao corpo.
function largura(s, t, neg) { return String(s).length * t * (neg ? 0.6 : 0.55); }
function linhas(s, t, w, neg) {
  var palavras = String(s).split(/\s+/), n = 1, atual = 0, esp = largura(' ', t, neg);
  palavras.forEach(function (p) { var l = largura(p, t, neg); if (atual && atual + esp + l > w) { n++; atual = l; } else atual += (atual ? esp : 0) + l; });
  return n;
}
function altura(s, t, w, neg, ls) { return linhas(s, t, w, neg) * t * 1.42 * (ls || 1.12); }

function cabecalho(p, ev, escuro) {
  p.imagem(IMG + 'logo-gt-mark.png', M, 28, 30, 30);
  p.texto(M + 38, 30, 170, 12, [['GINO TERENTIM', {t: 8.5, neg: true, cor: escuro ? COR.creme : COR.tinta}]]);
  p.texto(M + 38, 43, 170, 10, [['RETHINKING LEARNING', {t: 6.5, cor: COR.ouro}]]);
  p.texto(W - M - 260, 31, 260, 24, [[String(ev.cliente || ev.nome).toUpperCase(), {t: 7, neg: true, cor: COR.laranja}]], {al: 'END'});
  p.texto(W - M - 260, 42, 260, 10, [[String(ev.nome).toUpperCase(), {t: 6.5, cor: escuro ? '#BFAE9C' : COR.muted}]], {al: 'END'});
}
function sobrancelha(p, txt, tom, y) {
  y = y || 76; var w = largura(txt, 7.5, true) * 1.18 + 10;
  p.texto(M, y, w, 10, [[txt.toUpperCase(), {t: 7.5, neg: true, cor: tom}]]);
  p.forma(M + w + 6, y + 5, W - 2 * M - w - 6, 0.7, claro(tom, 0.55));
}
function rodape(p, num, tom, laranja) {
  var cor = laranja ? '#FBE3D6' : COR.muted;
  p.forma(M, H - 64, W - 2 * M, 0.6, laranja ? '#D9845E' : COR.regra);
  p.texto(M, H - 56, W - 2 * M - 40, 26, [[AVISO_IA, {t: 7, cor: cor}]], {ls: 108});
  if (num === 'Capa' || num === 'Encerramento') { p.texto(W - M - 80, H - 52, 80, 12, [[num, {t: 8, neg: true, cor: COR.laranja}]], {al: 'END'}); return; }
  p.forma(W - M - 22, H - 56, 22, 22, laranja ? '#FFFFFF' : tom, {forma: 'ELLIPSE'});
  p.texto(W - M - 22, H - 51, 22, 12, [[('0' + num).slice(-2), {t: 8.5, neg: true, cor: laranja ? COR.terra : '#FFFFFF'}]], {al: 'CENTER'});
}
function titulo(p, partes, y, w) {
  w = w || W - 2 * M; var t = 21, s = partes[0] + ' ' + partes[1], h = altura(s, t, w, true);
  p.texto(M, y, w, h, [[partes[0] + ' ', {t: t, neg: true, cor: COR.tinta}], [partes[1], {t: t, neg: true, cor: COR.laranja}]], {ls: 105});
  return y + h * 0.95 + 8;
}
function banner(p, img, num, grande, legenda, tom, y) {
  y = y || 94; var bh = 150, bw = W - 2 * M;
  p.forma(M, y, bw, bh, COR.escuro);
  p.imagem(IMG + img, M, y, bw, bh);
  p.forma(M + 16, y + 16, 28, 28, tom, {forma: 'ELLIPSE'});
  p.texto(M + 16, y + 22, 28, 14, [[('0' + num).slice(-2), {t: 10.5, neg: true, cor: '#FFFFFF'}]], {al: 'CENTER'});
  p.texto(M + 16, y + 52, 330, 52, [[grande, {t: 38, neg: true, cor: '#FFFFFF'}]], {ls: 100});
  p.texto(M + 16, y + 108, 290, 30, [[legenda, {t: 10, neg: true, cor: COR.creme}]], {ls: 105});
  return y + bh + 16;
}
function paragrafo(p, s, y, w, t, cor, x) {
  t = t || 11; w = w || W - 2 * M; var h = altura(s, t, w, false, 1.25);
  p.texto(x || M, y, w, h, [[s, {t: t, cor: cor || COR.corpo}]], {ls: 125});
  return y + h + 8;
}
function rotulo(p, txt, tom, y) {
  var w = largura(txt, 7, true) * 1.25 + 6;
  p.texto(M, y, w, 10, [[txt.toUpperCase(), {t: 7, neg: true, cor: tom}]]);
  p.forma(M + w + 6, y + 5, W - 2 * M - w - 6, 0.6, COR.regra);
  return y + 18;
}

// Gráficos
function barrasH(p, itens, tom, y, total, rotW) {
  rotW = rotW || 200; var max = Math.max.apply(null, itens.map(function (x) { return x.v; }).concat([1]));
  var area = W - 2 * M - rotW - 78;
  itens.forEach(function (x, k) {
    var lh = linhas(x.n, 11, rotW - 8, true) > 1 ? 34 : 22;
    p.texto(M, y + (lh === 34 ? 0 : 2), rotW - 8, lh, [[x.n, {t: 11, neg: true, cor: COR.tinta}]], {ls: 100});
    var bw = Math.max(2, area * x.v / max);
    p.forma(M + rotW, y + lh / 2 - 8, area, 16, COR.regra, {alfa: 0.45});
    p.forma(M + rotW, y + lh / 2 - 8, bw, 16, k === 0 && x.lider ? COR.laranja : tom);
    var lab = x.rot != null ? x.rot : (x.v + (total ? '  ·  ' + Math.round(x.v / total * 100) + '%' : ''));
    p.texto(M + rotW + bw + 6, y + lh / 2 - 7, 76, 14, [[lab, {t: 10, neg: true, cor: tom}]]);
    y += lh + 9;
  });
  return y + 4;
}
function colunas(p, d, tipo, extremos, tom, y) {
  var ini = tipo === 'escala5' ? 1 : 0, n = d.dist.length, gw = W - 2 * M - 120, cw = gw / n, hmax = 175;
  var max = Math.max.apply(null, d.dist.concat([1]));
  p.forma(M, y + 30, 104, 116, claro(tom, 0.85), {forma: 'ROUND_RECTANGLE'});
  p.texto(M, y + 52, 104, 46, [[String(d.media).replace('.', ','), {t: 32, neg: true, cor: tom}]], {al: 'CENTER', ls: 100});
  p.texto(M, y + 102, 104, 30, [[d.nps != null ? 'média\nNPS ' + d.nps : 'média', {t: 11, neg: true, cor: COR.corpo}]], {al: 'CENTER', ls: 100});
  var x0 = M + 120;
  d.dist.forEach(function (v, i) {
    var h = hmax * v / max, x = x0 + i * cw;
    var cor = tipo === 'escala10' ? (i <= 6 ? COR.terra : i <= 8 ? '#C9A24D' : '#5E7D52') : tom;
    if (v) { p.forma(x + cw * 0.14, y + hmax - h, cw * 0.72, h, cor); p.texto(x, y + hmax - h - 17, cw, 14, [[String(v), {t: 11, neg: true, cor: cor}]], {al: 'CENTER'}); }
    p.texto(x, y + hmax + 5, cw, 14, [[String(ini + i), {t: 11, neg: true, cor: COR.tinta}]], {al: 'CENTER'});
  });
  var ext = extremos && extremos.length >= 2 ? extremos : (tipo === 'escala5' ? ['Discordo totalmente', 'Concordo totalmente'] : ['Nada provável', 'Muito provável']);
  p.texto(x0, y + hmax + 24, 180, 14, [[ext[0], {t: 10, cor: COR.muted}]]);
  p.texto(W - M - 180, y + hmax + 24, 180, 14, [[ext[1], {t: 10, cor: COR.muted}]], {al: 'END'});
  return y + hmax + 50;
}
function nuvemSlides(p, palavras, tom, y) {
  // Todas as palavras aparecem: sem repetição ficam no tamanho intermediário, e o conjunto diminui até caber no espaço.
  var top = palavras.slice(0, 30), max = top.length ? top[0][1] : 1, min = top.length ? top[top.length - 1][1] : 1;
  var larg = W - 2 * M, y0 = y, ALT = Math.max(240, Math.min(320, H - 240 - y)), cores = [tom, COR.laranja, COR.tinta, claro(tom, 0.2)];
  var medidas = function (esc) {
    return top.map(function (pw) {
      var k = max === min ? 0.35 : (pw[1] - min) / (max - min), t = Math.max(11, (12 + 20 * Math.sqrt(k)) * esc);
      return {t: t, w: largura(pw[0], t, true) + 22 * esc, h: t * 1.6 + 8 * esc};
    });
  };
  var arranjo = function (ms) {
    var x = M, yy = y0, lh = 0, pos = [];
    for (var i = 0; i < ms.length; i++) {
      if (x + ms[i].w > M + larg) { x = M; yy += lh + 8; lh = 0; }
      pos.push({x: x, y: yy}); x += ms[i].w + 8; lh = Math.max(lh, ms[i].h);
    }
    return {pos: pos, fim: yy + lh};
  };
  var esc = 1, ms = medidas(esc), ar = arranjo(ms);
  while (ar.fim - y0 > ALT && esc > 0.45) { esc -= 0.05; ms = medidas(esc); ar = arranjo(ms); }
  top.forEach(function (pw, i) {
    var m = ms[i], q = ar.pos[i];
    if (q.y + m.h > y0 + ALT + 40) return;
    p.forma(q.x, q.y, m.w, m.h, claro(cores[i % 4] === COR.tinta ? '#8A7D72' : cores[i % 4], 0.86), {forma: 'ROUND_RECTANGLE'});
    p.texto(q.x, q.y + (m.h - m.t * 1.3) / 2, m.w, m.t * 1.3, [[pw[0], {t: m.t, neg: true, cor: cores[i % 4]}]], {al: 'CENTER', ls: 100});
  });
  return Math.min(ar.fim, y0 + ALT + 40) + 14;
}
function citacoes(p, lista, tom, y, limiteY) {
  var w = (W - 2 * M - 12) / 2, col = 0, ys = [y, y];
  lista.slice(0, 4).forEach(function (c) {
    var s = '“' + c + '”', h = altura(s, 10.5, w - 26, false, 1.2) + 22, cy = ys[col];
    if (cy + h > limiteY) return;
    var x = M + col * (w + 12);
    p.forma(x, cy, w, h, COR.cartao, {borda: COR.regra});
    p.forma(x, cy, 3, h, tom);
    p.texto(x + 14, cy + 11, w - 26, h - 22, [[s, {t: 10.5, it: true, cor: COR.tinta}]], {ls: 120});
    ys[col] = cy + h + 10; col = ys[0] <= ys[1] ? 0 : 1;
  });
  return Math.max(ys[0], ys[1]);
}

var BANNERS = ['b1.jpg', 'b2.jpg', 'b3.jpg', 'b4.jpg', 'b5.jpg', 'b6.jpg', 'b7.jpg', 'b8.jpg'];

// Modelo A4 em pé (595 x 842 pt): convertido uma vez a partir do .pptx publicado e guardado na pasta.
function modeloA4() {
  var p = props(), id = p.getProperty('MODELO');
  if (id) { try { if (!DriveApp.getFileById(id).isTrashed()) return id; } catch (x) {} }
  var blob = UrlFetchApp.fetch(IMG + 'modelo-a4.pptx').getBlob();
  var meta = {name: 'Pulso · modelo A4 (não excluir)', mimeType: 'application/vnd.google-apps.presentation', parents: [pasta().getId()]};
  var limite = 'pulso' + Date.now(), crlf = '\r\n';
  var corpo = Utilities.newBlob('--' + limite + crlf + 'Content-Type: application/json; charset=UTF-8' + crlf + crlf + JSON.stringify(meta) + crlf +
    '--' + limite + crlf + 'Content-Type: application/vnd.openxmlformats-officedocument.presentationml.presentation' + crlf + crlf).getBytes()
    .concat(blob.getBytes()).concat(Utilities.newBlob(crlf + '--' + limite + '--').getBytes());
  var r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
    method: 'post', contentType: 'multipart/related; boundary=' + limite, payload: corpo,
    headers: {Authorization: 'Bearer ' + ScriptApp.getOAuthToken()}, muteHttpExceptions: true});
  if (r.getResponseCode() >= 300) throw new Error('modelo A4: ' + r.getContentText().slice(0, 200));
  id = JSON.parse(r.getContentText()).id; p.setProperty('MODELO', id);
  return id;
}

function montarApresentacao(ev, dados, tx) {
  var nomeArq = 'Relatório Pulso · ' + ev.nome + ' · ' + Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'yyyy-MM-dd HH.mm');
  // O Slides ignora o tamanho de página na criação; a cópia de um modelo A4 em pé garante o formato.
  var copia = DriveApp.getFileById(modeloA4()).makeCopy(nomeArq, pasta());
  var pres = Slides.Presentations.get(copia.getId());
  var inicial = (pres.slides || []).map(function (s) { return s.objectId; });
  var paginas = [], num = 1;

  // Capa
  var p = new Pagina(pres, COR.escuro);
  p.imagem(IMG + 'capa.jpg', 0, 0, W, H);
  p.imagem(IMG + 'logo-gt-mark.png', W / 2 - 36, 150, 72, 72);
  p.texto(M, 232, W - 2 * M, 18, [['GINO TERENTIM', {t: 15, neg: true, cor: COR.creme}]], {al: 'CENTER'});
  p.texto(M, 252, W - 2 * M, 12, [['RETHINKING LEARNING', {t: 8, cor: COR.ouro}]], {al: 'CENTER'});
  var pill = 'RELATÓRIO DA INTERAÇÃO · ' + String(ev.cliente || '').toUpperCase(), pw = Math.min(W - 2 * M, largura(pill, 7.5, true) * 1.15 + 30);
  p.forma((W - pw) / 2, 296, pw, 20, null, {forma: 'ROUND_RECTANGLE', borda: COR.laranja, esp: 1});
  p.texto((W - pw) / 2, 301, pw, 12, [[pill, {t: 7.5, neg: true, cor: COR.laranja}]], {al: 'CENTER'});
  var ct = tx.capa_titulo || [ev.nome, ''];
  p.texto(M, 336, W - 2 * M, 80, [[ct[0] + '\n', {t: 27, neg: true, cor: COR.creme}], [ct[1], {t: 27, neg: true, cor: COR.laranja}]], {al: 'CENTER', ls: 100});
  p.texto(M + 30, 430, W - 2 * M - 60, 70, [[tx.capa_lede, {t: 10.5, cor: '#E8DCCD'}]], {al: 'CENTER', ls: 130});
  var stats = [['PESSOAS', String(dados.pessoas), 'responderam sem identificação'], ['INTERAÇÕES', String(dados.interacoes.length), 'durante a palestra'], ['DATA', dataBR(ev.data), String(ev.cliente || '')]];
  var sw = (W - 2 * M - 20) / 3;
  stats.forEach(function (s, i) {
    var x = M + i * (sw + 10);
    p.forma(x, 540, sw, 78, '#241C18', {borda: '#3A302A'});
    p.texto(x + 12, 550, sw - 24, 10, [[s[0], {t: 6.5, neg: true, cor: COR.ouro}]]);
    p.texto(x + 12, 564, sw - 24, 24, [[s[1], {t: 18, neg: true, cor: COR.creme}]]);
    p.texto(x + 12, 592, sw - 24, 20, [[s[2], {t: 8, cor: '#BFAE9C'}]], {ls: 105});
  });
  rodape(p, 'Capa', COR.laranja, false); paginas.push(p);

  // 01 · Visão geral
  num++; p = new Pagina(pres, COR.papel); var tom = TONS[0];
  cabecalho(p, ev); sobrancelha(p, '01 · O retrato das respostas', tom);
  var y = banner(p, BANNERS[0], 1, tx.visao_grande, tx.visao_legenda, tom);
  y = titulo(p, tx.visao_titulo, y); y = paragrafo(p, tx.visao_lede, y, null, 11.5);
  var kw = (W - 2 * M - 27) / 4;
  tx.destaques.forEach(function (d, i) {
    var x = M + i * (kw + 9);
    p.forma(x, y, kw, 92, COR.cartao, {borda: COR.regra}); p.forma(x, y, kw, 3, tom);
    p.texto(x + 10, y + 10, kw - 20, 28, [[d.numero, {t: 19, neg: true, cor: tom}]], {ls: 100});
    p.texto(x + 10, y + 40, kw - 20, 46, [[d.texto, {t: 8.5, cor: COR.tinta}]], {ls: 105});
  });
  y += 108; y = rotulo(p, 'Respostas por interação', tom, y);
  y = barrasH(p, dados.interacoes.map(function (x, k) { return {n: cortar(x.it.titulo || x.it.pergunta, 60), v: x.agg.total}; }), tom, y, 0, 230);
  rodape(p, num, tom); paginas.push(p);

  // Uma página por interação
  dados.interacoes.forEach(function (x, k) {
    num++; tom = TONS[(k + 1) % TONS.length];
    var l = tx.leituras.filter(function (q) { return q.id === x.it.id; })[0] || {};
    p = new Pagina(pres, COR.papel); cabecalho(p, ev);
    sobrancelha(p, ('0' + (k + 2)).slice(-2) + ' · ' + cortar(x.it.titulo || NOME_TIPO[x.it.tipo], 50), tom);
    var yy = banner(p, BANNERS[(k + 1) % BANNERS.length], k + 2, l.grande || String(x.agg.total), l.legenda || '', tom);
    yy = titulo(p, l.titulo || ['O que a plateia respondeu', 'nesta pergunta.'], yy);
    var q = '“' + x.it.pergunta + '”', qh = altura(q, 12.5, W - 2 * M - 56, true, 1.15);
    p.forma(M, yy, W - 2 * M, qh + 22, claro(tom, 0.88));
    p.disco(ICONE_TIPO[x.it.tipo] || 'check', M + 10, yy + (qh + 22 - 30) / 2, 30, tom);
    p.texto(M + 50, yy + 11, W - 2 * M - 60, qh, [[q, {t: 12.5, neg: true, cor: COR.tinta}]], {ls: 115});
    yy += qh + 38;
    var a = x.agg, t = x.it.tipo;
    if (a.contagens) {
      var itens = x.opcoes.map(function (o, i) { return {n: o, v: a.contagens[i]}; });
      yy = barrasH(p, itens, tom, yy, a.total);
    } else if (a.pontos) {
      var ord = x.opcoes.map(function (o, i) { return {n: o, v: a.pontos[i], rot: a.pontos[i] + ' pts'}; }).sort(function (m, n) { return n.v - m.v; });
      ord.forEach(function (o, i) { o.n = (i + 1) + 'º · ' + o.n; });
      yy = barrasH(p, ord, tom, yy, 0);
    } else if (a.dist) yy = colunas(p, a, t, x.opcoes, tom, yy + 10);
    else if (a.palavras) yy = nuvemSlides(p, a.palavras, tom, yy);
    else if (a.marcas && t === 'triade') yy = triadeSlides(p, a, x.opcoes, tom, yy + 6);
    else if (a.marcas && t === 'mapa') yy = mapaSlides(p, a, x.opcoes, tom, yy + 6);
    var limite = H - 80;
    if (yy < limite - 80) {
      var lt = cortar(l.texto || '', 520), lh2 = altura(lt, 11.5, W - 2 * M - 34, false, 1.25), disp = limite - yy - 70;
      while (lh2 > disp && lt.length > 90) { lt = cortar(lt, Math.floor(lt.length * 0.85)); lh2 = altura(lt, 11.5, W - 2 * M - 34, false, 1.25); }
      yy = rotulo(p, 'Leitura da consultoria', tom, yy + 4);
      p.forma(M, yy, W - 2 * M, lh2 + 24, COR.cartao, {borda: COR.regra}); p.forma(M, yy, 4, lh2 + 24, tom);
      p.texto(M + 18, yy + 12, W - 2 * M - 34, lh2, [[lt, {t: 11.5, cor: COR.corpo}]], {ls: 125});
      yy += lh2 + 38;
    }
    var cit = (l.citacoes && l.citacoes.length ? l.citacoes : (a.notas || []).slice(0, 4)).map(function (c) { return cortar(c, 150); });
    if ((t === 'aberta' || t === 'nuvem') && cit.length && yy < limite - 60) { yy = rotulo(p, t === 'aberta' ? 'Algumas respostas, sem identificação' : 'Respostas representativas', tom, yy); citacoes(p, cit, tom, yy, limite); }
    rodape(p, num, tom); paginas.push(p);
  });

  // Frentes recomendadas
  num++; tom = TONS[0]; p = new Pagina(pres, COR.papel); cabecalho(p, ev);
  sobrancelha(p, ('0' + (dados.interacoes.length + 2)).slice(-2) + ' · Onde concentrar a energia', tom);
  y = titulo(p, tx.frentes_titulo, 96);
  var icF = ['target', 'compass', 'users', 'zap'], tonsF = ['#2F6B6F', '#5E7D52', '#B5781E', '#4E6E8E'];
  tx.frentes.forEach(function (f, i) {
    var cw = W - 2 * M, tw = cw - 70, ex = 'Exemplo, apenas ilustrativo: ' + f.exemplo;
    var h = 28 + altura(f.titulo, 12.5, tw, true) + altura(f.texto, 10.8, tw, false, 1.2) + altura(ex, 10.3, tw, false, 1.2) + 12;
    p.forma(M, y, cw, h, COR.cartao, {borda: COR.regra}); p.forma(M, y, 4, h, tonsF[i % 4]);
    p.disco(icF[i % 4], M + 14, y + 16, 34, tonsF[i % 4]);
    var yy = y + 12;
    p.texto(M + 60, yy, tw, altura(f.titulo, 12.5, tw, true), [[f.titulo, {t: 12.5, neg: true, cor: COR.tinta}]]); yy += altura(f.titulo, 12.5, tw, true) + 5;
    p.texto(M + 60, yy, tw, altura(f.texto, 10.8, tw, false, 1.2), [[f.texto, {t: 10.8, cor: COR.corpo}]], {ls: 120}); yy += altura(f.texto, 10.8, tw, false, 1.2) + 5;
    p.texto(M + 60, yy, tw, altura(ex, 10.3, tw, false, 1.2), [['Exemplo, apenas ilustrativo: ', {t: 10.3, neg: true, cor: tonsF[i % 4]}], [f.exemplo, {t: 10.3, cor: COR.muted}]], {ls: 120});
    y += h + 14;
  });
  rodape(p, num, tom); paginas.push(p);

  // Próximos 90 dias (laranja)
  num++; p = new Pagina(pres, COR.terra); cabecalho(p, ev, true);
  sobrancelha(p, ('0' + (dados.interacoes.length + 3)).slice(-2) + ' · Próximos passos', '#FFFFFF');
  var tp = tx.proximos_titulo, th = altura(tp[0] + ' ' + tp[1], 21, W - 2 * M, true);
  p.texto(M, 96, W - 2 * M, th, [[tp[0] + ' ', {t: 21, neg: true, cor: '#FFFFFF'}], [tp[1], {t: 21, neg: true, cor: '#FFD9C4'}]], {ls: 105});
  y = 96 + th + 8; y = paragrafo(p, tx.proximos_lede, y, null, 12, '#FBE3D6') + 8;
  var icP = ['calendar', 'layers', 'trending-up'];
  tx.passos.forEach(function (s, i) {
    var tw = W - 2 * M - 76, h = 46 + altura(s.texto, 11.5, tw, false, 1.2);
    p.forma(M, y, W - 2 * M, h, '#9A3F17', {borda: '#C9663F'});
    p.disco(icP[i % 3], M + 16, y + 16, 38, '#FFFFFF', 'terra');
    p.texto(M + 68, y + 14, tw, 18, [[s.prazo, {t: 13.5, neg: true, cor: '#FFFFFF'}]]);
    p.texto(M + 68, y + 36, tw, h - 44, [[s.texto, {t: 11.5, cor: '#FBE3D6'}]], {ls: 120});
    y += h + 14;
  });
  rodape(p, num, tom, true); paginas.push(p);

  // Contracapa
  p = new Pagina(pres, COR.escuro); p.imagem(IMG + 'contracapa.jpg', 0, 0, W, H); cabecalho(p, ev, true);
  p.forma(M, 300, 170, 20, null, {forma: 'ROUND_RECTANGLE', borda: COR.ouro, esp: 1});
  p.texto(M, 305, 170, 12, [[String(ev.cliente || ev.nome).toUpperCase().slice(0, 30), {t: 7, neg: true, cor: COR.ouro}]], {al: 'CENTER'});
  p.texto(M, 340, W - 2 * M - 80, 70, [['Aprender, desaprender e reaprender, ', {t: 20, it: true, fonte: 'Lora', cor: COR.creme}], ['a partir de amanhã.', {t: 20, it: true, fonte: 'Lora', cor: COR.laranja}]], {ls: 115});
  p.imagem(IMG + 'signature-gt.png', M, 450, 150, 60);
  p.forma(M, 518, 120, 1.5, COR.laranja);
  p.texto(M, 528, 300, 14, [['GINO TERENTIM', {t: 11, neg: true, cor: COR.creme}]]);
  p.texto(M, 544, 300, 10, [['RETHINKING LEARNING', {t: 7, cor: COR.ouro}]]);
  p.texto(M, 566, 400, 30, [[(ev.nome + ' · ' + dataBR(ev.data)) + '\ncontato@ginoterentim.com · +55 61 9293-2356', {t: 8, cor: '#BFAE9C'}]], {ls: 130});
  rodape(p, 'Encerramento', COR.laranja, false); paginas.push(p);

  // Envio ao Slides: a criação de cada página em um lote; as imagens podem falhar sem derrubar o restante.
  var reqs = [];
  paginas.forEach(function (pg) { reqs = reqs.concat(pg.req); });
  inicial.forEach(function (id) { reqs.push({deleteObject: {objectId: id}}); });
  try { Slides.Presentations.batchUpdate({requests: reqs}, pres.presentationId); }
  catch (x) {
    console.error('Lote único falhou, enviando por página: ' + x);
    paginas.forEach(function (pg) {
      try { Slides.Presentations.batchUpdate({requests: pg.req}, pres.presentationId); }
      catch (y2) { Slides.Presentations.batchUpdate({requests: pg.req.filter(function (r) { return !r.createImage; })}, pres.presentationId); }
    });
    inicial.forEach(function (id) { try { Slides.Presentations.batchUpdate({requests: [{deleteObject: {objectId: id}}]}, pres.presentationId); } catch (z) {} });
  }
  return {id: pres.presentationId, nome: nomeArq, url: 'https://docs.google.com/presentation/d/' + pres.presentationId + '/edit'};
}

function dataBR(d) {
  if (!d) return Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'dd/MM/yyyy');
  var m = String(d).match(/(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '/' + m[2] + '/' + m[1] : String(d);
}

function exportarPDF(apresId, nome) {
  var blob = DriveApp.getFileById(apresId).getAs('application/pdf').setName(nome + '.pdf');
  var f = pasta().createFile(blob);
  return {blob: blob, url: f.getUrl(), id: f.getId()};
}

// ============================================================ geração e envio
function gerarEEnviar(ev, opc) {
  try { descarregar(); } catch (x) {}
  opc = opc || {};
  var dados = dadosRelatorio(ev), apres, tx = null;
  if (!dados.interacoes.length) return {ok: false, erro: 'sem_respostas'};
  if (opc.revisado && ev.apresentacao) {
    apres = {id: String(ev.apresentacao).match(/\/d\/([^/]+)/)[1], url: ev.apresentacao, nome: 'Relatório Pulso · ' + ev.nome + ' · versão revisada'};
  } else {
    tx = textoIA(ev, dados);
    apres = montarApresentacao(ev, dados, tx);
  }
  var pdf = exportarPDF(apres.id, apres.nome);
  ev = acharEvento(ev.id); ev.pdf = pdf.url; ev.apresentacao = apres.url; atualizar('Eventos', ev);
  if (!opc.enviar) { registrarEnvio(ev, opc.revisado ? 'prévia revisada' : 'prévia', [], pdf.url, apres.url, 'gerado'); return {ok: true, situacao: 'previa', pdf: pdf.url, apresentacao: apres.url}; }
  var para = querContratantes(ev) ? destinatarios(ev) : [], parts = querParticipantes(ev) ? contatosDe(ev.id) : [];
  if (!para.length && !parts.length) return {ok: false, erro: 'sem_destinatarios', pdf: pdf.url, apresentacao: apres.url};
  if (!tx) tx = {email: {assunto: 'Relatório · ' + ev.nome, abertura: 'Segue a versão revisada do relatório, com os ajustes feitos pela consultoria.', pontos: [], fechamento: 'Fico à disposição.'}};
  var dono = Session.getEffectiveUser().getEmail();
  var assunto = (opc.revisado ? 'Versão revisada · ' : '') + (tx.email.assunto || ('Relatório · ' + ev.nome));
  if (para.length) MailApp.sendEmail({to: para.join(','), bcc: dono, replyTo: dono, name: 'Gino Terentim', subject: assunto,
                     htmlBody: emailHtml(ev, tx, opc.revisado, false), body: emailTexto(ev, tx, false), attachments: [pdf.blob]});
  var nPart = parts.length ? enviarParticipantes(ev, parts, tx, pdf.blob, opc.revisado) : 0;
  ev = acharEvento(ev.id); ev.enviado_em = agora(); atualizar('Eventos', ev);
  registrarEnvio(ev, (opc.revisado ? 'revisada' : 'automática') + (nPart ? ' · ' + nPart + ' participantes' : ''), para, pdf.url, apres.url, 'enviado');
  return {ok: true, situacao: 'enviado', para: para, participantes: nPart, pdf: pdf.url, apresentacao: apres.url};
}

// Participantes recebem em cópia oculta, em lotes, para que ninguém veja o e-mail de outra pessoa.
function enviarParticipantes(ev, contatos, tx, blob, revisado) {
  tx = tx || {email: {pontos: []}};
  var dono = Session.getEffectiveUser().getEmail(), lista = contatos.map(function (c) { return c.email; }), n = 0;
  for (var i = 0; i < lista.length; i += 40) {
    var lote = lista.slice(i, i + 40);
    MailApp.sendEmail({to: dono, bcc: lote.join(','), replyTo: dono, name: 'Gino Terentim',
                       subject: (revisado ? 'Versão revisada · ' : '') + 'Relatório da palestra · ' + ev.nome,
                       htmlBody: emailHtml(ev, tx, revisado, true), body: emailTexto(ev, tx, true), attachments: [blob]});
    n += lote.length;
  }
  var marcar = {}; lista.forEach(function (m) { marcar[m] = 1; });
  ler('Contatos').forEach(function (c) { if (c.evento === ev.id && marcar[c.email]) { c.enviado_em = agora(); atualizar('Contatos', c); } });
  return n;
}

function arquivoPDF(ev) {
  var m = String(ev.pdf || '').match(/\/d\/([^/]+)/);
  return m ? DriveApp.getFileById(m[1]).getBlob() : null;
}

function registrarEnvio(ev, versao, para, pdf, apres, resultado) {
  inserir('Envios', {data: agora(), evento: ev.id, versao: versao, destinatarios: (para || []).join(', '), pdf: pdf || '', apresentacao: apres || '', resultado: resultado});
}

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }

function emailHtml(ev, tx, revisado, participante) {
  var e = tx.email || {}, pontos = (e.pontos || []).map(function (p) { return '<li style="margin:0 0 8px">' + esc(p) + '</li>'; }).join('');
  var abertura = participante ? 'Obrigado por participar da palestra ' + ev.nome + (ev.cliente ? ' (' + ev.cliente + ')' : '') + '. Como combinado no aplicativo, segue o relatório com o retrato das respostas da plateia, sem identificação de ninguém.' : (e.abertura || '');
  var fechamento = participante ? 'Que ele ajude a transformar a conversa de hoje em uma primeira ação amanhã.' : (e.fechamento || '');
  var nota = participante ? '<p style="font-size:11px;color:#8A7D72;margin:8px 0 0">Você recebeu esta mensagem porque informou o seu e-mail no aplicativo da palestra, apenas para receber este relatório.</p>' : '';
  return '<div style="font-family:Poppins,Arial,sans-serif;color:#2A211C;max-width:620px">' +
    '<div style="background:#1B1512;padding:18px 22px;border-radius:8px 8px 0 0"><img src="' + IMG + 'logo-gt-mark.png" width="34" height="34" style="vertical-align:middle">' +
    '<span style="color:#FBEEE5;font-weight:700;letter-spacing:2px;font-size:12px;margin-left:10px;vertical-align:middle">GINO TERENTIM</span>' +
    '<div style="color:#E5662C;font-weight:700;font-size:20px;margin-top:14px">' + esc(revisado ? 'Versão revisada do relatório' : (participante ? 'O relatório da palestra' : 'Relatório da interação com a plateia')) + '</div>' +
    '<div style="color:#C9A24D;font-size:12px;margin-top:4px">' + esc(ev.nome) + (ev.cliente ? ' · ' + esc(ev.cliente) : '') + '</div></div>' +
    '<div style="background:#F6F2EC;padding:20px 22px;border-radius:0 0 8px 8px;font-size:14px;line-height:1.6">' +
    '<p style="margin:0 0 12px">' + esc(abertura) + '</p>' + (pontos ? '<ul style="padding-left:18px;margin:0 0 12px">' + pontos + '</ul>' : '') +
    '<p style="margin:0 0 12px">' + esc(fechamento) + '</p>' +
    '<p style="margin:0 0 4px">Um abraço,<br><b>Gino Terentim</b></p>' +
    '<p style="font-size:11px;color:#8A7D72;margin:16px 0 0;border-top:1px solid #E3DAD0;padding-top:10px">' + esc(AVISO_IA) + '</p>' + nota + '</div></div>';
}
function emailTexto(ev, tx, participante) {
  var e = tx.email || {};
  var abertura = participante ? 'Obrigado por participar da palestra ' + ev.nome + '. Segue o relatório com o retrato das respostas da plateia, sem identificação de ninguém.' : (e.abertura || '');
  return [abertura].concat((e.pontos || []).map(function (p) { return '• ' + p; })).concat([participante ? '' : (e.fechamento || ''), '', 'Um abraço,', 'Gino Terentim', '', AVISO_IA]).join('\n');
}

// ============================================================ montagem do questionário com IA
// A conversa propõe e ajusta as interações; nada é gravado até o "aplicar".
function normalizarRascunho(lista) {
  return (Array.isArray(lista) ? lista : []).slice(0, 15).map(function (x) {
    var t = TIPOS.indexOf(x.tipo) >= 0 ? x.tipo : 'multipla', op = Array.isArray(x.opcoes) ? x.opcoes : [];
    op = op.map(function (o) { return limpar(String(o || '')).slice(0, 120); }).filter(Boolean);
    if (t === 'escala5' || t === 'escala10') op = op.slice(0, 2); else if (t === 'nuvem' || t === 'aberta') op = []; else if (t === 'triade') op = op.slice(0, 3); else if (t === 'mapa') op = op.slice(0, 8); else op = op.slice(0, 12);
    return {id: x.id || '', tipo: t, titulo: limpar(String(x.titulo || '')).slice(0, 60), pergunta: limpar(String(x.pergunta || '')).slice(0, 300), opcoes: op};
  }).filter(function (x) { return x.pergunta; });
}

function acaoAssistente(req) {
  var chave = props().getProperty('ANTHROPIC');
  if (!chave) return {ok: false, erro: 'sem_ia'};
  var ev = acharEvento(req.e) || {};
  var sistema = [
    'Você ajuda Gino Terentim (Rethinking Learning), consultor e palestrante brasileiro, a montar o questionário que a plateia responde pelo celular no aplicativo Pulso durante uma palestra ou oficina.',
    'Cada pergunta é exibida ao vivo num slide e alimenta o relatório enviado ao cliente ao fim da dinâmica.',
    'Tipos disponíveis e o gráfico de cada um: multipla (uma opção; barras por opção), varias (várias opções; barras por opção), escala5 (de 1 a 5; colunas com a média; opcoes = os rótulos do menor e do maior valor), escala10 (de 0 a 10; colunas com a média; opcoes = os dois rótulos), nuvem (até três palavras; nuvem de palavras), aberta (texto livre; mural de respostas), ranking (ordenar opções; barras por pontos), triade (sensemaking: a pessoa marca um ponto num triângulo; opcoes = exatamente os três vértices, três forças que competem entre si, todas desejáveis ou neutras; gráfico de pontos no triângulo com a média), mapa (sensemaking em dois eixos de 0 a 100; opcoes = rótulo do menor X, do maior X, do menor Y, do maior Y e, opcionalmente, os nomes dos quatro quadrantes na ordem alto-esquerda, alto-direita, baixo-esquerda, baixo-direita; gráfico de pontos com quadrantes).',
    'Escolha o tipo que gera a leitura mais útil para o objetivo e diga em uma frase por que, quando sugerir ou trocar. Perguntas curtas, claras e respondíveis em segundos no celular; nada de jargão; opções mutuamente exclusivas em múltipla escolha; de 2 a 6 opções em geral.',
    'Para escalas, sempre preencha os dois rótulos coerentes com a pergunta (por exemplo, "Nada preparada" e "Totalmente preparada").',
    'O título é curto (até 40 caracteres), aparece no telão e no relatório.',
    'Registro executivo, elegante e preciso, em português do Brasil; nunca use travessão; nada de clichês de IA; não use as palavras cruzar, mindset, zona, dono, virar, travar, puxar, botar, chato, ensaio; nada de duplo sentido; nunca peça dado que identifique pessoas.',
    'Você conversa como um colega: responde dúvidas, explica escolhas, sugere melhorias com franqueza e faz exatamente as alterações pedidas, preservando o que não foi mencionado.',
    'Responda somente com JSON válido: {"resposta": "sua mensagem ao Gino, até 700 caracteres", "interacoes": [{"id": "mantenha o id quando a pergunta já existia, senão vazio", "tipo": "...", "titulo": "...", "pergunta": "...", "opcoes": ["..."]}]}. Em "interacoes" devolva sempre o questionário completo, na ordem.'
  ].join(' ');
  var contexto = {evento: ev.nome || '', cliente: ev.cliente || '', contexto: ev.contexto || '', questionario_atual: normalizarRascunho(req.rascunho)};
  var msgs = [{role: 'user', content: 'Contexto do evento e questionário atual (JSON):\n' + JSON.stringify(contexto)}, {role: 'assistant', content: '{"resposta": "Contexto recebido.", "interacoes": ' + JSON.stringify(contexto.questionario_atual) + '}'}];
  (Array.isArray(req.mensagens) ? req.mensagens : []).slice(-16).forEach(function (m) {
    var papel = m.papel === 'ia' ? 'assistant' : 'user', t = String(m.texto || '').slice(0, 4000);
    if (!t) return;
    if (msgs.length && msgs[msgs.length - 1].role === papel) msgs[msgs.length - 1].content += '\n' + t; else msgs.push({role: papel, content: t});
  });
  if (msgs[msgs.length - 1].role !== 'user') return {ok: false, erro: 'mensagem'};
  var ultimoErro = '';
  [MODELO_IA, MODELO_IA_RESERVA].some(function (modelo) {
    try {
      var r = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        headers: {'x-api-key': chave, 'anthropic-version': '2023-06-01'},
        payload: JSON.stringify({model: modelo, max_tokens: 6000, system: sistema, messages: msgs})
      });
      if (r.getResponseCode() !== 200) { ultimoErro = modelo + ' ' + r.getResponseCode(); return false; }
      var c = JSON.parse(r.getContentText()), txt = (c.content || []).map(function (x) { return x.text || ''; }).join('');
      var j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
      req._saida = {ok: true, resposta: limpar(String(j.resposta || '')).slice(0, 1200), interacoes: normalizarRascunho(j.interacoes), modelo: modelo};
      return true;
    } catch (x) { ultimoErro = modelo + ' ' + x; return false; }
  });
  if (req._saida) return req._saida;
  erroIA('assistente ' + ultimoErro);
  return {ok: false, erro: 'ia', detalhe: ultimoErro};
}

// Grava o questionário aceito: reaproveita as interações existentes (os slides já ligados a elas continuam valendo),
// cria as novas e exclui as que saíram, com as respectivas respostas.
function acaoAplicarQuestionario(req) {
  var ev = acharEvento(req.e); if (!ev) return {ok: false, erro: 'evento'};
  var nova = normalizarRascunho(req.interacoes); if (!nova.length) return {ok: false, erro: 'vazio'};
  var atuais = interacoesDe(ev.id), porId = {}; atuais.forEach(function (i) { porId[i.id] = i; });
  var usados = {}, ids = [];
  nova.forEach(function (x, k) {
    var it = x.id && porId[x.id] && !usados[x.id] ? porId[x.id] : null, novo = !it;
    if (novo) it = {id: aleatorio(6), evento: ev.id, criado: agora(), estilo: 'Claro'};
    usados[it.id] = 1; ids.push(it.id);
    if (!novo && it.tipo !== x.tipo) manterLinhas('Respostas', function (r) { return r.interacao !== it.id; });
    it.tipo = x.tipo; it.titulo = seguro(x.titulo, 120); it.pergunta = seguro(x.pergunta, 300);
    it.opcoes = JSON.stringify(x.opcoes.map(function (o) { return seguro(o, 120).replace(/^'/, ''); }));
    it.ordem = k + 1; it.status = it.status && !novo ? it.status : 'Ativa';
    if (novo) inserir('Interacoes', it); else atualizar('Interacoes', it);
    CacheService.getScriptCache().remove('p_' + it.id);
  });
  var sair = atuais.filter(function (i) { return !usados[i.id]; }).map(function (i) { return i.id; });
  if (sair.length) {
    manterLinhas('Respostas', function (r) { return sair.indexOf(r.interacao) < 0; });
    manterLinhas('Interacoes', function (i) { return sair.indexOf(i.id) < 0; });
  }
  return {ok: true, ids: ids, removidas: sair.length};
}

// Manutenção: limpa o alerta da IA depois de resolvida a causa (executar no editor).
function limparAlertaIA() { props().deleteProperty('ERRO_IA'); }

// ============================================================ certificados de participação
// Pedido com autodeclaração no workbook; validação da presença pela equipe; emissão com código de verificação.
var CERT_TURMAS = {
  smpo2026: {curso: 'Scrum Master e Product Owner 2026', periodo: 'de 15 a 18 de dezembro de 2026', horas: 12,
    workbook: 'https://ginoterentimjr.github.io/smpo2026-workbook/'}
};
var CERT_CAB = ['turma', 'email', 'nome', 'pedido_em', 'status', 'codigo', 'emitido_em', 'observacao', 'avisado_em'];
var _CERT = null;
function certPlanilha() {
  if (_CERT) return _CERT;
  var p = props(), id = p.getProperty('CERT_PLANILHA');
  if (id) {
    for (var t = 0; t < 5; t++) {
      try { _CERT = SpreadsheetApp.openById(id); return _CERT; } catch (x) { Utilities.sleep(300 * (t + 1)); }
    }
    throw new Error('planilha_indisponivel');
  }
  _CERT = SpreadsheetApp.create('Certificados · Dados');
  p.setProperty('CERT_PLANILHA', _CERT.getId());
  try { DriveApp.getFileById(_CERT.getId()).moveTo(pasta()); } catch (x) {}
  var a = _CERT.getSheets()[0]; a.setName('Pedidos'); a.getRange(1, 1, 1, CERT_CAB.length).setValues([CERT_CAB]).setFontWeight('bold'); a.setFrozenRows(1);
  return _CERT;
}
function certAba() { return certPlanilha().getSheetByName('Pedidos'); }
function certLinhas() {
  var a = certAba(), n = a.getLastRow();
  if (n < 2) return [];
  return a.getRange(2, 1, n - 1, CERT_CAB.length).getValues().map(function (r, i) {
    var o = {linha: i + 2}; CERT_CAB.forEach(function (c, k) { o[c] = String(r[k] == null ? '' : r[k]); }); return o;
  });
}
function certEmail(v) { v = String(v || '').trim().toLowerCase(); return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) && v.length <= 120 ? v : ''; }
function certNome(v) { v = seguro(v, 90); return v.length >= 5 && v.indexOf(' ') > 0 ? v : ''; }
function certCodigo() { return aleatorio(4, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789') + '-' + aleatorio(4, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'); }

function acaoCertPedir(req) {
  var turma = String(req.turma || ''), T = CERT_TURMAS[turma];
  if (!T) return {ok: false, erro: 'turma'};
  var email = certEmail(req.email), nome = certNome(req.nome);
  if (!email) return {ok: false, erro: 'email'};
  if (!nome) return {ok: false, erro: 'nome'};
  if (req.declaro !== true) return {ok: false, erro: 'declaracao'};
  var trava = LockService.getScriptLock(); trava.waitLock(20000);
  try {
    var ex = certLinhas().filter(function (r) { return r.turma === turma && r.email === email; })[0];
    if (ex) {
      if (ex.status !== 'Aprovado') certAba().getRange(ex.linha, 3).setValue(nome);
      return {ok: true, status: ex.status, ja: true};
    }
    certAba().appendRow([turma, email, nome, agora(), 'Em validação', '', '', '', '']);
    return {ok: true, status: 'Em validação'};
  } finally { trava.releaseLock(); }
}
function acaoCertStatus(req) {
  var turma = String(req.turma || ''), email = certEmail(req.email);
  if (!CERT_TURMAS[turma] || !email) return {ok: false, erro: 'dados'};
  var r = certLinhas().filter(function (x) { return x.turma === turma && x.email === email; })[0];
  if (!r) return {ok: true, status: 'Sem pedido'};
  var o = {ok: true, status: r.status, observacao: r.status === 'Não atende' ? r.observacao : ''};
  if (r.status === 'Aprovado') { var T = CERT_TURMAS[turma]; o.nome = r.nome; o.codigo = r.codigo; o.emitido = r.emitido_em; o.curso = T.curso; o.periodo = T.periodo; o.horas = T.horas; }
  return o;
}
function acaoCertVerificar(req) {
  var c = String(req.codigo || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(c)) return {ok: false, erro: 'codigo'};
  var r = certLinhas().filter(function (x) { return x.codigo === c && x.status === 'Aprovado'; })[0];
  if (!r) return {ok: false, erro: 'nao_encontrado'};
  var T = CERT_TURMAS[r.turma] || {};
  return {ok: true, nome: r.nome, curso: T.curso, periodo: T.periodo, horas: T.horas, emitido: r.emitido_em};
}
function acaoCertListar(req) {
  var turma = String(req.turma || '');
  return {ok: true, pedidos: certLinhas().filter(function (r) { return !turma || r.turma === turma; })};
}
// Admin: {turma, decisoes: [{email, status: 'Aprovado'|'Não atende'|'Em validação', observacao}], avisar: true|false}
function acaoCertDecidir(req) {
  var turma = String(req.turma || ''), T = CERT_TURMAS[turma];
  if (!T) return {ok: false, erro: 'turma'};
  var trava = LockService.getScriptLock(); trava.waitLock(20000);
  var feitos = [], avisos = 0;
  try {
    var a = certAba(), linhas = certLinhas();
    (req.decisoes || []).forEach(function (d) {
      var email = certEmail(d.email), st = String(d.status || '');
      if (!email || ['Aprovado', 'Não atende', 'Em validação'].indexOf(st) < 0) return;
      var r = linhas.filter(function (x) { return x.turma === turma && x.email === email; })[0];
      if (!r) return;
      a.getRange(r.linha, 5).setValue(st);
      a.getRange(r.linha, 8).setValue(seguro(d.observacao || '', 300));
      if (st === 'Aprovado' && !r.codigo) {
        r.codigo = certCodigo(); a.getRange(r.linha, 6).setValue(r.codigo);
        a.getRange(r.linha, 7).setValue(Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'dd/MM/yyyy'));
      }
      if (req.avisar === true && st === 'Aprovado' && !r.avisado_em) {
        MailApp.sendEmail({to: email, replyTo: Session.getEffectiveUser().getEmail(), name: 'Gino Terentim',
          subject: 'Seu certificado do curso ' + T.curso + ' está liberado',
          htmlBody: '<div style="font-family:Arial,sans-serif;font-size:15px;color:#2A211C;line-height:1.55">Olá, ' + r.nome.split(' ')[0] + '.<br><br>' +
            'O seu certificado de participação no curso <b>' + T.curso + '</b> está liberado. Para baixar em PDF, abra o workbook do curso, ' +
            'vá até <b>Meu certificado</b> e informe o mesmo e-mail do pedido.<br><br>' +
            '<a href="' + T.workbook + '#certificado" style="background:#E5662C;color:#fff;text-decoration:none;padding:10px 18px;border-radius:999px;font-weight:bold">Baixar o meu certificado</a><br><br>' +
            'Código de verificação: <b>' + r.codigo + '</b><br><br>Bons estudos e boa prova!<br>Gino Terentim · Rethinking Learning</div>'});
        a.getRange(r.linha, 9).setValue(agora()); avisos++;
      }
      feitos.push(email);
    });
  } finally { trava.releaseLock(); }
  return {ok: true, atualizados: feitos.length, avisos: avisos};
}
