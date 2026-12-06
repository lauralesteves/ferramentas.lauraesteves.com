import {
  capitalize,
  chance,
  pick,
  type Rng,
  titleCase,
  unique,
} from '../_shared/random';

export type Theme =
  | 'geral'
  | 'tecnologia'
  | 'negocios'
  | 'humor'
  | 'crime'
  | 'saude'
  | 'cultura-pop'
  | 'esportes'
  | 'ciencia'
  | 'educacao'
  | 'gastronomia'
  | 'games';

export type Style = 'misto' | 'direto' | 'criativo' | 'cast';

export const THEMES: { value: Theme; label: string }[] = [
  { value: 'geral', label: 'Conversa / geral' },
  { value: 'tecnologia', label: 'Tecnologia' },
  { value: 'negocios', label: 'Negócios e carreira' },
  { value: 'humor', label: 'Humor' },
  { value: 'crime', label: 'True crime e mistério' },
  { value: 'saude', label: 'Saúde e bem-estar' },
  { value: 'cultura-pop', label: 'Filmes, séries e cultura pop' },
  { value: 'esportes', label: 'Esportes' },
  { value: 'ciencia', label: 'Ciência' },
  { value: 'educacao', label: 'Educação e estudos' },
  { value: 'gastronomia', label: 'Gastronomia' },
  { value: 'games', label: 'Games' },
];

export const STYLES: { value: Style; label: string }[] = [
  { value: 'misto', label: 'Misto' },
  { value: 'direto', label: 'Direto' },
  { value: 'criativo', label: 'Criativo' },
  { value: 'cast', label: 'Com “Cast”' },
];

/** Palavras-chave de cada tema (substantivos curtos que funcionam soltos). */
const WORDS: Record<Theme, string[]> = {
  geral: [
    'papo',
    'conversa:f',
    'resenha:f',
    'prosa:f',
    'mesa:f',
    'roda:f',
    'sofá',
    'varanda:f',
    'cotidiano',
    'vida:f',
    'rotina:f',
    'opinião:f',
  ],
  tecnologia: [
    'código',
    'bit',
    'byte',
    'nuvem:f',
    'algoritmo',
    'pixel',
    'servidor',
    'deploy',
    'kernel',
    'chip',
    'rede:f',
    'futuro',
    'app',
    'internet:f',
  ],
  negocios: [
    'negócio',
    'carreira:f',
    'lucro',
    'startup:f',
    'mercado',
    'empreendedor',
    'pitch',
    'reunião:f',
    'planilha:f',
    'meta:f',
    'estratégia:f',
    'gestão:f',
  ],
  humor: [
    'piada:f',
    'resenha:f',
    'treta:f',
    'zoeira:f',
    'bagunça:f',
    'caos',
    'risada:f',
    'fofoca:f',
    'perrengue',
    'vergonha:f',
    'confusão:f',
    'besteira:f',
  ],
  crime: [
    'mistério',
    'crime',
    'caso',
    'pista:f',
    'arquivo',
    'suspeito',
    'segredo',
    'sombra:f',
    'evidência:f',
    'investigação:f',
    'dossiê',
    'enigma',
  ],
  saude: [
    'equilíbrio',
    'mente:f',
    'corpo',
    'respiro',
    'pausa:f',
    'calma:f',
    'energia:f',
    'hábito',
    'sono',
    'cuidado',
    'bem-estar',
    'fôlego',
  ],
  'cultura-pop': [
    'tela:f',
    'pipoca:f',
    'série:f',
    'episódio',
    'temporada:f',
    'spoiler',
    'roteiro',
    'cena:f',
    'claquete:f',
    'maratona:f',
    'crítica:f',
    'sessão:f',
  ],
  esportes: [
    'jogo',
    'gol',
    'placar',
    'arquibancada:f',
    'vestiário',
    'resenha:f',
    'campo',
    'quadra:f',
    'torcida:f',
    'apito',
    'tática:f',
    'escalação:f',
  ],
  ciencia: [
    'átomo',
    'universo',
    'hipótese:f',
    'laboratório',
    'cosmos',
    'experimento',
    'molécula:f',
    'teoria:f',
    'órbita:f',
    'neurônio',
    'fóssil',
    'evolução:f',
  ],
  educacao: [
    'aula:f',
    'lousa:f',
    'caderno',
    'estudo',
    'lição:f',
    'prova:f',
    'recreio',
    'matéria:f',
    'biblioteca:f',
    'saber',
    'giz',
    'redação:f',
  ],
  gastronomia: [
    'tempero',
    'panela:f',
    'receita:f',
    'forno',
    'sabor',
    'cozinha:f',
    'prato',
    'feira:f',
    'mesa:f',
    'fogão',
    'colher:f',
    'mordida:f',
  ],
  games: [
    'respawn',
    'controle',
    'fase:f',
    'chefão',
    'save',
    'combo',
    'pixel',
    'nível',
    'checkpoint',
    'loot',
    'partida:f',
    'player',
  ],
};

