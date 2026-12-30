import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { AvatarTraits, Role } from '../../../shared/types';
import { getClayBumpTexture } from './clayTextures';
import { soundEngine } from '../audio/SoundEngine';

interface ClayAvatar3DProps {
  traits: AvatarTraits;
  position?: [number, number, number];
  rotationY?: number;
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

export const ClayAvatar3D: React.FC<ClayAvatar3DProps> = ({
  traits,
  position = [0, 0, 0],
  rotationY = 0,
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
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const pulseTimeRef = useRef(0);
  const lastPulsePropRef = useRef(gesturePulse);

  const clayBump = useMemo(() => getClayBumpTexture(), []);
  const phaseOffset = useMemo(() => (position[0] * 1.7 + position[2] * 2.3) % 6.28, [position]);

  const effectiveSkin =
    roleOverlay === 'GRINCH' ? '#6cc452' : !alive ? '#8aa3bc' : traits.skinTone;
  const effectiveBody =
    roleOverlay === 'GRINCH'
      ? '#3e7f34'
      : roleOverlay === 'SANTA'
      ? '#c83232'
      : roleOverlay === 'DUENDE'
      ? '#2d937f'
      : !alive
      ? '#51667d'
      : traits.bodyColor;

  const clayMatProps = useMemo(
    () => ({
      roughness: 0.88,
      metalness: 0.03,
      bumpMap: clayBump,
      bumpScale: 0.025
    }),
    [clayBump]
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime + phaseOffset;

    if (gesturePulse !== lastPulsePropRef.current) {
      lastPulsePropRef.current = gesturePulse;
      pulseTimeRef.current = 1.0;
    }
    if (pulseTimeRef.current > 0) {
      pulseTimeRef.current = Math.max(0, pulseTimeRef.current - dt * 1.8);
    }

    // Ease-in-out spring-like damping for squash/stretch and hover lift
    const targetScaleY =
      (hovered || selected ? 1.06 : 1) + Math.sin(pulseTimeRef.current * Math.PI) * 0.14;
    const targetScaleXZ =
      (hovered || selected ? 1.03 : 1) - Math.sin(pulseTimeRef.current * Math.PI) * 0.06;
    const targetLiftY = selected ? 0.16 : hovered ? 0.08 : 0;

    if (rootRef.current) {
      rootRef.current.position.y = THREE.MathUtils.damp(
        rootRef.current.position.y,
        position[1] + targetLiftY + (alive ? Math.sin(t * 2.1) * 0.025 : 0),
        6,
        dt
      );
      rootRef.current.rotation.y = THREE.MathUtils.damp(
        rootRef.current.rotation.y,
        rotationY + (hovered ? Math.sin(t * 3) * 0.12 : 0),
        5,
        dt
      );
      rootRef.current.rotation.z = THREE.MathUtils.damp(
        rootRef.current.rotation.z,
        alive ? 0 : 0.28,
        4.5,
        dt
      );
    }

    if (bodyRef.current) {
      bodyRef.current.scale.y = THREE.MathUtils.damp(bodyRef.current.scale.y, targetScaleY, 8, dt);
      bodyRef.current.scale.x = THREE.MathUtils.damp(bodyRef.current.scale.x, targetScaleXZ, 8, dt);
      bodyRef.current.scale.z = THREE.MathUtils.damp(bodyRef.current.scale.z, targetScaleXZ, 8, dt);
    }

    if (headRef.current && alive) {
      const nod = Math.sin(t * 1.6) * 0.05 + Math.sin(pulseTimeRef.current * Math.PI) * 0.18;
      headRef.current.rotation.x = THREE.MathUtils.damp(headRef.current.rotation.x, nod, 6, dt);
      headRef.current.rotation.z = THREE.MathUtils.damp(
        headRef.current.rotation.z,
        Math.cos(t * 1.2) * 0.045,
        5,
        dt
      );
    }

    if (rightArmRef.current && alive) {
      const wave =
        selected || pulseTimeRef.current > 0.05
          ? -0.85 + Math.sin(t * 8) * 0.28
          : -0.15 + Math.sin(t * 1.7) * 0.06;
      rightArmRef.current.rotation.z = THREE.MathUtils.damp(
        rightArmRef.current.rotation.z,
        wave,
        7,
        dt
      );
    }
  });

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    if (!onSelect) return;
    soundEngine.clayTap();
    onSelect();
  };

