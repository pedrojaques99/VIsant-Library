// Porta "sem build" da trilha vanilla: registry/visant/vanilla/<nome>.js → public/e/<nome>.js,
// com cada dependência nua (`from "lit"`, `from "sortablejs"`) apontando pra uma versão FIXA em CDN. Página sem bundler carrega com
// <script type="module" src="https://ui.visantlabs.com/e/<nome>.js"></script>. Plano: PLANO-VANILLA.md.
import fs from "node:fs";
import path from "node:path";

// dependência nua → URL fixa. Subir a versão aqui, num lugar só.
const CDN = { lit: "https://esm.sh/lit@3.3.3", sortablejs: "https://esm.sh/sortablejs@1.15.7" };
const de = "registry/visant/vanilla", para = "public/e";
fs.mkdirSync(para, { recursive: true });
let n = 0;
for (const f of fs.readdirSync(de).filter((f) => f.endsWith(".js"))) {
  const src = fs.readFileSync(path.join(de, f), "utf8");
  const out = src.replace(/from\s+["']([^"'./][^"']*)["']/g, (_, dep) => {
    if (!CDN[dep]) throw new Error(`${f}: dependência "${dep}" sem URL fixa em CDN (scripts/vanilla-e.mjs)`);
    return `from "${CDN[dep]}"`;
  });
  fs.writeFileSync(path.join(para, f), `// gerado por scripts/vanilla-e.mjs a partir de ${de}/${f}; edite a fonte, não este\n${out}`);
  n++;
}
console.log(`vanilla-e: ${n} peça(s) em ${para}/`);
