import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

/** Look direction, written by drag / gyroscope, read every frame. */
interface Look {
  lon: number;
  lat: number;
}

function Sphere({ src }: { src: string }) {
  const texture = useTexture(src);
  texture.colorSpace = THREE.SRGBColorSpace;
  return (
    <mesh scale={[-1, 1, 1]}>
      <sphereGeometry args={[50, 64, 40]} />
      <meshBasicMaterial map={texture} side={THREE.BackSide} />
    </mesh>
  );
}

function LookRig({ look }: { look: React.RefObject<Look> }) {
  const camera = useThree((s) => s.camera);
  const target = useRef(new THREE.Vector3());
  const cur = useRef<Look>({ lon: 0, lat: 0 });
  useFrame((_, delta) => {
    const k = 1 - Math.pow(0.001, delta);
    cur.current.lon += (look.current.lon - cur.current.lon) * k;
    cur.current.lat += (look.current.lat - cur.current.lat) * k;
    const phi = THREE.MathUtils.degToRad(90 - cur.current.lat);
    const theta = THREE.MathUtils.degToRad(cur.current.lon);
    target.current.setFromSphericalCoords(1, phi, theta);
    camera.lookAt(target.current);
  });
  return null;
}

type OrientationCtor = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

/**
 * 360° viewer for Enscape panorama exports (equirectangular JPG/WebP).
 * Drag to look; optional gyroscope on phones (asks permission on iOS).
 */
function Panorama({ src, title, onClose }: { src: string; title: string; onClose: () => void }) {
  const look = useRef<Look>({ lon: 0, lat: 0 });
  const drag = useRef<{ x: number; y: number; lon: number; lat: number } | null>(null);
  const [gyro, setGyro] = useState(false);
  const canGyro = typeof window !== "undefined" && "DeviceOrientationEvent" in window && matchMedia("(pointer: coarse)").matches;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") look.current.lon -= 10;
      if (e.key === "ArrowRight") look.current.lon += 10;
      if (e.key === "ArrowUp") look.current.lat = Math.min(85, look.current.lat + 8);
      if (e.key === "ArrowDown") look.current.lat = Math.max(-85, look.current.lat - 8);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (!gyro) return undefined;
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.alpha == null || e.beta == null) return;
      look.current.lon = -e.alpha;
      look.current.lat = Math.max(-85, Math.min(85, e.beta - 90));
    };
    window.addEventListener("deviceorientation", onOrient);
    return () => window.removeEventListener("deviceorientation", onOrient);
  }, [gyro]);

  const toggleGyro = async () => {
    if (gyro) return setGyro(false);
    const Ctor = DeviceOrientationEvent as OrientationCtor;
    if (Ctor.requestPermission) {
      const answer = await Ctor.requestPermission().catch(() => "denied" as const);
      if (answer !== "granted") return undefined;
    }
    setGyro(true);
    return undefined;
  };

  return (
    <div
      data-lenis-prevent
      role="dialog"
      aria-modal="true"
      aria-label={`360° panorama — ${title}`}
      className="fixed inset-0 z-[90] bg-ink"
    >
      <div
        className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={(e) => {
          (e.target as Element).setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, ...look.current };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          look.current.lon = d.lon - (e.clientX - d.x) * 0.15;
          look.current.lat = Math.max(-85, Math.min(85, d.lat + (e.clientY - d.y) * 0.15));
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
      >
        <Canvas camera={{ fov: 75, position: [0, 0, 0.01] }} dpr={[1, 1.75]}>
          <Suspense fallback={null}>
            <Sphere src={src} />
          </Suspense>
          <LookRig look={look} />
        </Canvas>
      </div>
      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 bg-gradient-to-b from-ink/90 to-transparent p-4">
        <p className="label text-cloud">{title} · drag to look</p>
        <div className="flex gap-2">
          {canGyro ? (
            <button type="button" aria-pressed={gyro} onClick={toggleGyro} className="btn btn-ghost !min-h-[36px] !px-3 !py-1">
              Gyroscope
            </button>
          ) : null}
          <button type="button" onClick={onClose} className="btn btn-ghost !min-h-[36px] !px-3 !py-1" autoFocus>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default Panorama;
