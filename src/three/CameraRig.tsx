import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import * as THREE from "three";
import { sceneState } from "../store/sceneState";
import { SECTIONS } from "../config/sections";

export interface CameraRigProps {
  /** 0–1. Higher settles faster; 0.12 keeps a heavy, surveyed feel. */
  damping?: number;
  /** Pointer parallax in world units. 0 disables it. */
  parallax?: number;
}

const first = SECTIONS[0];

/**
 * Applies `sceneState.camera` every frame with critically-damped smoothing.
 *
 * GSAP already eases the target values; this second pass absorbs scroll
 * jitter and the parallax offset, so the camera never snaps on a fast flick.
 * No state, no props from React — this component renders exactly once.
 */
function CameraRig({ damping = 0.12, parallax = 0.8 }: CameraRigProps) {
  const cameraRef = useRef<THREE.PerspectiveCamera>(null);
  const lookAt = useMemo(() => new THREE.Vector3(...first.camera.target), []);
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(), []);
  const pointer = useThree((state) => state.pointer);

  useFrame((_, delta) => {
    const camera = cameraRef.current;
    if (!camera) return;

    const { camera: target } = sceneState;
    // Frame-rate independent lerp factor.
    const alpha = 1 - Math.pow(1 - damping, delta * 60);

    desiredPos.set(
      target.px + pointer.x * parallax,
      target.py + pointer.y * parallax * 0.5,
      target.pz,
    );
    desiredTarget.set(target.tx, target.ty, target.tz);

    camera.position.lerp(desiredPos, alpha);
    lookAt.lerp(desiredTarget, alpha);
    camera.lookAt(lookAt);

    if (Math.abs(camera.fov - target.fov) > 0.01) {
      camera.fov += (target.fov - camera.fov) * alpha;
      camera.updateProjectionMatrix();
    }
  });

  return (
    <PerspectiveCamera
      ref={cameraRef}
      makeDefault
      fov={first.camera.fov}
      near={0.1}
      far={400}
      position={first.camera.position}
    />
  );
}

export default CameraRig;
