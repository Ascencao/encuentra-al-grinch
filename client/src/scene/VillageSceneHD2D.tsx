import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { RotateCcw, RotateCw } from 'lucide-react';
import { GamePhase, PublicPlayer, Role } from '../../../shared/types';
import { SpriteFacing } from './pixelArt2D';
import {
  getCharacterTexture3D,
  getCircularPlazaTexture,
  getGiftBoxTexture,
  getGlowDiscTexture,
  getLampPostTexture,
  getSnowValleyTexture,
  getSnowyPineTexture,
  getStonePathTexture,
  getTreeStarTexture,
  getTreeTierSideTexture,
  getTreeTierTopTexture,
  getTreeTrunkTexture
} from './hd2dTextures';
import { soundEngine } from '../audio/SoundEngine';

interface VillageSceneHD2DProps {
  players: PublicPlayer[];
  myPlayerId: string;
  phase: GamePhase;
  selectedPlayerId: string | null;
  highlightedPlayerId?: string | null;
  onSelectPlayer: (playerId: string) => void;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

const _tmpWorldPos = new THREE.Vector3();

/**
 * Cylindrical Y-axis billboard: always faces camera horizontally while staying upright.
 */
const PixelBillboard: React.FC<{
  position: [number, number, number];
  width: number;
  height: number;
  texture: THREE.Texture;
  opacity?: number;
  renderOrder?: number;
}> = ({ position, width, height, texture, opacity = 1, renderOrder = 0 }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => {
    if (!meshRef.current) return;
    meshRef.current.getWorldPosition(_tmpWorldPos);
    meshRef.current.rotation.y = Math.atan2(
      camera.position.x - _tmpWorldPos.x,
      camera.position.z - _tmpWorldPos.z
    );
  });

  return (
    <mesh
      ref={meshRef}
      position={[position[0], position[1] + height / 2, position[2]]}
      renderOrder={renderOrder}
    >
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial
        map={texture}
        transparent
        alphaTest={0.2}
        opacity={opacity}
        side={THREE.DoubleSide}
        toneMapped={false}
      />
    </mesh>
  );
};

/**
 * 4-Directional HD-2D V2 (44x64) Character standing in the circular snowy plaza.
 * Dynamically swaps between front, right, back, and left sprites as the user rotates 360°!
 */
