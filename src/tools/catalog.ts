/**
 * Catálogo de todas as ferramentas. Cada entrada vira a rota `/<slug>` e o
 * componente sai de `src/tools/<categoria>/<slug>/index.tsx` (carregado sob
 * demanda). A ordem aqui é a ordem da home.
 */

export type CategoryId =
  | 'texto'
  | 'desenvolvimento'
  | 'design'
  | 'arquivos'
  | 'dia-a-dia'
  | 'nomes';

export interface Category {
  id: CategoryId;
  name: string;
  description: string;
}

export interface ToolMeta {
  slug: string;
  name: string;
  description: string;
  /** Sigla curta (até 4 caracteres) mostrada no card da home. */
  glyph: string;
  category: CategoryId;
  /** Termos extras para a busca da home. */
  keywords?: string[];
}

export const categories: Category[] = [
  {
    id: 'texto',
    name: 'Texto',
    description: 'Contar, converter, comparar e limpar textos.',
  },
  {
    id: 'desenvolvimento',
    name: 'Desenvolvimento',
    description:
      'Formatadores, codificadores, geradores e calculadoras de rede.',
  },
  {
    id: 'design',
    name: 'Design',
    description: 'Cores, gradientes, QR codes, favicons e proporções.',
  },
  {
    id: 'arquivos',
    name: 'Arquivos',
    description: 'Imagens, PDFs e planilhas convertidos no próprio navegador.',
  },
  {
    id: 'dia-a-dia',
    name: 'Dia a dia',
    description: 'Cronômetro, cozinha, estudos, sorteios e contas da casa.',
  },
  {
    id: 'nomes',
    name: 'Nomes',
    description: 'Ideias de nomes para podcasts, bandas, clãs e personagens.',
  },
];

type Entry = Omit<ToolMeta, 'category'>;

const group = (category: CategoryId, entries: Entry[]): ToolMeta[] =>
  entries.map((entry) => ({ ...entry, category }));

