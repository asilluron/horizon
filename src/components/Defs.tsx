import { palette } from "../tokens";

/** Shared SVG defs: ember progress gradient, future hatch, Now-beam gradient. */
export function Defs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-ember`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor={palette.ember} />
        <stop offset="100%" stopColor={palette.emberLight} />
      </linearGradient>
      <pattern
        id={`${uid}-hatch`}
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <line x1="0" y1="0" x2="0" y2="6" stroke={palette.mist} strokeWidth="1" opacity="0.35" />
      </pattern>
      <linearGradient id={`${uid}-beam`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor={palette.horizon} stopOpacity="0" />
        <stop offset="50%" stopColor={palette.horizon} stopOpacity="0.08" />
        <stop offset="100%" stopColor={palette.horizon} stopOpacity="0" />
      </linearGradient>
    </defs>
  );
}