const CharacterSprite3D: React.FC<{
  player: PublicPlayer;
  x: number;
  z: number;
  facingX: number;
  facingZ: number;
  isMe: boolean;
  isSelected: boolean;
  isHighlighted: boolean;
  roleOverlay: Role | null;
  index: number;
  onHoverChange: (hovered: boolean) => void;
  onSelect: () => void;
}> = ({
  player,
  x,
  z,
  facingX,
  facingZ,
  isMe,
  isSelected,
  isHighlighted,
  roleOverlay,
  index,
  onHoverChange,
  onSelect
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const spriteRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  const hopRef = useRef(0);
  const hoveredRef = useRef(false);
  const currentFacingRef = useRef<SpriteFacing>('front');
  const currentFrameRef = useRef<0 | 1 | 2>(0);

  const initialTex = useMemo(
    () =>
      getCharacterTexture3D(player.avatar, {
        alive: player.alive,
        roleOverlay,
        frame: 0,
        facing: 'front'
      }),
    [player.avatar, player.alive, roleOverlay]
  );

  // Sync texture immediately if avatar, alive status, or revealed role changes
  useEffect(() => {
    if (!matRef.current) return;
    matRef.current.map = getCharacterTexture3D(player.avatar, {
      alive: player.alive,
      roleOverlay,
      frame: currentFrameRef.current,
      facing: currentFacingRef.current
    });
    matRef.current.needsUpdate = true;
  }, [player.avatar, player.alive, roleOverlay]);

  useFrame(({ camera, clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();

    // Advance smooth click hop pulse
    let hopY = 0;
    if (hopRef.current > 0) {
      hopRef.current = Math.max(0, hopRef.current - dt * 2.2);
      hopY = Math.sin(easeOutCubic(hopRef.current) * Math.PI) * 0.45;
    }

    if (spriteRef.current) {
      // Face camera horizontally (crisp upright HD-2D billboard)
      spriteRef.current.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z);
      spriteRef.current.position.y = 1.28 + hopY + (hoveredRef.current ? 0.08 : 0);
    }

    // Compute exact 4-directional sprite facing relative to camera!
    const cx = camera.position.x - x;
    const cz = camera.position.z - z;
    const cLen = Math.hypot(cx, cz) || 1;
    const ncx = cx / cLen;
    const ncz = cz / cLen;

    const dot = facingX * ncx + facingZ * ncz;
    const crossY = facingX * ncz - facingZ * ncx;
    const angle = Math.atan2(crossY, dot);

    let nextFacing: SpriteFacing;
    if (Math.abs(angle) <= Math.PI / 4) {
      nextFacing = 'front';
    } else if (angle > Math.PI / 4 && angle <= (3 * Math.PI) / 4) {
      nextFacing = 'right';
    } else if (angle < -Math.PI / 4 && angle >= -(3 * Math.PI) / 4) {
      nextFacing = 'left';
    } else {
      nextFacing = 'back';
    }

    const nextFrame: 0 | 1 | 2 = !player.alive
      ? 0
      : hopRef.current > 0.1 || isSelected
      ? 2
      : Math.floor(t * 2 + index * 0.7) % 2 === 0
      ? 0
      : 1;

    if (
      matRef.current &&
      (nextFacing !== currentFacingRef.current || nextFrame !== currentFrameRef.current)
    ) {
      currentFacingRef.current = nextFacing;
      currentFrameRef.current = nextFrame;
      matRef.current.map = getCharacterTexture3D(player.avatar, {
        alive: player.alive,
        roleOverlay,
        frame: nextFrame,
        facing: nextFacing
      });
      matRef.current.needsUpdate = true;
    }
  });

  const ringColor = isSelected
    ? '#f7c948'
    : isHighlighted
    ? '#4cd964'
    : isMe
    ? '#3df2e6'
    : null;

  return (
    <group ref={groupRef} position={[x, 0, z]}>
      {/* Soft twilight ground shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <circleGeometry args={[0.68, 16]} />
        <meshBasicMaterial color="#273262" transparent opacity={0.48} depthWrite={false} />
      </mesh>

      {/* Active / Selected / Me crisp ring on snow */}
      {ringColor && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <ringGeometry args={[0.66, 0.86, 24]} />
          <meshBasicMaterial color={ringColor} toneMapped={false} />
        </mesh>
      )}

      {/* 44x64 Aspect-Matched Pixel Art Sprite Plane */}
      <mesh
        ref={spriteRef}
        position={[0, 1.28, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          hoveredRef.current = true;
          onHoverChange(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          hoveredRef.current = false;
          onHoverChange(false);
          document.body.style.cursor = 'default';
        }}
        onClick={(e) => {
          e.stopPropagation();
          hopRef.current = 1;
          soundEngine.clayTap();
          onSelect();
        }}
      >
        <planeGeometry args={[1.76, 2.56]} />
        <meshBasicMaterial
          ref={matRef}
          map={initialTex}
          transparent
          alphaTest={0.2}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      {/* Crisp native DOM nameplate (normal-case, body font, no strikethrough when dead) */}
      {player.name && (
        <Html
          position={[0, 2.75, 0]}
          center
          zIndexRange={[10, 0]}
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          <div
            style={{
              backgroundColor: !player.alive
                ? '#190e3d'
                : isSelected
                ? '#f7c948'
                : isMe
                ? '#3df2e6'
                : '#190e3d',
              color: !player.alive
                ? '#8db2e6'
                : isSelected || isMe
                ? '#070314'
                : '#e6f6ff',
              border: `2px solid ${isSelected || isMe ? '#070314' : '#6c3fd1'}`,
              boxShadow: '2px 2px 0 #070314'
            }}
            className="px-2.5 py-0.5 font-pixelBody text-sm font-medium normal-case tracking-normal whitespace-nowrap leading-tight"
          >
            {player.name}
            {isMe ? ' [Tú]' : ''}
            {!player.alive ? ' ✕' : ''}
          </div>
        </Html>
      )}
    </group>
  );
};

/**
 * True 3D multi-tiered pixel-art Christmas tree with distinct Front, Back, Left, Right, and Snowy Top faces,
 * 3D crossed pixel star, and 4 real 3D wrapped gift boxes around the base.
 */
const TREE_TIERS: Array<{ w: number; h: number; y: number; faceShift: number }> = [
  { w: 3.15, h: 0.72, y: 1.12, faceShift: 0 },
  { w: 2.65, h: 0.68, y: 1.78, faceShift: 1 },
  { w: 2.15, h: 0.64, y: 2.40, faceShift: 2 },
  { w: 1.66, h: 0.60, y: 2.98, faceShift: 3 },
  { w: 1.18, h: 0.54, y: 3.51, faceShift: 0 },
  { w: 0.72, h: 0.48, y: 3.98, faceShift: 1 }
];

const GIFTS_3D: Array<{
  pos: [number, number, number];
  size: [number, number, number];
  rotY: number;
  boxColor: string;
  ribbonColor: string;
}> = [
  { pos: [-1.25, 0.34, 0.85], size: [0.68, 0.62, 0.68], rotY: 0.25, boxColor: '#d8203a', ribbonColor: '#f7c948' },
  { pos: [1.18, 0.30, 0.92], size: [0.60, 0.54, 0.60], rotY: -0.32, boxColor: '#307ee0', ribbonColor: '#edf7ff' },
  { pos: [-1.10, 0.32, -0.98], size: [0.64, 0.58, 0.64], rotY: -0.18, boxColor: '#2ea464', ribbonColor: '#ff5868' },
  { pos: [1.22, 0.28, -0.88], size: [0.56, 0.50, 0.56], rotY: 0.4, boxColor: '#f7c948', ribbonColor: '#d8203a' }
];

const GiftBox3D: React.FC<(typeof GIFTS_3D)[number]> = ({
  pos,
  size,
  rotY,
  boxColor,
  ribbonColor
}) => {
  const sideTex = useMemo(() => getGiftBoxTexture(boxColor, ribbonColor, false), [boxColor, ribbonColor]);
  const topTex = useMemo(() => getGiftBoxTexture(boxColor, ribbonColor, true), [boxColor, ribbonColor]);

  return (
    <mesh position={pos} rotation={[0, rotY, 0]}>
      <boxGeometry args={size} />
      <meshBasicMaterial attach="material-0" map={sideTex} color="#dce8ff" toneMapped={false} />
      <meshBasicMaterial attach="material-1" map={sideTex} color="#ffffff" toneMapped={false} />
      <meshBasicMaterial attach="material-2" map={topTex} color="#ffffff" toneMapped={false} />
      <meshBasicMaterial attach="material-3" color="#0e071a" toneMapped={false} />
      <meshBasicMaterial attach="material-4" map={sideTex} color="#ffffff" toneMapped={false} />
      <meshBasicMaterial attach="material-5" map={sideTex} color="#cedcf7" toneMapped={false} />
    </mesh>
  );
};

const CentralChristmasTree: React.FC = () => {
  const [blink, setBlink] = useState<0 | 1>(0);
  useEffect(() => {
    const id = window.setInterval(() => setBlink((b) => (b === 0 ? 1 : 0)), 650);
    return () => window.clearInterval(id);
  }, []);

  const topTex = useMemo(() => getTreeTierTopTexture(), []);
  const trunkTex = useMemo(() => getTreeTrunkTexture(), []);
  const glowTex = useMemo(() => getGlowDiscTexture(), []);
  const starTex = useMemo(() => getTreeStarTexture(blink), [blink]);
  const sideTextures = useMemo(
    () =>
      ([0, 1, 2, 3] as const).map((v) => getTreeTierSideTexture(v, blink)),
    [blink]
  );

  return (
    <group position={[0, 0, 0]}>
      {/* Warm starlight pool & shadow on central stone medallion */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.032, 0]}>
        <planeGeometry args={[5.4, 5.4]} />
        <meshBasicMaterial map={glowTex} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.034, 0]}>
        <circleGeometry args={[1.95, 24]} />
        <meshBasicMaterial color="#1f2854" transparent opacity={0.45} depthWrite={false} />
      </mesh>

      {/* 3D Pixel Trunk */}
      <mesh position={[0, 0.48, 0]}>
        <boxGeometry args={[0.76, 0.96, 0.76]} />
        <meshBasicMaterial attach="material-0" map={trunkTex} color="#d6e2fa" toneMapped={false} />
        <meshBasicMaterial attach="material-1" map={trunkTex} color="#ffffff" toneMapped={false} />
        <meshBasicMaterial attach="material-2" color="#462214" toneMapped={false} />
        <meshBasicMaterial attach="material-3" color="#0e071a" toneMapped={false} />
        <meshBasicMaterial attach="material-4" map={trunkTex} color="#ffffff" toneMapped={false} />
        <meshBasicMaterial attach="material-5" map={trunkTex} color="#c8d6f0" toneMapped={false} />
      </mesh>

      {/* 6 True 3D Pixel-Textured Tiers (Front, Back, Left, Right, and Snowy Top faces) */}
      {TREE_TIERS.map((tier, idx) => {
        const s0 = sideTextures[(0 + tier.faceShift) % 4];
        const s1 = sideTextures[(1 + tier.faceShift) % 4];
        const s2 = sideTextures[(2 + tier.faceShift) % 4];
        const s3 = sideTextures[(3 + tier.faceShift) % 4];
        return (
          <mesh key={idx} position={[0, tier.y, 0]}>
            <boxGeometry args={[tier.w, tier.h, tier.w]} />
            <meshBasicMaterial attach="material-0" map={s1} color="#dce8ff" toneMapped={false} />
            <meshBasicMaterial attach="material-1" map={s3} color="#ffffff" toneMapped={false} />
            <meshBasicMaterial attach="material-2" map={topTex} color="#ffffff" toneMapped={false} />
            <meshBasicMaterial attach="material-3" color="#0e362c" toneMapped={false} />
            <meshBasicMaterial attach="material-4" map={s0} color="#ffffff" toneMapped={false} />
            <meshBasicMaterial attach="material-5" map={s2} color="#cedcf7" toneMapped={false} />
          </mesh>
        );
      })}

      {/* 3D Crossed Pixel Star on Top (visible with full volume from all 360° & above) */}
      <group position={[0, 4.65, 0]}>
        <mesh rotation={[0, 0, 0]}>
          <planeGeometry args={[1.05, 1.05]} />
          <meshBasicMaterial map={starTex} transparent alphaTest={0.2} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.05, 1.05]} />
          <meshBasicMaterial map={starTex} transparent alphaTest={0.2} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </group>

      {/* 4 True 3D Wrapped Gift Boxes tucked around the tree trunk */}
      {GIFTS_3D.map((gift, idx) => (
        <GiftBox3D key={idx} {...gift} />
      ))}
    </group>
  );
};

