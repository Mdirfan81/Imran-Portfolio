import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Instance, Instances } from "@react-three/drei";
import * as THREE from "three";
import type { Vec3 } from "../config/sections";
import { sceneState } from "../store/sceneState";
import useLayer, { sectionPlane } from "./useLayer";

export interface BuildingModelProps {
  /** Storey count. 16 reads as G+15. */
  levels?: number;
  /** Floor-to-floor height in world units. */
  floorHeight?: number;
  /** Footprint width (X) and depth (Z). */
  footprint?: [number, number];
}

/** Underside of the raft — the lowest point of the model. */
export const FOUNDATION_DEPTH = 2.5;

/**
 * A parametric G+15 frame standing in for the federated Revit model:
 * foundation, columns, beams and slabs, and nothing else.
 *
 * Swap this whole component for a `useGLTF` load when the real IFC → glTF
 * export is ready; the four named layer groups are all the rest of the app
 * depends on.
 *
 * Every repeated element is an InstancedMesh via drei's <Instances>, so the
 * entire building is ~6 draw calls regardless of storey count.
 */
function BuildingModel({
  levels = 16,
  floorHeight = 2.4,
  footprint = [12, 8],
}: BuildingModelProps) {
  const [width, depth] = footprint;
  const halfW = width / 2;
  const halfD = depth / 2;

  const foundationRef = useRef<THREE.Group>(null);
  const columnsRef = useRef<THREE.Group>(null);
  const beamsRef = useRef<THREE.Group>(null);
  const slabsRef = useRef<THREE.Group>(null);
  const beamMaterialX = useRef<THREE.MeshStandardMaterial>(null);
  const beamMaterialZ = useRef<THREE.MeshStandardMaterial>(null);
  const elapsed = useRef(0);

  useLayer(foundationRef, "foundation", { clipped: true });
  useLayer(columnsRef, "columns", { clipped: true });
  useLayer(beamsRef, "beams", { clipped: true });
  useLayer(slabsRef, "slabs", { clipped: true });

  useFrame((_, delta) => {
    if (sectionPlane.constant !== sceneState.cutHeight) {
      sectionPlane.constant = sceneState.cutHeight;
    }

    // Framing pulse: only lifts once the beam layer is actually on screen.
    elapsed.current += delta;
    const beams = sceneState.layers.beams;
    const pulse = 0.05 + beams * (0.3 + 0.25 * Math.sin(elapsed.current * 1.8));
    if (beamMaterialX.current) beamMaterialX.current.emissiveIntensity = pulse;
    if (beamMaterialZ.current) {
      beamMaterialZ.current.emissiveIntensity =
        0.05 + beams * (0.3 + 0.25 * Math.sin(elapsed.current * 1.8 + Math.PI));
    }
  });

  const layout = useMemo(() => {
    const columnX = [-halfW + 1, -halfW / 3, halfW / 3, halfW - 1];
    const columnZ = [-halfD + 0.7, 0, halfD - 0.7];

    const columns: Vec3[] = [];
    const slabs: Vec3[] = [];
    const beamsX: Vec3[] = [];
    const beamsZ: Vec3[] = [];
    const pileCaps: Vec3[] = [];
    const plinthX: Vec3[] = [];
    const plinthZ: Vec3[] = [];

    for (let level = 0; level < levels; level += 1) {
      const base = level * floorHeight;
      const slabY = base + floorHeight;

      slabs.push([0, slabY, 0]);

      columnX.forEach((x) => {
        columnZ.forEach((z) => {
          columns.push([x, base + floorHeight / 2, z]);
        });
      });

      // Perimeter + one spine beam per axis, sitting under each slab.
      [-halfD, 0, halfD].forEach((z) => beamsX.push([0, slabY - 0.35, z]));
      columnX.forEach((x) => beamsZ.push([x, slabY - 0.35, 0]));
    }

    // Foundation: a pile cap under every column, tied by plinth beams.
    columnX.forEach((x) => {
      columnZ.forEach((z) => {
        pileCaps.push([x, -1.25, z]);
      });
    });
    [-halfD, 0, halfD].forEach((z) => plinthX.push([0, -0.35, z]));
    columnX.forEach((x) => plinthZ.push([x, -0.35, 0]));

    return { columns, slabs, beamsX, beamsZ, pileCaps, plinthX, plinthZ };
  }, [levels, floorHeight, halfW, halfD]);

  return (
    <group name="building" position={[0, 0, 0]}>
      {/* ── FOUNDATION ────────────────────────────────────────── */}
      <group ref={foundationRef} name="foundation">
        {/* Raft */}
        <mesh position={[0, -2.05, 0]}>
          <boxGeometry args={[width + 2.4, 0.9, depth + 2.4]} />
          <meshStandardMaterial color="#5c6b7d" roughness={0.95} transparent />
        </mesh>

        <Instances limit={16} range={layout.pileCaps.length}>
          <boxGeometry args={[1.7, 1.7, 1.7]} />
          <meshStandardMaterial color="#77879b" roughness={0.9} transparent />
          {layout.pileCaps.map((position, index) => (
            <Instance key={`cap-${index}`} position={position} />
          ))}
        </Instances>

        {/* Plinth beams tying the caps together on both axes */}
        <Instances limit={4} range={layout.plinthX.length}>
          <boxGeometry args={[width, 0.5, 0.45]} />
          <meshStandardMaterial color="#6b7b8e" roughness={0.9} transparent />
          {layout.plinthX.map((position, index) => (
            <Instance key={`px-${index}`} position={position} />
          ))}
        </Instances>

        <Instances limit={6} range={layout.plinthZ.length}>
          <boxGeometry args={[0.45, 0.5, depth]} />
          <meshStandardMaterial color="#6b7b8e" roughness={0.9} transparent />
          {layout.plinthZ.map((position, index) => (
            <Instance key={`pz-${index}`} position={position} />
          ))}
        </Instances>

        {/* Ground slab */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[width, 0.32, depth]} />
          <meshStandardMaterial color="#8a9aad" roughness={0.85} transparent />
        </mesh>
      </group>

      {/* ── COLUMNS ───────────────────────────────────────────── */}
      <group ref={columnsRef} name="columns">
        <Instances limit={levels * 12} range={layout.columns.length}>
          <boxGeometry args={[0.55, floorHeight, 0.55]} />
          <meshStandardMaterial
            color="#9fb3c9"
            roughness={0.55}
            metalness={0.15}
            transparent
          />
          {layout.columns.map((position, index) => (
            <Instance key={`col-${index}`} position={position} />
          ))}
        </Instances>
      </group>

      {/* ── BEAMS ─────────────────────────────────────────────── */}
      <group ref={beamsRef} name="beams">
        <Instances limit={levels * 3} range={layout.beamsX.length}>
          <boxGeometry args={[width, 0.4, 0.35]} />
          <meshStandardMaterial
            ref={beamMaterialX}
            color="#4c8dd1"
            emissive="#4c8dd1"
            emissiveIntensity={0.15}
            roughness={0.5}
            transparent
          />
          {layout.beamsX.map((position, index) => (
            <Instance key={`bx-${index}`} position={position} />
          ))}
        </Instances>

        <Instances limit={levels * 4} range={layout.beamsZ.length}>
          <boxGeometry args={[0.35, 0.4, depth]} />
          <meshStandardMaterial
            ref={beamMaterialZ}
            color="#4c8dd1"
            emissive="#4c8dd1"
            emissiveIntensity={0.15}
            roughness={0.5}
            transparent
          />
          {layout.beamsZ.map((position, index) => (
            <Instance key={`bz-${index}`} position={position} />
          ))}
        </Instances>
      </group>

      {/* ── SLABS ─────────────────────────────────────────────── */}
      <group ref={slabsRef} name="slabs">
        <Instances limit={levels} range={layout.slabs.length}>
          <boxGeometry args={[width, 0.3, depth]} />
          <meshStandardMaterial
            color="#7f93a8"
            roughness={0.8}
            metalness={0.05}
            transparent
          />
          {layout.slabs.map((position, index) => (
            <Instance key={`slab-${index}`} position={position} />
          ))}
        </Instances>
      </group>
    </group>
  );
}

export default BuildingModel;