export const tools: ToolMeta[] = [
  ...group('texto', [
    {
      slug: 'contador-de-palavras',
      name: 'Contador de palavras',
      description:
        'Conte palavras, caracteres, frases, parágrafos e tempo de leitura.',
      glyph: 'W#',
      keywords: ['tempo de leitura', 'frases', 'parágrafos'],
    },
    {
      slug: 'numero-por-extenso',
      name: 'Número por extenso',
      description: 'Escreva números, decimais e valores em reais por extenso.',
      glyph: '123',
      keywords: ['cheque', 'valor por extenso', 'reais', 'ordinal'],
    },
    {
      slug: 'contador-de-caracteres',
      name: 'Contador de caracteres',
      description:
        'Conte caracteres com e sem espaços e confira limites de redes sociais.',
      glyph: '#C',
      keywords: ['twitter', 'x', 'sms', 'instagram', 'seo', 'limite'],
    },
    {
      slug: 'algarismos-romanos',
      name: 'Algarismos romanos',
      description: 'Converta números arábicos em romanos e vice-versa.',
      glyph: 'XIV',
    },
    {
      slug: 'visualizador-de-markdown',
      name: 'Visualizador de Markdown',
      description:
        'Escreva Markdown e veja a prévia ao vivo, com HTML pra baixar.',
      glyph: 'MD',
    },
    {
      slug: 'maiusculas-e-minusculas',
      name: 'Maiúsculas e minúsculas',
      description:
        'Converta texto para MAIÚSCULAS, minúsculas, Título, camelCase e mais.',
      glyph: 'Aa',
      keywords: ['caixa alta', 'camelcase', 'snake_case'],
    },
    {
      slug: 'legibilidade-do-texto',
      name: 'Legibilidade do texto',
      description:
        'Meça a facilidade de leitura com o índice Flesch adaptado ao português.',
      glyph: 'FL',
      keywords: ['flesch', 'leitura', 'clareza'],
    },
    {
      slug: 'comparador-de-textos',
      name: 'Comparador de textos',
      description:
        'Compare dois textos linha a linha e destaque o que entrou, saiu ou mudou.',
      glyph: '±',
      keywords: ['diff', 'diferença', 'comparar'],
    },
    {
      slug: 'gerador-de-lorem-ipsum',
      name: 'Gerador de Lorem Ipsum',
      description:
        'Gere parágrafos, frases ou palavras de texto de preenchimento.',
      glyph: 'Li',
    },
    {
      slug: 'remover-linhas-duplicadas',
      name: 'Remover linhas duplicadas',
      description:
        'Tire linhas repetidas de uma lista, com opção de ordenar e ignorar caixa.',
      glyph: '≡',
    },
    {
      slug: 'gerador-de-slug',
      name: 'Gerador de slug',
      description:
        'Transforme títulos ou listas inteiras em slugs limpos para URL.',
      glyph: '/s',
      keywords: ['url', 'permalink', 'seo'],
    },
    {
      slug: 'gerador-de-tabela-markdown',
      name: 'Gerador de tabela Markdown',
      description: 'Monte uma tabela ou cole CSV e copie a tabela em Markdown.',
      glyph: '|T|',
    },
    {
      slug: 'meta-descricoes-em-lote',
      name: 'Meta descrições em lote',
      description:
        'Gere e confira meta descrições para várias páginas de uma vez.',
      glyph: 'META',
      keywords: ['seo', 'meta description', 'csv'],
    },
  ]),

  ...group('desenvolvimento', [
    {
      slug: 'formatador-de-json',
      name: 'Formatador de JSON',
      description:
        'Formate, indente ou minifique JSON e veja erros de sintaxe.',
      glyph: '{}',
    },
    {
      slug: 'gerador-de-senhas',
      name: 'Gerador de senhas',
      description:
        'Gere senhas seguras com tamanho, caracteres e regras ajustáveis.',
      glyph: '***',
    },
    {
      slug: 'gerador-de-uuid',
      name: 'Gerador de UUID',
      description: 'Gere UUIDs v4 e v7 em lote, com ou sem hífens.',
      glyph: 'ID',
    },
    {
      slug: 'base64',
      name: 'Base64',
      description:
        'Codifique e decodifique texto e arquivos em Base64, inclusive URL-safe.',
      glyph: '64',
    },
    {
      slug: 'testador-de-regex',
      name: 'Testador de regex',
      description:
        'Teste expressões regulares JavaScript com flags, grupos e substituição.',
      glyph: '.*',
    },
    {
      slug: 'conversor-binario',
      name: 'Conversor binário',
      description:
        'Converta entre texto, binário, decimal, hexadecimal e octal.',
      glyph: '01',
    },
    {
      slug: 'codificador-de-url',
      name: 'Codificador de URL',
      description: 'Codifique e decodifique URLs e parâmetros de query string.',
      glyph: '%20',
    },
    {
      slug: 'formatador-de-sql',
      name: 'Formatador de SQL',
      description: 'Deixe SQL denso legível, com quebras e indentação.',
      glyph: 'SQL',
    },
    {
      slug: 'conversor-de-timestamp',
      name: 'Conversor de timestamp',
      description:
        'Converta timestamps Unix em datas e datas em timestamps, com fuso.',
      glyph: 'TS',
    },
    {
      slug: 'gerador-de-hash',
      name: 'Gerador de hash',
      description:
        'Calcule MD5, SHA-1, SHA-256, SHA-384, SHA-512 e HMAC de textos e arquivos.',
      glyph: '#',
    },
    {
      slug: 'decodificador-de-jwt',
      name: 'Decodificador de JWT',
      description:
        'Leia cabeçalho, payload e expiração de um JWT sem enviá-lo a ninguém.',
      glyph: 'JWT',
    },
    {
      slug: 'idade-do-dominio',
      name: 'Idade do domínio',
      description:
        'Descubra quando um domínio foi registrado e quando expira, via RDAP.',
      glyph: 'AGE',
    },
    {
      slug: 'validador-de-json',
      name: 'Validador de JSON',
      description: 'Valide JSON e veja a linha e a coluna exatas de cada erro.',
      glyph: '✓{}',
    },
    {
      slug: 'formatador-de-xml',
      name: 'Formatador de XML',
      description: 'Valide e indente XML preservando ordem e atributos.',
      glyph: '</>',
    },
    {
      slug: 'gerador-de-cron',
      name: 'Gerador de expressão cron',
      description:
        'Monte uma expressão cron, leia em português e veja as próximas execuções.',
      glyph: 'CR',
    },
    {
      slug: 'codificador-de-html',
      name: 'Codificador de HTML',
      description:
        'Escape e desescape entidades HTML ou extraia só o texto de um HTML.',
      glyph: '&;',
    },
    {
      slug: 'embelezador-de-codigo',
      name: 'Embelezador de código',
      description: 'Reindente JSON, JavaScript, CSS, HTML, XML e SQL.',
      glyph: '{ }',
    },
    {
      slug: 'json-para-csv',
      name: 'JSON para CSV',
      description: 'Converta uma lista JSON em CSV pronto para planilha.',
      glyph: 'JC',
      keywords: ['excel', 'planilha', 'exportar'],
    },
    {
      slug: 'csv-para-json',
      name: 'CSV para JSON',
      description: 'Converta CSV em JSON, com cabeçalho e tipos detectados.',
      glyph: 'CJ',
      keywords: ['planilha', 'excel', 'importar'],
    },
    {
      slug: 'minificador-de-html',
      name: 'Minificador de HTML',
      description: 'Remova espaços e comentários do HTML e veja a economia.',
      glyph: 'H−',
      keywords: ['comprimir', 'otimizar'],
    },
    {
      slug: 'minificador-de-css',
      name: 'Minificador de CSS',
      description: 'Minifique CSS e compare o tamanho antes e depois.',
      glyph: 'C−',
      keywords: ['comprimir', 'otimizar'],
    },
    {
      slug: 'minificador-de-javascript',
      name: 'Minificador de JavaScript',
      description: 'Minifique JavaScript no navegador e compare o tamanho.',
      glyph: 'J−',
      keywords: ['js', 'terser', 'uglify', 'comprimir'],
    },
    {
      slug: 'validador-de-yaml',
      name: 'Validador de YAML',
      description:
        'Confira a sintaxe YAML e veja a linha exata de cada erro de indentação.',
      glyph: 'YML',
      keywords: ['yml', 'docker compose', 'kubernetes'],
    },
    {
      slug: 'yaml-para-json',
      name: 'YAML para JSON',
      description: 'Converta YAML em JSON e JSON em YAML.',
      glyph: 'YJ',
      keywords: ['yml', 'converter'],
    },
    {
      slug: 'gerador-de-robots-txt',
      name: 'Gerador de robots.txt',
      description: 'Monte um robots.txt com regras por robô e sitemap.',
      glyph: 'BOT',
      keywords: ['seo', 'crawler', 'sitemap'],
    },
    {
      slug: 'calculadora-de-chmod',
      name: 'Calculadora de chmod',
      description:
        'Monte permissões Unix e copie em octal, simbólico e comando.',
      glyph: '755',
      keywords: ['permissões', 'linux', 'unix'],
    },
    {
      slug: 'calculadora-de-sub-rede',
      name: 'Calculadora de sub-rede',
      description:
        'Calcule rede, broadcast, máscara e faixa de hosts de um IPv4.',
      glyph: 'NET',
      keywords: ['ip', 'máscara', 'rede', 'subnet'],
    },
    {
      slug: 'calculadora-de-cidr',
      name: 'Calculadora de CIDR',
      description:
        'Converta CIDR em faixa de IPs e faixa de IPs em blocos CIDR.',
      glyph: '/24',
      keywords: ['ip', 'ipv6', 'faixa', 'subnet'],
    },
    {
      slug: 'gerador-de-utm',
      name: 'Gerador de links UTM',
      description:
        'Monte uma URL de campanha com source, medium, campaign e content.',
      glyph: 'UTM',
      keywords: ['google analytics', 'campanha', 'marketing'],
    },
    {
      slug: 'gerador-de-csp',
      name: 'Gerador de cabeçalho CSP',
      description: 'Monte um Content-Security-Policy diretiva por diretiva.',
      glyph: 'CSP',
      keywords: ['segurança', 'content security policy', 'xss'],
    },
    {
      slug: 'testador-de-jsonpath',
      name: 'Testador de JSONPath',
      description: 'Teste expressões JSONPath em um JSON e veja os resultados.',
      glyph: '$.',
      keywords: ['json', 'consulta', 'query'],
    },
    {
      slug: 'conversor-de-delimitador-csv',
      name: 'Conversor de delimitador CSV',
      description:
        'Troque vírgula, ponto e vírgula, tab ou barra vertical sem quebrar aspas.',
      glyph: ';,',
      keywords: ['ponto e vírgula', 'excel', 'tsv'],
    },
    {
      slug: 'gerador-de-hreflang',
      name: 'Gerador de tags hreflang',
      description: 'Gere tags hreflang para páginas em vários idiomas.',
      glyph: 'LANG',
      keywords: ['seo', 'idiomas', 'internacional'],
    },
    {
      slug: 'gerador-de-redirect-nginx',
      name: 'Gerador de redirect do Nginx',
      description:
        'Transforme uma lista de URLs em regras de redirect do Nginx.',
      glyph: '301',
      keywords: ['301', 'redirecionamento', 'servidor'],
    },
    {
      slug: 'verificador-de-seo',
      name: 'Verificador de SEO on-page',
      description:
        'Analise o HTML de uma página e veja nota, problemas e como corrigir cada um.',
      glyph: 'SEO',
      keywords: [
        'seo',
        'on-page',
        'auditoria',
        'meta',
        'title',
        'h1',
        'canonical',
        'open graph',
        'json-ld',
      ],
    },
  ]),

  ...group('design', [
    {
      slug: 'gerador-de-qr-code',
      name: 'Gerador de QR Code',
      description:
        'Gere QR codes de links, textos, Wi-Fi, e-mail, telefone e Pix e baixe em PNG ou SVG.',
      glyph: 'QR',
      keywords: ['pix', 'br code', 'wifi', 'qrcode', 'copia e cola'],
    },
    {
      slug: 'seletor-de-cores',
      name: 'Seletor de cores',
      description:
        'Escolha uma cor, copie em HEX, RGB, HSL ou OKLCH e veja o contraste.',
      glyph: '◉',
      keywords: ['color picker', 'conta-gotas', 'wcag', 'oklch'],
    },
    {
      slug: 'gerador-de-favicon',
      name: 'Gerador de favicon',
      description:
        'Crie favicon.ico, PNGs e manifest a partir de uma imagem, letra ou emoji.',
      glyph: 'ICO',
      keywords: ['ico', 'apple-touch-icon', 'webmanifest', 'pwa'],
    },
    {
      slug: 'hex-para-rgb',
      name: 'HEX para RGB',
      description: 'Converta cores entre HEX, RGB, HSL e OKLCH.',
      glyph: 'RGB',
      keywords: ['hex', 'rgb', 'hsl', 'oklch', 'contraste'],
    },
    {
      slug: 'gerador-de-gradiente-css',
      name: 'Gerador de gradiente CSS',
      description: 'Monte um gradiente linear, radial ou cônico e copie o CSS.',
      glyph: 'GR',
      keywords: ['linear-gradient', 'degradê'],
    },
    {
      slug: 'calculadora-de-proporcao',
      name: 'Calculadora de proporção',
      description:
        'Calcule largura ou altura mantendo a proporção, como 16:9 ou 4:3.',
      glyph: '16:9',
    },
    {
      slug: 'gerador-de-paleta-de-cores',
      name: 'Gerador de paleta de cores',
      description:
        'Gere paletas harmônicas a partir de uma cor base e copie como CSS.',
      glyph: 'PAL',
      keywords: ['complementar', 'análoga', 'tríade', 'monocromática'],
    },
    {
      slug: 'px-para-rem',
      name: 'PX para REM',
      description:
        'Converta pixels em rem e rem em pixels, até um trecho de CSS inteiro.',
      glyph: 'REM',
      keywords: ['px', 'rem', 'em', 'css'],
    },
  ]),

  ...group('arquivos', [
    {
      slug: 'redimensionar-imagem',
      name: 'Redimensionar imagem',
      description:
        'Mude o tamanho de imagens em pixels ou porcentagem, em lote, mantendo a proporção.',
      glyph: '↔',
      keywords: [
        'resize',
        'redimensionar',
        'tamanho',
        'pixels',
        'diminuir foto',
        'aumentar imagem',
        'lote',
      ],
    },
    {
      slug: 'comprimir-imagem',
      name: 'Comprimir imagem',
      description:
        'Comprima JPEG ou WebP com controle de qualidade e comparação de tamanho.',
      glyph: 'KB',
      keywords: [
        'compress',
        'comprimir',
        'reduzir tamanho',
        'otimizar',
        'kb',
        'jpeg',
        'webp',
        'lote',
      ],
    },
    {
      slug: 'jpg-para-png',
      name: 'JPG para PNG',
      description:
        'Converta imagens JPG em PNG sem perdas, uma ou várias de uma vez.',
      glyph: 'PNG',
      keywords: ['jpeg', 'png', 'converter', 'conversor', 'lote'],
    },
    {
      slug: 'png-para-jpg',
      name: 'PNG para JPG',
      description: 'Converta PNG em JPG com qualidade e cor de fundo.',
      glyph: 'JPG',
      keywords: [
        'png',
        'jpeg',
        'jpg',
        'converter',
        'transparência',
        'fundo',
        'lote',
      ],
    },
    {
      slug: 'webp-para-jpg',
      name: 'WebP para JPG',
      description: 'Converta imagens WebP em JPG compatível com tudo.',
      glyph: 'WBP',
      keywords: ['webp', 'jpeg', 'jpg', 'converter', 'conversor', 'lote'],
    },
    {
      slug: 'juntar-pdf',
      name: 'Juntar PDFs',
      description: 'Junte vários PDFs em um só, na ordem que você escolher.',
      glyph: 'PDF+',
    },
    {
      slug: 'dividir-pdf',
      name: 'Dividir PDF',
      description: 'Separe páginas ou intervalos de um PDF em arquivos novos.',
      glyph: 'PDF÷',
    },
    {
      slug: 'recortar-imagem',
      name: 'Recortar imagem',
      description:
        'Recorte uma imagem arrastando a seleção, em coordenadas exatas ou proporções comuns.',
      glyph: '⌗',
      keywords: [
        'crop',
        'cortar',
        'recortar',
        'proporção',
        '1:1',
        '16:9',
        'instagram',
      ],
    },
    {
      slug: 'svg-para-png',
      name: 'SVG para PNG',
      description:
        'Converta SVG (arquivo ou código colado) em PNG em qualquer tamanho.',
      glyph: 'SVG',
      keywords: [
        'svg',
        'png',
        'vetor',
        'rasterizar',
        'ícone',
        'converter',
        'escala',
      ],
    },
    {
      slug: 'imagem-para-base64',
      name: 'Imagem para Base64',
      description:
        'Transforme uma imagem em data URI Base64 pronta para CSS ou HTML.',
      glyph: 'B64',
      keywords: [
        'base64',
        'data uri',
        'dataurl',
        'css',
        'html',
        'embutir',
        'svg',
      ],
    },
    {
      slug: 'visualizador-de-csv',
      name: 'Visualizador de CSV',
      description: 'Abra um CSV em uma tabela com busca e ordenação.',
      glyph: 'CSV',
    },
    {
      slug: 'psd-para-png',
      name: 'PSD para PNG',
      description:
        'Extraia a imagem composta e as camadas de um arquivo do Photoshop.',
      glyph: 'PSD',
    },
    {
      slug: 'mp3-para-midi',
      name: 'MP3 para MIDI',
      description: 'Detecte as notas de uma melodia em áudio e baixe em MIDI.',
      glyph: 'MID',
    },
    {
      slug: 'dxf-para-pdf',
      name: 'DXF para PDF',
      description:
        'Abra um desenho CAD em DXF (exportado do DWG) e gere um PDF em escala.',
      glyph: 'DXF',
    },
    {
      slug: 'extrato-pdf-para-csv',
      name: 'Extrato em PDF para CSV',
      description:
        'Extraia as transações de um extrato bancário em PDF para CSV.',
      glyph: 'EXT',
    },
    {
      slug: 'stl-para-gcode',
      name: 'STL para G-code',
      description:
        'Fatie um modelo STL simples e gere G-code para impressão 3D.',
      glyph: 'STL',
    },
  ]),

  ...group('dia-a-dia', [
    {
      slug: 'cronometro',
      name: 'Cronômetro',
      description: 'Cronômetro preciso com pausa, zerar e voltas.',
      glyph: '00:00',
    },
    {
      slug: 'timer',
      name: 'Timer',
      description: 'Contagem regressiva com alarme sonoro e aviso na aba.',
      glyph: 'T−',
    },
    {
      slug: 'calculadora-de-calorias',
      name: 'Calculadora de calorias',
      description:
        'Estime o gasto calórico diário (TMB e GET) e metas por objetivo.',
      glyph: 'KCAL',
    },
    {
      slug: 'calculadora-de-cr',
      name: 'Calculadora de CR',
      description:
        'Calcule o coeficiente de rendimento ponderado pela carga horária.',
      glyph: 'CR',
    },
    {
      slug: 'calculadora-de-notas',
      name: 'Calculadora de notas',
      description:
        'Calcule a média ponderada e quanto falta na prova final para passar.',
      glyph: '10',
    },
    {
      slug: 'rolar-dados',
      name: 'Rolar dados',
      description: 'Role d4, d6, d8, d10, d12, d20 e d100, com modificadores.',
      glyph: 'D20',
    },
    {
      slug: 'cara-ou-coroa',
      name: 'Cara ou coroa',
      description:
        'Jogue uma ou várias moedas e acompanhe o placar e as sequências.',
      glyph: '¢',
    },
    {
      slug: 'volume-de-piscina',
      name: 'Volume de piscina',
      description:
        'Calcule litros e metros cúbicos de piscinas retangulares, redondas e ovais.',
      glyph: 'm³',
    },
    {
      slug: 'volume-de-aquario',
      name: 'Volume de aquário',
      description: 'Calcule litros do aquário e o peso aproximado com água.',
      glyph: 'L',
    },
    {
      slug: 'proporcao-de-cafe',
      name: 'Proporção de café',
      description: 'Calcule café e água para qualquer proporção e método.',
      glyph: '1:16',
    },
    {
      slug: 'proporcao-de-arroz-e-agua',
      name: 'Arroz e água',
      description:
        'Descubra quanta água usar para cada tipo e quantidade de arroz.',
      glyph: 'ARZ',
    },
    {
      slug: 'tempo-de-descongelamento',
      name: 'Tempo de descongelamento',
      description:
        'Estime quanto tempo um peru ou outra carne leva para descongelar.',
      glyph: '❄',
    },
    {
      slug: 'tempo-de-forno-de-carnes',
      name: 'Tempo de forno de carnes',
      description: 'Estime tempo de forno, ponto e descanso por carne e peso.',
      glyph: '°C',
    },
    {
      slug: 'massa-de-pizza',
      name: 'Massa de pizza',
      description:
        'Calcule farinha, água, sal e fermento para o número e tamanho de pizzas.',
      glyph: 'PZ',
      keywords: ['pizza', 'napolitana', 'fermento', 'hidratação', 'bolinha'],
    },
    {
      slug: 'fermentacao-natural',
      name: 'Fermentação natural',
      description: 'Monte a receita de pão de fermentação natural com levain.',
      glyph: 'LEV',
      keywords: ['levain', 'sourdough', 'pão', 'fermento natural'],
    },
    {
      slug: 'hidratacao-do-pao',
      name: 'Hidratação do pão',
      description:
        'Calcule porcentagens de padeiro, hidratação e peso total da massa.',
      glyph: 'H₂O',
      keywords: ['porcentagem de padeiro', 'pão', 'massa', 'farinha'],
    },
    {
      slug: 'conversor-de-formas',
      name: 'Conversor de formas',
      description: 'Adapte a receita quando a forma do bolo tem outro tamanho.',
      glyph: '⌀',
      keywords: ['bolo', 'forma', 'receita', 'assadeira'],
    },
    {
      slug: 'conversor-de-fermento',
      name: 'Conversor de fermento',
      description:
        'Converta entre fermento fresco, seco instantâneo e seco ativo.',
      glyph: 'FER',
      keywords: ['fermento biológico', 'fermento seco', 'levain'],
    },
    {
      slug: 'calculadora-de-tecido',
      name: 'Calculadora de tecido',
      description: 'Estime quantos metros de tecido comprar para as peças.',
      glyph: 'TEC',
      keywords: ['costura', 'metragem', 'tecido', 'corte'],
    },
    {
      slug: 'mapa-de-mesas',
      name: 'Mapa de mesas',
      description: 'Distribua os convidados de um evento pelas mesas.',
      glyph: 'MESA',
      keywords: ['casamento', 'convidados', 'festa', 'mesas'],
    },
    {
      slug: 'contrato-de-fotografia',
      name: 'Contrato de fotografia',
      description: 'Gere um modelo de contrato de serviço fotográfico.',
      glyph: 'DOC',
      keywords: ['fotógrafo', 'contrato', 'casamento', 'modelo'],
    },
    {
      slug: 'peso-cubado',
      name: 'Peso cubado',
      description: 'Compare peso real e peso cubado de uma encomenda.',
      glyph: 'CUB',
      keywords: ['frete', 'cubagem', 'correios', 'transportadora'],
    },
    {
      slug: 'carga-de-palete',
      name: 'Carga de palete',
      description: 'Calcule quantas caixas cabem em um palete e o peso total.',
      glyph: 'PLT',
      keywords: ['pallet', 'logística', 'caixas', 'PBR'],
    },
    {
      slug: 'consumo-de-gas',
      name: 'Consumo de gás',
      description: 'Estime quanto dura um botijão de GLP e o custo por mês.',
      glyph: 'GLP',
      keywords: ['botijão', 'GLP', 'P13', 'fogão'],
    },
    {
      slug: 'diluicao-de-drinks',
      name: 'Diluição de drinks',
      description:
        'Calcule diluição, volume final e teor alcoólico de um drink.',
      glyph: 'ML',
      keywords: ['coquetel', 'drink', 'teor alcoólico', 'gelo'],
    },
  ]),

  ...group('nomes', [
    {
      slug: 'nomes-de-podcast',
      name: 'Nomes de podcast',
      description: 'Gere nomes de podcast por tema e estilo.',
      glyph: 'POD',
    },
    {
      slug: 'nomes-de-banda',
      name: 'Nomes de banda',
      description: 'Gere nomes de banda por gênero, clima e estilo.',
      glyph: 'BND',
    },
    {
      slug: 'nomes-de-cla',
      name: 'Nomes de clã',
      description: 'Gere nomes e tags de clã para jogos online.',
      glyph: 'CLÃ',
    },
    {
      slug: 'nomes-de-rpg',
      name: 'Nomes de RPG',
      description:
        'Gere nomes de personagens de fantasia por raça, gênero e estilo.',
      glyph: 'RPG',
      keywords: ['elfo', 'anão', 'orc', 'personagem', 'fantasia'],
    },
  ]),
];

export const toolsByCategory = (id: CategoryId): ToolMeta[] =>
  tools.filter((tool) => tool.category === id);

export const findTool = (slug: string): ToolMeta | undefined =>
  tools.find((tool) => tool.slug === slug);