  return (
    <group
      ref={rootRef}
      position={[position[0], position[1], position[2]]}
      scale={scale}
      onClick={handleClick}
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
      {/* Selection / Spotlight ring on ground */}
      {(selected || highlighted || isMe) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[0.52, 0.66, 32]} />
          <meshStandardMaterial
            color={selected ? '#eab354' : highlighted ? '#62c454' : '#3eb0a2'}
            emissive={selected ? '#eab354' : highlighted ? '#62c454' : '#3eb0a2'}
            emissiveIntensity={0.7}
            roughness={0.5}
          />
        </mesh>
      )}

      <group ref={bodyRef}>
        {/* Clay boots */}
        <mesh position={[-0.17, 0.14, 0.06]} castShadow receiveShadow>
          <sphereGeometry args={[0.14, 16, 16]} />
          <meshStandardMaterial color="#2a2422" {...clayMatProps} />
        </mesh>
        <mesh position={[0.17, 0.14, 0.06]} castShadow receiveShadow>
          <sphereGeometry args={[0.14, 16, 16]} />
          <meshStandardMaterial color="#2a2422" {...clayMatProps} />
        </mesh>

        {/* Sculpted rounded torso */}
        <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.31, 0.36, 12, 24]} />
          <meshStandardMaterial color={effectiveBody} {...clayMatProps} />
        </mesh>

        {/* Neck wear traits */}
        {traits.neckWear === 'bufanda_rayas' && (
          <group position={[0, 0.96, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <torusGeometry args={[0.25, 0.085, 12, 24]} />
              <meshStandardMaterial color="#d94848" {...clayMatProps} />
            </mesh>
            <mesh position={[0.16, -0.18, 0.22]} rotation={[0.2, 0, -0.15]} castShadow>
              <capsuleGeometry args={[0.06, 0.22, 8, 12]} />
              <meshStandardMaterial color="#f5efe6" {...clayMatProps} />
            </mesh>
          </group>
        )}
        {traits.neckWear === 'mono_rojo' && (
          <group position={[0, 0.93, 0.29]}>
            <mesh position={[-0.1, 0, 0]} rotation={[0, 0, 0.25]} castShadow>
              <sphereGeometry args={[0.09, 12, 12]} />
              <meshStandardMaterial color="#e03c3c" {...clayMatProps} />
            </mesh>
            <mesh position={[0.1, 0, 0]} rotation={[0, 0, -0.25]} castShadow>
              <sphereGeometry args={[0.09, 12, 12]} />
              <meshStandardMaterial color="#e03c3c" {...clayMatProps} />
            </mesh>
            <mesh castShadow>
              <sphereGeometry args={[0.055, 12, 12]} />
              <meshStandardMaterial color="#b32424" {...clayMatProps} />
            </mesh>
          </group>
        )}
        {traits.neckWear === 'sueter_azul' && (
          <mesh position={[0, 0.65, 0]} castShadow>
            <cylinderGeometry args={[0.325, 0.33, 0.2, 20]} />
            <meshStandardMaterial color="#3877c4" {...clayMatProps} />
          </mesh>
        )}
        {traits.neckWear === 'capa_verde' && (
          <mesh position={[0, 0.62, -0.14]} rotation={[0.25, 0, 0]} castShadow>
            <coneGeometry args={[0.42, 0.72, 18, 1, true, Math.PI * 0.65, Math.PI * 1.7]} />
            <meshStandardMaterial color="#2a7d46" side={THREE.DoubleSide} {...clayMatProps} />
          </mesh>
        )}
        {traits.neckWear === 'chaleco_dorado' && (
          <mesh position={[0, 0.63, 0.04]} castShadow>
            <cylinderGeometry args={[0.31, 0.32, 0.42, 18]} />
            <meshStandardMaterial color="#d49b38" {...clayMatProps} />
          </mesh>
        )}

        {/* Left arm */}
        <mesh position={[-0.38, 0.68, 0.02]} rotation={[0, 0, 0.3]} castShadow>
          <capsuleGeometry args={[0.085, 0.26, 8, 14]} />
          <meshStandardMaterial color={effectiveBody} {...clayMatProps} />
        </mesh>

        {/* Right arm + Hand item */}
        <group ref={rightArmRef} position={[0.36, 0.76, 0.04]}>
          <mesh position={[0.06, -0.1, 0]} rotation={[0, 0, -0.25]} castShadow>
            <capsuleGeometry args={[0.085, 0.26, 8, 14]} />
            <meshStandardMaterial color={effectiveBody} {...clayMatProps} />
          </mesh>
          <group position={[0.14, -0.24, 0.14]}>
            {traits.handItem === 'taza_chocolate' && (
              <group>
                <mesh castShadow>
                  <cylinderGeometry args={[0.08, 0.07, 0.14, 14]} />
                  <meshStandardMaterial color="#d94848" {...clayMatProps} />
                </mesh>
                <mesh position={[0, 0.07, 0]}>
                  <sphereGeometry args={[0.055, 10, 10]} />
                  <meshStandardMaterial color="#59321b" {...clayMatProps} />
                </mesh>
              </group>
            )}
            {traits.handItem === 'baston_caramelo' && (
              <group rotation={[0.1, 0, -0.2]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.032, 0.032, 0.38, 10]} />
                  <meshStandardMaterial color="#f5f1e9" {...clayMatProps} />
                </mesh>
                <mesh position={[0.05, 0.18, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                  <torusGeometry args={[0.06, 0.03, 10, 14, Math.PI]} />
                  <meshStandardMaterial color="#d93838" {...clayMatProps} />
                </mesh>
              </group>
            )}
            {traits.handItem === 'linterna' && (
              <group>
                <mesh castShadow>
                  <cylinderGeometry args={[0.07, 0.08, 0.16, 12]} />
                  <meshStandardMaterial
                    color="#f4ca64"
                    emissive="#f4b342"
                    emissiveIntensity={0.6}
                    {...clayMatProps}
                  />
                </mesh>
              </group>
            )}
            {traits.handItem === 'campana' && (
              <mesh castShadow>
                <coneGeometry args={[0.095, 0.16, 14]} />
                <meshStandardMaterial color="#e6b446" {...clayMatProps} />
              </mesh>
            )}
            {traits.handItem === 'regalo' && (
              <group>
                <mesh castShadow>
                  <boxGeometry args={[0.17, 0.17, 0.17]} />
                  <meshStandardMaterial color="#3c8a57" {...clayMatProps} />
                </mesh>
                <mesh>
                  <boxGeometry args={[0.18, 0.04, 0.18]} />
                  <meshStandardMaterial color="#e54848" {...clayMatProps} />
                </mesh>
              </group>
            )}
          </group>
        </group>

        {/* Sculpted Clay Head */}
        <group ref={headRef} position={[0, 1.24, 0]}>
          <mesh castShadow receiveShadow>
            <sphereGeometry args={[0.29, 24, 24]} />
            <meshStandardMaterial color={effectiveSkin} {...clayMatProps} />
          </mesh>

          {/* Clay eyes */}
          <mesh position={[-0.095, 0.04, 0.255]}>
            <sphereGeometry args={[0.036, 12, 12]} />
            <meshStandardMaterial color={roleOverlay === 'GRINCH' ? '#f5df4d' : '#18181b'} roughness={0.35} />
          </mesh>
          <mesh position={[0.095, 0.04, 0.255]}>
            <sphereGeometry args={[0.036, 12, 12]} />
            <meshStandardMaterial color={roleOverlay === 'GRINCH' ? '#f5df4d' : '#18181b'} roughness={0.35} />
          </mesh>

          {/* Grinch mischievous brows */}
          {roleOverlay === 'GRINCH' && (
            <>
              <mesh position={[-0.1, 0.11, 0.255]} rotation={[0, 0, -0.35]}>
                <boxGeometry args={[0.11, 0.03, 0.03]} />
                <meshStandardMaterial color="#214d1c" {...clayMatProps} />
              </mesh>
              <mesh position={[0.1, 0.11, 0.255]} rotation={[0, 0, 0.35]}>
                <boxGeometry args={[0.11, 0.03, 0.03]} />
                <meshStandardMaterial color="#214d1c" {...clayMatProps} />
              </mesh>
            </>
          )}

          {/* Reno antlers when role overlay is RENO */}
          {roleOverlay === 'RENO' && (
            <>
              <mesh position={[-0.16, 0.34, 0]} rotation={[0, 0, 0.35]} castShadow>
                <capsuleGeometry args={[0.032, 0.26, 6, 10]} />
                <meshStandardMaterial color="#7a4c28" {...clayMatProps} />
              </mesh>
              <mesh position={[0.16, 0.34, 0]} rotation={[0, 0, -0.35]} castShadow>
                <capsuleGeometry args={[0.032, 0.26, 6, 10]} />
                <meshStandardMaterial color="#7a4c28" {...clayMatProps} />
              </mesh>
            </>
          )}

          {/* Duende pointed clay ears */}
          {roleOverlay === 'DUENDE' && (
            <>
              <mesh position={[-0.31, 0.02, 0]} rotation={[0, 0, 1.35]} castShadow>
                <coneGeometry args={[0.06, 0.16, 10]} />
                <meshStandardMaterial color={effectiveSkin} {...clayMatProps} />
              </mesh>
              <mesh position={[0.31, 0.02, 0]} rotation={[0, 0, -1.35]} castShadow>
                <coneGeometry args={[0.06, 0.16, 10]} />
                <meshStandardMaterial color={effectiveSkin} {...clayMatProps} />
              </mesh>
            </>
          )}

          {/* Face features */}
          {(traits.faceFeature === 'lentes_negros' || traits.faceFeature === 'lentes_dorados') && (
            <group position={[0, 0.04, 0.27]}>
              <mesh position={[-0.095, 0, 0]}>
                <torusGeometry args={[0.062, 0.016, 10, 20]} />
                <meshStandardMaterial
                  color={traits.faceFeature === 'lentes_negros' ? '#18181b' : '#e6b84c'}
                  roughness={0.4}
                />
              </mesh>
              <mesh position={[0.095, 0, 0]}>
                <torusGeometry args={[0.062, 0.016, 10, 20]} />
                <meshStandardMaterial
                  color={traits.faceFeature === 'lentes_negros' ? '#18181b' : '#e6b84c'}
                  roughness={0.4}
                />
              </mesh>
              <mesh>
                <boxGeometry args={[0.06, 0.018, 0.018]} />
                <meshStandardMaterial
                  color={traits.faceFeature === 'lentes_negros' ? '#18181b' : '#e6b84c'}
                />
              </mesh>
            </group>
          )}
          {traits.faceFeature === 'nariz_roja' && (
            <mesh position={[0, -0.02, 0.295]}>
              <sphereGeometry args={[0.055, 14, 14]} />
              <meshStandardMaterial
                color="#ef3b3b"
                emissive="#ef3b3b"
                emissiveIntensity={0.45}
                {...clayMatProps}
              />
            </mesh>
          )}
          {(traits.faceFeature === 'barba_blanca' || roleOverlay === 'SANTA') && (
            <mesh position={[0, -0.14, 0.2]} castShadow>
              <sphereGeometry args={[0.19, 16, 16]} />
              <meshStandardMaterial color="#f5f2eb" {...clayMatProps} />
            </mesh>
          )}
          {traits.faceFeature === 'mejillas_rosadas' && (
            <>
              <mesh position={[-0.16, -0.04, 0.23]}>
                <sphereGeometry args={[0.048, 12, 12]} />
                <meshStandardMaterial color="#e8828d" {...clayMatProps} />
              </mesh>
              <mesh position={[0.16, -0.04, 0.23]}>
                <sphereGeometry args={[0.048, 12, 12]} />
                <meshStandardMaterial color="#e8828d" {...clayMatProps} />
              </mesh>
            </>
          )}

          {/* Head accessories */}
          {(traits.headAccessory === 'gorro_rojo' || roleOverlay === 'SANTA') && (
            <group position={[0, 0.21, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                <torusGeometry args={[0.25, 0.065, 10, 20]} />
                <meshStandardMaterial color="#f6f2ea" {...clayMatProps} />
              </mesh>
              <mesh position={[0, 0.2, -0.03]} rotation={[-0.18, 0, 0]} castShadow>
                <coneGeometry args={[0.24, 0.44, 18]} />
                <meshStandardMaterial color="#d43535" {...clayMatProps} />
              </mesh>
              <mesh position={[0, 0.41, -0.09]} castShadow>
                <sphereGeometry args={[0.075, 12, 12]} />
                <meshStandardMaterial color="#f6f2ea" {...clayMatProps} />
              </mesh>
            </group>
          )}
          {traits.headAccessory === 'sombrero_verde' && roleOverlay !== 'SANTA' && (
            <group position={[0, 0.22, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.32, 0.34, 0.05, 20]} />
                <meshStandardMaterial color="#2a7a42" {...clayMatProps} />
              </mesh>
              <mesh position={[0, 0.16, 0]} castShadow>
                <cylinderGeometry args={[0.19, 0.22, 0.28, 18]} />
                <meshStandardMaterial color="#2a7a42" {...clayMatProps} />
              </mesh>
              <mesh position={[0, 0.07, 0]}>
                <cylinderGeometry args={[0.225, 0.225, 0.05, 18]} />
                <meshStandardMaterial color="#eab354" {...clayMatProps} />
              </mesh>
            </group>
          )}
          {traits.headAccessory === 'orejeras_azules' && roleOverlay !== 'SANTA' && (
            <group>
              <mesh position={[0, 0.06, 0]} castShadow>
                <torusGeometry args={[0.3, 0.03, 10, 20, Math.PI]} />
                <meshStandardMaterial color="#2e67a8" {...clayMatProps} />
              </mesh>
              <mesh position={[-0.3, 0.02, 0]} castShadow>
                <sphereGeometry args={[0.095, 14, 14]} />
                <meshStandardMaterial color="#4a95e0" {...clayMatProps} />
              </mesh>
              <mesh position={[0.3, 0.02, 0]} castShadow>
                <sphereGeometry args={[0.095, 14, 14]} />
                <meshStandardMaterial color="#4a95e0" {...clayMatProps} />
              </mesh>
            </group>
          )}
          {traits.headAccessory === 'gorro_pompon' && roleOverlay !== 'SANTA' && (
            <group position={[0, 0.18, 0]}>
              <mesh castShadow>
                <sphereGeometry args={[0.285, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
                <meshStandardMaterial color="#7d4a96" {...clayMatProps} />
              </mesh>
              <mesh position={[0, 0.3, 0]} castShadow>
                <sphereGeometry args={[0.085, 12, 12]} />
                <meshStandardMaterial color="#f8f4ed" {...clayMatProps} />
              </mesh>
            </group>
          )}
          {traits.headAccessory === 'corona_muerdago' && roleOverlay !== 'SANTA' && (
            <group position={[0, 0.24, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                <torusGeometry args={[0.23, 0.055, 10, 20]} />
                <meshStandardMaterial color="#348447" {...clayMatProps} />
              </mesh>
              <mesh position={[0, 0.02, 0.25]}>
                <sphereGeometry args={[0.045, 10, 10]} />
                <meshStandardMaterial color="#e03a3a" {...clayMatProps} />
              </mesh>
              <mesh position={[0.06, 0.04, 0.23]}>
                <sphereGeometry args={[0.038, 10, 10]} />
                <meshStandardMaterial color="#e03a3a" {...clayMatProps} />
              </mesh>
            </group>
          )}
        </group>
      </group>

      {/* Crisp floating label positioned above tallest hat */}
      {showLabel && name && (
        <Html position={[0, 2.32, 0]} center distanceFactor={9} style={{ pointerEvents: 'none' }}>
          <div
            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap border shadow-lg transition-all duration-300 ${
              !alive
                ? 'bg-slate-900/85 text-slate-400 border-slate-600/60 line-through'
                : selected
                ? 'bg-amber-400 text-slate-950 border-amber-200 scale-105'
                : isMe
                ? 'bg-teal-500/90 text-slate-950 border-teal-200'
                : 'bg-night-900/90 text-clay-cream border-white/20'
            }`}
          >
            {name}
            {isMe ? ' (Tú)' : ''}
            {!alive ? ' ❄️' : ''}
          </div>
        </Html>
      )}
    </group>
  );
};
