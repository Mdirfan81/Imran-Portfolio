import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import { Edges, Html, Line } from "@react-three/drei";
import * as THREE from "three";
import { bboxOf, buildGeometry, type PodiumGeometry, type TowerGeometry } from "../../../lib/buildingGeometry";
import type { BuildingConfig } from "../../../types/building";
import { BIM, type BuildingMaterials } from "./materials";

export interface ModelLayers {
  context: boolean;
  podium: boolean;
  foundations: boolean;
}

export interface HoverInfo {
  name: string;
  levels: string;
  clientX: number;
  clientY: number;
}

interface Shared {
  mats: BuildingMaterials;
  clip: THREE.Plane;
  unitBox: THREE.BufferGeometry;
}

/** One InstancedMesh for a list of box matrices. */
function Instances({
  matrices,
  geometry,
  material,
}: {
  matrices: THREE.Matrix4[];
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [matrices]);
  if (!matrices.length) return null;
  return <instancedMesh ref={ref} args={[geometry, material, matrices.length]} />;
}

/** Mesh with BIM outlines, plus a back-face cap that shows while floors rise. */
function Solid({
  geometry,
  material,
  shared,
  edge = BIM.edge,
  edgeOpacity = 0.55,
  cap = true,
  ...events
}: {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  shared: Shared;
  edge?: string;
  edgeOpacity?: number;
  cap?: boolean;
  onPointerMove?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut?: (e: ThreeEvent<PointerEvent>) => void;
}) {
  return (
    <group>
      <mesh geometry={geometry} material={material} {...events}>
        <Edges
          threshold={20}
          color={edge}
          lineWidth={1}
          transparent
          opacity={edgeOpacity}
          depthWrite={false}
          clippingPlanes={[shared.clip]}
        />
      </mesh>
      {cap ? <mesh geometry={geometry} material={shared.mats.cap} raycast={() => null} /> : null}
    </group>
  );
}

/* ───────────────────────── Tower ───────────────────────── */

function Tower({
  tower,
  shared,
  label,
  showLabel,
  interactive,
  onHover,
}: {
  tower: TowerGeometry;
  shared: Shared;
  label?: string;
  showLabel: boolean;
  /** False while the tower's layer is hidden: hidden meshes still raycast. */
  interactive: boolean;
  onHover: (h: HoverInfo | null) => void;
}) {
  const { mats, unitBox } = shared;
  const [hovered, setHovered] = useState(false);
  const context = tower.spec.style === "context";
  const lv = tower.levels;

  useEffect(() => {
    if (!interactive) setHovered(false);
  }, [interactive]);

  const events = !interactive
    ? {}
    : {
    onPointerMove: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      setHovered(true);
      onHover({ name: tower.spec.name, levels: `G+${lv.gPlus}`, clientX: e.nativeEvent.clientX, clientY: e.nativeEvent.clientY });
    },
    onPointerOut: () => {
      setHovered(false);
      onHover(null);
    },
  };

  const edge = hovered ? BIM.highlight : context ? BIM.contextEdge : BIM.edge;
  const edgeOpacity = hovered ? 1 : context ? 0.5 : 0.55;

  // Height marker off the front-left corner of the tower.
  const marker = useMemo(() => {
    const b = bboxOf(tower.spec.footprint);
    const x = b.minX - 7;
    const z = -b.minY;
    return { x, z, top: lv.top };
  }, [tower.spec.footprint, lv.top]);

  return (
    <group>
      <Solid
        geometry={tower.body}
        material={context ? mats.context : mats.body}
        shared={shared}
        edge={edge}
        edgeOpacity={edgeOpacity}
        cap={!context}
        {...events}
      />
      {tower.lobby ? (
        <Solid geometry={tower.lobby} material={mats.lobby} shared={shared} edge={edge} edgeOpacity={edgeOpacity} {...events} />
      ) : null}
      {tower.mullions ? <lineSegments geometry={tower.mullions} material={mats.mullion} /> : null}
      <lineSegments geometry={tower.floorLines} material={context ? mats.contextLine : mats.floorLine} />
      {tower.roof.map((g, i) => (
        <Solid
          key={i}
          geometry={g}
          material={context ? mats.context : mats.body}
          shared={shared}
          edge={edge}
          edgeOpacity={edgeOpacity}
          cap={!context}
        />
      ))}
      {tower.setback ? <Solid geometry={tower.setback} material={mats.body} shared={shared} edge={edge} /> : null}
      <Instances matrices={tower.windows} geometry={unitBox} material={mats.window} />
      <Instances matrices={tower.balconySlabs} geometry={unitBox} material={mats.body} />
      <Instances matrices={tower.balconyGlass} geometry={unitBox} material={mats.balcony} />
      <Instances matrices={tower.slots} geometry={unitBox} material={mats.slot} />
      <Instances matrices={tower.frame} geometry={unitBox} material={mats.frame} />

      {label ? (
        <group visible={showLabel}>
          <Line
            points={[
              [marker.x, 0, marker.z],
              [marker.x, marker.top, marker.z],
            ]}
            color="#8fa3bf"
            lineWidth={1}
          />
          <Line
            segments
            points={[
              [marker.x - 1.6, 0, marker.z],
              [marker.x + 1.6, 0, marker.z],
              [marker.x - 1.6, marker.top, marker.z],
              [marker.x + 1.6, marker.top, marker.z],
            ]}
            color="#8fa3bf"
            lineWidth={1}
          />
          {showLabel ? (
            <Html position={[marker.x - 1, marker.top * 0.55, marker.z]} center zIndexRange={[4, 0]} style={{ pointerEvents: "none" }}>
              <div className="rounded border border-amber/60 bg-ink/85 px-1.5 py-0.5 font-mono text-[11px] leading-tight whitespace-nowrap text-amber">
                {label}
                <span className="block text-[9px] text-steel">{Math.round(marker.top)} m</span>
              </div>
            </Html>
          ) : null}
        </group>
      ) : null}
    </group>
  );
}

