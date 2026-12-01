import { Search, X } from 'lucide-react';

const FILTER_TABS = [
  { id: 'all', label: 'Toutes' },
  { id: 'active', label: 'Actives' },
  { id: 'completed', label: 'Terminées' },
];

// Barre de progression, recherche instantanée et filtres par statut
export function FilterBar({ filter, onFilterChange, search, onSearchChange, stats }) {
  const counts = {
    all: stats.total,
    active: stats.active,
    completed: stats.completed,
  };

  return (
    <div className="filter-section">
      {/* Progression globale */}
      <div className="progress-header">
        <span className="progress-text">
          <strong>{stats.completed}</strong> sur <strong>{stats.total}</strong> tâche
          {stats.total > 1 ? 's' : ''} terminée{stats.completed > 1 ? 's' : ''}
        </span>
        <span className="progress-percent">{stats.progress}%</span>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={stats.progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progression des tâches"
      >
        <div className="progress-fill" style={{ width: `${stats.progress}%` }} />
      </div>

      {/* Recherche + Onglets */}
      <div className="controls-row">
        <div className="search-box">
          <Search size={15} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            className="search-input"
            placeholder="Rechercher une tâche..."
            aria-label="Rechercher une tâche"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="icon-btn subtle"
              onClick={() => onSearchChange('')}
              aria-label="Effacer la recherche"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="filter-tabs" role="tablist" aria-label="Filtrer les tâches">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              className={`filter-tab ${filter === tab.id ? 'active' : ''}`}
              onClick={() => onFilterChange(tab.id)}
            >
              <span>{tab.label}</span>
              <span className="tab-count">{counts[tab.id]}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
