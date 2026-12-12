import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

/** Window-level pointer, so the canvas can stay pointer-events: none. */
const pointer = { x: 0, y: 0 };

const FLOOR = 1.05;
const PODIUM = 3;
const LEVELS = 24;

/**
 * Builds the wireframe as two line-segment buffers ordered bottom to top,
 * so drawing more of the buffer literally builds the tower floor by floor.
 */
function buildLines() {
  const frame: number[] = [];
  const core: number[] = [];
  const seg = (out: number[], a: number[], b: number[]) => out.push(...a, ...b);

  const plate = (out: number[], y: number, w: number, d: number) => {
    const x = w / 2;
    const z = d / 2;
    seg(out, [-x, y, -z], [x, y, -z]);
    seg(out, [x, y, -z], [x, y, z]);
    seg(out, [x, y, z], [-x, y, z]);
    seg(out, [-x, y, z], [-x, y, -z]);
  };
  const columns = (out: number[], y0: number, y1: number, w: number, d: number, nx: number, nz: number) => {
    for (let i = 0; i <= nx; i += 1) {
      for (let k = 0; k <= nz; k += 1) {
        if (i !== 0 && i !== nx && k !== 0 && k !== nz) continue;
        const x = -w / 2 + (w * i) / nx;
        const z = -d / 2 + (d * k) / nz;
        seg(out, [x, y0, z], [x, y1, z]);
      }
    }
  };

  // Podium
  plate(frame, 0, 20, 14);
  for (let l = 0; l < PODIUM; l += 1) {
    const y0 = l * FLOOR * 1.3;
    const y1 = (l + 1) * FLOOR * 1.3;
    columns(frame, y0, y1, 20, 14, 5, 3);
    plate(frame, y1, 20, 14);
  }
  const base = PODIUM * FLOOR * 1.3;
  // Tower
  for (let l = 0; l < LEVELS; l += 1) {
    const y0 = base + l * FLOOR;
    const y1 = y0 + FLOOR;
    columns(frame, y0, y1, 11, 8, 4, 3);
    plate(frame, y1, 11, 8);
    columns(core, y0, y1, 3.2, 2.6, 1, 1);
    plate(core, y1, 3.2, 2.6);
  }
  return {
    frame: new Float32Array(frame),
    core: new Float32Array(core),
    height: base + LEVELS * FLOOR,
  };
}

function Tower({ animate }: { animate: boolean }) {
  const group = useRef<THREE.Group>(null);
  const progress = useRef(animate ? 0 : 1);
  const { frameGeo, coreGeo, height } = useMemo(() => {
    const lines = buildLines();
    const f = new THREE.BufferGeometry();
    f.setAttribute("position", new THREE.BufferAttribute(lines.frame, 3));
    const c = new THREE.BufferGeometry();
    c.setAttribute("position", new THREE.BufferAttribute(lines.core, 3));
    return { frameGeo: f, coreGeo: c, height: lines.height };
  }, []);

  useEffect(
    () => () => {
      frameGeo.dispose();
      coreGeo.dispose();
    },
    [frameGeo, coreGeo],
  );

  // Own clock: R3F's elapsedTime keeps counting while the canvas is paused
  // off-screen, so on scrolling back up the tower used to spin to catch up.
  // Clamping each step means it simply resumes where it stopped.
  const turn = useRef(0);

  useFrame((_, rawDelta) => {
    const g = group.current;
    if (!g) return;
    const delta = Math.min(rawDelta, 1 / 30);
    if (progress.current < 1) {
      progress.current = Math.min(1, progress.current + delta / 2.2);
      const e = 1 - Math.pow(1 - progress.current, 3);
      frameGeo.setDrawRange(0, Math.floor((frameGeo.attributes.position.count * e) / 2) * 2);
      coreGeo.setDrawRange(0, Math.floor((coreGeo.attributes.position.count * e) / 2) * 2);
    }
    if (!animate) return;
    // A slow survey turn (~1 rev per 3 min) plus a slight pointer follow,
    // heavily damped so it glides rather than snaps.
    turn.current += delta * 0.035;
    const k = 1 - Math.pow(0.15, delta);
    const targetY = -0.6 + pointer.x * 0.25 + turn.current;
    g.rotation.y += (targetY - g.rotation.y) * k;
    g.rotation.x += (pointer.y * 0.05 - g.rotation.x) * k;
  });

  return (
    <group ref={group} position={[0, -height / 2, 0]} rotation={[0, -0.6, 0]}>
      <lineSegments geometry={frameGeo}>
        <lineBasicMaterial color="#38BDF8" transparent opacity={0.75} />
      </lineSegments>
      <lineSegments geometry={coreGeo}>
        <lineBasicMaterial color="#F59E0B" transparent opacity={0.9} />
      </lineSegments>
      <gridHelper args={[48, 24, "#2A3B57", "#1a2740"]} position={[0, 0, 0]} />
    </group>
  );
}

/** Layer 2 hero moment: a live wireframe tower. Paused when off-screen. */
function HeroTower({ active, animate }: { active: boolean; animate: boolean }) {
  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.5]}
      camera={{ position: [44, 12, 50], fov: 32, near: 0.1, far: 300 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ pointerEvents: "none" }}
    >
      <Tower animate={animate} />
    </Canvas>
  );
}

export default HeroTower;
