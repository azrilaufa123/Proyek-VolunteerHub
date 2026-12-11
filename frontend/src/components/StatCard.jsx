// components/StatCard.jsx
export default function StatCard({ icon: Icon, label, value, color = 'yellow', sub }) {
  const colorMap = {
    yellow: 'bg-amber-100 text-amber-900',
    blue: 'bg-amber-100 text-amber-900',
    green: 'bg-emerald-50 text-emerald-700',
    red: 'bg-rose-50 text-rose-700',
    purple: 'bg-purple-50 text-purple-700',
    gray: 'bg-gray-100 text-gray-700',
  };
  const cls = colorMap[color] || colorMap.yellow;

  return (
    <div className="stat-card flex items-center gap-4 hover:border-amber-200 transition-colors">
      <div className={`p-3 rounded-xl ${cls}`}>
        {Icon && <Icon size={22} />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider truncate">{label}</p>
        <p className="text-2xl font-black text-gray-900 mt-0.5">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}
