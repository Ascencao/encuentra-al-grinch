import { AvatarTraits, Role, RoomSettings, TimerPresetKey } from './types';

export type TimerPresetValues = Pick<
  RoomSettings,
  'roleRevealSeconds' | 'cluesSeconds' | 'debateSeconds' | 'nightSeconds' | 'narrationSeconds'
>;

export const TIMER_PRESETS: Record<Exclude<TimerPresetKey, 'custom'>, { label: string; values: TimerPresetValues }> = {
  fast: {
    label: 'Rápida',
    values: {
      roleRevealSeconds: 20,
      cluesSeconds: 35,
      debateSeconds: 50,
      nightSeconds: 25,
      narrationSeconds: 15
    }
  },
  standard: {
    label: 'Estándar',
    values: {
      roleRevealSeconds: 40,
      cluesSeconds: 60,
      debateSeconds: 90,
      nightSeconds: 45,
      narrationSeconds: 30
    }
  },
  relaxed: {
    label: 'Relajada',
    values: {
      roleRevealSeconds: 55,
      cluesSeconds: 90,
      debateSeconds: 150,
      nightSeconds: 60,
      narrationSeconds: 45
    }
  }
};

export function detectTimerPreset(settings: RoomSettings): TimerPresetKey {
  for (const key of ['fast', 'standard', 'relaxed'] as const) {
    const v = TIMER_PRESETS[key].values;
    if (
      settings.roleRevealSeconds === v.roleRevealSeconds &&
      settings.cluesSeconds === v.cluesSeconds &&
      settings.debateSeconds === v.debateSeconds &&
      settings.nightSeconds === v.nightSeconds &&
      settings.narrationSeconds === v.narrationSeconds
    ) {
      return key;
    }
  }
  return 'custom';
}

export interface SecretCategoryPack {
  category: string;
  words: string[];
}

export const SECRET_WORD_CATALOG: SecretCategoryPack[] = [
  {
    category: 'Comida navideña',
    words: ['Pan dulce', 'Turrón', 'Chocolate caliente', 'Galletas de jengibre', 'Vitel toné', 'Budín inglés']
  },
  {
    category: 'Árbol de Navidad',
    words: ['Estrella', 'Guirnalda', 'Esferas', 'Luces enredadas', 'Muérdago', 'Pesebre']
  },
  {
    category: 'Polo Norte',
    words: ['Trineo', 'Chimenea', 'Fábrica de juguetes', 'Lista de regalos', 'Tormenta de nieve', 'Reno Rodolfo']
  },
  {
    category: 'Regalos típicos',
    words: ['Medias', 'Perfume', 'Juego de mesa', 'Taza', 'Buzo navideño', 'Bufanda']
  },
  {
    category: 'Navidad en la oficina',
    words: ['Amigo invisible', 'Brindis de fin de año', 'Vacaciones', 'Caja navideña', 'Mensaje fuera de oficina', 'Cierre de sprint']
  },
  {
    category: 'Invierno y nieve',
    words: ['Muñeco de nieve', 'Trineo de madera', 'Patines de hielo', 'Cabaña nevada', 'Copo de nieve', 'Fogata']
  },
  {
    category: 'Películas y música navideña',
    words: ['Villancico', 'Campanas', 'Mi pobre angelito', 'El Cascanueces', 'Coro navideño', 'Noche de paz']
  },
  {
    category: 'Tradiciones de fin de año',
    words: ['Medianoche', 'Fuegos artificiales', 'Deseos de año nuevo', 'Sidra', 'Mesa familiar', 'Carta a Santa']
  }
];

export const HAIR_STYLES: Array<{ key: AvatarTraits['hairStyle']; label: string }> = [
  { key: 'p1_bob', label: 'melena bob' },
  { key: 'p2_despeinado', label: 'cabello corto despeinado' },
  { key: 'p3_afro', label: 'cabello rizado afro' }
];

export const HAIR_COLORS: Array<{
  key: AvatarTraits['hairColor'];
  label: string;
}> = [
  { key: 'rojizo', label: 'rojizo' },
  { key: 'castano_oscuro', label: 'castaño oscuro' },
  { key: 'rubio', label: 'rubio' },
  { key: 'blanco', label: 'blanco' }
];

export const HEAD_ACCESSORIES: Array<{ key: AvatarTraits['headAccessory']; label: string }> = [
  { key: 'ninguno', label: '' },
  { key: 'gorro_rojo', label: 'gorro rojo' },
  { key: 'gorro_verde', label: 'gorro verde' },
  { key: 'orejeras_azules', label: 'orejeras azules' },
  { key: 'gorro_amarillo', label: 'gorro amarillo con pompón' },
  { key: 'corona_muerdago', label: 'corona de muérdago' },
  { key: 'diadema_reno', label: 'diadema de reno' },
  { key: 'aureola_luces', label: 'aureola de luces' },
  { key: 'sombrero_copa', label: 'sombrero de copa' }
];

