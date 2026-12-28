import { useEffect, useRef } from "react";
import { coastlinePath, countryPaths, mapHeight, mapWidth } from "./map";

type Rectangle = { x: number; y: number; width: number; height: number };

interface NauticalMapProps {
  view: Rectangle;
  area: Rectangle;
  width: number;
  height: number;
  scale: number;
  highlightedCountries?: string[] | undefined;
}

const landColors = ["#f3d9a1", "#ebcb90", "#efd29a", "#f7e0ac", "#eac98b", "#f0d6a4"];
const compass = { x: 135, y: 440 };
const fullCircle = 2 * Math.PI;
let shapes: ReturnType<typeof createCountryShapes> | undefined;
let coastline: Path2D | undefined;
let paper: HTMLCanvasElement | undefined;

function createCountryShapes() {
  return countryPaths.map((country, index) => ({
    id: country.id,
    bounds: country.bounds,
    shape: new Path2D(country.d),
    color: country.id === "010" ? "#efe0bd" : landColors[index % landColors.length]!,
  }));
}

function makePaper() {
  const texture = document.createElement("canvas");
  texture.width = texture.height = 120;
  const ctx = texture.getContext("2d");
  if (!ctx) return texture;
  let grain = 31;
  const sample = () => {
    grain = (grain * 16807) % 2147483647;
    return grain / 2147483647;
  };
  for (let i = 0; i < 3400; i++) {
    const x = sample() * texture.width;
    const y = sample() * texture.height;
    ctx.fillStyle = i % 2 ? "#70461e24" : "#fff3c850";
    ctx.fillRect(x, y, 0.5 + sample() * 1.15, 0.5 + sample());
  }
  return texture;
}

function drawCompass(ctx: CanvasRenderingContext2D, step: number, visibility: number) {
  const radius = 39;
  ctx.save();
  ctx.translate(compass.x, compass.y);
  ctx.globalAlpha = visibility;

  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = (i * fullCircle) / 16;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    ctx.moveTo(x * radius, y * radius);
    ctx.lineTo(x * mapWidth * 1.4, y * mapWidth * 1.4);
  }
  ctx.strokeStyle = "#794d2c39";
  ctx.lineWidth = 0.85 * step;
  ctx.stroke();

  ctx.strokeStyle = "#795131";
  ctx.lineWidth = step;
  for (const ring of [radius - 4, radius]) {
    ctx.beginPath();
    ctx.arc(0, 0, ring, 0, fullCircle);
    ctx.stroke();
  }

  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i * fullCircle) / 8);
    const tip = i % 2 === 0 ? 53 : 29;
    ctx.beginPath();
    ctx.moveTo(0, -tip);
    ctx.lineTo(7, -7);
    ctx.lineTo(0, 0);
    ctx.lineTo(-7, -7);
    ctx.closePath();
    ctx.fillStyle = i === 0 ? "#9b4833" : "#805636";
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -tip);
    ctx.lineTo(7, -7);
    ctx.lineTo(0, 0);
    ctx.fillStyle = "#f4dbae";
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 3.5, 0, fullCircle);
  ctx.fillStyle = "#65432b";
  ctx.fill();
  ctx.restore();
}

function drawMapBorder(ctx: CanvasRenderingContext2D, step: number) {
  ctx.beginPath();
  for (const y of [5, mapHeight - 12]) {
    ctx.moveTo(0, y - 2);
    ctx.lineTo(mapWidth, y - 2);
    ctx.moveTo(0, y + 9);
    ctx.lineTo(mapWidth, y + 9);
    for (let x = 0; x < mapWidth; x += 16) {
      ctx.moveTo(x, y + 7);
      ctx.lineTo(x + 12, y + 7);
      ctx.lineTo(x + 12, y);
      ctx.lineTo(x + 3, y);
      ctx.lineTo(x + 3, y + 4);
      ctx.lineTo(x + 8, y + 4);
    }
  }
  ctx.strokeStyle = "#794d2c75";
  ctx.lineWidth = 0.8 * step;
  ctx.stroke();
}

