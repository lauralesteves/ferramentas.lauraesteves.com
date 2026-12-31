# ferramentas.lauraesteves.com

Mais de 100 ferramentas gratuitas para o dia a dia, inspiradas no [Normal Tools](https://www.normaltools.com). Tudo roda no navegador: sem cadastro, sem instalar nada e sem enviar seus arquivos para servidor nenhum.

- **Texto:** contador de palavras, número por extenso, comparador de textos, Markdown, legibilidade.
- **Desenvolvimento:** JSON, YAML, XML, CSV, SQL, regex, JWT, hash, UUID, cron, CIDR, CSP, minificadores, verificador de SEO on-page.
- **Design:** seletor de cores, paletas, gradientes, favicon, QR Code (com Pix).
- **Arquivos:** imagens (converter, comprimir, recortar, redimensionar), PDF (juntar, dividir, extrato para CSV), PSD, DXF, STL e MP3 para MIDI.
- **Dia a dia:** cozinha, calorias, notas e CR, aquário, piscina, frete, palete, gás, timer e cronômetro.
- **Nomes:** geradores de nomes para podcast, banda, clã e RPG.

Sistema métrico e reais em tudo: metros, quilos, litros, °C e R$. Nada de polegadas, libras ou galões.

## Sumário

- [Privacidade](#privacidade)
- [Stack](#stack)
- [Arquitetura](#arquitetura)
  - [Visão geral](#visão-geral)
  - [Por que sem backend](#por-que-sem-backend)
  - [Catálogo e rotas](#catálogo-e-rotas)
  - [Uma ferramenta por chunk](#uma-ferramenta-por-chunk)
  - [Bibliotecas por ferramenta](#bibliotecas-por-ferramenta)
  - [Trabalho pesado fora da tela](#trabalho-pesado-fora-da-tela)
  - [Kit compartilhado](#kit-compartilhado)
- [Estrutura](#estrutura)
- [Desenvolvimento](#desenvolvimento)
- [Como contribuir](#como-contribuir)
- [Deploy](#deploy)

## Privacidade

O que você digita, cola ou arrasta para uma ferramenta fica no seu navegador. Não há backend, banco de dados, cookies de rastreamento nem envio de arquivos.

São duas exceções, as duas só quando você pede:

- **Idade do domínio:** envia o domínio digitado ao RDAP público (`rdap.registro.br` para `.br`, `rdap.org` para o resto, com o bootstrap da IANA de reserva) para ler as datas de registro.
- **Verificador de SEO on-page, modo URL:** ao clicar em "Analisar", o navegador faz um `fetch` direto para o endereço que você digitou, sem proxy nem servidor nosso no meio. A maioria dos sites bloqueia essa leitura (CORS); aí a ferramenta pede para colar o HTML, que é analisado só no navegador. Nos modos "Colar HTML" e "Arquivo" nada sai do navegador.

A Calculadora de CR guarda as disciplinas no `localStorage`, que fica só no seu navegador.

O site conta visitas com um [Umami](https://umami.is) próprio (`a.lauraesteves.com`), sem cookies: página aberta, origem da visita e dados gerais do navegador, como idioma e tamanho da tela. O que você digita nas ferramentas e na busca não entra na conta, e o Do Not Track é respeitado.

## Stack

| Parte | Tecnologia |
|-|-|
| App | React 19, TypeScript, Vite, Tailwind v4 |
| Ferramentas | bun, Biome, Vitest |
| Fontes | Montserrat (títulos) e Roboto (texto), via Fontsource |
| Hospedagem | S3 + CloudFront (OAC, HTTP/3), DNS no Route53, certificado ACM |
| CI/CD | GitHub Actions |

## Arquitetura

### Visão geral

O site é uma SPA estática. A casca (navbar, home, rodapé, página da ferramenta) é pequena e carrega na hora; cada ferramenta é um chunk separado, baixado só quando alguém abre a rota dela.

```mermaid
flowchart LR
    user(["Navegador"])

    subgraph edge["Borda"]
        cf["CloudFront<br/>+ SPA rewrite"]
    end

    subgraph static["Site estático"]
        s3[("S3")]
        shell["index.js<br/>casca + catálogo"]
        chunks["101 chunks<br/>um por ferramenta"]
        libs["chunks de bibliotecas<br/>pdf-lib, pdfjs, prettier..."]
    end

    subgraph browser["No navegador"]
        app["React"]
        workers["Web Workers<br/>PDF, PSD, STL, MP3, CSV"]
        apis["APIs do navegador<br/>Canvas, Web Audio,<br/>Web Crypto, File"]
    end

    rdap[("RDAP público")]
    site[("Site informado")]

    user --> cf --> s3
    s3 --> shell --> app
    app -- "import() ao abrir /slug" --> chunks
    chunks -. "import() sob demanda" .-> libs
    app --> workers
    app --> apis
    app -. "só Idade do domínio" .-> rdap
    app -. "só Verificador de SEO, modo URL" .-> site

    classDef aws fill:#232f3e,stroke:#ff9900,color:#fff
    classDef db fill:#3b48cc,stroke:#1f2a8a,color:#fff
    classDef code fill:#1a1a2e,stroke:#a955ff,color:#e7ecf2
    classDef actor fill:#f4f4f5,stroke:#71717a,color:#111
    class cf aws
    class s3,rdap,site db
    class shell,chunks,libs,app,workers,apis code
    class user actor
```

### Por que sem backend

Quase toda ferramenta desse tipo é uma conta, uma conversão de formato ou uma transformação de arquivo, e o navegador faz tudo isso bem: Canvas para imagens, Web Audio para som, Web Crypto para hash, Workers para o que é pesado. Sem backend:

- **Privacidade de verdade.** Não dá para vazar o que nunca saiu do computador.
- **Custo perto de zero.** Só arquivos estáticos atrás de uma CDN.
- **Nada para manter de pé.** Sem servidor, banco ou fila de processamento de arquivos.
- **Rápido.** A resposta aparece enquanto você digita, sem ida e volta pela rede.

### Catálogo e rotas

Tudo parte de `src/tools/catalog.ts`: a lista das 6 categorias e das 101 ferramentas, cada uma com `slug`, nome, descrição, categoria, glifo do card e palavras-chave para a busca.

- A home lê o catálogo para montar as seções, a contagem, a busca e os chips de categoria (**Todas** + as 6 categorias, com a contagem da busca atual). Busca e categoria se combinam e ficam na URL (`/?q=pdf&categoria=arquivos`), atualizada com `replaceState` enquanto se digita, então o link pode ser compartilhado e voltar/avançar funciona. Links antigos `/#<categoria>` viram o mesmo filtro. O atalho `/` foca a busca da home.
- A busca ignora acentos e maiúsculas, exige todas as palavras e ordena por pontuação (`src/components/Home/search.ts`): nome que começa com o termo, palavra do nome que começa com o termo, termo no nome, nas palavras-chave e, por último, na descrição ou no slug.
- A navbar (e o menu mobile) tem uma busca global em todas as páginas, no padrão ARIA combobox: até 8 sugestões ordenadas pela mesma pontuação, setas para escolher, `Enter` abre, `Esc` fecha e a última opção leva para `/?q=…` na home. `/` (fora da home) e `Ctrl+K` / `Cmd+K` focam o campo. Tudo local, a partir do catálogo.
- O roteador é mínimo, sobre a History API (`src/lib/router.ts`): `/` é a home e `/<slug>` é a ferramenta. Slug fora do catálogo cai no 404. Ele também expõe `location.search` (`useSearch`, `replaceSearch`) para a busca da home.
- `usePageMeta` troca título, descrição, Open Graph e `canonical` a cada rota.
- A página da ferramenta desenha trilha, título, descrição, nota de privacidade e ferramentas relacionadas da mesma categoria. O componente da ferramenta só desenha o corpo.

```mermaid
flowchart TD
    url(["/formatador-de-json"]) --> router["usePath()"]
    router --> find{"findTool(slug)"}
    find -- "não achou" --> nf["NotFound"]
    find -- "achou" --> page["ToolPage<br/>título, descrição, relacionados"]
    page --> glob["import.meta.glob<br/>tools/*/slug/index.tsx"]
    glob --> lazy["React.lazy + Suspense"]
    lazy --> tool["componente da ferramenta"]
```

### Uma ferramenta por chunk

`ToolPage` usa `import.meta.glob('../../tools/*/*/index.tsx')` sem `eager`, então o Vite gera um chunk por ferramenta e só o mapa de loaders vai na casca. Cada loader vira um `React.lazy` guardado em cache, para não recriar o componente a cada render.

Ferramenta nova sem `index.tsx` ainda mostra a tela de "Em construção" (`make stubs` cria os placeholders a partir do catálogo).

### Bibliotecas por ferramenta

Quando o navegador não resolve sozinho, a ferramenta usa uma biblioteca, sempre importada de dentro da pasta dela. Assim a biblioteca cai no chunk daquela ferramenta e quem só quer contar palavras não baixa o Prettier.

| Biblioteca | Usada em |
|-|-|
| `pdf-lib` | Juntar PDF, Dividir PDF, DXF para PDF |
| `pdfjs-dist` | Extrato PDF para CSV e prévias das páginas em Juntar e Dividir PDF |
| `fflate` | ZIPs de saída (Dividir PDF, Gerador de favicon, PSD para PNG, conversões de imagem em lote) |
| `ag-psd` | PSD para PNG |
| `prettier` + `sql-formatter` | Embelezador de código, Formatador de SQL |
| `terser` | Minificador de JavaScript |
| `csso` | Minificador de CSS |
| `yaml` | Validador de YAML, YAML para JSON |
| `jsonpath-plus` | Testador de JSONPath |
| `cronstrue` | Gerador de cron |
| `marked` + `dompurify` | Visualizador de Markdown |
| `qrcode` | Gerador de QR Code |

Os plugins do Prettier, o `terser` e o `pdfjs-dist` são carregados com `import()` só quando a pessoa usa a função, não ao abrir a página.

### Trabalho pesado fora da tela

Arquivos grandes são processados em Web Workers, para a página não travar:

| Ferramenta | Worker faz |
|-|-|
| Juntar PDF, Dividir PDF | Montar o PDF de saída com `pdf-lib` |
| PSD para PNG | Ler o PSD e achatar as camadas |
| STL para G-code | Fatiar a malha em camadas e gerar o caminho |
| MP3 para MIDI | Detectar a altura das notas no áudio decodificado |
| Visualizador de CSV | Ler arquivos grandes sem bloquear a tabela |

O resto usa APIs nativas: Canvas e `createImageBitmap` nas imagens, Web Audio no MP3 para MIDI e no alarme do Timer, Web Crypto no Gerador de hash e Notifications no Timer.

### Kit compartilhado

Para as 101 ferramentas terem a mesma cara, todas usam o mesmo kit:

- `src/components/ui`: `Field`, `Panel`, `Stat`, `StatGrid`, `CopyButton`, `Segmented`, `FileDrop`.
- Classes em `src/index.css`: `input`, `btn btn-primary`, `btn btn-ghost`, `gradient-text`, `gradient-border`, `link`.
- `src/lib/format.ts`: números e reais em pt-BR (`formatNumber`, `formatCurrency`, `formatBytes`) e leitura de número com vírgula decimal (`parseNumber`).
- `src/lib/download.ts`: `downloadBlob` e `downloadText`.

Cada ferramenta separa a lógica da tela: regras puras em `lib.ts`, testadas no Vitest, e o `index.tsx` só cuida de estado e layout. Helpers usados por várias ferramentas da mesma categoria ficam em `src/tools/<categoria>/_shared/`.

## Estrutura

```
src/
  App.tsx           casca: navbar, rota atual, rodapé
  strings.ts        textos da interface (pt-BR)
  config.ts         URLs do site, da Laura e do repositório
  components/
    Home/           hero, busca, chips de categoria e seções por categoria
    ToolPage/       página de ferramenta e carregamento sob demanda
    Navbar/         menu, menu mobile, busca global e redes sociais
    Footer/         rodapé fixo da família
    ui/             kit de componentes das ferramentas
  hooks/            usePageMeta, useSearchShortcuts
  lib/              router, format, download
  tools/
    catalog.ts      categorias e ferramentas
    <categoria>/
      _shared/      helpers da categoria
      <slug>/       index.tsx, lib.ts, lib.test.ts
docs/               guia para criar uma ferramenta
infra/              CloudFormation (bucket, CloudFront, headers, DNS)
.github/workflows/  build nos PRs, deploy na main
scripts/            pre-push e gerador de placeholders
public/             favicon, manifest, robots.txt
```

## Desenvolvimento

Precisa de [bun](https://bun.sh).

```bash
make init     # instala dependências e o pre-push hook
make dev      # Vite em http://localhost:5009
make test     # Vitest
make check    # Biome (lint + formato)
make build    # tsc + build de produção em dist/
```

O pre-push hook roda lint, build e testes antes de cada push.

## Como contribuir

Ideias de ferramentas e correções são bem-vindas, por issue ou PR. O passo a passo para criar uma ferramenta, com as regras (tudo no navegador, pt-BR, sistema métrico, resultado ao vivo, acessível) e um esqueleto pronto, está em [docs/como-fazer-uma-ferramenta.md](docs/como-fazer-uma-ferramenta.md).

## Deploy

Site estático em `us-east-1`: bucket S3 privado, lido pelo CloudFront via OAC. Uma CloudFront Function manda toda URL sem extensão (`/`, `/formatador-de-json`) para o `index.html`, e a SPA resolve a rota.

O CloudFront também envia os headers de segurança: HSTS, `X-Frame-Options`, `Permissions-Policy` e uma CSP que só libera o próprio site, com três folgas:

- `connect-src https:`, porque a Idade do domínio consulta o RDAP e o `rdap.org` redireciona para o servidor de cada registro, e o modo URL do Verificador de SEO lê a página informada (só `https`).
- `data:` e `blob:`, para prévias, arquivos gerados e workers.
- `script-src https://a.lauraesteves.com`, para o script do Umami.

Assets com hash vão com cache de um ano (`immutable`); HTML, manifest, favicon e imagem Open Graph, com uma hora.

**Primeira vez**

1. `cp infra/.env.example infra/.env.prod` e preencha `CERTIFICATE_ARN` (o certificado de `*.lauraesteves.com` em us-east-1) e `HOSTED_ZONE_ID`.
2. `make infra`: cria bucket, CloudFront, Function, headers e os registros A/AAAA. Mostra o `DistributionId` no fim.
3. `make deploy`: build, `s3 sync` e invalidação do CloudFront.

**Depois**

Todo push na `main` roda o workflow `Build & Deploy`, que faz lint, testes, build e o mesmo deploy do `make deploy`. Mudanças só em Markdown, `docs/` ou `infra/` não disparam deploy. PRs rodam o workflow `Build`.

Secrets do repositório:

| Secret | Para quê |
|-|-|
| `AWS_ACCESS_KEY_ID` | Credencial com acesso ao bucket e à invalidação |
| `AWS_SECRET_ACCESS_KEY` | Idem |
| `CLOUDFRONT_DISTRIBUTION_ID` | Distribuição a invalidar (output `DistributionId` do `make infra`) |