/**
 * Falling crisp 3D pixel snow particles drifting across the circular plaza.
 */
const FallingSnow3D: React.FC = () => {
  const count = 150;
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, speeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const spd = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = (Math.random() - 0.5) * 44;
      pos[i * 3 + 1] = Math.random() * 14 + 0.5;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 44;
      spd[i] = 1.0 + Math.random() * 1.4;
    }
    return { positions: pos, speeds: spd };
  }, []);

  useFrame(({ clock }, delta) => {
    if (!pointsRef.current) return;
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const attr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < count; i += 1) {
      arr[i * 3 + 1] -= speeds[i] * dt;
      arr[i * 3] += Math.sin(t * 0.8 + i) * 0.25 * dt;
      if (arr[i * 3 + 1] < 0.1) {
        arr[i * 3 + 1] = 14 + Math.random() * 2;
      }
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color="#edf7ff" size={0.14} sizeAttenuation transparent opacity={0.9} />
    </points>
  );
};

/**
 * Single smooth spotlight beam & snow glow pool tracking the active / hovered / selected player.
 */
const ActiveSpotlight3D: React.FC<{
  targetPos: [number, number];
  isNight: boolean;
}> = ({ targetPos, isNight }) => {
  const groupRef = useRef<THREE.Group>(null);
  const currentRef = useRef<[number, number]>([targetPos[0], targetPos[1]]);
  const glowTex = useMemo(() => getGlowDiscTexture(), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const ease = 1 - Math.exp(-dt * 5.5);
    currentRef.current[0] += (targetPos[0] - currentRef.current[0]) * ease;
    currentRef.current[1] += (targetPos[1] - currentRef.current[1]) * ease;
    if (groupRef.current) {
      groupRef.current.position.set(currentRef.current[0], 0, currentRef.current[1]);
    }
  });

  return (
    <group ref={groupRef} position={[targetPos[0], 0, targetPos[1]]}>
      {/* Illuminated snow pool */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.036, 0]}>
        <planeGeometry args={[3.6, 3.6]} />
        <meshBasicMaterial
          map={glowTex}
          color={isNight ? '#63f5eb' : '#ffe382'}
          transparent
          opacity={0.75}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {/* Subtle overhead light cone */}
      <mesh position={[0, 4.6, 0]}>
        <cylinderGeometry args={[0.35, 1.55, 9.2, 16, 1, true]} />
        <meshBasicMaterial
          color={isNight ? '#3df2e6' : '#f7c948'}
          transparent
          opacity={isNight ? 0.07 : 0.08}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
};

