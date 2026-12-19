import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

const GIFT_COLORS = ['#b8423c', '#d2ad54', '#375f9b', '#a65368'];
const RIBBON_COLOR = '#f1dda3';
const CAMERA_POSITION = [0, 0.35, 9.5];
const CAMERA_TARGET = [0, 0.35, 0];

function TreeLights() {
  const lights = useMemo(
    () => Array.from({ length: 28 }, (_, index) => {
      const progress = (index + 0.5) / 28;
      const y = -1.82 + progress * 3.85;
      const radius = 1.52 * (1 - progress * 0.72);
      const angle = index * 2.4;
      return {
        position: [Math.sin(angle) * radius, y, Math.cos(angle) * radius * 0.54 + 0.1],
        color: ['#e7c56e', '#f3e5b3', '#bf7770'][index % 3],
      };
    }),
    [],
  );

  return (
    <group>
      {lights.map((light, index) => (
        <mesh key={index} position={light.position}>
          <sphereGeometry args={[0.043, 10, 10]} />
          <meshStandardMaterial color={light.color} emissive={light.color} emissiveIntensity={0.34} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

function Star() {
  const shape = useMemo(() => {
    const star = new THREE.Shape();
    const points = 10;
    for (let index = 0; index < points; index += 1) {
      const radius = index % 2 === 0 ? 0.28 : 0.13;
      const angle = (index / points) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (index === 0) star.moveTo(x, y);
      else star.lineTo(x, y);
    }
    star.closePath();
    return new THREE.ShapeGeometry(star);
  }, []);

  return (
    <mesh geometry={shape} position={[0, 2.73, 0.2]} rotation={[0, 0, 0]}>
      <meshStandardMaterial color="#d7b85f" emissive="#a78332" emissiveIntensity={0.2} side={THREE.DoubleSide} roughness={0.55} />
    </mesh>
  );
}

function TreeBody() {
  return (
    <group>
      <mesh position={[0, -0.85, 0]} castShadow receiveShadow>
        <coneGeometry args={[1.72, 2.62, 12, 2]} />
        <meshStandardMaterial color="#285d43" roughness={0.86} flatShading />
      </mesh>
      <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
        <coneGeometry args={[1.42, 2.44, 12, 2]} />
        <meshStandardMaterial color="#31694b" roughness={0.84} flatShading />
      </mesh>
      <mesh position={[0, 0.82, 0]} castShadow receiveShadow>
        <coneGeometry args={[1.1, 2.22, 12, 2]} />
        <meshStandardMaterial color="#3a7352" roughness={0.84} flatShading />
      </mesh>
      <mesh position={[0, 1.55, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.77, 1.92, 12, 2]} />
        <meshStandardMaterial color="#477e5c" roughness={0.82} flatShading />
      </mesh>
      <mesh position={[0, -2.02, 0]} castShadow>
        <cylinderGeometry args={[0.19, 0.24, 0.55, 8]} />
        <meshStandardMaterial color="#71543d" roughness={0.9} />
      </mesh>
      <TreeLights />
      <Star />
    </group>
  );
}

function GiftBox({ gift, index, total, onSelectGift }) {
  const groupRef = useRef(null);
  const [hovered, setHovered] = useState(false);
  const position = useMemo(() => {
    const progress = (index + 1) / (total + 1);
    const y = -1.83 + progress * 3.04;
    const radius = 1.57 - progress * 0.94;
    const angle = index * 2.399;
    const x = Math.sin(angle) * radius * 0.78;
    const z = Math.sqrt(Math.max(0, radius * radius - x * x)) + 0.17;
    return {
      point: [x, y, z],
      rotation: -angle * 0.18,
    };
  }, [index, total]);
  const size = Math.max(0.17, Math.min(0.42, 2.7 / Math.sqrt(total)));
  const color = GIFT_COLORS[index % GIFT_COLORS.length];

  function setGiftHover(next) {
    setHovered(next);
    if (groupRef.current) groupRef.current.scale.setScalar(next ? 1.12 : 1);
  }

  return (
    <group
      ref={groupRef}
      position={position.point}
      rotation={[0, position.rotation, 0]}
      onClick={(event) => {
        event.stopPropagation();
        onSelectGift(gift);
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        setGiftHover(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setGiftHover(false);
        document.body.style.cursor = '';
      }}
      scale={hovered ? 1.12 : 1}
    >
      <mesh castShadow>
        <boxGeometry args={[size, size * 0.78, size * 0.7]} />
        <meshStandardMaterial color={color} roughness={0.52} metalness={0.04} />
      </mesh>
      <mesh position={[0, size * 0.405, 0]} castShadow>
        <boxGeometry args={[size * 1.08, size * 0.13, size * 0.76]} />
        <meshStandardMaterial color={color} roughness={0.48} />
      </mesh>
      <mesh position={[0, 0, size * 0.354]}>
        <boxGeometry args={[size * 0.13, size * 0.79, 0.012]} />
        <meshStandardMaterial color={RIBBON_COLOR} roughness={0.42} metalness={0.06} />
      </mesh>
      <mesh position={[0, -size * 0.06, 0]}>
        <boxGeometry args={[size * 0.14, size * 0.8, size * 0.72]} />
        <meshStandardMaterial color={RIBBON_COLOR} roughness={0.45} metalness={0.04} />
      </mesh>
      <mesh position={[0, size * 0.49, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[size * 0.13, size * 0.025, 6, 12]} />
        <meshStandardMaterial color={RIBBON_COLOR} roughness={0.48} />
      </mesh>
    </group>
  );
}

function SceneContents({ messages, onSelectGift }) {
  const { camera } = useThree();

  useEffect(() => {
    camera.position.set(...CAMERA_POSITION);
    camera.lookAt(...CAMERA_TARGET);
    camera.updateProjectionMatrix();
  }, [camera]);

  return (
    <>
      <ambientLight intensity={1.25} />
      <directionalLight position={[4, 6, 5]} intensity={2.2} castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[-3, 1.5, 2]} color="#f4dda0" intensity={3} distance={9} />
      <group>
        <TreeBody />
        <Sparkles count={34} scale={[4.5, 5.3, 2.5]} size={2.1} speed={0.22} opacity={0.37} color="#c7a862" />
        {messages.map((gift, index) => (
          <GiftBox
            key={gift.id}
            gift={gift}
            index={index}
            total={messages.length}
            onSelectGift={onSelectGift}
          />
        ))}
      </group>
      <OrbitControls
        makeDefault
        target={CAMERA_TARGET}
        enableZoom={false}
        enablePan={false}
        minPolarAngle={Math.PI / 2 - 0.18}
        maxPolarAngle={Math.PI / 2 + 0.18}
        autoRotate
        autoRotateSpeed={0.32}
      />
    </>
  );
}

export function TreeScene({ messages, onSelectGift }) {
  return (
    <Canvas
      className="tree-canvas"
      dpr={[1, 1.6]}
      camera={{ position: CAMERA_POSITION, fov: 40, near: 0.1, far: 50 }}
      shadows
      gl={{ alpha: true, antialias: true }}
      aria-label="Interactive three-dimensional Christmas tree with message gifts"
      fallback={<div className="scene-fallback">Your tree is ready for its first gift.</div>}
    >
      <SceneContents messages={messages} onSelectGift={onSelectGift} />
    </Canvas>
  );
}
