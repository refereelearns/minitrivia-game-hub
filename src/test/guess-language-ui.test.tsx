import { cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GuessLanguage } from "@/games/guess-language/GuessLanguage";
import { today } from "@/games/guess-language/daily";
import { mapHeight, mapWidth, projectCoordinates } from "@/games/guess-language/map";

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
      width: mapWidth,
      height: mapHeight,
      right: mapWidth,
      bottom: mapHeight,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    if (i === 0) {
      const mapContent = map.querySelector(".gl-map-content")!;
      const worldWindow = mapContent.querySelector("rect")!;
      const initialTransform = mapContent.getAttribute("transform");
      const zoomOut = screen.getByRole("button", { name: "Zoom out" });
      expect(zoomOut).toBeDisabled();
      expect(worldWindow).toHaveAttribute("width", String(mapWidth));
      expect(worldWindow).toHaveAttribute("height", String(mapHeight));
      const pointer = (type: string, clientX: number, clientY: number) => {
        const event = new MouseEvent(type, { bubbles: true, button: 0, clientX, clientY });
        Object.defineProperty(event, "pointerId", { value: 1 });
        fireEvent(map, event);
      };

      const france = projectCoordinates(2.3522, 48.8566)!;
      pointer("pointerdown", 10, 10);
      pointer("pointermove", 25 + mapWidth * 2, 30 + mapHeight * 2);
      pointer("pointerup", 25 + mapWidth * 2, 30 + mapHeight * 2);
      expect(mapContent.getAttribute("transform")).not.toBe(initialTransform);
      expect(worldWindow).toHaveAttribute("y", "0");
      expect(worldWindow).toHaveAttribute("width", String(mapWidth));
      fireEvent.click(map, { clientX: 25, clientY: 30 });
      expect(map.querySelector(".gl-map-pin")).toBeNull();
      fireEvent.click(map, { clientX: france[0] + 15, clientY: france[1] });
      expect(document.querySelector(".gl-map-location")).toHaveTextContent("France");
      fireEvent.click(screen.getByRole("button", { name: "Reset map zoom" }));

      fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
      expect(mapContent.getAttribute("transform")).not.toBe(initialTransform);
      const zoomedTransform = mapContent.getAttribute("transform");
      pointer("pointerdown", 480, 250);
      pointer("pointermove", 530, 270 + mapHeight * 2);
      pointer("pointerup", 530, 270 + mapHeight * 2);
      expect(mapContent.getAttribute("transform")).not.toBe(zoomedTransform);
      expect(worldWindow).toHaveAttribute("y", "0");
      pointer("pointerdown", 480, 250);
      pointer("pointermove", 480, 250 - mapHeight * 2);
      pointer("pointerup", 480, 250 - mapHeight * 2);
      expect(
        Number(worldWindow.getAttribute("y")) + Number(worldWindow.getAttribute("height")),
      ).toBe(mapHeight);
      fireEvent.click(zoomOut);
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
          (mapWidth / 2 - Number(translateX)) / Number(scale),
          (mapHeight / 2 - Number(translateY)) / Number(scale),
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
