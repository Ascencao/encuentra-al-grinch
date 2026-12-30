import { AvatarTraits, Role } from './types';

export interface SecretCategoryPack {
  category: string;
  words: string[];
}

export const SECRET_WORD_CATALOG: SecretCategoryPack[] = [
  {
    category: 'Comida navideña',
    words: ['Pan dulce', 'Turrón', 'Chocolate caliente', 'Galletas de jengibre', 'Vitel toné']
  },
  {
    category: 'Árbol de Navidad',
    words: ['Estrella', 'Guirnalda', 'Esferas', 'Luces enredadas', 'Muérdago']
  },
  {
    category: 'Polo Norte',
    words: ['Trineo', 'Chimenea', 'Fábrica de juguetes', 'Lista de regalos', 'Tormenta de nieve']
  },
  {
    category: 'Regalos típicos',
    words: ['Medias', 'Perfume', 'Juego de mesa', 'Taza', 'Buzo navideño']
  },
  {
    category: 'Navidad en la oficina',
    words: ['Amigo invisible', 'Brindis de fin de año', 'Vacaciones', 'Caja navideña']
  }
];

export const SPECTATOR_EMOJIS = ['👀', '❄️', '🎄', '😱', '🤔', '🎅', '💚', '✨'];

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
        body: 'Infiltrado en el Polo Norte. Debes arruinar la Navidad sin ser descubierto.'
      },
      {
        heading: 'Poder',
        body: 'Cada noche atacas a un jugador. Si hay palabra secreta, solo ves la categoría: puedes decirla en el debate o adivinarla de noche.'
      },
      {
        heading: 'Riesgo',
        body: 'Pierdes si Santa te señala o si fallas al adivinar la palabra secreta. Ganas si eliminas a Santa, aciertas la palabra o quedas uno contra uno.'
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
        body: 'Lideras la búsqueda del Grinch. Solo tú puedes atraparlo.'
      },
      {
        heading: 'Poder',
        body: 'Analiza las pistas y el debate. Cada noche investigas a un sospechoso: si es el Grinch, ganan al instante.'
      },
      {
        heading: 'Riesgo',
        body: 'Mantén tu rol oculto. Si el Grinch te elimina y el Duende no te salva, pierdes de inmediato.'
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
        body: 'Proteges en secreto a los habitantes del Polo Norte.'
      },
      {
        heading: 'Poder',
        body: 'Cada noche salvas a un jugador del ataque del Grinch. Puedes salvarte a ti mismo, pero nunca dos noches seguidas.'
      },
      {
        heading: 'Riesgo',
        body: 'Si el Grinch te elimina, la aldea queda sin protección el resto de la partida.'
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
        body: 'Formas el equipo del Polo Norte y ayudas a detectar al infiltrado.'
      },
      {
        heading: 'Poder',
        body: 'Conoces la palabra secreta. Da pistas precisas sin revelarla y debate para guiar a Santa.'
      },
      {
        heading: 'Riesgo',
        body: 'El Grinch puede atacarte de noche. Si sales del juego, pasas a modo espectador con chat privado de eliminados.'
      }
    ]
  }
};
