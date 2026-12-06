import { capitalize, chance, pick, type Rng, unique } from '../_shared/random';

export type Race =
  | 'humano'
  | 'elfo'
  | 'anao'
  | 'orc'
  | 'halfling'
  | 'gnomo'
  | 'draconico';

export type Gender = 'masculino' | 'feminino' | 'qualquer';

export type Extra = 'nenhum' | 'sobrenome' | 'titulo';

export const RACES: { value: Race; label: string }[] = [
  { value: 'humano', label: 'Humano' },
  { value: 'elfo', label: 'Elfo' },
  { value: 'anao', label: 'Anão' },
  { value: 'orc', label: 'Orc' },
  { value: 'halfling', label: 'Halfling' },
  { value: 'gnomo', label: 'Gnomo' },
  { value: 'draconico', label: 'Dracônico' },
];

export const GENDERS: { value: Gender; label: string }[] = [
  { value: 'qualquer', label: 'Qualquer' },
  { value: 'feminino', label: 'Feminino' },
  { value: 'masculino', label: 'Masculino' },
];

export const EXTRAS: { value: Extra; label: string }[] = [
  { value: 'nenhum', label: 'Só o nome' },
  { value: 'sobrenome', label: 'Com sobrenome' },
  { value: 'titulo', label: 'Com título' },
];

interface Syllables {
  start: string[];
  middle: string[];
  endM: string[];
  endF: string[];
  /** Quantas sílabas do meio, no mínimo e no máximo. */
  middleRange: [number, number];
  /** Primeira parte do sobrenome; ":f" marca feminino. */
  surnameA: string[];
  /** Segunda parte em "masculino|feminino" quando muda com o gênero. */
  surnameB: string[];
  titles: string[];
}

