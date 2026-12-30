import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Billboard, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { AvatarTraits, GamePhase, PublicPlayer, Role } from '../../../shared/types';
import { PixelAvatar3D } from './PixelAvatar3D';
import {
  getCabinWallTexture,
  getCobblestoneTexture,
  getPixelChristmasTreeTexture,
  getPixelLampTexture,
  getPixelPineTexture,
  getPixelSnowmanTexture,
  getSkyMountainsTexture,
  getSnowGroundTexture,
  getSnowRoofTexture
} from './pixelArtAssets';

/**
 * Single theatrical key spotlight with smooth ease-in-out target gliding.
 */
const SingleKeySpotlight: React.FC<{
  targetPos: [number, number, number];
  isNight: boolean;
}> = ({ targetPos, isNight }) => {
  const lightRef = useRef<THREE.SpotLight>(null);
  const targetObj = useMemo(() => new THREE.Object3D(), []);
  const warmColor = useMemo(() => new THREE.Color('#ffe7a8'), []);
  const nightColor = useMemo(() => new THREE.Color('#9ec4ff'), []);

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05);
    targetObj.position.x = THREE.MathUtils.damp(targetObj.position.x, targetPos[0], 4.2, dt);
    targetObj.position.y = THREE.MathUtils.damp(targetObj.position.y, targetPos[1] + 0.85, 4.2, dt);
    targetObj.position.z = THREE.MathUtils.damp(targetObj.position.z, targetPos[2], 4.2, dt);

    if (lightRef.current) {
      lightRef.current.color.lerp(isNight ? nightColor : warmColor, dt * 2.4);
      lightRef.current.intensity = THREE.MathUtils.damp(
        lightRef.current.intensity,
        isNight ? 135 : 185,
        3.5,
        dt
      );
      lightRef.current.angle = THREE.MathUtils.damp(
        lightRef.current.angle,
        isNight ? 0.62 : 0.86,
        3.5,
        dt
      );
      lightRef.current.target = targetObj;
      lightRef.current.target.updateMatrixWorld();
    }
  });

  return (
    <>
      <primitive object={targetObj} />
      <ambientLight intensity={isNight ? 0.24 : 0.42} color="#6d649c" />
      <spotLight
        ref={lightRef}
        position={[0, 11.5, 5.5]}
        intensity={185}
        angle={0.85}
        penumbra={0.55}
        decay={1.25}
        distance={38}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0001}
        shadow-normalBias={0.04}
      />
    </>
  );
};

/** Crisp square pixel snowfall drifting softly across the village */
const PixelSnowfall: React.FC<{ count?: number; area?: number }> = ({ count = 130, area = 24 }) => {
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      arr[i * 3] = (Math.random() - 0.5) * area;
      arr[i * 3 + 1] = Math.random() * 11;
      arr[i * 3 + 2] = (Math.random() - 0.5) * area;
    }
    return arr;
  }, [count, area]);

  useFrame((_state, delta) => {
    if (!pointsRef.current) return;
    const pos = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const dt = Math.min(delta, 0.05);
    for (let i = 0; i < count; i += 1) {
      let y = pos.getY(i) - dt * (0.65 + (i % 4) * 0.14);
      const x = pos.getX(i) + Math.sin(y * 1.1 + i) * dt * 0.18;
      if (y < 0.05) y = 10.5;
      pos.setY(i, y);
      pos.setX(i, x);
    }
    pos.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color="#d9f0ff" size={0.14} transparent opacity={0.9} sizeAttenuation />
    </points>
  );
};

