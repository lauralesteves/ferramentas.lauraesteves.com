import { agree, article, noun, ofThe, stripAccents } from '../_shared/grammar';
import { pick, type Rng, titleCase, unique } from '../_shared/random';

export type ClanStyle =
  | 'epico'
  | 'sombrio'
  | 'militar'
  | 'natureza'
  | 'futurista'
  | 'engracado';

export type ClanLanguage = 'pt' | 'en';

export const CLAN_STYLES: { value: ClanStyle; label: string }[] = [
  { value: 'epico', label: 'Épico / medieval' },
  { value: 'sombrio', label: 'Sombrio' },
  { value: 'militar', label: 'Militar / tático' },
  { value: 'natureza', label: 'Feras e natureza' },
  { value: 'futurista', label: 'Futurista' },
  { value: 'engracado', label: 'Engraçado' },
];

export const CLAN_LANGUAGES: { value: ClanLanguage; label: string }[] = [
  { value: 'pt', label: 'Português' },
  { value: 'en', label: 'Inglês' },
];

interface PtLexicon {
  groups: string[];
  nouns: string[];
  adjectives: [string, string][];
}

const PT: Record<ClanStyle, PtLexicon> = {
  epico: {
    groups: [
      'ordem:f',
      'legião:f',
      'irmandade:f',
      'guarda:f',
      'aliança:f',
      'cavaleiros:mp',
      'dinastia:f',
      'conselho',
    ],
    nouns: [
      'dragão',
      'coroa:f',
      'espada:f',
      'leão',
      'fênix:f',
      'trono',
      'reino',
      'aurora:f',
      'grifo',
      'estrelas:fp',
      'titãs:mp',
      'escudo',
    ],
    adjectives: [
      ['real', 'real'],
      ['lendário', 'lendária'],
      ['dourado', 'dourada'],
      ['eterno', 'eterna'],
      ['sagrado', 'sagrada'],
      ['invicto', 'invicta'],
    ],
  },
  sombrio: {
    groups: [
      'culto',
      'círculo',
      'irmandade:f',
      'horda:f',
      'seita:f',
      'pacto',
      'conclave',
    ],
    nouns: [
      'sombras:fp',
      'abismo',
      'corvo',
      'eclipse',
      'trevas:fp',
      'caveira:f',
      'lua:f',
      'ossos:mp',
      'vazio',
      'noite:f',
      'cripta:f',
      'espectros:mp',
    ],
    adjectives: [
      ['sombrio', 'sombria'],
      ['maldito', 'maldita'],
      ['profano', 'profana'],
      ['silencioso', 'silenciosa'],
      ['sangrento', 'sangrenta'],
      ['oculto', 'oculta'],
    ],
  },
  militar: {
    groups: [
      'esquadrão',
      'pelotão',
      'batalhão',
      'brigada:f',
      'força:f',
      'unidade:f',
      'comando',
      'divisão:f',
    ],
    nouns: [
      'aço',
      'trovão',
      'falcões:mp',
      'fronteira:f',
      'tempestade:f',
      'alvo',
      'ferro',
      'vanguarda:f',
      'lobos:mp',
      'artilharia:f',
      'radar',
      'escudo',
    ],
    adjectives: [
      ['tático', 'tática'],
      ['blindado', 'blindada'],
      ['implacável', 'implacável'],
      ['letal', 'letal'],
      ['de elite', 'de elite'],
      ['invisível', 'invisível'],
    ],
  },
  natureza: {
    groups: [
      'matilha:f',
      'bando',
      'alcateia:f',
      'enxame',
      'tribo:f',
      'clã',
      'revoada:f',
    ],
    nouns: [
      'lobos:mp',
      'ursos:mp',
      'serpente:f',
      'águia:f',
      'tigre',
      'floresta:f',
      'raposa:f',
      'tubarões:mp',
      'corvos:mp',
      'montanha:f',
      'jaguar',
      'trovão',
    ],
    adjectives: [
      ['selvagem', 'selvagem'],
      ['feroz', 'feroz'],
      ['indomável', 'indomável'],
      ['noturno', 'noturna'],
      ['ártico', 'ártica'],
      ['veloz', 'veloz'],
    ],
  },
  futurista: {
    groups: [
      'protocolo',
      'núcleo',
      'rede:f',
      'frota:f',
      'sindicato',
      'divisão:f',
      'coletivo',
      'setor',
    ],
    nouns: [
      'neon',
      'plasma',
      'órbita:f',
      'quasar',
      'nebulosa:f',
      'código',
      'sinal',
      'androides:mp',
      'galáxia:f',
      'vácuo',
      'pulsar',
      'satélites:mp',
    ],
    adjectives: [
      ['cibernético', 'cibernética'],
      ['quântico', 'quântica'],
      ['orbital', 'orbital'],
      ['sintético', 'sintética'],
      ['estelar', 'estelar'],
      ['binário', 'binária'],
    ],
  },
  engracado: {
    groups: [
      'liga:f',
      'clube',
      'sindicato',
      'associação:f',
      'turma:f',
      'bonde',
      'galera:f',
      'confraria:f',
    ],
    nouns: [
      'pão de queijo',
      'coxinhas:fp',
      'sofá',
      'preguiça:f',
      'lag',
      'wi-fi',
      'miojo',
      'chinelo',
      'café',
      'soneca:f',
      'boletos:mp',
      'pastel',
    ],
    adjectives: [
      ['atrasado', 'atrasada'],
      ['sem ping', 'sem ping'],
      ['sonolento', 'sonolenta'],
      ['desastrado', 'desastrada'],
      ['faminto', 'faminta'],
      ['anônimo', 'anônima'],
    ],
  },
};

