import { pluralizeAdjective } from '../_shared/grammar';
import { chance, pick, type Rng, titleCase, unique } from '../_shared/random';

export { pluralizeAdjective };

export type Genre =
  | 'rock'
  | 'metal'
  | 'indie'
  | 'pop'
  | 'punk'
  | 'eletronica'
  | 'samba'
  | 'sertanejo'
  | 'mpb'
  | 'jazz';

export type Language = 'pt' | 'en' | 'misto';

export const GENRES: { value: Genre; label: string }[] = [
  { value: 'rock', label: 'Rock' },
  { value: 'metal', label: 'Metal' },
  { value: 'indie', label: 'Indie / alternativo' },
  { value: 'pop', label: 'Pop' },
  { value: 'punk', label: 'Punk / hardcore' },
  { value: 'eletronica', label: 'Eletrônica' },
  { value: 'samba', label: 'Samba / pagode' },
  { value: 'sertanejo', label: 'Sertanejo' },
  { value: 'mpb', label: 'MPB' },
  { value: 'jazz', label: 'Jazz / blues' },
];

export const LANGUAGES: { value: Language; label: string }[] = [
  { value: 'pt', label: 'Português' },
  { value: 'en', label: 'Inglês' },
  { value: 'misto', label: 'Misto' },
];

interface Lexicon {
  /** Substantivos no plural, masculinos ("Os ...") e femininos ("As ..."). */
  pluralM: string[];
  pluralF: string[];
  /** Substantivos no singular, com gênero ("lua:f"). */
  nouns: string[];
  /** Adjetivos em [masculino, feminino]. */
  adjectives: [string, string][];
}

interface EnLexicon {
  nouns: string[];
  adjectives: string[];
}

