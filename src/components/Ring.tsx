export function Ring({ value, goal, label, sub }: { value: number; goal: number; label: string; sub: string }) {
  const r = 70, c = 2 * Math.PI * r
  const pct = Math.min(value / Math.max(goal, 1), 1)
  const over = value > goal
  return (
    <div className="ring">
      <svg viewBox="0 0 170 170" width="170" height="170">
        <circle cx="85" cy="85" r={r} className="ring-bg" />
        <circle cx="85" cy="85" r={r} className={'ring-fg' + (over ? ' over' : '')}
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform="rotate(-90 85 85)" />
      </svg>
      <div className="ring-txt"><b>{label}</b><span>{sub}</span></div>
    </div>
  )
}
export function Bar({ name, value, goal, cls }: { name: string; value: number; goal: number; cls: string }) {
  return (
    <div className="bar">
      <div className="bar-top"><span>{name}</span><span>{Math.round(value)}/{goal} g</span></div>
      <div className="bar-track"><div className={'bar-fill ' + cls} style={{ width: Math.min(100, (value / Math.max(goal, 1)) * 100) + '%' }} /></div>
    </div>
  )
}
