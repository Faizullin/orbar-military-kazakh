/**
 * Scenario export — JSON and GeoJSON formats.
 */
import type { ScenarioDataState } from "@/store/use-scenario-store";
import type { EntityId } from "@/types/base";
import { INTERNAL_NAMES } from "@/types/internal-models";

// ---------------------------------------------------------------------------
// JSON export (native ORBAT Mapper format)
// ---------------------------------------------------------------------------

/**
 * Strip internal runtime properties (prefixed with _) from the scenario
 * and produce a clean JSON string suitable for saving/sharing.
 */
export function stringifyScenario(state: ScenarioDataState): string {
  return JSON.stringify(state.info, (key, value) => {
    if (INTERNAL_NAMES.includes(key)) return undefined;
    return value;
  }, 2);
}

export function downloadAsJson(state: ScenarioDataState, fileName?: string) {
  const name = fileName || (state.info as any)?.name || "scenario";
  const json = stringifyScenario(state);
  downloadBlob(json, `${name}.json`, "application/json");
}

// ---------------------------------------------------------------------------
// GeoJSON export
// ---------------------------------------------------------------------------

export interface GeoJsonExportOptions {
  includeUnits?: boolean;
  includeFeatures?: boolean;
  selectedUnitIds?: Set<EntityId>;
}

export function generateGeoJSON(
  state: ScenarioDataState,
  options: GeoJsonExportOptions = {},
) {
  const { includeUnits = true, includeFeatures = true, selectedUnitIds } = options;
  const features: any[] = [];

  if (includeUnits) {
    for (const unit of Object.values(state.unitMap)) {
      if (selectedUnitIds && !selectedUnitIds.has(unit.id)) continue;
      const location = unit._state?.location || unit.location;
      if (!location) continue;

      const side = state.sideMap[unit._sid];
      features.push({
        type: "Feature",
        id: unit.id,
        geometry: {
          type: "Point",
          coordinates: location,
        },
        properties: {
          name: unit.name,
          shortName: unit.shortName || "",
          sidc: unit._state?.sidc || unit.sidc,
          side: side?.name || "",
          standardIdentity: side?.standardIdentity || "",
          type: "unit",
        },
      });
    }
  }

  if (includeFeatures) {
    for (const feature of Object.values(state.featureMap)) {
      if ((feature as any)._hidden) continue;
      features.push({
        type: "Feature",
        id: feature.id,
        geometry: feature.geometry,
        properties: {
          ...feature.properties,
          name: feature.meta?.name || "",
          type: "feature",
        },
      });
    }
  }

  return {
    type: "FeatureCollection" as const,
    features,
  };
}

export function downloadAsGeoJson(
  state: ScenarioDataState,
  options: GeoJsonExportOptions = {},
  fileName?: string,
) {
  const name = fileName || (state.info as any)?.name || "scenario";
  const geojson = generateGeoJSON(state, options);
  const json = JSON.stringify(geojson, null, 2);
  downloadBlob(json, `${name}.geojson`, "application/geo+json");
}

// ---------------------------------------------------------------------------
// Download helper
// ---------------------------------------------------------------------------

function downloadBlob(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
