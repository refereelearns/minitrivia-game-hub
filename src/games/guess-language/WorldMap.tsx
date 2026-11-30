import { useCallback } from "react";
import type { MouseEvent } from "react";
import {
  coordinatesFromPointer,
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

export function WorldMap({
  pin,
  onPinChange,
  onSubmitGuess,
  highlightedCountries = [],
}: WorldMapProps) {
  const highlighted = new Set(highlightedCountries);
  const movePin = useCallback(
    (event: MouseEvent<SVGSVGElement>) => {
      const bounds = event.currentTarget.getBoundingClientRect();
      const coordinates = coordinatesFromPointer(event.clientX, event.clientY, bounds);
      if (coordinates) onPinChange(coordinates);
    },
    [onPinChange],
  );
  const pinPosition = pin ? projectCoordinates(pin[0], pin[1]) : null;

  return (
    <div className="gl-map-frame">
      <svg
        className="gl-map"
        viewBox={`0 0 ${mapWidth} ${mapHeight}`}
        role="application"
        aria-label="Interactive world map. Click to place your guess. Arrow keys move the pin."
        tabIndex={0}
        onClick={movePin}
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
            onPinChange([
              Math.max(-180, Math.min(180, longitude + delta[0])),
              Math.max(-85, Math.min(85, latitude + delta[1])),
            ]);
          }
        }}
      >
        <rect width={mapWidth} height={mapHeight} className="gl-map-ocean" />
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
          <g className="gl-map-pin" transform={`translate(${pinPosition[0]},${pinPosition[1]})`}>
            <circle r="13" />
            <circle r="4" />
          </g>
        )}
      </svg>
    </div>
  );
}
