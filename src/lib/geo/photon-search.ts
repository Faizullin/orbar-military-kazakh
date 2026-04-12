/**
 * Photon geocoding API client (komoot.io).
 * Free, OpenStreetMap-based, no API key required.
 */

export interface PhotonResult {
  name: string;
  country?: string;
  city?: string;
  state?: string;
  coordinates: [number, number]; // [lon, lat]
  extent?: [number, number, number, number]; // [minLon, minLat, maxLon, maxLat]
  osmKey?: string;
  osmValue?: string;
}

const PHOTON_API = "https://photon.komoot.io/api/";

export async function searchPlaces(
  query: string,
  options: { limit?: number; lang?: string; lon?: number; lat?: number } = {},
): Promise<PhotonResult[]> {
  if (!query || query.length < 2) return [];

  const { limit = 8, lang = "en", lon, lat } = options;
  const params = new URLSearchParams({ q: query, limit: String(limit), lang });
  if (lon !== undefined && lat !== undefined) {
    params.set("lon", String(lon));
    params.set("lat", String(lat));
  }

  const res = await fetch(`${PHOTON_API}?${params}`);
  if (!res.ok) return [];

  const data = await res.json();
  if (!data?.features) return [];

  return data.features.map((f: any): PhotonResult => {
    const props = f.properties || {};
    const coords = f.geometry?.coordinates as [number, number];
    return {
      name: props.name || "Unknown",
      country: props.country,
      city: props.city,
      state: props.state,
      coordinates: coords,
      extent: props.extent,
      osmKey: props.osm_key,
      osmValue: props.osm_value,
    };
  });
}
