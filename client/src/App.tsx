import React, { useEffect } from 'react';
import { useGameStore } from './store/useGameStore';
import { VillageScene2D } from './scene/VillageScene2D';
import { HomeScreen, LobbyOverlay } from './components/HomeAndLobby';
import { GameHud } from './components/GameHud';
import { RoleStorytellingModal } from './components/RoleStorytellingModal';
import { RulesModal } from './components/RulesModal';
import { CinematicGalleryPreview } from './components/ResultCinematicOverlay';
import { AvatarTraits, PublicPlayer } from '../../shared/types';

const PREVIEW_TRAITS: AvatarTraits[] = [
  {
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
  {
    skinTone: '#e4b08c',
    bodyColor: '#2f6f4e',
    hairStyle: 'p2_despeinado',
    hairLabel: 'cabello corto despeinado',
    hairColor: 'castano_oscuro',
    hairColorLabel: 'castaño oscuro',
    headAccessory: 'gorro_verde',
    headLabel: 'gorro verde',
    faceFeature: 'lentes_negros',
    faceLabel: 'lentes negros',
    neckWear: 'sueter_verde',
    neckLabel: 'suéter verde'
  },
  {
    skinTone: '#f5d4bc',
    bodyColor: '#2d577a',
    hairStyle: 'p1_bob',
    hairLabel: 'melena bob',
    hairColor: 'rojizo',
    hairColorLabel: 'rojizo',
    headAccessory: 'corona_muerdago',
    headLabel: 'corona de muérdago',
    faceFeature: 'mejillas_rosadas',
    faceLabel: 'mejillas rosadas',
    neckWear: 'sueter_amarillo',
    neckLabel: 'suéter amarillo'
  },
  {
    skinTone: '#c98e6b',
    bodyColor: '#b8762e',
    hairStyle: 'p2_despeinado',
    hairLabel: 'cabello corto despeinado',
    hairColor: 'rubio',
    hairColorLabel: 'rubio',
    headAccessory: 'orejeras_azules',
    headLabel: 'orejeras azules',
    faceFeature: 'nariz_roja',
    faceLabel: 'nariz roja brillante',
    neckWear: 'sueter_azul',
    neckLabel: 'suéter azul'
  }
];

const HOME_PREVIEW_PLAYERS: PublicPlayer[] = PREVIEW_TRAITS.map((avatar, idx) => ({
  id: `preview-${idx}`,
  name: '',
  isHost: false,
  alive: true,
  connected: true,
  chatColor: '#f7c948',
  avatar,
  hasSubmittedClue: false,
  hasSubmittedNightAction: false,
  readyForNextPhase: false,
  eliminatedRound: null,
  spectatorEmojiUsedThisRound: false
}));

const GameApp: React.FC = () => {
  const {
    initSocket,
    room,
    rulesOpen,
    setRulesOpen,
    selectedPlayerId,
    setSelectedPlayerId,
    markReady
  } = useGameStore();

  useEffect(() => {
    initSocket();
  }, [initSocket]);

  // Keep ?sala= query param always synchronized with the active room code
  useEffect(() => {
    if (!room?.code) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get('sala') !== room.code) {
      url.searchParams.set('sala', room.code);
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    }
  }, [room?.code]);

  const mePlayer = room?.players.find((p) => p.id === room.me.playerId) || null;
  const highlightedId =
    room?.phase === 'MORNING_NARRATION' ? room.morningReport?.eliminatedPlayerId || null : null;

  return (
    <div className="relative w-full h-full min-h-screen bg-px-bg overflow-hidden">
      {/* Pure 2D (2px×2px, zero rotation) Circular Snowy Plaza centered around the Christmas tree (up to 20 players) */}
      <div className="fixed inset-0 z-0">
        <VillageScene2D
          players={room ? room.players : HOME_PREVIEW_PLAYERS}
          myPlayerId={room ? room.me.playerId : ''}
          phase={room ? room.phase : 'LOBBY'}
          selectedPlayerId={selectedPlayerId}
          highlightedPlayerId={highlightedId}
          onSelectPlayer={(id) => {
            if (!room) return;
            setSelectedPlayerId(id === selectedPlayerId ? null : id);
          }}
        />
      </div>

      {!room ? (
        <HomeScreen />
      ) : (
        <>
          <GameHud />
          {room.phase === 'LOBBY' && <LobbyOverlay />}
          {room.phase === 'ROLE_REVEAL' && mePlayer && (
            <RoleStorytellingModal room={room} mePlayer={mePlayer} onReady={markReady} />
          )}
        </>
      )}

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </div>
  );
};

export const App: React.FC = () => {
  const isAnimationPreview =
    new URLSearchParams(window.location.search).get('preview') === 'animations';
  return isAnimationPreview ? <CinematicGalleryPreview /> : <GameApp />;
};
