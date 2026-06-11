import { BEAM_WIDTH } from "../tokens";
import { fmtShort } from "../lib/time";

interface NowBeamProps {
  x: number;
  height: number;
  now: number;
  uid: string;
}

/**
 * The signature element: a soft 48px vertical beam of light with a crisp
 * 1.5px core line and a "Today · Jun 10" cap label.
 */
export function NowBeam({ x, height, now, uid }: NowBeamProps) {
  const label = `Today · ${fmtShort(now)}`;
  return (
    <g className="hz-now-beam" aria-hidden="true">
      <rect
        x={x - BEAM_WIDTH / 2}
        y={0}
        width={BEAM_WIDTH}
        height={height}
        fill={`url(#${uid}-beam)`}
      />
      <line x1={x} y1={0} x2={x} y2={height} className="hz-now-core" />
      <g className="hz-now-cap" transform={`translate(${x}, 10)`}>
        <rect x={-46} y={-10} width={92} height={20} rx={10} />
        <text x={0} y={4} textAnchor="middle">
          {label}
        </text>
      </g>
    </g>
  );
}