const FIXED_POLAR_ANGLE = Math.PI * 0.275;

/**
 * Orbit camera controller locked to a fixed elevated floor axis (pure 360° horizontal rotation,
 * zero vertical tilt into sky/horizon) with smooth 90-degree button nudges + free drag.
 */
const CameraRig: React.FC<{
  rotateRequestRef: React.MutableRefObject<number>;
}> = ({ rotateRequestRef }) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const targetAzimuthOffsetRef = useRef(0);

  useFrame((_, delta) => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;

    if (rotateRequestRef.current !== 0) {
      targetAzimuthOffsetRef.current += rotateRequestRef.current;
      rotateRequestRef.current = 0;
    }

    if (Math.abs(targetAzimuthOffsetRef.current) > 0.002) {
      const step = targetAzimuthOffsetRef.current * Math.min(1, delta * 7.5);
      targetAzimuthOffsetRef.current -= step;
      const offset = camera.position.clone().sub(ctrl.target);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), step);
      camera.position.copy(ctrl.target).add(offset);
    }

    ctrl.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      target={[0, 0.35, 0.65]}
      enableDamping
      dampingFactor={0.075}
      enablePan={false}
      minDistance={13.5}
      maxDistance={21.5}
      minPolarAngle={FIXED_POLAR_ANGLE}
      maxPolarAngle={FIXED_POLAR_ANGLE}
      rotateSpeed={0.75}
    />
  );
};