function paintTile(
  ctx: CanvasRenderingContext2D,
  tileX: number,
  area: Rectangle,
  step: number,
  highlighted: ReadonlySet<string>,
) {
  ctx.save();
  ctx.translate(tileX, 0);
  ctx.beginPath();
  ctx.rect(0, 0, mapWidth, mapHeight);
  ctx.clip();

  drawCompass(ctx, step, Math.min(0.85, area.width / mapWidth));

  const countries = (shapes ??= createCountryShapes()).filter(
    ({ bounds: [[left, top], [right, bottom]] }) =>
      right + tileX >= area.x &&
      left + tileX <= area.x + area.width &&
      bottom >= area.y &&
      top <= area.y + area.height,
  );
  for (const country of countries) {
    ctx.fillStyle = country.color;
    ctx.fill(country.shape);
  }
  ctx.strokeStyle = "#856343";
  ctx.lineWidth = 0.75 * step;
  for (const country of countries) ctx.stroke(country.shape);

  const coast = (coastline ??= new Path2D(coastlinePath));
  ctx.strokeStyle = "#855a3b4d";
  ctx.lineWidth = 3.5 * step;
  ctx.stroke(coast);
  ctx.strokeStyle = "#623f27";
  ctx.lineWidth = 1.15 * step;
  ctx.stroke(coast);

  ctx.fillStyle = "#b75439";
  ctx.strokeStyle = "#6b3528";
  ctx.lineWidth = 1.4 * step;
  for (const country of countries) {
    if (!highlighted.has(country.id)) continue;
    ctx.fill(country.shape);
    ctx.stroke(country.shape);
  }
  if (area.width > mapWidth * 0.7) drawMapBorder(ctx, step);
  ctx.restore();
}

export function NauticalMap({
  view,
  area,
  width,
  height,
  scale,
  highlightedCountries,
}: NauticalMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { x: viewX, y: viewY } = view;
  const { x, y, width: areaWidth, height: areaHeight } = area;

  useEffect(() => {
    if (typeof Path2D === "undefined") return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const density = Math.min(window.devicePixelRatio || 1, 3);
    const columns = Math.max(1, Math.round(width * density));
    const rows = Math.max(1, Math.round(height * density));
    if (canvas.width !== columns) canvas.width = columns;
    if (canvas.height !== rows) canvas.height = rows;
    const pixelX = columns / width;
    const pixelY = rows / height;
    const step = 1 / scale;
    const visibleArea = { x, y, width: areaWidth, height: areaHeight };
    const highlighted = new Set(highlightedCountries);

    ctx.resetTransform();
    ctx.clearRect(0, 0, columns, rows);
    ctx.setTransform(
      scale * pixelX,
      0,
      0,
      scale * pixelY,
      -viewX * scale * pixelX,
      -viewY * scale * pixelY,
    );
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, areaWidth, areaHeight);
    ctx.clip();
    const parchment = ctx.createLinearGradient(0, 0, 0, mapHeight);
    parchment.addColorStop(0, "#dbb27e");
    parchment.addColorStop(0.48, "#ead0a1");
    parchment.addColorStop(1, "#d5a878");
    ctx.fillStyle = parchment;
    ctx.fillRect(x, y, areaWidth, areaHeight);

    const firstTile = Math.floor(x / mapWidth);
    const lastTile = Math.ceil((x + areaWidth) / mapWidth);
    for (let tile = firstTile; tile < lastTile; tile++) {
      paintTile(ctx, tile * mapWidth, visibleArea, step, highlighted);
    }
    const texture = ctx.createPattern((paper ??= makePaper()), "repeat");
    if (texture) {
      ctx.setTransform(pixelX, 0, 0, pixelY, 0, 0);
      ctx.fillStyle = texture;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }, [areaHeight, areaWidth, height, highlightedCountries, scale, viewX, viewY, width, x, y]);

  return <canvas ref={canvasRef} className="gl-map-art" aria-hidden="true" />;
}