const PT: Record<Genre, Lexicon> = {
  rock: {
    pluralM: [
      'lobos',
      'trovões',
      'cometas',
      'faróis',
      'vândalos',
      'motores',
      'corvos',
      'relâmpagos',
    ],
    pluralF: [
      'estradas',
      'faíscas',
      'serpentes',
      'sirenes',
      'guitarras',
      'tempestades',
    ],
    nouns: [
      'asfalto',
      'trovão',
      'estrada:f',
      'fumaça:f',
      'motor',
      'cometa',
      'faísca:f',
      'ruído',
      'garagem:f',
      'amplificador',
    ],
    adjectives: [
      ['elétrico', 'elétrica'],
      ['selvagem', 'selvagem'],
      ['rasgado', 'rasgada'],
      ['veloz', 'veloz'],
      ['incendiário', 'incendiária'],
      ['distorcido', 'distorcida'],
    ],
  },
  metal: {
    pluralM: [
      'abismos',
      'corvos',
      'titãs',
      'espectros',
      'carrascos',
      'túmulos',
      'dragões',
    ],
    pluralF: [
      'cinzas',
      'catacumbas',
      'trevas',
      'lâminas',
      'correntes',
      'chamas',
    ],
    nouns: [
      'abismo',
      'ferro',
      'cinza:f',
      'catedral:f',
      'lâmina:f',
      'túmulo',
      'eclipse',
      'inferno',
      'ruína:f',
      'forja:f',
    ],
    adjectives: [
      ['profano', 'profana'],
      ['sombrio', 'sombria'],
      ['eterno', 'eterna'],
      ['maldito', 'maldita'],
      ['negro', 'negra'],
      ['sangrento', 'sangrenta'],
    ],
  },
  indie: {
    pluralM: [
      'girassóis',
      'astronautas',
      'domingos',
      'satélites',
      'vaga-lumes',
      'polaroides',
    ],
    pluralF: ['baleias', 'bicicletas', 'nuvens', 'plantas', 'cartas', 'luzes'],
    nouns: [
      'varanda:f',
      'domingo',
      'neblina:f',
      'satélite',
      'polaroide:f',
      'café',
      'jardim',
      'sótão',
      'maré:f',
      'mapa',
    ],
    adjectives: [
      ['tímido', 'tímida'],
      ['azul', 'azul'],
      ['distante', 'distante'],
      ['invisível', 'invisível'],
      ['lento', 'lenta'],
      ['à toa', 'à toa'],
    ],
  },
  pop: {
    pluralM: ['corações', 'neons', 'diamantes', 'balões', 'beijos', 'confetes'],
    pluralF: [
      'estrelas',
      'cerejas',
      'luzes',
      'purpurinas',
      'batidas',
      'vitrines',
    ],
    nouns: [
      'brilho',
      'neon',
      'glitter',
      'vitrine:f',
      'cereja:f',
      'cometa',
      'holofote',
      'pista:f',
      'verão',
      'sorriso',
    ],
    adjectives: [
      ['brilhante', 'brilhante'],
      ['doce', 'doce'],
      ['dourado', 'dourada'],
      ['infinito', 'infinita'],
      ['radiante', 'radiante'],
      ['colorido', 'colorida'],
    ],
  },
  punk: {
    pluralM: ['rebeldes', 'ratos', 'desajustados', 'bandidos', 'vira-latas'],
    pluralF: ['baratas', 'pichações', 'molotovs', 'grades', 'sirenes'],
    nouns: [
      'caos',
      'barulho',
      'grito',
      'concreto',
      'vira-lata',
      'pichação:f',
      'sarjeta:f',
      'greve:f',
      'curto-circuito',
      'porrada:f',
    ],
    adjectives: [
      ['podre', 'podre'],
      ['proibido', 'proibida'],
      ['urbano', 'urbana'],
      ['sujo', 'suja'],
      ['clandestino', 'clandestina'],
      ['quebrado', 'quebrada'],
    ],
  },
  eletronica: {
    pluralM: [
      'pulsos',
      'circuitos',
      'sintetizadores',
      'hologramas',
      'algoritmos',
      'lasers',
    ],
    pluralF: ['frequências', 'ondas', 'máquinas', 'galáxias', 'batidas'],
    nouns: [
      'pulso',
      'circuito',
      'onda:f',
      'frequência:f',
      'neon',
      'órbita:f',
      'sinal',
      'sintetizador',
      'vácuo',
      'eco',
    ],
    adjectives: [
      ['digital', 'digital'],
      ['sintético', 'sintética'],
      ['noturno', 'noturna'],
      ['magnético', 'magnética'],
      ['binário', 'binária'],
      ['hipnótico', 'hipnótica'],
    ],
  },
  samba: {
    pluralM: [
      'bambas',
      'malandros',
      'tamborins',
      'batuques',
      'pandeiros',
      'parceiros',
    ],
    pluralF: ['cuícas', 'rodas', 'morenas', 'serestas', 'quadras'],
    nouns: [
      'batuque',
      'pandeiro',
      'quintal',
      'cavaquinho',
      'roda:f',
      'feijoada:f',
      'tamborim',
      'gingado',
      'terreiro',
      'esquina:f',
    ],
    adjectives: [
      ['bamba', 'bamba'],
      ['malandro', 'malandra'],
      ['de fé', 'de fé'],
      ['de raiz', 'de raiz'],
      ['do morro', 'do morro'],
      ['sambado', 'sambada'],
    ],
  },
  sertanejo: {
    pluralM: ['boiadeiros', 'violeiros', 'peões', 'caminhoneiros', 'tropeiros'],
    pluralF: ['porteiras', 'violas', 'estradas', 'boiadas', 'saudades'],
    nouns: [
      'viola:f',
      'porteira:f',
      'estrada:f',
      'sertão',
      'luar',
      'rancho',
      'berrante',
      'saudade:f',
      'poeira:f',
      'fogueira:f',
    ],
    adjectives: [
      ['caipira', 'caipira'],
      ['apaixonado', 'apaixonada'],
      ['do interior', 'do interior'],
      ['sofrido', 'sofrida'],
      ['de raiz', 'de raiz'],
      ['bruto', 'bruta'],
    ],
  },
  mpb: {
    pluralM: ['ventos', 'cajueiros', 'sabiás', 'quintais', 'retratos', 'mares'],
    pluralF: [
      'marés',
      'cirandas',
      'jangadas',
      'palavras',
      'canções',
      'varandas',
    ],
    nouns: [
      'maré:f',
      'ciranda:f',
      'sabiá',
      'quintal',
      'vento',
      'jangada:f',
      'cais',
      'retrato',
      'lua:f',
      'mangue',
    ],
    adjectives: [
      ['brasileiro', 'brasileira'],
      ['tropical', 'tropical'],
      ['sereno', 'serena'],
      ['antigo', 'antiga'],
      ['de cor', 'de cor'],
      ['de areia', 'de areia'],
    ],
  },
  jazz: {
    pluralM: ['saxofones', 'boêmios', 'trompetes', 'improvisos', 'porões'],
    pluralF: ['madrugadas', 'notas', 'sombras', 'fumaças', 'esquinas'],
    nouns: [
      'madrugada:f',
      'porão',
      'improviso',
      'contrabaixo',
      'sax',
      'fumaça:f',
      'esquina:f',
      'blues',
      'veludo',
      'uísque',
    ],
    adjectives: [
      ['boêmio', 'boêmia'],
      ['azul', 'azul'],
      ['enfumaçado', 'enfumaçada'],
      ['noturno', 'noturna'],
      ['suave', 'suave'],
      ['de veludo', 'de veludo'],
    ],
  },
};

