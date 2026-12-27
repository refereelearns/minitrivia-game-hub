import { cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GuessLanguage } from "@/games/guess-language/GuessLanguage";
import { today } from "@/games/guess-language/daily";
import { projectCoordinates } from "@/games/guess-language/map";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

it("places a map pin, submits it, and saves the daily run", async () => {
  render(<GuessLanguage />);
  fireEvent.click(screen.getByText(/Play today/));

  for (let i = 0; i < 10; i++) {
    const map = await screen.findByRole(
      "application",
      { name: /Interactive world map/ },
      { timeout: 10000 },
    );
    if (i === 0) expect(screen.queryByText(/lives/i)).not.toBeInTheDocument();
    vi.spyOn(map, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 960,
      height: 500,
      right: 960,
      bottom: 500,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    if (i === 0) {
      const mapContent = map.querySelector(".gl-map-content")!;
      const initialTransform = mapContent.getAttribute("transform");
      fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
      expect(mapContent.getAttribute("transform")).not.toBe(initialTransform);
      const zoomedTransform = mapContent.getAttribute("transform");
      fireEvent.mouseDown(map, { button: 0, clientX: 480, clientY: 250 });
      fireEvent.mouseMove(window, { clientX: 530, clientY: 270 });
      fireEvent.mouseUp(window);
      expect(mapContent.getAttribute("transform")).not.toBe(zoomedTransform);
      fireEvent.click(map, { clientX: 530, clientY: 270 });
      expect(map.querySelector(".gl-map-pin")).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Reset map zoom" }));
      expect(mapContent.getAttribute("transform")).toBe(initialTransform);

      const zoomIn = screen.getByRole("button", { name: "Zoom in" });
      while (!zoomIn.hasAttribute("disabled")) fireEvent.click(zoomIn);
      const maxZoomTransform = mapContent.getAttribute("transform");
      const wheelEvent = createEvent.wheel(map, {
        deltaY: -100,
        clientX: 100,
        clientY: 100,
      });
      fireEvent(map, wheelEvent);
      expect(wheelEvent.defaultPrevented).toBe(true);
      expect(mapContent.getAttribute("transform")).toBe(maxZoomTransform);
      fireEvent.click(screen.getByRole("button", { name: "Reset map zoom" }));

      fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
      const readCenter = () => {
        const transform = mapContent.getAttribute("transform")!;
        const [, translateX, translateY, scale] = transform.match(
          /translate\(([-\d.]+)\s+([-\d.]+)\)\s+scale\(([-\d.]+)\)/,
        )!;
        return [
          (480 - Number(translateX)) / Number(scale),
          (250 - Number(translateY)) / Number(scale),
        ];
      };
      const centerBeforeZoom = readCenter();
      fireEvent(map, createEvent.wheel(map, { deltaY: -100, clientX: 900, clientY: 100 }));
      const centerAfterZoom = readCenter();
      const wheelZoom = Number(
        mapContent.getAttribute("transform")!.match(/scale\(([-\d.]+)\)/)![1],
      );
      expect(wheelZoom).toBeCloseTo(1.5 * Math.exp(0.25), 5);
      expect(centerAfterZoom[0]).toBeGreaterThan(centerBeforeZoom[0]!);
      expect(centerAfterZoom[0]! - centerBeforeZoom[0]!).toBeLessThan(150);

      fireEvent(map, createEvent.wheel(map, { deltaY: 40, clientX: 0, clientY: 0 }));
      const centerAfterZoomOut = readCenter();
      expect(centerAfterZoomOut[0]).toBeCloseTo(centerAfterZoom[0]!, 5);
      expect(centerAfterZoomOut[1]).toBeCloseTo(centerAfterZoom[1]!, 5);
      fireEvent.click(screen.getByRole("button", { name: "Reset map zoom" }));
    }
    const location =
      i === 0 ? projectCoordinates(2.3522, 48.8566)! : ([480, 250] as [number, number]);
    const mapTransformBeforePin = map.querySelector(".gl-map-content")?.getAttribute("transform");
    fireEvent.click(map, { clientX: location[0], clientY: location[1] });
    if (i === 0) {
      expect(document.querySelector(".gl-map-location")?.textContent).toContain("France");
      expect(map.querySelector(".gl-map-pin path")?.getAttribute("d")).toMatch(/^M0 0/);
      expect(map.querySelector(".gl-map-content")?.getAttribute("transform")).toBe(
        mapTransformBeforePin,
      );
      fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
      expect(map.querySelector(".gl-map-pin")?.getAttribute("transform")).toContain(
        `scale(${1 / 1.5})`,
      );
      fireEvent.click(screen.getByRole("button", { name: "Reset map zoom" }));
    }
    if (i === 0) fireEvent.keyDown(map, { key: "Enter" });
    else fireEvent.click(screen.getByText(/Submit guess/));
    if (i < 9) {
      expect(await screen.findByRole("status")).toBeInTheDocument();
      if (i === 0) {
        fireEvent.keyDown(screen.getByText("Next word →"), { key: "Enter" });
        expect(screen.getByText("Question 2 / 10")).toBeInTheDocument();
      } else {
        fireEvent.click(screen.getByText(/Next word/));
      }
    }
  }
  expect(await screen.findByRole("status")).toHaveTextContent("The language is");
  fireEvent.keyDown(screen.getByText("View results →"), { key: "Enter" });
  expect(await screen.findByText("Challenge complete")).toBeInTheDocument();
  expect(document.querySelectorAll(".gl-review li")).toHaveLength(10);

  cleanup();
  render(<GuessLanguage />);
  expect(await screen.findByText("Challenge complete")).toBeInTheDocument();
  expect(document.querySelectorAll(".gl-review li")).toHaveLength(10);
});

it("recalculates saved points using the current 100-point scale", async () => {
  const day = today();
  const storageKey = "minitrivia:guess-the-language:v3:" + day;
  localStorage.setItem(
    storageKey,
    JSON.stringify({
      day,
      awaitingNext: true,
      answers: [
        {
          longitude: 2.3522,
          latitude: 48.8566,
          distanceKm: 0,
          points: 1000,
          closestCountryId: "250",
          closestCountryName: "France",
          inside: true,
        },
      ],
    }),
  );

  render(<GuessLanguage />);
  expect(await screen.findByText("100 pts")).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem(storageKey)!).answers[0].points).toBe(100);
});