const SYLLABLES: Record<Race, Syllables> = {
  humano: {
    start: [
      'Al',
      'Ber',
      'Cas',
      'Dor',
      'Ed',
      'Gar',
      'Hel',
      'Is',
      'Jor',
      'Le',
      'Mar',
      'Ro',
      'Sa',
      'Tor',
      'Vi',
      'El',
      'Ce',
      'Ma',
    ],
    middle: ['a', 'e', 'ri', 'la', 'de', 'mi', 'ra', 'lin'],
    endM: ['ric', 'mund', 'win', 'bert', 'ton', 'ard', 'mon', 'ius', 'dan'],
    endF: ['ra', 'na', 'lia', 'wen', 'da', 'lena', 'sa', 'ine', 'ssa'],
    middleRange: [0, 1],
    surnameA: [
      'Pedra:f',
      'Ponte:f',
      'Vale',
      'Lobo',
      'Ferro',
      'Corvo',
      'Monte',
      'Cinza:f',
      'Espinho',
      'Trigo',
    ],
    surnameB: [
      '-Alto|-Alta',
      '-Negro|-Negra',
      '-Velho|-Velha',
      '-Branco|-Branca',
      '-Fundo|-Funda',
      '-Claro|-Clara',
      '-Forte',
      '-Rubro|-Rubra',
    ],
    titles: [
      'o Bravo|a Brava',
      'Lâmina do Norte',
      'o Andarilho|a Andarilha',
      'Escudo de Prata',
      'o Justo|a Justa',
      'Mão Firme',
      'o Errante|a Errante',
      'Coração de Leão',
    ],
  },
  elfo: {
    start: [
      'Ae',
      'Lae',
      'Thal',
      'Syl',
      'Ela',
      'Cae',
      'Ili',
      'Fae',
      'Nae',
      'Gal',
      'Ara',
      'Eli',
      'Lua',
      'Vae',
    ],
    middle: ['la', 'ri', 'the', 'nae', 'lo', 'thi', 'ria', 'li', 'mi'],
    endM: ['rion', 'dil', 'las', 'thas', 'ndor', 'iel', 'mir', 'lion', 'vain'],
    endF: ['wen', 'thiel', 'riel', 'lia', 'ndra', 'iel', 'nna', 'sae', 'ra'],
    middleRange: [0, 1],
    surnameA: [
      'Folha:f',
      'Lua:f',
      'Orvalho',
      'Estrela:f',
      'Brisa:f',
      'Prata:f',
      'Aurora:f',
      'Névoa:f',
    ],
    surnameB: [
      '-de-Prata',
      '-Sussurrante',
      '-do-Bosque',
      '-Sereno|-Serena',
      '-Eterno|-Eterna',
      '-de-Cristal',
    ],
    titles: [
      'a Voz do Bosque',
      'Guardião das Estrelas|Guardiã das Estrelas',
      'Olhar de Lua',
      'o Arqueiro Silencioso|a Arqueira Silenciosa',
      'Canção do Vento',
      'Filho da Aurora|Filha da Aurora',
    ],
  },
  anao: {
    start: [
      'Thar',
      'Bal',
      'Dur',
      'Gim',
      'Brom',
      'Dwal',
      'Kil',
      'Grun',
      'Thra',
      'Bof',
      'Har',
      'Rur',
      'Dag',
      'Tor',
    ],
    middle: ['a', 'i', 'o', 'u', 'ga', 'ri', 'du'],
    endM: ['in', 'ar', 'rin', 'dek', 'grim', 'bur', 'gar', 'ok', 'dur'],
    endF: ['dis', 'hild', 'na', 'ra', 'gret', 'dra', 'wyn', 'ja', 'run'],
    middleRange: [0, 1],
    surnameA: [
      'Barba:f',
      'Martelo',
      'Bigorna:f',
      'Machado',
      'Pedra:f',
      'Mina:f',
      'Escudo',
      'Forja:f',
    ],
    surnameB: [
      '-de-Ferro',
      '-de-Bronze',
      '-Profundo|-Profunda',
      '-de-Granito',
      '-Rubro|-Rubra',
      '-de-Carvão',
    ],
    titles: [
      'Quebra-Rochas',
      'o Mestre Ferreiro|a Mestra Ferreira',
      'Barba de Cobre',
      'Punho de Pedra',
      'o Guardião da Mina|a Guardiã da Mina',
      'Senhor das Forjas|Senhora das Forjas',
    ],
  },
  orc: {
    start: [
      'Gr',
      'Mog',
      'Uz',
      'Kra',
      'Grom',
      'Thr',
      'Zug',
      'Bor',
      'Gor',
      'Rak',
      'Ur',
      'Snag',
      'Dra',
      'Shak',
    ],
    middle: ['a', 'u', 'o', 'ra', 'gu', 'ka'],
    endM: ['ash', 'ak', 'gul', 'rok', 'mar', 'nash', 'grim', 'thak', 'uk'],
    endF: ['sha', 'ka', 'ra', 'gha', 'zka', 'ruk', 'na', 'tha', 'ga'],
    middleRange: [0, 1],
    surnameA: ['Quebra', 'Racha', 'Rasga', 'Morde', 'Esmaga', 'Arranca'],
    surnameB: [
      '-Crânios',
      '-Ossos',
      '-Escudos',
      '-Dentes',
      '-Pedras',
      '-Muralhas',
    ],
    titles: [
      'o Implacável|a Implacável',
      'Presa Sangrenta',
      'Punho de Trovão',
      'o Destruidor|a Destruidora',
      'Olho Rasgado',
      'Fúria da Estepe',
    ],
  },
  halfling: {
    start: [
      'Bol',
      'Mer',
      'Pip',
      'Tob',
      'Ros',
      'Dai',
      'Fol',
      'Lob',
      'Cam',
      'Mil',
      'Wil',
      'Pon',
      'Bel',
      'Til',
    ],
    middle: ['li', 'o', 'a', 'be', 'do'],
    endM: ['bo', 'ry', 'pas', 'do', 'co', 'by', 'wick', 'mer', 'lo'],
    endF: ['lie', 'sy', 'la', 'nie', 'ra', 'bel', 'ly', 'rose', 'na'],
    middleRange: [0, 1],
    surnameA: ['Pé', 'Copo', 'Toca:f', 'Bolo', 'Mel', 'Colina:f', 'Chá'],
    surnameB: [
      '-Ligeiro|-Ligeira',
      '-Cheio|-Cheia',
      '-Macio|-Macia',
      '-Doce',
      '-Verde',
      '-de-Ameixa',
    ],
    titles: [
      'o Sortudo|a Sortuda',
      'Dedos Leves',
      'o Cozinheiro|a Cozinheira',
      'Pé de Pluma',
      'o Contador de Histórias|a Contadora de Histórias',
      'Sete Cafés da Manhã',
    ],
  },
  gnomo: {
    start: [
      'Fiz',
      'Bim',
      'Nim',
      'Glim',
      'Zook',
      'Tink',
      'Pock',
      'Wiz',
      'Bel',
      'Fen',
      'Quil',
      'Spark',
      'Dim',
      'Orl',
    ],
    middle: ['a', 'i', 'li', 'bo', 'ri', 'ble'],
    endM: ['wick', 'ble', 'zle', 'nock', 'bus', 'dle', 'fizz', 'ten', 'gim'],
    endF: ['bina', 'ella', 'wyn', 'ri', 'li', 'pip', 'zie', 'tra', 'na'],
    middleRange: [0, 1],
    surnameA: [
      'Roda:f',
      'Mola:f',
      'Engrenagem:f',
      'Faísca:f',
      'Parafuso',
      'Válvula:f',
      'Lupa:f',
    ],
    surnameB: [
      '-Torto|-Torta',
      '-Saltitante',
      '-Dourado|-Dourada',
      '-Zunidor|-Zunidora',
      '-Brilhante',
      '-Esperto|-Esperta',
    ],
    titles: [
      'o Inventor|a Inventora',
      'Mil Engrenagens',
      'o Alquimista|a Alquimista',
      'Bolso Mágico',
      'Explosão Controlada',
      'o Curioso|a Curiosa',
    ],
  },
  draconico: {
    start: [
      'Ar',
      'Bal',
      'Dra',
      'Kri',
      'Rha',
      'Sor',
      'Vor',
      'Zar',
      'Tor',
      'Gha',
      'Nax',
      'Kel',
      'Ish',
      'Mez',
    ],
    middle: ['a', 'ka', 'ra', 'zha', 'i', 'ro'],
    endM: ['ax', 'gon', 'thar', 'zul', 'rax', 'mir', 'nar', 'kor', 'vex'],
    endF: ['ra', 'sha', 'thi', 'xa', 'rys', 'nyx', 'ira', 'zra', 'vys'],
    middleRange: [0, 1],
    surnameA: ['Escama:f', 'Asa:f', 'Chama:f', 'Garra:f', 'Sopro', 'Cauda:f'],
    surnameB: [
      '-de-Brasa',
      '-de-Obsidiana',
      '-Escarlate',
      '-de-Bronze',
      '-de-Safira',
      '-de-Tempestade',
    ],
    titles: [
      'Sopro de Fogo',
      'o Ancestral|a Ancestral',
      'Asa de Tempestade',
      'Senhor das Cinzas|Senhora das Cinzas',
      'Olhos de Âmbar',
      'Chama Eterna',
    ],
  },
};

