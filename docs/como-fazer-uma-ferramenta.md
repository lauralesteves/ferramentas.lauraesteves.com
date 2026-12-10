# Como fazer uma ferramenta

Cada ferramenta do catálogo (`src/tools/catalog.ts`) vira a rota `/<slug>` e
renderiza o componente default de `src/tools/<categoria>/<slug>/index.tsx`,
carregado sob demanda (um chunk por ferramenta). A página já desenha a trilha,
o título, a descrição, a nota de privacidade e os links relacionados: o
componente só desenha o corpo da ferramenta.

## Regras

- **Tudo no navegador.** Nada de backend, nada de enviar dados do usuário para
  terceiros. Exceções já previstas: Idade do domínio (RDAP público) e o
  modo URL do Verificador de SEO (busca a página que a própria pessoa digitou).
- **Português do Brasil** em toda a interface. Textos de interface podem ficar
  no próprio componente.
- **Sistema métrico** sempre: metros, centímetros, quilos, gramas, litros,
  mililitros, °C. Nada de polegadas, pés, libras, onças, galões ou °F.
  Dinheiro em reais (`formatCurrency`), números em pt-BR (`formatNumber`) e
  entrada aceitando vírgula decimal (`parseNumber`).
- **Resultado ao vivo**: recalcule enquanto a pessoa digita, sem botão
  "Calcular" quando der.
- **Acessível**: todo controle com `<label>` (use `Field`), foco visível,
  `aria-live` em resultados que mudam.
- **Lógica separada da tela**: regras puras em `lib.ts` (ou `*.ts`) dentro da
  pasta da ferramenta, com testes `*.test.ts` no vitest.
- **Arquivos da ferramenta ficam na pasta dela**: `src/tools/<categoria>/<slug>/`.
  Helpers compartilhados só da categoria ficam em `src/tools/<categoria>/_shared/`.
- Não mexa no layout, no catálogo de outras ferramentas nem nos componentes
  compartilhados. Se precisar mudar nome ou descrição da sua ferramenta, mude
  só a entrada dela em `catalog.ts`.
- Dependência nova só quando o navegador não resolve sozinho, e sempre
  carregada dentro da ferramenta (para cair no chunk dela).

## Kit compartilhado

- `src/components/ui`: `Field`, `Panel`, `Stat`, `StatGrid`, `CopyButton`,
  `Segmented`, `FileDrop`.
- Classes CSS: `input` (input, textarea, select), `btn btn-primary`,
  `btn btn-ghost`, `gradient-text`, `gradient-border`, `link`.
- Cores Tailwind: `bg`, `surface`, `surface-2`, `line`, `text`, `muted`,
  `cyan`, `purple`, `green`, `amber`, `danger`. Fontes: `font-title`,
  `font-sans`, `font-mono`.
- `src/lib/format.ts`: `formatNumber`, `formatCurrency`, `formatBytes`,
  `parseNumber`. `src/lib/download.ts`: `downloadBlob`, `downloadText`.

## Esqueleto

```tsx
import { useId, useState } from 'react';
import { Field, Panel, Stat, StatGrid } from '../../../components/ui';
import { formatNumber, parseNumber } from '../../../lib/format';
import { calcular } from './lib';

export default function MinhaFerramenta() {
  const id = useId();
  const [valor, setValor] = useState('');
  const resultado = calcular(parseNumber(valor));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Dados">
        <Field label="Valor (kg)" htmlFor={`${id}-valor`}>
          <input
            id={`${id}-valor`}
            className="input"
            inputMode="decimal"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
          />
        </Field>
      </Panel>
      <Panel title="Resultado">
        <StatGrid>
          <Stat label="Total" value={formatNumber(resultado)} highlight />
        </StatGrid>
      </Panel>
    </div>
  );
}
```

## Antes de abrir o PR

```sh
bun run check   # biome com correções
bun run lint
bun run build
bun run test
```
