#!/usr/bin/env python3
"""Pulso · gera o site publicado no GitHub Pages (ginoterentimjr.github.io/pulso)."""
import io, json, pathlib, re, shutil, subprocess, sys
import qrcode, qrcode.image.svg
from PIL import Image, ImageDraw

SRC = pathlib.Path(__file__).parent
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/home/claude/pulso")
MAPA = pathlib.Path("/home/claude/mapa-ia")
BASE = "https://ginoterentimjr.github.io/pulso/"
API = (MAPA / "api.txt").read_text().strip()
VERSAO = "2026-12-09"


def qr_svg(url):
    img = qrcode.make(url, image_factory=qrcode.image.svg.SvgPathImage, border=1)
    buf = io.BytesIO(); img.save(buf); s = buf.getvalue().decode()
    s = re.sub(r"<\?xml[^>]*\?>", "", s)
    return re.sub(r'\swidth="[^"]*"|\sheight="[^"]*"', "", s, count=2)


def dados_js():
    t = (MAPA / "src/dados.js").read_text()
    i = t.index("const DADOS = "); j = t.index("};", i)
    obj = t[i + len("const DADOS = "): j + 1]
    return obj


# ------------------------------------------------------------ eventos
eventos = {
    "connectere": {
        "nome": "Mapa de Uso da IA", "cliente": "Convenção Connectere 2026", "tipo": "mapa-ia", "api": API,
        "titulo": "A visão da Connectere, <em>ao vivo.</em>",
        "chamada": "Onde a sua energia se dissipa hoje, <em>e onde a IA pode devolver parte dela a partir de amanhã?</em>",
        "sub": "Cinco perguntas no celular, cerca de cinco minutos, sem nome e sem e-mail.",
        "resposta": BASE + "connectere/", "curta": "ginoterentimjr.github.io/pulso/connectere",
        "rodape": "Sem nome e sem e-mail. Sem ranking de áreas. Atualização automática a cada 4 segundos.",
        "intervalo": 4000,
    }
}
for ev in eventos.values():
    ev["qr"] = qr_svg(ev["resposta"])
js_ev = "const PADRAO = \"connectere\";\nconst EVENTOS = " + json.dumps(eventos, ensure_ascii=False, indent=1) + ";\n"
js_ev += "EVENTOS.connectere.dados = " + dados_js() + ";\n"

# ------------------------------------------------------------ painel (aplicativo instalável)
OUT.mkdir(parents=True, exist_ok=True)
h = (SRC / "painel.html").read_text()
def lucide(n):
    s = (pathlib.Path("/home/claude/lucide/package/icons") / f"{n}.svg").read_text()
    s = re.sub(r"<!--.*?-->", "", s, flags=re.S).strip()
    s = re.sub(r"\s+", " ", s)
    return re.sub(r"<svg[^>]*>", lambda m: re.sub(r'\s(class|width|height)="[^"]*"', "", m.group(0)), s, count=1)
ico = {"areas": lucide("users"), "desps": lucide("activity"), "doms": lucide("shapes"), "tri": lucide("triangle"), "quad": lucide("grid-2x2"), "niveis": lucide("sliders-horizontal")}
h = h.replace("{{EVENTOS}}", js_ev + "window.ICONES_PULSO = " + json.dumps(ico) + ";\n").replace("{{RENDER}}", (SRC / "render_mapa_ia.js").read_text())
assert "{{" not in h
(OUT / "index.html").write_text(h)

