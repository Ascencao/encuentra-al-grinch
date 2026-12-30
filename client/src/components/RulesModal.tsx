import React, { useState } from 'react';
import { Moon, Shield, Sparkles, Sun, Trophy, X } from 'lucide-react';
import { AvatarTraits, Role } from '../../../shared/types';
import { ROLE_STORYTELLING } from '../../../shared/catalog';
import { RoleSpotlight2D } from '../scene/VillageScene2D';
import { RoleFace } from './RoleFace';
import { soundEngine } from '../audio/SoundEngine';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

const DEMO_TRAITS_BY_ROLE: Record<Role, AvatarTraits> = {
  GRINCH: {
    skinTone: '#4cd964',
    bodyColor: '#b93838',
    hairStyle: 'p2_despeinado',
    hairLabel: 'cabello corto despeinado',
    hairColor: 'castano_oscuro',
    hairColorLabel: 'castaño oscuro',
    headAccessory: 'gorro_rojo',
    headLabel: 'gorro rojo',
    faceFeature: 'lentes_negros',
    faceLabel: 'lentes negros',
    neckWear: 'bufanda_rayas',
    neckLabel: 'bufanda a rayas'
  },
  ELFO_OSCURO: {
    skinTone: '#d6c4dc',
    bodyColor: '#6b2fb3',
    hairStyle: 'p2_despeinado',
    hairLabel: 'cabello corto despeinado',
    hairColor: 'castano_oscuro',
    hairColorLabel: 'castaño oscuro',
    headAccessory: 'gorro_verde',
    headLabel: 'gorro oscuro',
    faceFeature: 'lentes_negros',
    faceLabel: 'lentes negros',
    neckWear: 'sueter_azul',
    neckLabel: 'suéter oscuro'
  },
  SANTA: {
    skinTone: '#f1c7a5',
    bodyColor: '#b93838',
    hairStyle: 'p3_afro',
    hairLabel: 'cabello rizado afro',
    hairColor: 'blanco',
    hairColorLabel: 'blanco',
    headAccessory: 'gorro_rojo',
    headLabel: 'gorro rojo',
    faceFeature: 'mejillas_rosadas',
    faceLabel: 'mejillas rosadas',
    neckWear: 'bufanda_rayas',
    neckLabel: 'bufanda a rayas'
  },
  DUENDE: {
    skinTone: '#f5d4bc',
    bodyColor: '#2f6f4e',
    hairStyle: 'p2_despeinado',
    hairLabel: 'cabello corto despeinado',
    hairColor: 'rojizo',
    hairColorLabel: 'rojizo',
    headAccessory: 'gorro_verde',
    headLabel: 'gorro verde',
    faceFeature: 'mejillas_rosadas',
    faceLabel: 'mejillas rosadas',
    neckWear: 'sueter_verde',
    neckLabel: 'suéter verde'
  },
  RENO: {
    skinTone: '#c98e6b',
    bodyColor: '#b8762e',
    hairStyle: 'p2_despeinado',
    hairLabel: 'cabello corto despeinado',
    hairColor: 'castano_oscuro',
    hairColorLabel: 'castaño oscuro',
    headAccessory: 'orejeras_azules',
    headLabel: 'orejeras azules',
    faceFeature: 'nariz_roja',
    faceLabel: 'nariz roja brillante',
    neckWear: 'bufanda_rayas',
    neckLabel: 'bufanda a rayas'
  }
};

type FolderTab = Role | 'RONDAS';

const FOLDER_TABS: Array<{ id: FolderTab; label: string; bg: string; dark: string }> = [
  { id: 'GRINCH', label: 'Grinch', bg: '#7ae88e', dark: '#1e6e36' },
  { id: 'ELFO_OSCURO', label: 'Elfo Oscuro', bg: '#c9a0ff', dark: '#4a1b80' },
  { id: 'SANTA', label: 'Santa', bg: '#ff8a96', dark: '#9e1c2e' },
  { id: 'DUENDE', label: 'Duende', bg: '#76e8dc', dark: '#156b64' },
  { id: 'RENO', label: 'Reno', bg: '#f5b878', dark: '#8a4c16' },
  { id: 'RONDAS', label: 'Rondas', bg: '#ffe87c', dark: '#7c5a12' }
];