const EN: Record<Genre, EnLexicon> = {
  rock: {
    nouns: [
      'Wolves',
      'Thunder',
      'Highway',
      'Riot',
      'Engines',
      'Comets',
      'Kings',
      'Rebels',
    ],
    adjectives: ['Electric', 'Wild', 'Loud', 'Burning', 'Rusty', 'Midnight'],
  },
  metal: {
    nouns: [
      'Abyss',
      'Ashes',
      'Ravens',
      'Iron',
      'Tombs',
      'Serpents',
      'Throne',
      'Blades',
    ],
    adjectives: ['Black', 'Unholy', 'Eternal', 'Dead', 'Frozen', 'Grim'],
  },
  indie: {
    nouns: [
      'Whales',
      'Satellites',
      'Sundays',
      'Polaroids',
      'Fireflies',
      'Gardens',
      'Postcards',
    ],
    adjectives: ['Quiet', 'Paper', 'Velvet', 'Distant', 'Golden', 'Sleepy'],
  },
  pop: {
    nouns: [
      'Hearts',
      'Stars',
      'Cherries',
      'Diamonds',
      'Lights',
      'Summer',
      'Girls',
    ],
    adjectives: ['Sugar', 'Neon', 'Shiny', 'Sweet', 'Pink', 'Starlight'],
  },
  punk: {
    nouns: [
      'Rats',
      'Misfits',
      'Bastards',
      'Riot',
      'Sirens',
      'Strays',
      'Bricks',
    ],
    adjectives: ['Rotten', 'Broken', 'Angry', 'Dirty', 'Toxic', 'Useless'],
  },
  eletronica: {
    nouns: [
      'Pulse',
      'Circuits',
      'Signals',
      'Waves',
      'Machines',
      'Lasers',
      'Orbit',
    ],
    adjectives: ['Digital', 'Synthetic', 'Hyper', 'Lunar', 'Binary', 'Neon'],
  },
  samba: {
    nouns: ['Groove', 'Drums', 'Swing', 'Corner', 'Rhythm', 'Street'],
    adjectives: ['Tropical', 'Golden', 'Sunny', 'Easy', 'Happy', 'Wild'],
  },
  sertanejo: {
    nouns: ['Cowboys', 'Roads', 'Ranch', 'Riders', 'Dust', 'Hearts'],
    adjectives: ['Lonesome', 'Country', 'Dusty', 'Broken', 'Southern', 'Wild'],
  },
  mpb: {
    nouns: ['Tides', 'Winds', 'Songs', 'Islands', 'Birds', 'Shores'],
    adjectives: ['Tropical', 'Gentle', 'Blue', 'Salt', 'Sunny', 'Quiet'],
  },
  jazz: {
    nouns: ['Blues', 'Smoke', 'Notes', 'Velvet', 'Cats', 'Lounge', 'Saints'],
    adjectives: ['Blue', 'Smoky', 'Late', 'Velvet', 'Cool', 'Lonely'],
  },
};

/** Duplas sertanejas pedem "Fulano & Ciclano". */
const DUO_MALE = [
  'João',
  'Zé',
  'Pedro',
  'Tião',
  'Chico',
  'Léo',
  'Rafa',
  'Bruno',
  'Thiago',
  'Marcos',
  'Diego',
  'Gabriel',
];
const DUO_FEMALE = [
  'Ana',
  'Maria',
  'Lia',
  'Júlia',
  'Bia',
  'Lu',
  'Duda',
  'Mari',
  'Rita',
  'Clara',
];
const SUFFIX_MALE = [
  '',
  '',
  '',
  ' Neto',
  ' Filho',
  'zinho',
  ' do Vale',
  ' da Serra',
];
const SUFFIX_FEMALE = ['', '', '', ' do Vale', ' da Serra'];