/* ───────────────────────── Podium & landscape ───────────────────────── */

function Podium({ podium, shared, canopy, trunk }: { podium: PodiumGeometry; shared: Shared; canopy: THREE.BufferGeometry; trunk: THREE.BufferGeometry }) {
  const { mats, unitBox } = shared;
  const flatMesh = (g: THREE.BufferGeometry | undefined, m: THREE.Material) =>
    g ? <mesh geometry={g} material={m} raycast={() => null} /> : null;
  return (
    <group>
      <Solid geometry={podium.body} material={mats.podium} shared={shared} />
      {podium.floorLines ? <lineSegments geometry={podium.floorLines} material={mats.podiumLine} /> : null}
      <Instances matrices={podium.openings} geometry={unitBox} material={mats.opening} />
      {flatMesh(podium.plaza, mats.plaza)}
      {flatMesh(podium.lawn, mats.lawn)}
      {flatMesh(podium.poolRim, mats.rim)}
      {flatMesh(podium.water, mats.water)}
      {flatMesh(podium.paving, mats.paving)}
      {flatMesh(podium.beds, mats.bed)}
      {podium.pavilion ? <Solid geometry={podium.pavilion} material={mats.pavilion} shared={shared} cap={false} /> : null}
      {flatMesh(podium.pavilionGlass, mats.glass)}
      <Instances matrices={podium.trunks} geometry={trunk} material={mats.trunk} />
      <Instances matrices={podium.canopies} geometry={canopy} material={mats.tree} />
    </group>
  );
}

/* ───────────────────────── Whole building ───────────────────────── */

/**
 * Renders a BuildingConfig in plan coordinates (the viewer centres it).
 * Sub-parts: Podium, Tower (facade, crown, roof), piles, ramps, site line.
 */
function BuildingModel({
  config,
  layers,
  mats,
  clip,
  showLabels,
  onHover,
}: {
  config: BuildingConfig;
  layers: ModelLayers;
  mats: BuildingMaterials;
  clip: THREE.Plane;
  showLabels: boolean;
  onHover: (h: HoverInfo | null) => void;
}) {
  const geo = useMemo(() => buildGeometry(config), [config]);
  useEffect(() => () => geo.dispose(), [geo]);
  const shared = useMemo<Shared>(() => ({ mats, clip, unitBox: geo.unitBox }), [mats, clip, geo]);
  const labels = useMemo(() => new Map((config.labels ?? []).map((l) => [l.towerId, l.text])), [config.labels]);

  return (
    <group>
      {geo.podium ? (
        <group visible={layers.podium}>
          <Podium podium={geo.podium} shared={shared} canopy={geo.canopy} trunk={geo.trunk} />
          {geo.ramps ? <Solid geometry={geo.ramps} material={mats.ramp} shared={shared} cap={false} /> : null}
        </group>
      ) : null}

      {geo.towers.map((t) => {
        const hasLabel = labels.has(t.spec.id);
        const text = labels.get(t.spec.id) ?? `G+${t.levels.gPlus}`;
        const visible = t.spec.style === "context" ? layers.context : true;
        return (
          <group key={t.spec.id} visible={visible}>
            <Tower
              tower={t}
              shared={shared}
              label={hasLabel ? text : undefined}
              showLabel={showLabels}
              interactive={visible}
              onHover={onHover}
            />
          </group>
        );
      })}

      <group visible={layers.foundations}>
        <Instances matrices={geo.piles} geometry={geo.pileGeometry} material={mats.pile} />
      </group>

      {geo.site ? (
        <Line points={geo.site} color={BIM.site} lineWidth={1.4} dashed dashSize={2.4} gapSize={1.8} transparent opacity={0.75} />
      ) : null}
    </group>
  );
}

export default BuildingModel;
