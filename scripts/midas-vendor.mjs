#!/usr/bin/env node
/* Copia o editor (repo visant-midas, na pasta ../visant-copy-edit) pra dentro da página /midas, que roda o editor
 * de verdade no navegador. Rodar de novo quando o editor mudar:
 *
 *   node scripts/midas-vendor.mjs [../visant-copy-edit]
 *
 * O editor pede tudo em /__copy/*. Aqui o prefixo vira /midas/__copy/*: os arquivos saem
 * desta pasta, e as chamadas de API são respondidas por public/midas/demo.js. */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const EDITOR = resolve(process.argv[2] || join(RAIZ, '..', 'visant-copy-edit'));
const SAIDA = join(RAIZ, 'public', 'midas', '__copy');
const { ARQUIVOS_CLIENTE } = await import(pathToFileURL(join(EDITOR, 'server', 'nucleo.mjs')));

/* Rabisco, ditado e a ponte do Next não têm uso numa página de demonstração. */
const USA = ['/__copy/editor.js', '/__copy/editor.css', '/__copy/painel.mjs', '/__copy/luz.mjs', '/__copy/screenshot.mjs', '/__copy/freehand.mjs', '/__copy/ditado.mjs'];
rmSync(SAIDA, { recursive: true, force: true });
mkdirSync(SAIDA, { recursive: true });
for (const url of USA) {
  const texto = readFileSync(ARQUIVOS_CLIENTE[url], 'utf8').replace(/(['"`])\/__copy\//g, '$1/midas/__copy/');
  writeFileSync(join(SAIDA, url.split('/').pop()), texto);
}
const COR = join(EDITOR, 'node_modules', 'vanilla-colorful');
cpSync(join(COR, 'hex-alpha-color-picker.js'), join(SAIDA, 'cor', 'hex-alpha-color-picker.js'));
cpSync(join(COR, 'lib'), join(SAIDA, 'cor', 'lib'), { recursive: true, filter: (f) => !/\.(d\.ts|map)$/.test(f) });
for (const [de, para] of [[join(EDITOR, 'LICENSE'), 'LICENSE'], [join(COR, 'LICENSE'), 'cor/LICENSE']]) try { cpSync(de, join(SAIDA, para)); } catch {}
console.log('editor copiado pra public/midas/__copy');
