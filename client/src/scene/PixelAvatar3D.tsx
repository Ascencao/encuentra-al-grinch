import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, Html } from '@react-three/drei';
import * as THREE from 'three';
import { AvatarTraits, Role } from '../../../shared/types';
import { getPixelAvatarTexture } from './pixelArtAssets';
import { soundEngine } from '../audio/SoundEngine';

interface PixelAvatar3DProps {
  traits: AvatarTraits;
  position?: [number, number, number];
  name?: string;
  alive?: boolean;
  selected?: boolean;
  highlighted?: boolean;
  isMe?: boolean;
  roleOverlay?: Role | null;
  gesturePulse?: number;
  showLabel?: boolean;
  scale?: number;
  onSelect?: () => void;
}

export const PixelAvatar3D: React.FC<PixelAvatar3DProps> = ({
  traits,
  position = [0, 0, 0],
  name,
  alive = true,
  selected = false,
  highlighted = false,
  isMe = false,
  roleOverlay = null,
  gesturePulse = 0,
  showLabel = true,
  scale = 1,
  onSelect
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const spriteGroupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const [animFrame, setAnimFrame] = useState<0 | 1>(0);
  const frameAccumRef = useRef(0);
  const pulseTimeRef = useRef(0);
  const lastPulsePropRef = useRef(gesturePulse);

  const phaseOffset = useMemo(() => Math.abs((position[0] * 1.3 + position[2] * 2.1) % 1.0), [position]);

  const texFrame0 = useMemo(
    () => getPixelAvatarTexture(traits, { alive, roleOverlay, frame: 0 }),
    [traits, alive, roleOverlay]
  );
  const texFrame1 = useMemo(
    () => getPixelAvatarTexture(traits, { alive, roleOverlay, frame: 1 }),
    [traits, alive, roleOverlay]
  );

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05);

    if (gesturePulse !== lastPulsePropRef.current) {
      lastPulsePropRef.current = gesturePulse;
      pulseTimeRef.current = 1.0;
    }
    if (pulseTimeRef.current > 0) {
      pulseTimeRef.current = Math.max(0, pulseTimeRef.current - dt * 2.1);
    }

    // Crisp 2-frame pixel art idle/gesture cadence
    if (alive) {
      frameAccumRef.current += dt * (hovered || selected || pulseTimeRef.current > 0 ? 3.8 : 1.7);
      const nextFrame: 0 | 1 = Math.floor(frameAccumRef.current + phaseOffset * 2) % 2 === 0 ? 0 : 1;
      if (nextFrame !== animFrame) {
        setAnimFrame(nextFrame);
      }
    }

    // Ease-in-out damped lift and gentle spring settle on gesture
    const hop = Math.sin(pulseTimeRef.current * Math.PI) * 0.24;
    const targetY = position[1] + (selected ? 0.14 : hovered ? 0.08 : 0) + hop;
    const targetScaleY = (hovered || selected ? 1.06 : 1) + Math.sin(pulseTimeRef.current * Math.PI) * 0.1;
    const targetScaleX = (hovered || selected ? 1.04 : 1) - Math.sin(pulseTimeRef.current * Math.PI) * 0.05;

    if (rootRef.current) {
      rootRef.current.position.y = THREE.MathUtils.damp(rootRef.current.position.y, targetY, 7, dt);
    }
    if (spriteGroupRef.current) {
      spriteGroupRef.current.scale.y = THREE.MathUtils.damp(spriteGroupRef.current.scale.y, targetScaleY, 8, dt);
      spriteGroupRef.current.scale.x = THREE.MathUtils.damp(spriteGroupRef.current.scale.x, targetScaleX, 8, dt);
      spriteGroupRef.current.rotation.z = THREE.MathUtils.damp(
        spriteGroupRef.current.rotation.z,
        alive ? 0 : -0.18,
        5,
        dt
      );
    }
  });

  const activeTexture = animFrame === 1 && alive ? texFrame1 : texFrame0;
  const markerColor = selected ? '#f7c948' : highlighted ? '#4cd964' : '#2ec4b6';

  return (
    <group
      ref={rootRef}
      position={[position[0], position[1], position[2]]}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        if (!onSelect) return;
        soundEngine.clayTap();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (onSelect) {
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Crisp square pixel ground tile highlight (zero rounded circles) */}
      {(selected || highlighted || isMe) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
          <planeGeometry args={[1.18, 1.18]} />
          <meshStandardMaterial
            color={markerColor}
            emissive={markerColor}
            emissiveIntensity={0.45}
            transparent
            opacity={0.7}
            roughness={0.9}
          />
        </mesh>
      )}

      {/* Ground contact pixel shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <planeGeometry args={[0.88, 0.54]} />
        <meshBasicMaterial color="#070510" transparent opacity={0.55} />
      </mesh>

      <Billboard follow lockX={false} lockY={false} lockZ={false}>
        <group ref={spriteGroupRef} position={[0, 1.06, 0]}>
          <mesh castShadow>
            <planeGeometry args={[1.42, 2.12]} />
            <meshStandardMaterial
              map={activeTexture}
              transparent
              alphaTest={0.5}
              roughness={0.85}
              metalness={0.02}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      </Billboard>

      {/* Solid opaque rectangular pixel name tag */}
      {showLabel && name && (
        <Html position={[0, 2.38, 0]} center distanceFactor={9.5} style={{ pointerEvents: 'none' }}>
          <div
            className="px-2 py-0.5 text-[11px] font-bold whitespace-nowrap uppercase tracking-wide"
            style={{
              backgroundColor: !alive
                ? '#1b1533'
                : selected
                ? '#f7c948'
                : isMe
                ? '#2ec4b6'
                : '#1b1533',
              color: !alive
                ? '#7fa6cc'
                : selected || isMe
                ? '#070510'
                : '#d9f0ff',
              border: `2px solid ${selected ? '#070510' : isMe ? '#070510' : '#5b4b8a'}`,
              boxShadow: '2px 2px 0 #070510',
              textDecoration: !alive ? 'line-through' : 'none'
            }}
          >
            {name}
            {isMe ? ' [TÚ]' : ''}
          </div>
        </Html>
      )}
    </group>
  );
};
