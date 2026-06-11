import type { ZoomLevel } from "./types";

/** "Night flight" palette. */
export const palette = {
  ink: "#101418",
  paper: "#F7F8F6",
  horizon: "#3D6B8E",
  ember: "#D98E4A",
  emberLight: "#E8B273",
  signalGreen: "#4D8A6A",
  signalAmber: "#C9913D",
  signalRed: "#B5544D",
  mist: "#8A94A0",
} as const;

export const RAIL_WIDTH = 220;
export const AXIS_HEIGHT = 36;
export const BAR_RADIUS = 10;
export const BEAM_WIDTH = 48;

export function laneHeight(zoom: ZoomLevel): number {
  return zoom === "year" ? 48 : 72;
}

export function barHeight(zoom: ZoomLevel): number {
  return zoom === "year" ? 22 : 36;
}
