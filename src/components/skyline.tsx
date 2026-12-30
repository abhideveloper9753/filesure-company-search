// Isometric facade lines keep the header illustration sharp at any density.
function Tower({
  x,
  y,
  w,
  h,
  step = 10,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  step?: number;
}) {
  const a = w * 0.62,
    b = w - a,
    slope = 0.32;
  return (
    <g transform={`translate(${x} ${y})`}>
      <g transform={`skewY(${(-Math.atan(slope) * 180) / Math.PI})`}>
        <rect width={a} height={h} fill="#f5f9ff" />
        {Array.from({ length: Math.floor(a / 7) }, (_, i) => (
          <path key={i} d={`M${i * 7} 0v${h}`} />
        ))}
        {Array.from({ length: Math.floor(h / step) }, (_, i) => (
          <path key={i} d={`M0 ${i * step}h${a}`} />
        ))}
      </g>
      <g transform={`translate(${a} ${-a * slope}) skewY(23)`}>
        <rect width={b} height={h} fill="#d7e7ff" />
        {Array.from({ length: Math.floor(b / 4) }, (_, i) => (
          <path key={i} d={`M${i * 4} 0v${h}`} />
        ))}
        {Array.from({ length: Math.floor(h / step) }, (_, i) => (
          <path key={i} d={`M0 ${i * step}h${b}`} />
        ))}
      </g>
    </g>
  );
}

export default function Skyline() {
  return (
    <svg
      className="sky"
      viewBox="0 0 560 260"
      fill="none"
      stroke="#81aaf0"
      strokeWidth=".85"
      aria-hidden="true"
    >
      <g opacity=".45">
        <Tower x={12} y={196} w={90} h={110} />
        <Tower x={110} y={145} w={74} h={150} />
        <Tower x={380} y={118} w={90} h={200} />
        <Tower x={479} y={75} w={106} h={230} />
      </g>
      <Tower x={189} y={100} w={87} h={210} step={15} />
      <Tower x={292} y={45} w={98} h={264} step={12} />
      <Tower x={84} y={202} w={150} h={120} />
      <Tower x={240} y={165} w={92} h={146} />
      <Tower x={360} y={150} w={128} h={160} step={16} />
      <Tower x={465} y={211} w={120} h={104} />
    </svg>
  );
}