/** 3D Pixel Art Christmas Village Cabin with glowing windows and rising pixel chimney smoke */
const PixelCabin3D: React.FC<{
  position: [number, number, number];
  rotationY: number;
  variant: 0 | 1 | 2;
}> = ({ position, rotationY, variant }) => {
  const wallTex = useMemo(() => getCabinWallTexture(variant), [variant]);
  const roofTex = useMemo(() => getSnowRoofTexture(), []);
  const smoke1Ref = useRef<THREE.Mesh>(null);
  const smoke2Ref = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime + position[0] * 0.3;
    if (smoke1Ref.current) {
      const cycle = (t * 0.45) % 1;
      smoke1Ref.current.position.y = 3.8 + cycle * 1.4;
      smoke1Ref.current.position.x = 0.85 + Math.sin(t * 2) * 0.08;
      const s = 0.25 + cycle * 0.2;
      smoke1Ref.current.scale.set(s, s, s);
    }
    if (smoke2Ref.current) {
      const cycle = (t * 0.45 + 0.5) % 1;
      smoke2Ref.current.position.y = 3.8 + cycle * 1.4;
      smoke2Ref.current.position.x = 0.85 + Math.cos(t * 2) * 0.08;
      const s = 0.22 + cycle * 0.22;
      smoke2Ref.current.scale.set(s, s, s);
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Main cabin walls */}
      <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 2.7, 2.8]} />
        <meshStandardMaterial
          map={wallTex}
          emissive="#f7c948"
          emissiveMap={wallTex}
          emissiveIntensity={0.22}
          roughness={0.9}
        />
      </mesh>
      {/* Pitched snowy pixel roof */}
      <mesh position={[0, 3.25, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
        <coneGeometry args={[2.75, 1.4, 4]} />
        <meshStandardMaterial map={roofTex} roughness={0.92} />
      </mesh>
      {/* Chimney */}
      <mesh position={[0.85, 3.35, -0.4]} castShadow>
        <boxGeometry args={[0.52, 1.15, 0.52]} />
        <meshStandardMaterial color="#3b3063" roughness={0.9} />
      </mesh>
      {/* Animated pixel smoke cubes */}
      <mesh ref={smoke1Ref} position={[0.85, 4.1, -0.4]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#d9f0ff" transparent opacity={0.45} />
      </mesh>
      <mesh ref={smoke2Ref} position={[0.85, 4.6, -0.4]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#7fa6cc" transparent opacity={0.35} />
      </mesh>
    </group>
  );
};

/** Full 360-degree Pixel Art Christmas Village environment */
const ChristmasVillageEnvironment: React.FC = () => {
  const cobbleTex = useMemo(() => getCobblestoneTexture(), []);
  const snowTex = useMemo(() => getSnowGroundTexture(), []);
  const centerTreeTex = useMemo(() => getPixelChristmasTreeTexture(), []);
  const pineTex = useMemo(() => getPixelPineTexture(), []);
  const lampTex = useMemo(() => getPixelLampTexture(), []);
  const snowmanTex = useMemo(() => getPixelSnowmanTexture(), []);
  const skyTex = useMemo(() => getSkyMountainsTexture(), []);

  const cabins: Array<{ pos: [number, number, number]; rot: number; variant: 0 | 1 | 2 }> = useMemo(
    () => [
      { pos: [-7.4, 0, -6.4], rot: 0.65, variant: 0 },
      { pos: [0, 0, -9.2], rot: 0, variant: 1 },
      { pos: [7.4, 0, -6.4], rot: -0.65, variant: 2 },
      { pos: [9.0, 0, 2.2], rot: -1.75, variant: 0 },
      { pos: [-9.0, 0, 2.2], rot: 1.75, variant: 2 },
      { pos: [-6.2, 0, 8.2], rot: 2.45, variant: 1 }
    ],
    []
  );

  const lamps: Array<[number, number, number]> = useMemo(
    () => [
      [-4.9, 0, -4.9],
      [4.9, 0, -4.9],
      [5.4, 0, 2.6],
      [-5.4, 0, 2.6],
      [0, 0, -5.6],
      [3.8, 0, 5.4]
    ],
    []
  );

  const pines: Array<{ pos: [number, number, number]; scale: number }> = useMemo(
    () => [
      { pos: [-4.2, 0, -8.5], scale: 1.15 },
      { pos: [4.2, 0, -8.5], scale: 1.2 },
      { pos: [-11.2, 0, -3.4], scale: 1.35 },
      { pos: [11.2, 0, -3.4], scale: 1.3 },
      { pos: [-10.8, 0, 6.2], scale: 1.25 },
      { pos: [10.6, 0, 6.4], scale: 1.25 },
      { pos: [5.8, 0, 9.4], scale: 1.15 },
      { pos: [0.5, 0, 10.6], scale: 1.3 },
      { pos: [-12.5, 0, -8.5], scale: 1.45 },
      { pos: [12.5, 0, -8.5], scale: 1.45 },
      { pos: [-3.2, 0, -12.2], scale: 1.5 },
      { pos: [3.2, 0, -12.2], scale: 1.5 },
      { pos: [-8.5, 0, -11.5], scale: 1.4 },
      { pos: [8.5, 0, -11.5], scale: 1.4 },
      { pos: [-13.0, 0, 1.0], scale: 1.4 },
      { pos: [13.0, 0, 1.0], scale: 1.4 }
    ],
    []
  );

  const fences: Array<{ pos: [number, number, number]; rotY: number }> = useMemo(
    () => [
      { pos: [-2.6, 0, -6.2], rotY: 0 },
      { pos: [2.6, 0, -6.2], rotY: 0 },
      { pos: [-6.4, 0, -2.0], rotY: Math.PI / 2 },
      { pos: [6.4, 0, -2.0], rotY: Math.PI / 2 },
      { pos: [-6.4, 0, 4.6], rotY: Math.PI / 2 },
      { pos: [6.4, 0, 4.6], rotY: Math.PI / 2 }
    ],
    []
  );

  return (
    <group>
      {/* 360° Pixel Night Sky & Distant Snowy Mountains Backdrop */}
      <mesh position={[0, 4.2, 0]}>
        <cylinderGeometry args={[21, 21, 14, 32, 1, true]} />
        <meshBasicMaterial map={skyTex} side={THREE.BackSide} fog={false} />
      </mesh>

      {/* Continuous outer snowfield ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[46, 46]} />
        <meshStandardMaterial map={snowTex} roughness={0.95} />
      </mesh>

      {/* Central Pixel Cobblestone Plaza (square 16-bit plaza) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow>
        <planeGeometry args={[11.2, 11.2]} />
        <meshStandardMaterial map={cobbleTex} roughness={0.9} />
      </mesh>

      {/* Snowy stone curb border around plaza */}
      {[
        [0, 0.06, -5.7, 11.6, 0.14, 0.28],
        [0, 0.06, 5.7, 11.6, 0.14, 0.28],
        [-5.7, 0.06, 0, 0.28, 0.14, 11.4],
        [5.7, 0.06, 0, 0.28, 0.14, 11.4]
      ].map(([x, y, z, w, h, d], i) => (
        <mesh key={i} position={[x, y, z]} receiveShadow castShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color="#5b4b8a" roughness={0.9} />
        </mesh>
      ))}

      {/* Cobblestone walkways connecting cabins */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, -7.2]} receiveShadow>
        <planeGeometry args={[2.2, 3.6]} />
        <meshStandardMaterial map={cobbleTex} roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[7.0, 0.003, 2.2]} receiveShadow>
        <planeGeometry args={[3.2, 2.0]} />
        <meshStandardMaterial map={cobbleTex} roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-7.0, 0.003, 2.2]} receiveShadow>
        <planeGeometry args={[3.2, 2.0]} />
        <meshStandardMaterial map={cobbleTex} roughness={0.9} />
      </mesh>

      {/* Centerpiece Pixel Christmas Tree + Gifts */}
      <Billboard position={[0, 1.9, 0]}>
        <mesh castShadow>
          <planeGeometry args={[2.8, 3.8]} />
          <meshStandardMaterial
            map={centerTreeTex}
            emissive="#f7c948"
            emissiveMap={centerTreeTex}
            emissiveIntensity={0.22}
            transparent
            alphaTest={0.5}
            side={THREE.DoubleSide}
          />
        </mesh>
      </Billboard>

      {/* 6 Christmas Village Cabins */}
      {cabins.map((c, idx) => (
        <PixelCabin3D key={idx} position={c.pos} rotationY={c.rot} variant={c.variant} />
      ))}

      {/* Perimeter Pixel Streetlamps */}
      {lamps.map(([x, y, z], idx) => (
        <Billboard key={idx} position={[x, y + 1.35, z]}>
          <mesh castShadow>
            <planeGeometry args={[1.35, 2.7]} />
            <meshStandardMaterial
              map={lampTex}
              emissive="#f7c948"
              emissiveMap={lampTex}
              emissiveIntensity={0.48}
              transparent
              alphaTest={0.5}
              side={THREE.DoubleSide}
            />
          </mesh>
        </Billboard>
      ))}

      {/* Pixel Snowmen */}
      <Billboard position={[-3.9, 0.9, -4.2]}>
        <mesh castShadow>
          <planeGeometry args={[1.4, 1.8]} />
          <meshStandardMaterial map={snowmanTex} transparent alphaTest={0.5} side={THREE.DoubleSide} />
        </mesh>
      </Billboard>
      <Billboard position={[4.5, 0.9, 4.4]}>
        <mesh castShadow>
          <planeGeometry args={[1.3, 1.7]} />
          <meshStandardMaterial map={snowmanTex} transparent alphaTest={0.5} side={THREE.DoubleSide} />
        </mesh>
      </Billboard>

      {/* Wooden Pixel Fences */}
      {fences.map((f, idx) => (
        <group key={idx} position={f.pos} rotation={[0, f.rotY, 0]}>
          <mesh position={[-0.7, 0.35, 0]} castShadow>
            <boxGeometry args={[0.16, 0.72, 0.16]} />
            <meshStandardMaterial color="#6e3d28" roughness={0.9} />
          </mesh>
          <mesh position={[0.7, 0.35, 0]} castShadow>
            <boxGeometry args={[0.16, 0.72, 0.16]} />
            <meshStandardMaterial color="#6e3d28" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.52, 0]} castShadow>
            <boxGeometry args={[1.7, 0.14, 0.12]} />
            <meshStandardMaterial color="#8f5236" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[1.7, 0.14, 0.12]} />
            <meshStandardMaterial color="#8f5236" roughness={0.9} />
          </mesh>
          {/* Snow strip on top fence rail */}
          <mesh position={[0, 0.61, 0]}>
            <boxGeometry args={[1.72, 0.06, 0.14]} />
            <meshStandardMaterial color="#d9f0ff" roughness={0.95} />
          </mesh>
        </group>
      ))}

      {/* Parked Pixel Sleigh */}
      <group position={[5.8, 0.32, -1.8]} rotation={[0, -0.5, 0]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <boxGeometry args={[1.5, 0.52, 0.95]} />
          <meshStandardMaterial color="#e83b4a" roughness={0.85} />
        </mesh>
        <mesh position={[-0.65, 0.52, 0]} castShadow>
          <boxGeometry args={[0.22, 0.45, 0.95]} />
          <meshStandardMaterial color="#f7c948" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.18, 0.44]}>
          <boxGeometry args={[1.85, 0.1, 0.1]} />
          <meshStandardMaterial color="#f7c948" roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.18, -0.44]}>
          <boxGeometry args={[1.85, 0.1, 0.1]} />
          <meshStandardMaterial color="#f7c948" roughness={0.75} />
        </mesh>
      </group>

      {/* Layered Pixel Pine Forest */}
      {pines.map((p, idx) => (
        <Billboard key={idx} position={[p.pos[0], 1.65 * p.scale, p.pos[2]]}>
          <mesh castShadow>
            <planeGeometry args={[2.2 * p.scale, 3.3 * p.scale]} />
            <meshStandardMaterial
              map={pineTex}
              transparent
              alphaTest={0.5}
              roughness={0.9}
              side={THREE.DoubleSide}
            />
          </mesh>
        </Billboard>
      ))}
    </group>
  );
};

