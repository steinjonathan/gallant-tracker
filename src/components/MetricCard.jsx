export default function MetricCard({ label, value, unit, icon, active, highlight }) {
  return (
    <div className={`rounded-2xl border p-4 transition ${
      highlight
        ? 'border-brand-500/40 bg-brand-600/10'
        : active
        ? 'border-gray-700 bg-gray-900'
        : 'border-gray-800 bg-gray-900/50'
    }`}>
      <div className="mb-1 flex items-center gap-1.5">
        <span className="text-base leading-none">{icon}</span>
        <span className="text-xs font-medium text-gray-500">{label}</span>
      </div>
      <div className={`text-2xl font-bold tabular-nums ${active ? 'text-white' : 'text-gray-600'}`}>
        {value}
        {unit && value !== '—' && (
          <span className="ml-1 text-sm font-normal text-gray-400">{unit}</span>
        )}
      </div>
    </div>
  )
}