(OUT / "manifest.webmanifest").write_text(json.dumps({
    "name": "Pulso · Gino Terentim", "short_name": "Pulso",
    "description": "Interação ao vivo com a plateia: perguntas no celular e painel em tempo real.",
    "start_url": "./", "scope": "./", "display": "standalone", "background_color": "#1B1512", "theme_color": "#1B1512",
    "lang": "pt-BR",
    "icons": [{"src": "icones/pulso-192.png", "sizes": "192x192", "type": "image/png"},
              {"src": "icones/pulso-512.png", "sizes": "512x512", "type": "image/png"},
              {"src": "icones/pulso-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]
}, ensure_ascii=False, indent=1))

(OUT / "sw.js").write_text(f"""// Pulso · trabalho em segundo plano: guarda a casca do aplicativo; os dados vêm sempre da rede.
const CACHE = "pulso-{VERSAO}";
const CASCA = ["./", "index.html", "manifest.webmanifest", "logo-gt-mark.png", "fonts/Poppins-Regular.ttf", "fonts/Poppins-Medium.ttf", "fonts/Poppins-Bold.ttf", "icones/pulso-192.png"];
self.addEventListener("install", e => {{ e.waitUntil(caches.open(CACHE).then(c => c.addAll(CASCA))); self.skipWaiting(); }});
self.addEventListener("activate", e => {{ e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); }});
self.addEventListener("fetch", e => {{
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {{ const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); return r; }}).catch(() => caches.match(e.request)));
}});
""")

# ------------------------------------------------------------ ícones
(OUT / "icones").mkdir(exist_ok=True)
logo = Image.open(MAPA / "site/logo-gt-mark.png").convert("RGBA")


def icone(tam, margem, saida, redondo=True):
    im = Image.new("RGBA", (tam, tam), (0, 0, 0, 0))
    fundo = Image.new("RGBA", (tam, tam), (0x1B, 0x15, 0x12, 255))
    m = Image.new("L", (tam * 4, tam * 4), 0)
    if redondo:
        ImageDraw.Draw(m).rounded_rectangle((0, 0, tam * 4 - 1, tam * 4 - 1), radius=tam * 4 // 5, fill=255)
    else:
        ImageDraw.Draw(m).rectangle((0, 0, tam * 4, tam * 4), fill=255)
    im.paste(fundo, (0, 0), m.resize((tam, tam), Image.LANCZOS))
    lw = int(tam * (1 - 2 * margem)); lh = int(logo.height * lw / logo.width)
    lg = logo.resize((lw, lh), Image.LANCZOS)
    im.alpha_composite(lg, ((tam - lw) // 2, (tam - lh) // 2 - int(tam * 0.04)))
    d = ImageDraw.Draw(im)
    r = int(tam * 0.045); cx, cy = tam // 2, int(tam * 0.8)
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(0xE5, 0x66, 0x2C, 255))
    im.save(OUT / "icones" / saida)


icone(192, 0.18, "pulso-192.png"); icone(512, 0.18, "pulso-512.png")
for n in (32, 64, 80, 128): icone(n, 0.16, f"pulso-{n}.png")
icone(512, 0.26, "pulso-maskable-512.png", redondo=False); icone(180, 0.18, "apple-touch-icon.png", redondo=False)

# ------------------------------------------------------------ fontes e marca
(OUT / "fonts").mkdir(exist_ok=True)
for f in (MAPA / "site/fonts").iterdir():
    shutil.copy(f, OUT / "fonts" / f.name)
shutil.copy(MAPA / "site/logo-gt-mark.png", OUT / "logo-gt-mark.png")
(OUT / "img").mkdir(exist_ok=True); shutil.copy(SRC / "cabecalho.jpg", OUT / "img" / "cabecalho.jpg")
# ------------------------------------------------------------ suplemento do PowerPoint
(OUT / "addin").mkdir(exist_ok=True)
shutil.copy(SRC / "addin/index.html", OUT / "addin/index.html")
shutil.copy(SRC / "addin/manifest.xml", OUT / "addin/manifest.xml")
(OUT / "eventos.json").write_text(json.dumps({k: {"nome": v["nome"], "cliente": v["cliente"], "tipo": v["tipo"]} for k, v in eventos.items()}, ensure_ascii=False, indent=1))

# ------------------------------------------------------------ aplicativo do participante (Connectere)
dst = OUT / "connectere"; dst.mkdir(exist_ok=True)
(dst / "fonts").mkdir(exist_ok=True)
for f in (MAPA / "site/fonts").iterdir():
    shutil.copy(f, dst / "fonts" / f.name)
shutil.copy(MAPA / "site/logo-gt-mark.png", dst / "logo-gt-mark.png")
part = (MAPA / "site/index.html").read_text()
assert f"const API = {json.dumps(API)};" in part, "o aplicativo do participante precisa ser gerado com o endereço do serviço"
(dst / "index.html").write_text(part)

(OUT / "README.md").write_text("""# Pulso

Interação ao vivo com a plateia, no padrão visual Gino Terentim · Rethinking Learning.

- **Painel ao vivo** (aplicativo instalável): https://ginoterentimjr.github.io/pulso/ (no Chrome: menu ⋮ > Transmitir, salvar e compartilhar > Instalar página como app).
- **Convenção Connectere 2026 · Mapa de Uso da IA** (participante): https://ginoterentimjr.github.io/pulso/connectere/

Atalhos do painel: `F` tela cheia · `Q` código em tela cheia · `Esc` fecha o código.

As respostas são anônimas e ficam numa planilha privada da conta gino@ginoterentim.com; o painel recebe só os totais agregados.
""")
(OUT / ".nojekyll").write_text("")
print("ok", OUT)
