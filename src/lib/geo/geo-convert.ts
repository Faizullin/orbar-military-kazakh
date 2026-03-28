import { CoordinateFormatType } from "@/hooks/use-show-location-control";
import type { Position } from "geojson";
import { forward } from "mgrs";
import { type CoordinateFormat, toStringHDMS } from "ol/coordinate";

export type MGRSPrecision = 1 | 2 | 3 | 4 | 5;

/**
 * Formats coordinates into Decimal Degrees string (e.g. 60.000° N 30.000° E)
 */
export function formatDecimalDegrees(p: Position, precision: number): string {
  const [lon, lat] = p;
  return `${Math.abs(lat).toFixed(precision)}° ${lat >= 0 ? "N" : "S"} ${Math.abs(
    lon
  ).toFixed(precision)}° ${lon >= 0 ? "E" : "W"}`;
}

/**
 * Formats coordinates into MGRS string with spaces for readability
 */
export function formatMGRS(p: Position | undefined, precision: MGRSPrecision = 5): string {
  if (!p) return "";
  
  // mgrs.forward expects [longitude, latitude]
  const mgrs: string = forward(p as [number, number], precision);
  const n = mgrs.length;
  const eastingI = n - precision * 2;
  
  // Adds spaces between Grid Zone, Square ID, Easting, and Northing
  return `${mgrs.slice(0, eastingI - 2)} ${mgrs.slice(
    eastingI - 2,
    eastingI
  )} ${mgrs.slice(eastingI, n - precision)} ${mgrs.slice(n - precision)}`;
}

/**
 * Returns the OpenLayers-compatible formatting function based on the selected type
 */
export function getCoordinateFormatFunction(
  format: CoordinateFormatType
): CoordinateFormat {
  if (format === "DegreeMinuteSeconds" || format === "dms") {
    // OpenLayers native HDMS formatter
    return (v: any) => toStringHDMS(v, 0);
  }
  
  if (format === "MGRS") {
    return (v: any) => formatMGRS(v, 4);
  }
  
  // Default to Decimal Degrees
  return (v: any) => formatDecimalDegrees(v, 3);
}

/**
 * Ensures an extent array is valid [minX, minY, maxX, maxY] 
 * even if coordinates were provided in reverse order.
 */
export function fixExtent(extent: number[] | null | undefined = []) {
  if (!extent || extent.length === 0) return;
  const [minx, miny, maxx, maxy] = extent;
  return [
    Math.min(minx, maxx),
    Math.min(miny, maxy),
    Math.max(minx, maxx),
    Math.max(miny, maxy),
  ];
}