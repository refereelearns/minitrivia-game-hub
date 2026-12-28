import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent, PointerEvent } from "react";
import { NauticalMap } from "./NauticalMap";
import {
  coordinatesAtMapPoint,
  coordinatesFromPointer,
  countryAt,
  mapHeight,
  mapWidth,
  projectCoordinates,
  wrap,
} from "./map";

type Point = [number, number];

interface WorldMapProps {
  pin: Point | null;
  onPinChange: (coordinates: Point) => void;
  onSubmitGuess: () => void;
  highlightedCountries?: string[];
  locked: boolean;
}

interface MapDrag {
  pointerId: number;
  startX: number;
  startY: number;
  center: Point;
  moved: boolean;
}

const initialCenter: Point = [mapWidth / 2, mapHeight / 2];
const minZoom = 1;
const maxZoom = 24;
const wheelZoomSpeed = 0.0025;
const clampZoom = (value: number) => Math.max(minZoom, Math.min(maxZoom, value));

function clampLatitudeCenter(y: number, visibleHeight: number) {
  const halfHeight = Math.min(visibleHeight, mapHeight) / 2;
  return Math.max(halfHeight, Math.min(mapHeight - halfHeight, y));
}

export function WorldMap({
  pin,
  onPinChange,
  onSubmitGuess,
  highlightedCountries,
  locked,
}: WorldMapProps) {
  const mapRef = useRef<SVGSVGElement>(null);
  const drag = useRef<MapDrag | null>(null);
  const suppressClick = useRef(false);
  const [zoom, setZoom] = useState(minZoom);
  const [[centerX, savedCenterY], setCenter] = useState(initialCenter);
  const [viewport, setViewport] = useState({ width: mapWidth, height: mapHeight });
  const baseScale = Math.min(viewport.width / mapWidth, viewport.height / mapHeight);
  const scale = baseScale * zoom;
  const viewWidth = viewport.width / scale;
  const viewHeight = viewport.height / scale;
  const centerY = clampLatitudeCenter(savedCenterY, viewHeight);
  const viewBox = {
    x: centerX - viewWidth / 2,
    y: centerY - viewHeight / 2,
    width: viewWidth,
    height: viewHeight,
  };
  // The pattern can cross the date line, but its window never spans more than one world.
  const worldWidth = Math.min(viewWidth, mapWidth);
  const worldHeight = Math.min(viewHeight, mapHeight);
  const worldX = centerX - worldWidth / 2;
  const worldY = centerY - worldHeight / 2;
  const pinPosition = pin ? projectCoordinates(pin[0], pin[1]) : null;
  const pinX = pinPosition ? worldX + wrap(pinPosition[0] - worldX, mapWidth) : null;
  const selectedCountry = useMemo(() => (pin ? countryAt(pin[0], pin[1]) : null), [pin]);

  const changeZoom = useCallback(
    (value: number, x = centerX, y = centerY) => {
      const nextZoom = clampZoom(value);
      setZoom(nextZoom);
      setCenter(
        nextZoom === minZoom
          ? initialCenter
          : [wrap(x, mapWidth), clampLatitudeCenter(y, viewport.height / (baseScale * nextZoom))],
      );
    },
    [baseScale, centerX, centerY, viewport.height],
  );

  useEffect(() => {
    const map = mapRef.current;
    if (!map || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setViewport({ width, height });
    });
    observer.observe(map);
    return () => observer.disconnect();
  }, []);

  const movePin = (event: MouseEvent<SVGSVGElement>) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    if (locked) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const coordinates = coordinatesFromPointer(event.clientX, event.clientY, bounds, viewBox);
    if (coordinates) onPinChange(coordinates);
  };

  const startDrag = (event: PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0 || drag.current) return;
    suppressClick.current = false;
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      center: [centerX, centerY],
      moved: false,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const moveDrag = (event: PointerEvent<SVGSVGElement>) => {
    const activeDrag = drag.current;
    if (!activeDrag || activeDrag.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - activeDrag.startX;
    const deltaY = event.clientY - activeDrag.startY;
    if (!activeDrag.moved && Math.hypot(deltaX, deltaY) < 3) return;
    activeDrag.moved = true;
    setCenter([
      wrap(activeDrag.center[0] - deltaX / scale, mapWidth),
      clampLatitudeCenter(activeDrag.center[1] - deltaY / scale, viewHeight),
    ]);
  };

  const endDrag = (event: PointerEvent<SVGSVGElement>) => {
    const activeDrag = drag.current;
    if (!activeDrag || activeDrag.pointerId !== event.pointerId) return;
    drag.current = null;
    suppressClick.current = activeDrag.moved;
  };

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const zoomAtPointer = (event: WheelEvent) => {
      event.preventDefault();
      if (drag.current) return;
      const nextZoom = clampZoom(zoom * Math.exp(-event.deltaY * wheelZoomSpeed));
      if (nextZoom === zoom) return;
      if (nextZoom > zoom) {
        const bounds = map.getBoundingClientRect();
        const focusStrength = Math.min(0.28, Math.log(nextZoom / zoom) * 0.8);
        const offsetX = (event.clientX - bounds.left - bounds.width / 2) / scale;
        const offsetY = (event.clientY - bounds.top - bounds.height / 2) / scale;
        changeZoom(nextZoom, centerX + offsetX * focusStrength, centerY + offsetY * focusStrength);
      } else {
        changeZoom(nextZoom);
      }
    };

    map.addEventListener("wheel", zoomAtPointer, { passive: false });
    return () => map.removeEventListener("wheel", zoomAtPointer);
  }, [centerX, centerY, changeZoom, scale, zoom]);

  return (
    <div className="gl-map-frame">
      <NauticalMap
        view={viewBox}
        area={{ x: worldX, y: worldY, width: worldWidth, height: worldHeight }}
        width={viewport.width}
        height={viewport.height}
        scale={scale}
        highlightedCountries={highlightedCountries}
      />
      <svg
        ref={mapRef}
        className="gl-map"
        viewBox={`0 0 ${viewport.width} ${viewport.height}`}
        role="application"
        aria-label="Interactive world map. Drag to move, scroll to zoom, or click to place your guess. Arrow keys move the pin."
        tabIndex={0}
        onClick={movePin}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onKeyDown={(event) => {
          if (locked) return;
          if (event.key === "Enter" && pin) {
            event.preventDefault();
            onSubmitGuess();
            return;
          }
          const step = event.shiftKey ? 5 : 1;
          const change: Record<string, Point> = {
            ArrowLeft: [-step, 0],
            ArrowRight: [step, 0],
            ArrowUp: [0, step],
            ArrowDown: [0, -step],
          };
          const delta = change[event.key];
          if (delta) {
            event.preventDefault();
            const origin = pin ?? coordinatesAtMapPoint(centerX, centerY);
            if (!origin) return;
            const [longitude, latitude] = origin;
            onPinChange([
              wrap(longitude + delta[0] + 180, 360) - 180,
              Math.max(-90, Math.min(90, latitude + delta[1])),
            ]);
          }
        }}
      >
        <g
          className="gl-map-content"
          transform={`translate(${-viewBox.x * scale} ${-viewBox.y * scale}) scale(${scale})`}
        >
          <rect x={worldX} y={worldY} width={worldWidth} height={worldHeight} fill="transparent" />
          {pinPosition && pinX !== null && pinX < worldX + worldWidth && (
            <g
              className="gl-map-pin"
              transform={`translate(${pinX},${pinPosition[1]}) scale(${1 / scale})`}
            >
              <path d="M0 0H-2V-4H-5V-8H-8V-12H-11V-17H-13V-27H-10V-31H-6V-34H6V-31H10V-27H13V-17H11V-12H8V-8H5V-4H2V0Z" />
              <rect className="gl-map-pin-center" x="-4" y="-26" width="8" height="8" />
            </g>
          )}
        </g>
      </svg>
      <div className="gl-map-tools">
        <div className="gl-map-controls" role="group" aria-label="Map zoom controls">
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => changeZoom(zoom * 1.5)}
            disabled={zoom >= maxZoom}
          >
            +
          </button>
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => changeZoom(zoom / 1.5)}
            disabled={zoom <= minZoom}
          >
            −
          </button>
          <button type="button" aria-label="Reset map zoom" onClick={() => changeZoom(minZoom)}>
            Reset
          </button>
        </div>
        <p className="gl-map-location" aria-live="polite">
          {pin && (
            <>
              Selected location: <strong>{selectedCountry ?? "Open ocean"}</strong>
            </>
          )}
        </p>
      </div>
      <small className="gl-map-credit">Map boundaries: Natural Earth via world-atlas.</small>
    </div>
  );
}