interface EnLexicon {
  groups: string[];
  nouns: string[];
  adjectives: string[];
}

const EN: Record<ClanStyle, EnLexicon> = {
  epico: {
    groups: ['Order', 'Legion', 'Brotherhood', 'Guard', 'Alliance', 'Knights'],
    nouns: ['Dragon', 'Crown', 'Phoenix', 'Lion', 'Throne', 'Dawn', 'Griffin'],
    adjectives: ['Royal', 'Golden', 'Eternal', 'Sacred', 'Iron', 'Valiant'],
  },
  sombrio: {
    groups: ['Cult', 'Circle', 'Covenant', 'Horde', 'Pact', 'Coven'],
    nouns: ['Shadow', 'Abyss', 'Raven', 'Eclipse', 'Skull', 'Void', 'Night'],
    adjectives: ['Dark', 'Cursed', 'Silent', 'Hollow', 'Bloody', 'Hidden'],
  },
  militar: {
    groups: ['Squad', 'Platoon', 'Battalion', 'Task Force', 'Unit', 'Command'],
    nouns: [
      'Steel',
      'Thunder',
      'Falcon',
      'Frontier',
      'Storm',
      'Vanguard',
      'Ghost',
    ],
    adjectives: ['Tactical', 'Armored', 'Lethal', 'Elite', 'Alpha', 'Stealth'],
  },
  natureza: {
    groups: ['Pack', 'Clan', 'Tribe', 'Swarm', 'Flock', 'Den'],
    nouns: ['Wolf', 'Bear', 'Serpent', 'Eagle', 'Tiger', 'Fox', 'Shark'],
    adjectives: ['Wild', 'Feral', 'Savage', 'Arctic', 'Swift', 'Night'],
  },
  futurista: {
    groups: ['Protocol', 'Core', 'Network', 'Fleet', 'Syndicate', 'Collective'],
    nouns: ['Neon', 'Plasma', 'Orbit', 'Quasar', 'Nebula', 'Signal', 'Pulse'],
    adjectives: [
      'Cyber',
      'Quantum',
      'Orbital',
      'Synthetic',
      'Stellar',
      'Binary',
    ],
  },
  engracado: {
    groups: ['League', 'Club', 'Union', 'Society', 'Crew', 'Gang'],
    nouns: ['Potato', 'Noodle', 'Couch', 'Nap', 'Lag', 'Taco', 'Pancake'],
    adjectives: ['Sleepy', 'Lazy', 'Laggy', 'Hungry', 'Clumsy', 'Confused'],
  },
};

