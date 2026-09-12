import { Suspense, useRef, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { AdaptiveDpr, Grid, PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import BuildingModel, { FOUNDATION_DEPTH } from "./BuildingModel";
import CameraRig from "./CameraRig";
import { sceneState, useUIStore } from "../store/sceneState";

export interface SceneCanvasProps {
  /** Rendered behind the DOM overlay; never receives pointer events. */
  className?: string;
}

interface SiteRotationProps {
  speed?: number;
  children?: ReactNode;
}

/** Slow survey rotation plus a slight pointer tilt, so the model feels live. */
function SiteRotation({ speed = 0.02, children = null }: SiteRotationProps) {
  const group = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    if (!group.current) return;
    group.current.rotation.y += delta * speed * (0.25 + sceneState.progress);
    group.current.rotation.x = THREE.MathUtils.lerp(
      group.current.rotation.x,
      state.pointer.y * -0.05,
      0.04,
    );
  });
  return <group ref={group}>{children}</group>;
}

function SceneCanvas({ className = "" }: SceneCanvasProps) {
  const quality = useUIStore((state) => state.quality);
  const setQuality = useUIStore((state) => state.setQuality);

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-0 ${className}`}
      aria-hidden="true"
    >
      <Canvas
        dpr={quality === "high" ? [1, 2] : [1, 1.25]}
        gl={{
          antialias: quality === "high",
          alpha: true,
          powerPreference: "high-performance",
        }}
        onCreated={({ gl }) => {
          // Required for the horizontal section cut on the shell layer.
          gl.localClippingEnabled = true;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
        }}
      >
        <PerformanceMonitor
          onDecline={() => setQuality("low")}
          onIncline={() => setQuality("high")}
        />
        <AdaptiveDpr pixelated={false} />

        <CameraRig />

        <ambientLight intensity={0.9} />
        <hemisphereLight
          intensity={0.8}
          color="#7db4f0"
          groundColor="#1b2430"
        />
        <directionalLight
          position={[18, 28, 14]}
          intensity={2.4}
          color="#ffffff"
        />
        {/* Rim light: separates the facade silhouette from the near-black page. */}
        <directionalLight
          position={[-18, 12, -16]}
          intensity={1.8}
          color="#6ea8e8"
        />
        <directionalLight
          position={[0, 6, 26]}
          intensity={0.9}
          color="#f2a33c"
        />

        <Suspense fallback={null}>
          <SiteRotation>
            <BuildingModel />
          </SiteRotation>
        </Suspense>

        <Grid
          position={[0, -FOUNDATION_DEPTH - 0.02, 0]}
          args={[120, 120]}
          cellSize={2}
          cellThickness={0.6}
          cellColor="#3a4653"
          sectionSize={10}
          sectionThickness={1.1}
          sectionColor="#4c8dd1"
          fadeDistance={90}
          fadeStrength={1.4}
          infiniteGrid
          followCamera={false}
        />
      </Canvas>
    </div>
  );
}

export default SceneCanvas;
