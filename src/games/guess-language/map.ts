import { geoContains, geoPath, geoProjection } from "d3-geo";
import type { GeoRawProjection } from "d3-geo";
import { feature } from "topojson-client";
import type { Feature, FeatureCollection, Geometry, Position } from "geojson";
import topology from "world-atlas/countries-50m.json";

export interface CountryProperties {
  name: string;
}

export type CountryFeature = Feature<Geometry, CountryProperties>;

const countriesData = feature(topology, topology.objects.countries) as FeatureCollection<
  Geometry,
  CountryProperties
>;
export const countries = countriesData.features;
export const countryById = new Map<string, CountryFeature[]>();
for (const country of countries) {
  if (country.id === undefined) continue;
  const countryId = String(country.id);
  countryById.set(countryId, [...(countryById.get(countryId) ?? []), country]);
}

export const mapWidth = 960;
export const mapHeight = 660;
// Miller's cylindrical latitude spacing, fitted to the game's rectangular atlas.
const millerHeight = (Math.PI * mapHeight) / (mapWidth * Math.log(Math.tan(Math.PI * 0.45)));
const miller: GeoRawProjection = (longitude, latitude) => [
  longitude,
  millerHeight * Math.log(Math.tan(Math.PI / 4 + 0.4 * latitude)),
];
miller.invert = (x, y) => [x, (Math.atan(Math.exp(y / millerHeight)) - Math.PI / 4) / 0.4];

export const projection = geoProjection(miller)
  .scale(mapWidth / (2 * Math.PI))
  .translate([mapWidth / 2, mapHeight / 2])
  .precision(0.2);
const path = geoPath(projection);

export const coastlinePath = path(feature(topology, topology.objects.land)) ?? "";
export const countryPaths = countries.map((country) => ({
  id: String(country.id ?? country.properties.name),
  bounds: path.bounds(country),
  d: path(country) ?? "",
}));

export function countryAt(longitude: number, latitude: number): string | null {
  const country = countries.find(
    (candidate) => candidate.geometry && geoContains(candidate, [longitude, latitude]),
  );
  return country?.properties.name ?? null;
}

const earthRadiusKm = 6371.0088;

function vector(position: Position): [number, number, number] {
  const longitude = position[0];
  const latitude = position[1];
  if (longitude === undefined || latitude === undefined)
    throw new Error("Map geometry contains an invalid coordinate.");
  const lon = (longitude * Math.PI) / 180;
  const lat = (latitude * Math.PI) / 180;
  const cosLat = Math.cos(lat);
  return [cosLat * Math.cos(lon), cosLat * Math.sin(lon), Math.sin(lat)];
}

function dot(a: number[], b: number[]) {
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
}

function cross(a: number[], b: number[]): [number, number, number] {
  return [
    a[1]! * b[2]! - a[2]! * b[1]!,
    a[2]! * b[0]! - a[0]! * b[2]!,
    a[0]! * b[1]! - a[1]! * b[0]!,
  ];
}

function normalize(value: number[]): [number, number, number] | null {
  const length = Math.sqrt(dot(value, value));
  if (length < 1e-12) return null;
  return [value[0]! / length, value[1]! / length, value[2]! / length];
}

function angle(a: number[], b: number[]) {
  return Math.atan2(Math.sqrt(dot(cross(a, b), cross(a, b))), dot(a, b));
}

function distanceToSegment(point: number[], start: number[], end: number[]) {
  const normal = normalize(cross(start, end));
  if (!normal) return Math.min(angle(point, start), angle(point, end));

  const projected = normalize([
    point[0]! - dot(point, normal) * normal[0],
    point[1]! - dot(point, normal) * normal[1],
    point[2]! - dot(point, normal) * normal[2],
  ]);
  if (!projected) return Math.min(angle(point, start), angle(point, end));

  const segmentAngle = angle(start, end);
  const candidates = [projected, projected.map((coordinate) => -coordinate)];
  for (const candidate of candidates) {
    if (angle(start, candidate) + angle(candidate, end) <= segmentAngle + 1e-8)
      return angle(point, candidate);
  }
  return Math.min(angle(point, start), angle(point, end));
}

function forEachRing(geometry: Geometry, visit: (ring: Position[]) => void) {
  if (geometry.type === "Polygon") {
    geometry.coordinates.forEach(visit);
  } else if (geometry.type === "MultiPolygon") {
    geometry.coordinates.forEach((polygon) => polygon.forEach(visit));
  } else if (geometry.type === "GeometryCollection") {
    geometry.geometries.forEach((part) => forEachRing(part, visit));
  }
}

export interface ClosestArea {
  distanceKm: number;
  countryId: string;
  countryName: string;
  inside: boolean;
}

export function closestArea(
  longitude: number,
  latitude: number,
  countryIds: string[],
): ClosestArea {
  const point: [number, number] = [longitude, latitude];
  const pointVector = vector(point);
  let closest: ClosestArea | null = null;

  for (const countryId of countryIds) {
    for (const country of countryById.get(countryId) ?? []) {
      if (!country.geometry) continue;
      if (geoContains(country, point)) {
        return {
          distanceKm: 0,
          countryId,
          countryName: country.properties.name,
          inside: true,
        };
      }

      let distance = Infinity;
      forEachRing(country.geometry, (ring) => {
        for (let i = 1; i < ring.length; i++) {
          distance = Math.min(
            distance,
            distanceToSegment(pointVector, vector(ring[i - 1]!), vector(ring[i]!)) * earthRadiusKm,
          );
        }
      });

      if (!closest || distance < closest.distanceKm) {
        closest = {
          distanceKm: distance,
          countryId,
          countryName: country.properties.name,
          inside: false,
        };
      }
    }
  }

  if (!closest) throw new Error("No mapped legal territory exists for this language.");
  return closest;
}

export function wrap(value: number, period: number): number {
  const remainder = value % period;
  return remainder < 0 ? remainder + period : remainder;
}

export function coordinatesFromPointer(
  clientX: number,
  clientY: number,
  bounds: Pick<DOMRect, "left" | "top" | "width" | "height">,
  viewBox: { x: number; y: number; width: number; height: number } = {
    x: 0,
    y: 0,
    width: mapWidth,
    height: mapHeight,
  },
): [number, number] | null {
  if (!bounds.width || !bounds.height) return null;
  const offsetX = ((clientX - bounds.left) / bounds.width) * viewBox.width;
  const margin = Math.max(0, (viewBox.width - mapWidth) / 2);
  if (offsetX < margin || offsetX >= viewBox.width - margin) return null;
  return coordinatesAtMapPoint(
    viewBox.x + offsetX,
    viewBox.y + ((clientY - bounds.top) / bounds.height) * viewBox.height,
  );
}

export function coordinatesAtMapPoint(x: number, y: number): [number, number] | null {
  if (!projection.invert || y < 0 || y > mapHeight) return null;
  const point = projection.invert([wrap(x, mapWidth), y]);
  if (!point || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) return null;
  return [Math.max(-180, Math.min(180, point[0])), Math.max(-90, Math.min(90, point[1]))];
}

export function projectCoordinates(longitude: number, latitude: number): [number, number] | null {
  const point = projection([longitude, latitude]);
  return point ? [point[0]!, point[1]!] : null;
}