function duoMember(rng: Rng): string {
  const male = chance(0.6, rng);
  const name = pick(male ? DUO_MALE : DUO_FEMALE, rng);
  const suffix = pick(male ? SUFFIX_MALE : SUFFIX_FEMALE, rng);
  // "Zézinho" e "Luzinho" soam estranhos: diminutivo só em nomes terminados em vogal átona.
  if (suffix === 'zinho' && !/[oe]$/.test(name)) return name;
  return `${name}${suffix}`;
}

const parse = (raw: string) => {
  const [w, g] = raw.split(':');
  return { w, f: g === 'f' };
};

function portuguese(genre: Genre, rng: Rng): string {
  const lex = PT[genre];
  const roll = rng();
  if (genre === 'sertanejo' && roll < 0.3) {
    const a = duoMember(rng);
    let b = duoMember(rng);
    while (b.split(' ')[0] === a.split(' ')[0]) b = duoMember(rng);
    return `${a} & ${b}`;
  }
  const [adjM, adjF] = pick(lex.adjectives, rng);
  if (roll < 0.35) {
    const fem = chance(0.5, rng);
    const noun = pick(fem ? lex.pluralF : lex.pluralM, rng);
    const adj = fem ? adjF : adjM;
    const adjPlural = pluralizeAdjective(adj);
    return titleCase(
      chance(0.6, rng)
        ? `${fem ? 'as' : 'os'} ${noun} ${adjPlural}`
        : `${fem ? 'as' : 'os'} ${noun}`,
    );
  }
  const noun = parse(pick(lex.nouns, rng));
  if (roll < 0.6) {
    return titleCase(`${noun.w} ${noun.f ? adjF : adjM}`);
  }
  const other = parse(pick(lex.nouns, rng));
  if (roll < 0.8 && other.w !== noun.w) {
    return titleCase(`${noun.w} de ${other.w}`);
  }
  return titleCase(
    pick(
      [
        `banda ${noun.w}`,
        `${noun.f ? 'a' : 'o'} ${noun.w}`,
        `${noun.w} e os ${pick(lex.pluralM, rng)}`,
        `projeto ${noun.w}`,
        `${noun.w}`,
      ],
      rng,
    ),
  );
}

function english(genre: Genre, rng: Rng): string {
  const lex = EN[genre];
  const noun = pick(lex.nouns, rng);
  const adj = pick(lex.adjectives, rng);
  const roll = rng();
  if (roll < 0.35) return `The ${adj} ${noun}`;
  if (roll < 0.55) return `${adj} ${noun}`;
  if (roll < 0.7) return `The ${noun}`;
  const other = pick(lex.nouns, rng);
  if (roll < 0.85 && other !== noun) return `${noun} & ${other}`;
  return `${adj} ${pick(['Club', 'Society', 'Machine', 'Union', 'Parade', 'Department'], rng)}`;
}

/** Mistura: palavra em português com estrutura em inglês ou vice-versa. */
function mixed(genre: Genre, rng: Rng): string {
  if (chance(0.5, rng))
    return chance(0.5, rng) ? portuguese(genre, rng) : english(genre, rng);
  const noun = parse(pick(PT[genre].nouns, rng)).w;
  return titleCase(
    pick(
      [
        `the ${pick([...PT[genre].pluralM, ...PT[genre].pluralF], rng)}`,
        `${noun} ${pick(['club', 'machine', 'band', 'experience', 'project', 'trio'], rng)}`,
        `${pick(EN[genre].adjectives, rng)} ${noun}`,
      ],
      rng,
    ),
  );
}

export interface BandOptions {
  genre: Genre;
  language: Language;
}

export function bandName(options: BandOptions, rng: Rng = Math.random): string {
  if (options.language === 'pt') return portuguese(options.genre, rng);
  if (options.language === 'en') return english(options.genre, rng);
  return mixed(options.genre, rng);
}

export function bandNames(
  options: BandOptions,
  count: number,
  rng: Rng = Math.random,
): string[] {
  return unique(count, () => bandName(options, rng));
}