const FLOW_BLOCKS = [
  {
    icon: Sparkles,
    title: '1. Roles secretos',
    desc: 'Cada jugador recibe un rol oculto: 1 Grinch, 1 Santa, 1 Duende y Renos. Con 9 a 20 jugadores se suma el Elfo Oscuro como secuaz del Grinch.'
  },
  {
    icon: Sun,
    title: '2. Pistas, debate y sospecha',
    desc: 'El Polo Norte ve la palabra secreta; el bando del Grinch solo ve la categoría. En debate votan una marca de sospecha no letal para guiar a Santa (en empate nadie recibe marca).'
  },
  {
    icon: Moon,
    title: '3. Noche',
    desc: 'El Grinch ataca (el Elfo Oscuro ataca en noches pares con 9–12 jug. o todas con 13–20), el Duende protege sin repetirse dos noches seguidas y Santa investiga. El Grinch puede usar el botón Adivinar palabra en debate o noche bajo riesgo total.'
  },
  {
    icon: Shield,
    title: '4. Amanecer',
    desc: 'Se animan los hechos de la noche sin revelar a quién protegió el Duende. Si Santa investiga al Elfo Oscuro, este queda capturado.'
  },
  {
    icon: Trophy,
    title: '5. Victoria',
    desc: 'Polo Norte gana si Santa atrapa al Grinch, si el Grinch falla la palabra o si pasa 2 noches seguidas sin atacar. El Grinch gana si elimina a Santa, acierta la palabra o iguala a la aldea.'
  }
];