interface VillageScene3DProps {
  players: PublicPlayer[];
  myPlayerId: string;
  phase: GamePhase;
  selectedPlayerId: string | null;
  highlightedPlayerId?: string | null;
  onSelectPlayer: (playerId: string) => void;
}

export const VillageScene3D: React.FC<VillageScene3DProps> = ({
  players,
  myPlayerId,
  phase,
  selectedPlayerId,
  highlightedPlayerId = null,
  onSelectPlayer
}) => {
  const isNight = phase === 'NIGHT_ACTIONS';

  const playerPositions = useMemo(() => {
    const radius = Math.max(2.9, Math.min(4.4, 2.5 + players.length * 0.2));
    return players.map((p, idx) => {
      const angle = (idx / Math.max(1, players.length)) * Math.PI * 2 + Math.PI / 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      return { player: p, pos: [x, 0, z] as [number, number, number] };
    });
  }, [players]);

  const spotlightTarget = useMemo<[number, number, number]>(() => {
    const focusId = selectedPlayerId || highlightedPlayerId;
    if (focusId) {
      const match = playerPositions.find((item) => item.player.id === focusId);
      if (match) return match.pos;
    }
    return [0, 0.7, 0];
  }, [selectedPlayerId, highlightedPlayerId, playerPositions]);

  return (
    <div className="w-full h-full relative">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0, 5.4, 10.6], fov: 44 }}
        gl={{ antialias: false }}
      >
        <color attach="background" args={[isNight ? '#090616' : '#0f0b1e']} />
        <fog attach="fog" args={[isNight ? '#090616' : '#0f0b1e', 14, 28]} />

        <SingleKeySpotlight targetPos={spotlightTarget} isNight={isNight} />
        <PixelSnowfall count={130} area={24} />
        <ChristmasVillageEnvironment />

        {playerPositions.map(({ player, pos }) => (
          <PixelAvatar3D
            key={player.id}
            traits={player.avatar}
            position={pos}
            name={player.name}
            alive={player.alive}
            isMe={player.id === myPlayerId}
            selected={player.id === selectedPlayerId}
            highlighted={player.id === highlightedPlayerId}
            roleOverlay={phase === 'GAME_OVER' ? player.revealedRole || null : null}
            onSelect={() => onSelectPlayer(player.id)}
          />
        ))}

        <OrbitControls
          target={[0, 1.1, 0]}
          enablePan={false}
          enableDamping
          dampingFactor={0.07}
          minDistance={5.8}
          maxDistance={15.5}
          minPolarAngle={0.42}
          maxPolarAngle={Math.PI / 2.2}
        />
      </Canvas>
    </div>
  );
};

