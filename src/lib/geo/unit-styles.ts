/**
 * OpenLayers style creation and caching for military unit symbols.
 *
 * Ported from orbat-mapper's geo/unitStyles.ts, adapted for React (no Vue store deps).
 * Settings are passed explicitly instead of read from Pinia stores.
 */
import Icon from "ol/style/Icon";
import Style from "ol/style/Style";
import type { CustomSymbol, UnitSymbolOptions } from "@/types/scenario-models";
import { symbolGenerator } from "@/symbology/milsymbwrapper";
import type { NUnit } from "@/types/internal-models";
import { CUSTOM_SYMBOL_PREFIX, CUSTOM_SYMBOL_SLICE } from "@/config/constants";

// ---------------------------------------------------------------------------
// Cache
// ---------------------------------------------------------------------------
export type UnitLabelData = {
  yOffset: number;
  text: string;
};

export const unitStyleCache = new Map<string, Style>();
export const selectedUnitStyleCache = new Map<string, Style>();
export const labelStyleCache = new Map<string, UnitLabelData>();

export function clearUnitStyleCache() {
  unitStyleCache.clear();
  selectedUnitStyleCache.clear();
  labelStyleCache.clear();
}

export function invalidateUnitStyle(cacheKey: string) {
  unitStyleCache.delete(cacheKey);
  selectedUnitStyleCache.delete(cacheKey);
  labelStyleCache.delete(cacheKey);
}

// ---------------------------------------------------------------------------
// Simple hash for cache keys
// ---------------------------------------------------------------------------
function hashObject(obj: Record<string, unknown>): string {
  return JSON.stringify(obj, Object.keys(obj).sort());
}

// ---------------------------------------------------------------------------
// Word-wrap utility for label text
// ---------------------------------------------------------------------------
function wordWrap(text: string, opts: { width?: number } = {}): string {
  const width = opts.width ?? 20;
  if (!text || text.length <= width) return text;
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    if (current && current.length + 1 + w.length > width) {
      lines.push(current);
      current = w;
    } else {
      current = current ? current + " " + w : w;
    }
  }
  if (current) lines.push(current);
  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// Style creation helpers
// ---------------------------------------------------------------------------
function createMilSymbolStyle(
  milSymbol: ReturnType<typeof symbolGenerator>,
  rotation: number,
) {
  const { x, y } = milSymbol.getAnchor();
  const image = new Icon({
    scale: 1 / (typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1),
    anchor: [x, y],
    anchorXUnits: "pixels",
    anchorYUnits: "pixels",
    img: milSymbol.asCanvas(),
    rotation,
  });
  return new Style({ image });
}

function createCustomSymbolStyle(
  customSymbol: CustomSymbol,
  size: number,
  rotation: number,
  color?: string,
): Style {
  const image = new Icon({
    anchor: customSymbol.anchor ?? [0.5, 0.5],
    src: customSymbol.src,
    width: size,
    crossOrigin: "anonymous",
    color,
    rotation,
  });
  return new Style({ image });
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export interface UnitStyleOptions {
  /** Base icon size in pixels (default 30) */
  mapIconSize?: number;
  /** Custom icon scale multiplier (default 1.7) */
  mapCustomIconScale?: number;
  /** Show label below symbol instead of inside (default false) */
  mapUnitLabelBelow?: boolean;
  /** Global symbol options merged into every symbol */
  globalSymbolOptions?: UnitSymbolOptions;
  /** Map of custom symbol IDs → custom symbol definitions */
  customSymbolMap?: Record<string, CustomSymbol>;
}

/**
 * Create an OpenLayers Style for a unit and return a cache key.
 *
 * Uses the unit's `_state` (current computed state) when available,
 * falling back to base properties.
 */
export function createUnitStyle(
  unit: NUnit,
  symbolOptions: UnitSymbolOptions | undefined,
  options: UnitStyleOptions = {},
  color?: string,
  rotationOverrideDeg?: number,
): { style: Style; cacheKey: string } {
  const { name, shortName } = unit;
  const sidc = unit._state?.sidc || unit.sidc;
  const symbolRotationDeg = rotationOverrideDeg ?? unit._state?.symbolRotation ?? 0;
  const symbolRotationRad = (symbolRotationDeg * Math.PI) / 180;

  const baseMapSymbolSize =
    typeof unit.style?.mapSymbolSize === "number"
      ? unit.style.mapSymbolSize
      : (options.mapIconSize ?? 30);

  const rawTextAmplifiers = unit.textAmplifiers || {};
  const hasOverriddenUniqueDesignation = Object.prototype.hasOwnProperty.call(
    rawTextAmplifiers,
    "uniqueDesignation",
  );
  const { uniqueDesignation, ...textAmplifiers } = rawTextAmplifiers;
  const resolvedUniqueDesignation = uniqueDesignation ?? shortName ?? name ?? "";
  const symbolUniqueDesignation =
    options.mapUnitLabelBelow && !hasOverriddenUniqueDesignation
      ? ""
      : resolvedUniqueDesignation;

  // Custom symbol path
  if (sidc.startsWith(CUSTOM_SYMBOL_PREFIX)) {
    const customSymbolId = sidc.slice(CUSTOM_SYMBOL_SLICE);
    const customSymbolSize =
      baseMapSymbolSize * (options.mapCustomIconScale ?? 1.7);
    const cacheKey =
      customSymbolId +
      hashObject({ symbolRotationDeg, color, customSymbolSize } as Record<string, unknown>);
    const customSymbol = options.customSymbolMap?.[customSymbolId];
    return {
      style: customSymbol
        ? createCustomSymbolStyle(customSymbol, customSymbolSize, symbolRotationRad, color)
        : new Style(),
      cacheKey,
    };
  }

  // Standard milsymbol path
  const { size: _symbolOptionSize, ...restSymbolOptions } = symbolOptions || {};
  const pixelRatio =
    typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  const resolvedSize = baseMapSymbolSize * pixelRatio;
  const milOptions = {
    size: resolvedSize,
    uniqueDesignation: symbolUniqueDesignation,
    outlineColor: "white",
    outlineWidth: 8,
    ...textAmplifiers,
    ...(options.globalSymbolOptions ?? {}),
    ...restSymbolOptions,
  };

  const milSymbol = symbolGenerator(sidc, milOptions);
  return {
    style: createMilSymbolStyle(milSymbol, symbolRotationRad),
    cacheKey:
      sidc +
      hashObject({
        ...milOptions,
        _symbolRotation: symbolRotationDeg,
      } as Record<string, unknown>),
  };
}

/**
 * Compute label text and Y-offset for rendering a unit name below its icon.
 */
export function createUnitLabelData(
  unit: NUnit,
  unitStyle: Style | undefined,
  { wrapLabels = true, wrapWidth = 20 } = {},
): UnitLabelData {
  const label = unit.shortName || unit.name || "";
  const anchor = unitStyle?.getImage()?.getAnchor() ?? [0, 0];
  const iconHeight = unitStyle?.getImage()?.getSize()?.[1] || 0;
  const scale = (unitStyle?.getImage()?.getScale() as number) || 1;
  const yOffset = (iconHeight - anchor[1]) * scale + 5;

  return {
    yOffset: unitStyle ? yOffset : 20,
    text: wrapLabels ? wordWrap(label, { width: wrapWidth }) : label,
  };
}
