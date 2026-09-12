import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sceneState, type SceneLayers } from "../store/sceneState";

export interface LayerOptions {
  /** Multiplier applied to the tweened value, e.g. 0.4 for ghosted glazing. */
  maxOpacity?: number;
  /** Clip this layer with the horizontal section plane. */
  clipped?: boolean;
}

/** Shared section-cut plane. Normal points down: keeps geometry BELOW cutHeight. */
export const sectionPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 999);

/**
 * Binds a group to one of the three model layers.
 *
 * Materials are collected once on the first frame and cached, so the per-frame
 * cost is a handful of float writes — no traversal, no allocation, no React.
 * A layer at zero opacity is hidden outright so it leaves the draw call list.
 */
export default function useLayer(
  group: RefObject<THREE.Group | null>,
  key: keyof SceneLayers,
  options: LayerOptions = {}
): void {
  const { maxOpacity = 1, clipped = false } = options;
  const materials = useRef<THREE.Material[] | null>(null);

  useFrame(() => {
    const node = group.current;
    if (!node) return;

    if (!materials.current) {
      const collected: THREE.Material[] = [];
      node.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        list.forEach((material) => {
          if (!material || collected.includes(material)) return;
          material.transparent = true;
          material.depthWrite = true;
          if (clipped) material.clippingPlanes = [sectionPlane];
          collected.push(material);
        });
      });
      materials.current = collected;
    }

    const value = Math.min(1, Math.max(0, sceneState.layers[key])) * maxOpacity;
    const visible = value > 0.01;

    if (node.visible !== visible) node.visible = visible;
    if (!visible) return;

    for (let i = 0; i < materials.current.length; i += 1) {
      const material = materials.current[i];
      if (material.opacity !== value) {
        material.opacity = value;
        // Opaque layers get depth-write back so the frame reads solid.
        material.depthWrite = value > 0.95;
      }
    }
  });
}