/**
 * Dedicated HD-2D Pixel Art stage with single spotlight used in Role Storytelling & Rules.
 */
export const RoleSpotlightCanvas: React.FC<{
  traits: AvatarTraits;
  roleOverlay: Role | null;
  gesturePulse: number;
  accentHex?: string;
}> = ({ traits, roleOverlay, gesturePulse, accentHex = '#f7c948' }) => {
  const cobbleTex = useMemo(() => getCobblestoneTexture(), []);
  const lampTex = useMemo(() => getPixelLampTexture(), []);
  const pineTex = useMemo(() => getPixelPineTexture(), []);

  return (
    <div
      className="w-full h-48 sm:h-52 bg-px-bg relative overflow-hidden"
      style={{ border: '2px solid #5b4b8a', boxShadow: 'inset 2px 2px 0 #070510' }}
    >
      <Canvas shadows dpr={[1, 1.5]} camera={{ position: [0, 1.45, 4.1], fov: 36 }} gl={{ antialias: false }}>
        <color attach="background" args={['#0f0b1e']} />
        <ambientLight intensity={0.32} color="#6d649c" />
        {/* Single dramatic key spotlight */}
        <spotLight
          position={[1.5, 5.2, 3.4]}
          intensity={130}
          angle={0.55}
          penumbra={0.6}
          decay={1.35}
          color="#ffe7a8"
          castShadow
          shadow-normalBias={0.04}
        />
        <PixelSnowfall count={40} area={8} />

        {/* Square Pixel Cobblestone Stage */}
        <mesh position={[0, -0.15, 0]} receiveShadow>
          <boxGeometry args={[2.8, 0.3, 2.8]} />
          <meshStandardMaterial map={cobbleTex} roughness={0.9} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
          <planeGeometry args={[1.6, 1.6]} />
          <meshStandardMaterial color={accentHex} emissive={accentHex} emissiveIntensity={0.45} />
        </mesh>

        {/* Mini backdrop props for rich staging */}
        <Billboard position={[-1.45, 1.25, -0.8]}>
          <mesh>
            <planeGeometry args={[1.1, 2.2]} />
            <meshStandardMaterial
              map={lampTex}
              emissive="#f7c948"
              emissiveMap={lampTex}
              emissiveIntensity={0.45}
              transparent
              alphaTest={0.5}
            />
          </mesh>
        </Billboard>
        <Billboard position={[1.5, 1.2, -1.0]}>
          <mesh>
            <planeGeometry args={[1.5, 2.3]} />
            <meshStandardMaterial map={pineTex} transparent alphaTest={0.5} />
          </mesh>
        </Billboard>

        <PixelAvatar3D
          traits={traits}
          position={[0, 0, 0]}
          roleOverlay={roleOverlay}
          gesturePulse={gesturePulse}
          showLabel={false}
          scale={1.05}
        />

        <OrbitControls
          target={[0, 1.08, 0]}
          enableZoom={false}
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          minPolarAngle={1.05}
          maxPolarAngle={1.45}
          minAzimuthAngle={-0.65}
          maxAzimuthAngle={0.65}
        />
      </Canvas>
    </div>
  );
};
