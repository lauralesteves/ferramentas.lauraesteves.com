/**
 * Cria src/tools/<categoria>/<slug>/index.tsx (placeholder "Em construção")
 * para toda ferramenta do catálogo que ainda não tem pasta. Não sobrescreve nada.
 *   bun scripts/gen-stubs.ts
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tools } from '../src/tools/catalog';

let created = 0;
for (const tool of tools) {
  const dir = join('src/tools', tool.category, tool.slug);
  const file = join(dir, 'index.tsx');
  if (existsSync(file)) continue;
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    file,
    "export { default } from '../../../components/ComingSoon/ComingSoon';\n",
  );
  created += 1;
}
console.log(`${created} placeholders criados.`);
