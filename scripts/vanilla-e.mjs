// Porta "sem build" da trilha vanilla: registry/visant/vanilla/<nome>.js → public/e/<nome>.js,
// com `from "lit"` apontando pra uma versão FIXA do Lit em CDN. Página sem bundler carrega com
// <script type="module" src="https://ui.visantlabs.com/e/<nome>.js"></script>. Plano: PLANO-VANILLA.md.
import fs from "node:fs";
import path from "node:path";

const LIT = "https://esm.sh/lit@3.3.3"; // subir a versão aqui, num lugar só
const de = "registry/visant/vanilla", para = "public/e";
fs.mkdirSync(para, { recursive: true });
let n = 0;
for (const f of fs.readdirSync(de).filter((f) => f.endsWith(".js"))) {
  const src = fs.readFileSync(path.join(de, f), "utf8");
  const out = src.replace(/from\s+["']lit["']/g, `from "${LIT}"`);
  if (out === src && /from\s+["']lit\//.test(src)) throw new Error(`${f}: subcaminho do lit (lit/...) ainda não mapeado`);
  fs.writeFileSync(path.join(para, f), `// gerado por scripts/vanilla-e.mjs a partir de ${de}/${f}; edite a fonte, não este\n${out}`);
  n++;
}
console.log(`vanilla-e: ${n} peça(s) em ${para}/`);