/** Evita encontros feios como "aa", "ii" ou três consoantes seguidas. */
function smooth(name: string): string {
  return name
    .replace(/([aeiou])\1+/gi, '$1')
    .replace(/([^aeiou\s-])\1\1+/gi, '$1$1');
}

export function syllableName(
  race: Race,
  gender: Exclude<Gender, 'qualquer'>,
  rng: Rng = Math.random,
): string {
  const s = SYLLABLES[race];
  const [min, max] = s.middleRange;
  const middles = min + Math.floor(rng() * (max - min + 1));
  let name = pick(s.start, rng);
  for (let i = 0; i < middles; i += 1) name += pick(s.middle, rng);
  name += pick(gender === 'feminino' ? s.endF : s.endM, rng);
  return capitalize(smooth(name.toLowerCase()));
}

/** Títulos podem vir em "masculino|feminino". */
export function genderTitle(
  title: string,
  gender: 'masculino' | 'feminino',
): string {
  const [m, f = m] = title.split('|');
  return gender === 'feminino' ? f : m;
}

export interface RpgOptions {
  race: Race;
  gender: Gender;
  extra: Extra;
}

export function rpgName(options: RpgOptions, rng: Rng = Math.random): string {
  const gender =
    options.gender === 'qualquer'
      ? chance(0.5, rng)
        ? 'feminino'
        : 'masculino'
      : options.gender;
  const s = SYLLABLES[options.race];
  const first = syllableName(options.race, gender, rng);
  if (options.extra === 'sobrenome') {
    const [a, flag] = pick(s.surnameA, rng).split(':');
    const [m, f = m] = pick(s.surnameB, rng).split('|');
    return `${first} ${a}${flag === 'f' ? f : m}`;
  }
  if (options.extra === 'titulo') {
    return `${first}, ${genderTitle(pick(s.titles, rng), gender)}`;
  }
  return first;
}

export function rpgNames(
  options: RpgOptions,
  count: number,
  rng: Rng = Math.random,
): string[] {
  return unique(count, () => rpgName(options, rng));
}