export const FACE_FEATURES: Array<{ key: AvatarTraits['faceFeature']; label: string }> = [
  { key: 'lentes_negros', label: 'lentes negros' },
  { key: 'nariz_roja', label: 'nariz roja brillante' },
  { key: 'mejillas_rosadas', label: 'mejillas rosadas' },
  { key: 'gafas_esqui', label: 'gafas de esquí' },
  { key: 'gafas_sol', label: 'gafas de sol' }
];

export const NECK_WEARS: Array<{ key: AvatarTraits['neckWear']; label: string }> = [
  { key: 'bufanda_rayas', label: 'bufanda a rayas' },
  { key: 'sueter_azul', label: 'suéter azul' },
  { key: 'sueter_verde', label: 'suéter verde' },
  { key: 'sueter_amarillo', label: 'suéter amarillo' },
  { key: 'parka_piel', label: 'parka con piel' },
  { key: 'cardigan_camisa', label: 'cárdigan y camisa' },
  { key: 'chaleco_puffer', label: 'chaleco acolchado' },
  { key: 'overol_invernal', label: 'overol invernal' }
];

export const CLAY_SKIN_TONES = ['#f1c7a5', '#e4b08c', '#c98e6b', '#9e684b', '#f5d4bc'];
export const CLAY_BODY_COLORS = ['#b93838', '#2f6f4e', '#2d577a', '#7c4b82', '#b8762e', '#467070'];

export interface RoleStoryContent {
  role: Role;
  title: string;
  subtitle: string;
  accentHex: string;
  steps: [
    { heading: string; body: string },
    { heading: string; body: string },
    { heading: string; body: string }
  ];
}

export const ROLE_STORYTELLING: Record<Role, RoleStoryContent> = {
  GRINCH: {
    role: 'GRINCH',
    title: 'Eres el Grinch',
    subtitle: 'Saboteador del Polo Norte',
    accentHex: '#4cd964',
    steps: [
      {
        heading: 'Identidad',
        body: 'Te infiltraste en la plaza. Arruina la Navidad sin ser descubierto.'
      },
      {
        heading: 'Poder',
        body: 'Atacas a un jugador cada noche. Puedes usar el botón Adivinar palabra en debate o noche.'
      },
      {
        heading: 'Riesgo',
        body: 'Pierdes si Santa te descubre, si fallas la palabra o si pasas 2 noches sin atacar.'
      }
    ]
  },
  ELFO_OSCURO: {
    role: 'ELFO_OSCURO',
    title: 'Eres el Elfo Oscuro',
    subtitle: 'Secuaz del Grinch (9–20 jug.)',
    accentHex: '#b87cff',
    steps: [
      {
        heading: 'Identidad',
        body: 'Eres el cómplice del Grinch. Conoces su identidad y solo ves la categoría secreta.'
      },
      {
        heading: 'Poder',
        body: 'Atacas en noches pares (9–12 jugadores) o todas las noches (13–20 jugadores).'
      },
      {
        heading: 'Riesgo',
        body: 'No puedes adivinar la palabra secreta. Si Santa te investiga, quedas capturado.'
      }
    ]
  },
  SANTA: {
    role: 'SANTA',
    title: 'Eres Santa',
    subtitle: 'Investigador del Polo Norte',
    accentHex: '#e83b4a',
    steps: [
      {
        heading: 'Identidad',
        body: 'Lideras la aldea. Solo tú puedes atrapar al Grinch.'
      },
      {
        heading: 'Poder',
        body: 'Investigas a un sospechoso cada noche. Si es el Grinch, ganan al instante.'
      },
      {
        heading: 'Riesgo',
        body: 'Oculta tu rol. Si el Grinch te elimina sin escudo del Duende, pierden.'
      }
    ]
  },
  DUENDE: {
    role: 'DUENDE',
    title: 'Eres el Duende',
    subtitle: 'Guardián del Polo Norte',
    accentHex: '#2ec4b6',
    steps: [
      {
        heading: 'Identidad',
        body: 'Proteges en secreto a los habitantes de la plaza.'
      },
      {
        heading: 'Poder',
        body: 'Bloqueas un ataque cada noche. No puedes protegerte dos noches seguidas.'
      },
      {
        heading: 'Riesgo',
        body: 'Si el Grinch te elimina, la aldea queda sin protección.'
      }
    ]
  },
  RENO: {
    role: 'RENO',
    title: 'Eres un Reno',
    subtitle: 'Aliado del Polo Norte',
    accentHex: '#d9823b',
    steps: [
      {
        heading: 'Identidad',
        body: 'Ayudas a Santa a detectar al infiltrado.'
      },
      {
        heading: 'Poder',
        body: 'Da pistas claras sin revelar la palabra y debate para guiar a Santa.'
      },
      {
        heading: 'Riesgo',
        body: 'El Grinch puede eliminarte de noche y pasas al chat privado de eliminados.'
      }
    ]
  }
};