export const RulesModal: React.FC<RulesModalProps> = ({ open, onClose }) => {
  const [activeTab, setActiveTab] = useState<FolderTab>('GRINCH');
  const [stepIdx, setStepIdx] = useState(0);
  const [flipDir, setFlipDir] = useState<'next' | 'prev'>('next');
  const [pulse, setPulse] = useState(0);

  if (!open) return null;

  const isRoleTab = activeTab !== 'RONDAS';
  const activeRole: Role = isRoleTab ? activeTab : 'GRINCH';
  const story = ROLE_STORYTELLING[activeRole];
  const currentTabMeta = FOLDER_TABS.find((t) => t.id === activeTab) || FOLDER_TABS[0];

  const selectTab = (tab: FolderTab) => {
    soundEngine.stepSwipe();
    setFlipDir('next');
    setActiveTab(tab);
    setStepIdx(0);
    setPulse((p) => p + 1);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-px-ink/90"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
    >
      <div className="flex flex-col w-full max-w-2xl max-h-[94vh]">
        {/* TOP-LEFT MANILA FOLDER TAB + MOBILE HORIZONTAL DIVIDER TABS */}
        <div className="flex items-end justify-between gap-2 pl-2 pr-1 sm:pr-11">
          <div
            className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#ffe278] text-[#2a1828] font-bold text-xs sm:text-sm uppercase tracking-wider border-[3px] border-b-0 border-[#2a1828]"
            style={{ boxShadow: 'inset 2px 2px 0 #fff7c2' }}
          >
            <span id="rules-modal-title">Manual del Polo Norte</span>
          </div>

          <button
            onClick={() => {
              soundEngine.clayTap();
              onClose();
            }}
            className="pixel-btn mb-1 p-1.5 bg-[#ff8a96] text-[#2a1828]"
            aria-label="Cerrar manual"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* MOBILE TOP TABS (saves horizontal space on phones < 640px) */}
        <nav
          aria-label="Pestañas del manual móvil"
          className="flex sm:hidden gap-1 px-1.5 pb-1 overflow-x-auto"
        >
          {FOLDER_TABS.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => selectTab(tab.id)}
                className="shrink-0 px-2.5 py-1 font-bold text-xs uppercase border-2 border-[#2a1828]"
                style={{
                  backgroundColor: isActive ? tab.bg : '#e9d399',
                  color: '#1c1228',
                  boxShadow: isActive ? '2px 2px 0 #2a1828' : 'none'
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* FOLDER BODY + RIGHT VERTICAL TABS (DESKTOP) */}
        <div className="flex items-stretch flex-1 min-h-0">
          {/* WARM MANILA FOLDER FRAME */}
          <div className="relative flex-1 flex flex-col pixel-manila-folder p-2.5 sm:p-4 overflow-hidden">
            {/* RULED SPIRAL NOTEBOOK SHEET INSIDE THE FOLDER */}
            <div className="relative flex-1 flex flex-col pixel-notebook-paper overflow-hidden">
              {/* Left spiral metal coils & punched binder holes */}
              <div className="absolute left-0 top-0 bottom-0 w-7 flex flex-col justify-evenly items-center pointer-events-none z-10">
                {[0, 1, 2, 3, 4, 5].map((coil) => (
                  <div key={coil} className="flex items-center -ml-2">
                    <span className="w-3.5 h-2 bg-[#2a1828] border border-[#6e7ca2]" />
                    <span className="w-2.5 h-2.5 bg-[#ffffff] border-2 border-[#2a1828] -ml-1" />
                  </div>
                ))}
              </div>

              {/* Scrollable notebook sheet content (hidden scrollbar, crisp dark ink) */}
              <div className="flex-1 overflow-y-auto pl-9 pr-3 sm:pl-11 sm:pr-5 py-3.5">
                {isRoleTab ? (
                  <div
                    key={`${activeRole}-${stepIdx}`}
                    className={`space-y-3 ${
                      flipDir === 'next' ? 'animate-page-next' : 'animate-page-prev'
                    }`}
                  >
                    {/* Notebook page header with pixel role stamp (no redundant role name next to avatar) */}
                    <div className="flex items-center justify-between gap-2 pb-2 border-b-2 border-[#2a1828]/25">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="p-0.5 border-2 border-[#2a1828]"
                          style={{ backgroundColor: currentTabMeta.bg, boxShadow: '2px 2px 0 #2a1828' }}
                        >
                          <RoleFace role={activeRole} scale={1} />
                        </div>
                        <div
                          className="text-sm sm:text-base font-bold uppercase tracking-wider"
                          style={{ color: currentTabMeta.dark }}
                        >
                          {story.subtitle}
                        </div>
                      </div>
                    </div>

                    {/* Pixel spotlight illustration clipped like a taped photo on the notebook */}
                    <div className="p-1 bg-[#ffffff] border-2 border-[#2a1828]" style={{ boxShadow: '3px 3px 0 #b8a878' }}>
                      <RoleSpotlight2D
                        traits={DEMO_TRAITS_BY_ROLE[activeRole]}
                        roleOverlay={activeRole}
                        gesturePulse={pulse}
                        accentHex={story.accentHex}
                      />
                    </div>

                    {/* Handwritten / ink rule block on ruled paper */}
                    <div className="relative p-3 bg-[#fffcf0]/85 border-2 border-[#2a1828]">
                      <div
                        className="text-xs sm:text-sm font-bold uppercase tracking-wider mb-1"
                        style={{ color: currentTabMeta.dark }}
                      >
                        {story.steps[stepIdx].heading}
                      </div>
                      <p className="text-sm sm:text-base font-medium text-[#1c1228] leading-snug">
                        {story.steps[stepIdx].body}
                      </p>
                      {/* Folded paper corner */}
                      <span
                        className="absolute right-0 bottom-0 w-3 h-3 border-t-2 border-l-2 border-[#2a1828]"
                        style={{ backgroundColor: currentTabMeta.bg }}
                      />
                    </div>

                    {/* Section tabs only (no Hoja 1/3, no Anterior/Siguiente) */}
                    <div className="flex justify-center gap-2 pt-1">
                      {story.steps.map((s, i) => (
                        <button
                          key={s.heading}
                          onClick={() => {
                            soundEngine.stepSwipe();
                            setFlipDir(i >= stepIdx ? 'next' : 'prev');
                            setStepIdx(i);
                            setPulse((p) => p + 1);
                          }}
                          className="pixel-btn px-3 py-1.5 text-xs sm:text-sm font-bold uppercase"
                          style={{
                            backgroundColor: i === stepIdx ? currentTabMeta.bg : '#f4e4b4',
                            color: '#1c1228'
                          }}
                        >
                          {s.heading}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div key="RONDAS" className="space-y-2.5 animate-page-next">
                    <div className="flex items-center justify-between pb-2 border-b-2 border-[#2a1828]/25">
                      <h3 className="text-base sm:text-lg font-bold uppercase text-[#1c1228]">
                        Rondas y condiciones de victoria
                      </h3>
                      <span className="px-2 py-0.5 bg-[#ffe278] border-2 border-[#2a1828] text-xs font-bold text-[#1c1228] uppercase">
                        Guía rápida
                      </span>
                    </div>

                    {FLOW_BLOCKS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <div
                          key={item.title}
                          onClick={() => soundEngine.clayTap()}
                          className="p-2.5 bg-[#fffcf0]/90 border-2 border-[#2a1828] cursor-pointer hover:bg-[#fff6c8] transition-colors"
                          style={{ boxShadow: '2px 2px 0 #c8b882' }}
                        >
                          <div className="flex items-center gap-2 mb-0.5">
                            <Icon className="w-4 h-4 text-[#8a4c16] shrink-0" />
                            <h4 className="text-sm font-bold text-[#1c1228] uppercase">
                              {item.title}
                            </h4>
                          </div>
                          <p className="text-sm text-[#2c223c] leading-snug">{item.desc}</p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT VERTICAL CARDSTOCK DIVIDER TABS (DESKTOP sm+) */}
          <nav
            aria-label="Separadores de la carpeta"
            className="hidden sm:flex flex-col justify-start gap-1.5 pt-4 -ml-[3px] z-20 shrink-0"
          >
            {FOLDER_TABS.map((tab) => {
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => selectTab(tab.id)}
                  className="relative flex items-center justify-center px-2 py-3 font-bold text-xs uppercase tracking-wider border-[3px] border-l-0 border-[#2a1828] transition-transform"
                  style={{
                    writingMode: 'vertical-rl',
                    textOrientation: 'mixed',
                    backgroundColor: isActive ? tab.bg : '#e8d094',
                    color: '#1c1228',
                    boxShadow: isActive
                      ? 'inset -2px 2px 0 rgba(255,255,255,0.5), 4px 3px 0 #070314'
                      : '2px 2px 0 #070314',
                    transform: isActive ? 'translateX(3px)' : 'translateX(0)'
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
};