/**
 * Full 360° Pure Natural Circular Snowy Plaza + Radiating Paths + Snowy Pine Forest + Icy Mountains
 * (ZERO buildings, full-width snow ground, minimal starry aurora horizon)
 */
const NorthPolePlazaWorld: React.FC<{
  players: PublicPlayer[];
  myPlayerId: string;
  phase: GamePhase;
  selectedPlayerId: string | null;
  highlightedPlayerId: string | null;
  onSelectPlayer: (id: string) => void;
  rotateRequestRef: React.MutableRefObject<number>;
}> = ({
  players,
  myPlayerId,
  phase,
  selectedPlayerId,
  highlightedPlayerId,
  onSelectPlayer,
  rotateRequestRef
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const isNight = phase === 'NIGHT_ACTIONS';

  const snowValleyTex = useMemo(() => getSnowValleyTexture(), []);
  const circularPlazaTex = useMemo(() => getCircularPlazaTexture(), []);
  const stonePathTex = useMemo(() => getStonePathTexture(), []);
  const lampTex = useMemo(() => getLampPostTexture(), []);
  const glowTex = useMemo(() => getGlowDiscTexture(), []);
  const pine0Tex = useMemo(() => getSnowyPineTexture(0), []);
  const pine1Tex = useMemo(() => getSnowyPineTexture(1), []);

  // 4 radiating diagonal paths heading from the circular plaza straight into the forests & icy mountains
  const pathAngles = useMemo(
    () => [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75],
    []
  );

  // 4 vintage lampposts positioned cleanly between the radiating paths around the circular plaza
  const lamps = useMemo(() => {
    const r = 7.45;
    return [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].map((a) => ({
      x: Math.cos(a) * r,
      z: Math.sin(a) * r
    }));
  }, []);

  // 46 dense snowy forest pines ringing the valley in 360°, leaving clear corridors for the 4 paths!
  const forestPines = useMemo(() => {
    const list: Array<{ x: number; z: number; scale: number; variant: 0 | 1 }> = [];
    const rings = [
      { r: 11.4, count: 16, phaseOff: 0.1 },
      { r: 16.5, count: 20, phaseOff: 0.22 },
      { r: 22.8, count: 24, phaseOff: 0.05 }
    ];
    rings.forEach((ring, ri) => {
      for (let i = 0; i < ring.count; i += 1) {
        const a = (i / ring.count) * Math.PI * 2 + ring.phaseOff;
        // Keep clean snow path corridors along the 4 diagonal paths
        const nearPath = pathAngles.some((pa) => {
          const diff = Math.atan2(Math.sin(a - pa), Math.cos(a - pa));
          return Math.abs(diff) < (ri === 0 ? 0.22 : 0.14);
        });
        if (nearPath) continue;
        const jitterR = ((i * 19 + ri * 7) % 11) * 0.18 - 0.9;
        const rr = ring.r + jitterR;
        const scale = 0.88 + ((i * 13 + ri * 5) % 7) * 0.06;
        list.push({
          x: Math.cos(a) * rr,
          z: Math.sin(a) * rr,
          scale,
          variant: (i + ri) % 2 === 0 ? 0 : 1
        });
      }
    });
    return list;
  }, [pathAngles]);

  // Position players evenly in a circle around the central Christmas tree facing inward!
  const positionedPlayers = useMemo(() => {
    const count = players.length;
    if (count === 0) return [];
    const radius = count > 8 ? 5.65 : 4.95;
    return players.map((player, idx) => {
      // Offset angle so nobody starts hidden directly behind the central tree at 12 o'clock!
      const angle = -Math.PI * 0.72 + (idx / count) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      // Inward unit vector pointing from character toward center (0, 0)
      const len = Math.hypot(x, z) || 1;
      return {
        player,
        x,
        z,
        facingX: -x / len,
        facingZ: -z / len
      };
    });
  }, [players]);

  const focusId = hoveredId || selectedPlayerId || myPlayerId || highlightedPlayerId;
  const focused = positionedPlayers.find((p) => p.player.id === focusId);
  const spotTarget: [number, number] = focused ? [focused.x, focused.z] : [0, 0];

  return (
    <>
      <color attach="background" args={[isNight ? '#6f89bd' : '#a8c8ec']} />

      {/* Full-width continuous twilight snowy forest floor (100% edge-to-edge, fixed floor axis) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[140, 140]} />
        <meshBasicMaterial
          map={snowValleyTex}
          color={isNight ? '#829ed2' : '#ffffff'}
          toneMapped={false}
        />
      </mesh>

      {/* 4 Radiating snowy stone paths leading out into the pine forests */}
      {pathAngles.map((a, idx) => {
        const pathLen = 30;
        const centerDist = 7.4 + pathLen / 2;
        return (
          <mesh
            key={idx}
            rotation={[-Math.PI / 2, 0, -a + Math.PI / 2]}
            position={[Math.cos(a) * centerDist, 0.015, Math.sin(a) * centerDist]}
          >
            <planeGeometry args={[2.3, pathLen]} />
            <meshBasicMaterial
              map={stonePathTex}
              color={isNight ? '#849dcd' : '#ffffff'}
              toneMapped={false}
            />
          </mesh>
        );
      })}

      {/* Circular Snowy Cobblestone Plaza in Center */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.022, 0]}>
        <planeGeometry args={[16.2, 16.2]} />
        <meshBasicMaterial
          map={circularPlazaTex}
          color={isNight ? '#849dcd' : '#ffffff'}
          transparent
          alphaTest={0.2}
          toneMapped={false}
        />
      </mesh>

      {/* 360° Snowy Pine Forest surrounding the plaza & flanking the paths */}
      {forestPines.map((p, idx) => (
        <group key={`pine-${idx}`} position={[p.x, 0, p.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
            <circleGeometry args={[1.05 * p.scale, 14]} />
            <meshBasicMaterial color="#34467c" transparent opacity={0.4} depthWrite={false} />
          </mesh>
          <PixelBillboard
            position={[0, 0, 0]}
            width={2.5 * p.scale}
            height={3.55 * p.scale}
            texture={p.variant === 0 ? pine0Tex : pine1Tex}
          />
        </group>
      ))}

      {/* 4 Vintage Lampposts around the circular plaza casting golden dither pools */}
      {lamps.map((l, idx) => (
        <group key={`lamp-${idx}`} position={[l.x, 0, l.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
            <planeGeometry args={[4.2, 4.2]} />
            <meshBasicMaterial map={glowTex} transparent depthWrite={false} toneMapped={false} />
          </mesh>
          <PixelBillboard position={[0, 0, 0]} width={1.25} height={2.95} texture={lampTex} />
        </group>
      ))}

      {/* Giant Central Snowy Christmas Tree + Gifts */}
      <CentralChristmasTree />

      {/* Single Smooth Overhead Spotlight following active / hovered / selected player */}
      <ActiveSpotlight3D targetPos={spotTarget} isNight={isNight} />

      {/* 4-Directional V2 44x64 Characters arranged in a circle facing the central tree */}
      {positionedPlayers.map(({ player, x, z, facingX, facingZ }, idx) => (
        <CharacterSprite3D
          key={player.id}
          player={player}
          x={x}
          z={z}
          facingX={facingX}
          facingZ={facingZ}
          isMe={player.id === myPlayerId}
          isSelected={player.id === selectedPlayerId}
          isHighlighted={player.id === highlightedPlayerId}
          roleOverlay={phase === 'GAME_OVER' ? player.revealedRole || null : null}
          index={idx}
          onHoverChange={(h) => setHoveredId(h ? player.id : (prev) => (prev === player.id ? null : prev))}
          onSelect={() => onSelectPlayer(player.id)}
        />
      ))}

      {/* Crisp falling snow particles */}
      <FallingSnow3D />

      {/* Smooth 360° Elevated Camera Orbit */}
      <CameraRig rotateRequestRef={rotateRequestRef} />
    </>
  );
};

export const VillageSceneHD2D: React.FC<VillageSceneHD2DProps> = ({
  players,
  myPlayerId,
  phase,
  selectedPlayerId,
  highlightedPlayerId = null,
  onSelectPlayer
}) => {
  const rotateRequestRef = useRef(0);

  return (
    <div className="w-full h-full relative">
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 12.6, 14.8], fov: 34, near: 0.5, far: 120 }}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <NorthPolePlazaWorld
          players={players}
          myPlayerId={myPlayerId}
          phase={phase}
          selectedPlayerId={selectedPlayerId}
          highlightedPlayerId={highlightedPlayerId}
          onSelectPlayer={onSelectPlayer}
          rotateRequestRef={rotateRequestRef}
        />
      </Canvas>

      {/* Compact 360° quick-rotate controls tucked neatly below the top-left badge */}
      <div className="fixed top-16 left-3 z-20 flex items-center gap-1.5 pointer-events-auto">
        <button
          type="button"
          onClick={() => {
            soundEngine.stepSwipe();
            rotateRequestRef.current -= Math.PI / 2;
          }}
          className="pixel-btn p-1.5 bg-px-panel text-px-ice hover:text-px-gold"
          title="Rotar plaza a la izquierda"
          aria-label="Rotar plaza a la izquierda"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            soundEngine.stepSwipe();
            rotateRequestRef.current += Math.PI / 2;
          }}
          className="pixel-btn p-1.5 bg-px-panel text-px-ice hover:text-px-gold"
          title="Rotar plaza a la derecha"
          aria-label="Rotar plaza a la derecha"
        >
          <RotateCw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
