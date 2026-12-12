import type { BuildingConfig } from "../types/building";

/**
 * Building configs, one file per project in src/data/models. Each is its
 * own small chunk, fetched only when a viewer opens.
 */
const loaders = import.meta.glob<{ default: BuildingConfig }>("../data/models/*.ts");

const cache = new Map<string, Promise<BuildingConfig>>();

export function hasBuilding(id: string): boolean {
  return `../data/models/${id}.ts` in loaders;
}

/** Same promise for the same id, so React's `use()` can suspend on it. */
export function loadBuilding(id: string): Promise<BuildingConfig> {
  let p = cache.get(id);
  if (!p) {
    const load = loaders[`../data/models/${id}.ts`];
    p = load ? load().then((m) => m.default) : Promise.reject(new Error(`No building model "${id}"`));
    cache.set(id, p);
  }
  return p;
}
