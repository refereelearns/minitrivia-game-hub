/**
 * WORLD CONFIG — the one place to change a world's name, title, colors,
 * landscape motif and transition.
 */
import type { TransitionConfig } from "./transitions";

export type WorldId = "olympus" | "hades";

export interface WorldConfig {
  id: WorldId;
  name: string;
  title: string;
  tagline: string;
  /** Landscape layer. `tall` is used on portrait/phone screens. */
  landscape: {
    wide: string;
    tall: string;
    alt: string;
    /** Focus point of the crop, e.g. "center 60%". */
    objectPosition: string;
  };
  /** Optional foreground layer (e.g. a climber), rendered above the landscape. */
  foreground?: { src: string; alt: string; className: string };
  /** CSS colors exposed as --world-* variables (oklch). */
  colors: {
    ink: string; // headline + text on the scene
    inkMuted: string;
    accent: string; // switch + focus ring
    accentInk: string;
    surface: string; // cards / panels (translucent)
    surfaceInk: string;
    scrim: string; // gradient over the landscape for legibility
  };
  transition: TransitionConfig;
}

export const worlds: Record<WorldId, WorldConfig> = {
  olympus: {
    id: "olympus",
    name: "Olympus",
    title: "Climb today's summit",
    tagline: "Bright minds, thin air. Pick a challenge and start the ascent.",
    landscape: {
      wide: "/pixel/olympus.jpg",
      tall: "/pixel/olympus.jpg",
      alt: "A snowy mountain with pine forests and a Greek temple on its slopes",
      objectPosition: "68% 22%",
    },
    colors: {
      ink: "oklch(0.97 0.02 85)",
      inkMuted: "oklch(0.32 0.04 255)",
      accent: "oklch(0.85 0.15 84)",
      accentInk: "oklch(0.22 0.04 255)",
      surface: "oklch(0.98 0.01 240 / 0.78)",
      surfaceInk: "oklch(0.22 0.04 255)",
      scrim: "linear-gradient(180deg, #10224c47, #10224c08 45%, #101b32b8)",
    },
    transition: { kind: "fade", durationMs: 700 },
  },
  hades: {
    id: "hades",
    name: "Hades",
    title: "Descend into the deep",
    tagline: "Cold logic, slow embers. Every answer takes you further down.",
    landscape: {
      wide: "/pixel/hades.jpg",
      tall: "/pixel/hades.jpg",
      alt: "A basalt cavern with Greek ruins above a glowing river of lava",
      objectPosition: "center 50%",
    },
    colors: {
      ink: "oklch(0.96 0.01 30)",
      inkMuted: "oklch(0.82 0.02 30)",
      accent: "oklch(0.55 0.17 28)",
      accentInk: "oklch(0.98 0.01 30)",
      surface: "oklch(0.2 0.01 30 / 0.72)",
      surfaceInk: "oklch(0.95 0.01 30)",
      scrim: "linear-gradient(180deg, #1d102947, #1d10290f 45%, #1d1029bf)",
    },
    transition: { kind: "fade", durationMs: 900 },
  },
};

export const worldOrder: WorldId[] = ["olympus", "hades"];
export const defaultWorld: WorldId = "olympus";

export function isWorldId(value: string): value is WorldId {
  return value in worlds;
}

export function worldStyle(world: WorldConfig): Record<string, string> {
  const c = world.colors;
  return {
    "--world-ink": c.ink,
    "--world-ink-muted": c.inkMuted,
    "--world-accent": c.accent,
    "--world-accent-ink": c.accentInk,
    "--world-surface": c.surface,
    "--world-surface-ink": c.surfaceInk,
  };
}