interface Word {
  w: string;
  /** Feminino? Decide "o/a", "do/da". */
  f: boolean;
}

const parseWord = (raw: string): Word => {
  const [w, g] = raw.split(':');
  return { w, f: g === 'f' };
};

const o = (x: Word) => (x.f ? 'a' : 'o');
const de = (x: Word) => (x.f ? 'da' : 'do');

/** Adjetivos em [masculino, feminino]. */
const ADJECTIVES: [string, string][] = [
  ['aberto', 'aberta'],
  ['sem filtro', 'sem filtro'],
  ['em dia', 'em dia'],
  ['ao vivo', 'ao vivo'],
  ['sem pressa', 'sem pressa'],
  ['de bolso', 'de bolso'],
  ['sincero', 'sincera'],
  ['curioso', 'curiosa'],
  ['ligado', 'ligada'],
  ['sem roteiro', 'sem roteiro'],
  ['na real', 'na real'],
  ['nosso de cada dia', 'nossa de cada dia'],
];

type Template = (w: Word, extra: { adj: string; other: Word }) => string;

const DIRECT: Template[] = [
  (w) => `Papo de ${w.w}`,
  (w) => `Falando de ${w.w}`,
  (w) => `${w.w} em pauta`,
  (w) => `${w.w} em foco`,
  (w) => `Tudo sobre ${w.w}`,
  (w) => `Diário de ${w.w}`,
  (w) => `${w.w} na real`,
  (w) => `O podcast ${de(w)} ${w.w}`,
  (w) => `Mundo ${w.w}`,
  (w) => `Conversas de ${w.w}`,
  (w) => `Pauta: ${w.w}`,
];

const CREATIVE: Template[] = [
  (w) => `Café com ${w.w}`,
  (w) => `Entre ${w.w} e café`,
  (w) => `Cadê ${o(w)} ${w.w}?`,
  (w) => `Modo ${w.w}`,
  (w) => `${w.w} & companhia`,
  (w) => `Rádio ${w.w}`,
  (w) => `Sinal de ${w.w}`,
  (w) => `A hora ${de(w)} ${w.w}`,
  (w) => `Clube ${de(w)} ${w.w}`,
  (w) => `Fala, ${w.w}!`,
  (w) => `${w.w} às 3 da manhã`,
  (w) => `Segunda de ${w.w}`,
  (w, { adj }) => `${w.w} ${adj}`,
  (w, { other }) => `${w.w} e ${other.w}`,
  (w, { other }) => `De ${w.w} em ${other.w}`,
];

const HOSTED: ((host: string, w: Word) => string)[] = [
  (h) => `${h} Responde`,
  (h) => `Conversa com ${h}`,
  (h, w) => `${h} e ${o(w)} ${w.w}`,
  (h) => `Na mesa com ${h}`,
  (h) => `Bom dia, ${h}`,
  (h, w) => `${capitalize(o(w))} ${w.w} de ${h}`,
];

const SUFFIXES = ['Cast', 'Pod', 'Talk', 'Cast BR', 'FM'];

/** Junta a palavra num "cast": "café" → "CaféCast". */
function castify(word: string, rng: Rng): string {
  const compact = word
    .split(/[\s-]+/)
    .map(capitalize)
    .join('');
  return `${compact}${pick(SUFFIXES, rng)}`;
}

export interface PodcastOptions {
  theme: Theme;
  style: Style;
  host?: string;
}

export function podcastName(options: PodcastOptions, rng: Rng = Math.random) {
  const words = WORDS[options.theme].map(parseWord);
  const word = pick(words, rng);
  const host = options.host?.trim();

  if (host && chance(0.3, rng)) {
    return titleCase(pick(HOSTED, rng)(host, word));
  }

  const style =
    options.style === 'misto'
      ? pick(['direto', 'criativo', 'criativo', 'cast'] as const, rng)
      : options.style;

  if (style === 'cast') return castify(word.w, rng);
  if (style === 'direto') {
    return titleCase(pick(DIRECT, rng)(word, { adj: '', other: word }));
  }
  const [m, f] = pick(ADJECTIVES, rng);
  const other = pick(
    words.filter((x) => x.w !== word.w),
    rng,
  );
  return titleCase(pick(CREATIVE, rng)(word, { adj: word.f ? f : m, other }));
}

export function podcastNames(
  options: PodcastOptions,
  count: number,
  rng: Rng = Math.random,
): string[] {
  return unique(count, () => podcastName(options, rng));
}
