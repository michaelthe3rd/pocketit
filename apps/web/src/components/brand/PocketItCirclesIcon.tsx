interface Props {
  isPro?: boolean
  size?: number
}

// Render: A → D → B → C (bowl most front, most opaque)
const PRO_COLORS  = { a: "#8de4b8", b: "#3eb474", c: "#48c47c", d: "#245c3c" }
const FREE_COLORS = { a: "#b0b0bc", b: "#68687a", c: "#787888", d: "#3f3f46" }

export function PocketItCirclesIcon({ isPro = false, size = 40 }: Props) {
  const { a, b, c, d } = isPro ? PRO_COLORS : FREE_COLORS

  return (
    <svg
      width={size}
      height={size * (96 / 80)}
      viewBox="0 6 80 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="PocketIt"
    >
      {/* A — top stem, light */}
      <circle cx={26} cy={26} r={18} fill={a} fillOpacity={0.75} />
      {/* D — bottom foot, dark */}
      <circle cx={26} cy={82} r={18} fill={d} fillOpacity={0.75} />
      {/* B — mid stem, medium */}
      <circle cx={26} cy={54} r={18} fill={b} fillOpacity={0.75} />
      {/* C — bowl, most front */}
      <circle cx={50} cy={36} r={28} fill={c} fillOpacity={0.84} />
    </svg>
  )
}