function portuguese(style: ClanStyle, rng: Rng): string {
  const lex = PT[style];
  const group = noun(pick(lex.groups, rng));
  const thing = noun(pick(lex.nouns, rng));
  const adj = pick(lex.adjectives, rng);
  const roll = rng();
  if (roll < 0.35)
    return titleCase(`${group.word} ${ofThe(thing)} ${thing.word}`);
  if (roll < 0.55) return titleCase(`${group.word} ${agree(adj, group)}`);
  if (roll < 0.75) {
    return titleCase(
      `${group.word} ${ofThe(thing)} ${thing.word} ${agree(adj, thing)}`,
    );
  }
  if (roll < 0.9) {
    // "Os Lobos Ferozes": sempre no plural.
    const plurals = lex.nouns.map(noun).filter((n) => n.plural);
    const n = plurals.length ? pick(plurals, rng) : thing;
    const pl = { ...n, plural: true };
    return titleCase(`${article(pl)} ${n.word} ${agree(adj, pl)}`);
  }
  return titleCase(`${thing.word} ${agree(adj, thing)}`);
}

const EN_IRREGULAR: Record<string, string> = {
  Wolf: 'Wolves',
  Potato: 'Potatoes',
};

export function englishPlural(word: string): string {
  if (EN_IRREGULAR[word]) return EN_IRREGULAR[word];
  if (/[^aeiou]y$/i.test(word)) return `${word.slice(0, -1)}ies`;
  if (/(s|x|ch|sh)$/i.test(word)) return `${word}es`;
  return `${word}s`;
}

function english(style: ClanStyle, rng: Rng): string {
  const lex = EN[style];
  const group = pick(lex.groups, rng);
  const thing = pick(lex.nouns, rng);
  const adj = pick(lex.adjectives, rng);
  const roll = rng();
  if (roll < 0.3) return `${group} of the ${thing}`;
  if (roll < 0.55) return `${adj} ${group}`;
  if (roll < 0.8) return `${thing} ${group}`;
  return `The ${adj} ${englishPlural(thing)}`;
}

const SMALL = new Set([
  'de',
  'da',
  'do',
  'das',
  'dos',
  'o',
  'a',
  'os',
  'as',
  'of',
  'the',
  'e',
  'and',
]);

/**
 * Tag curta a partir do nome: iniciais das palavras importantes e, se faltar,
 * consoantes da última palavra. "Ordem do Dragão" → "ODR".
 */
export function makeTag(name: string, length: number): string {
  const words = stripAccents(name)
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !SMALL.has(w.toLowerCase()));
  if (words.length === 0) return '';
  let tag = words.map((w) => w[0]).join('');
  if (tag.length < length) {
    const extra = words
      .slice()
      .reverse()
      .flatMap((w) => w.slice(1).split(''))
      .filter((c) => !'AEIOU'.includes(c));
    const vowels = words
      .slice()
      .reverse()
      .flatMap((w) => w.slice(1).split(''))
      .filter((c) => 'AEIOU'.includes(c));
    for (const c of [...extra, ...vowels]) {
      if (tag.length >= length) break;
      tag += c;
    }
  }
  return tag.slice(0, length);
}

export interface ClanOptions {
  style: ClanStyle;
  language: ClanLanguage;
  tagLength: number;
  showTag: boolean;
}

export function clanName(options: ClanOptions, rng: Rng = Math.random): string {
  const name =
    options.language === 'en'
      ? english(options.style, rng)
      : portuguese(options.style, rng);
  if (!options.showTag) return name;
  return `[${makeTag(name, options.tagLength)}] ${name}`;
}

export function clanNames(
  options: ClanOptions,
  count: number,
  rng: Rng = Math.random,
): string[] {
  return unique(count, () => clanName(options, rng));
}
