// components/EmptyState.jsx
import { Search } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function EmptyState({
  icon: Icon = Search,
  title,
  description,
  action,
  // Extended props: actionLabel + actionTo (link) or onAction (button click)
  actionLabel,
  actionTo,
  onAction,
}) {
  const renderAction = () => {
    if (action) return action;
    if (!actionLabel) return null;
    if (actionTo) {
      return (
        <Link
          to={actionTo}
          className="inline-flex items-center px-4 py-2 bg-amber-400 hover:bg-amber-500 text-gray-950 font-semibold rounded-lg text-sm transition-colors"
        >
          {actionLabel}
        </Link>
      );
    }
    if (onAction) {
      return (
        <button
          onClick={onAction}
          className="inline-flex items-center px-4 py-2 bg-amber-400 hover:bg-amber-500 text-gray-950 font-semibold rounded-lg text-sm transition-colors"
        >
          {actionLabel}
        </button>
      );
    }
    return null;
  };

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="p-4 bg-gray-100 rounded-full mb-4">
        <Icon size={32} className="text-gray-400" />
      </div>
      <h3 className="text-lg font-semibold text-gray-700 mb-2">{title}</h3>
      {description && <p className="text-gray-500 text-sm max-w-md mb-6">{description}</p>}
      {renderAction()}
    </div>
  );
}
