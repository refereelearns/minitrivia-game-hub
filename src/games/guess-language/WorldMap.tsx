import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import {
  coordinatesFromPointer,
  countryAt,
  countryPaths,
  mapHeight,
  mapWidth,
  projectCoordinates,
} from "./map";

interface WorldMapProps {
  pin: [number, number] | null;
  onPinChange: (coordinates: [number, number]) => void;
  onSubmitGuess: () => void;
  highlightedCountries?: string[];
}

interface MapDrag {
  startX: number;
  startY: number;
  viewBox: { x: number; y: number; width: number; height: number };
  moved: boolean;
}

const maxZoom = 24;
const wheelZoomSpeed = 0.0025;
const clampZoom = (value: number) => Math.max(1, Math.min(maxZoom, value));

export function WorldMap({
  pin,
  onPinChange,
  onSubmitGuess,
  highlightedCountries = [],
}: WorldMapProps) {
  const highlighted = new Set(highlightedCountries);
  const mapRef = useRef<SVGSVGElement>(null);
  const drag = useRef<MapDrag | null>(null);
  const suppressClick = useRef(false);
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState<[number, number]>([mapWidth / 2, mapHeight / 2]);
  const [isDragging, setIsDragging] = useState(false);
  const viewWidth = mapWidth / zoom;
  const viewHeight = mapHeight / zoom;
  const viewX = Math.max(0, Math.min(mapWidth - viewWidth, center[0] - viewWidth / 2));
  const viewY = Math.max(0, Math.min(mapHeight - viewHeight, center[1] - viewHeight / 2));
  const viewBox = {
    x: viewX,
    y: viewY,
    width: viewWidth,
    height: viewHeight,
  };
  const movePin = (event: MouseEvent<SVGSVGElement>) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    const bounds = event.currentTarget.getBoundingClientRect();
    const coordinates = coordinatesFromPointer(event.clientX, event.clientY, bounds, viewBox);
    if (coordinates) onPinChange(coordinates);
  };
  const pinPosition = pin ? projectCoordinates(pin[0], pin[1]) : null;
  const selectedCountry = pin ? countryAt(pin[0], pin[1]) : null;

  const startDrag = (event: MouseEvent<SVGSVGElement>) => {
    suppressClick.current = false;
    if (event.button !== 0 || zoom <= 1) return;
    event.preventDefault();
    drag.current = {
      startX: event.clientX,
      startY: event.clientY,
      viewBox,
      moved: false,
    };
  };

  useEffect(() => {
    const moveDrag = (event: globalThis.MouseEvent) => {
      const activeDrag = drag.current;
      if (!activeDrag) return;

      const deltaX = event.clientX - activeDrag.startX;
      const deltaY = event.clientY - activeDrag.startY;
      if (!activeDrag.moved && Math.hypot(deltaX, deltaY) < 3) return;
      activeDrag.moved = true;
      setIsDragging(true);

      const bounds = mapRef.current?.getBoundingClientRect();
      if (!bounds?.width || !bounds.height) return;
      event.preventDefault();
      setCenter([
        activeDrag.viewBox.x +
          activeDrag.viewBox.width / 2 -
          (deltaX * activeDrag.viewBox.width) / bounds.width,
        activeDrag.viewBox.y +
          activeDrag.viewBox.height / 2 -
          (deltaY * activeDrag.viewBox.height) / bounds.height,
      ]);
    };

    const endDrag = () => {
      const activeDrag = drag.current;
      if (!activeDrag) return;
      drag.current = null;
      setIsDragging(false);
      if (activeDrag.moved) suppressClick.current = true;
    };

    window.addEventListener("mousemove", moveDrag);
    window.addEventListener("mouseup", endDrag);
    return () => {
      window.removeEventListener("mousemove", moveDrag);
      window.removeEventListener("mouseup", endDrag);
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const zoomAtPointer = (event: WheelEvent) => {
      event.preventDefault();
      const nextZoom = clampZoom(zoom * Math.exp(-event.deltaY * wheelZoomSpeed));
      if (nextZoom === zoom) return;

      const currentCenter: [number, number] = [viewX + viewWidth / 2, viewY + viewHeight / 2];

      if (nextZoom > zoom) {
        const bounds = map.getBoundingClientRect();
        if (bounds.width && bounds.height) {
          const pointerPoint: [number, number] = [
            viewX + ((event.clientX - bounds.left) / bounds.width) * viewWidth,
            viewY + ((event.clientY - bounds.top) / bounds.height) * viewHeight,
          ];
          const focusStrength = Math.min(0.28, Math.log(nextZoom / zoom) * 0.8);
          setCenter([
            currentCenter[0] + (pointerPoint[0] - currentCenter[0]) * focusStrength,
            currentCenter[1] + (pointerPoint[1] - currentCenter[1]) * focusStrength,
          ]);
        }
      } else {
        setCenter(currentCenter);
      }
      setZoom(nextZoom);
    };

    map.addEventListener("wheel", zoomAtPointer, { passive: false });
    return () => map.removeEventListener("wheel", zoomAtPointer);
  }, [viewX, viewY, viewWidth, viewHeight, zoom]);

  return (
    <div className={isDragging ? "gl-map-frame is-dragging" : "gl-map-frame"}>
      <div className="gl-map-controls" aria-label="Map zoom controls">
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => setZoom((current) => clampZoom(current * 1.5))}
          disabled={zoom >= maxZoom}
        >
          +
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => setZoom((current) => clampZoom(current / 1.5))}
          disabled={zoom <= 1}
        >
          −
        </button>
        <button
          type="button"
          aria-label="Reset map zoom"
          onClick={() => {
            setZoom(1);
            setCenter([mapWidth / 2, mapHeight / 2]);
          }}
        >
          Reset
        </button>
      </div>
      <svg
        ref={mapRef}
        className={zoom > 1 ? "gl-map zoomed" : "gl-map"}
        viewBox={`0 0 ${mapWidth} ${mapHeight}`}
        role="application"
        aria-label="Interactive world map. Click to place your guess. Use the mouse wheel to zoom, hold the left mouse button and drag to move the map; arrow keys move the pin."
        tabIndex={0}
        onClick={movePin}
        onMouseDown={startDrag}
        onKeyDown={(event) => {
          if (event.key === "Enter" && pin) {
            event.preventDefault();
            onSubmitGuess();
            return;
          }
          if (!pin) return;
          const [longitude, latitude] = pin;
          const step = event.shiftKey ? 5 : 1;
          const change: Record<string, [number, number]> = {
            ArrowLeft: [-step, 0],
            ArrowRight: [step, 0],
            ArrowUp: [0, step],
            ArrowDown: [0, -step],
          };
          const delta = change[event.key];
          if (delta) {
            event.preventDefault();
            const coordinates: [number, number] = [
              Math.max(-180, Math.min(180, longitude + delta[0])),
              Math.max(-85, Math.min(85, latitude + delta[1])),
            ];
            onPinChange(coordinates);
          }
        }}
      >
        <rect width={mapWidth} height={mapHeight} className="gl-map-ocean" />
        <g
          className="gl-map-content"
          transform={`translate(${-viewBox.x * zoom} ${-viewBox.y * zoom}) scale(${zoom})`}
        >
          {countryPaths.map((country) => (
            <path
              key={country.key}
              d={country.d}
              className={highlighted.has(country.id) ? "gl-country target" : "gl-country"}
            >
              <title>{country.name}</title>
            </path>
          ))}
          {pinPosition && (
            <g
              className="gl-map-pin"
              transform={`translate(${pinPosition[0]},${pinPosition[1]}) scale(${1 / zoom})`}
            >
              <path d="M0 0C-3 -5 -12 -16 -12 -24a12 12 0 1 1 24 0c0 8-9 19-12 24Z" />
              <circle cy="-24" r="4" />
            </g>
          )}
        </g>
      </svg>
      <p className="gl-map-location" aria-live="polite">
        {pin ? (
          <>
            Selected location: <strong>{selectedCountry ?? "Open ocean"}</strong>
          </>
        ) : (
          "Click the map to place your pin."
        )}
      </p>
    </div>
  );
}
