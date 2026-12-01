import { useEffect, useState } from 'react';
import { AlertCircle, CheckSquare, Moon, Sun, X } from 'lucide-react';
import { StatusBanner } from './components/StatusBanner';
import { TodoForm } from './components/TodoForm';
import { FilterBar } from './components/FilterBar';
import { TodoList } from './components/TodoList';
import { useTodos } from './hooks/useTodos';

const THEME_KEY = 'todo-devops-theme';

// Lit le thème mémorisé (ou détecte la préférence système)
function getInitialTheme() {
  if (typeof window === 'undefined') return 'light';
  const stored = window.localStorage.getItem(THEME_KEY);
  if (stored === 'dark' || stored === 'light') return stored;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const {
    todos,
    loading,
    submitting,
    error,
    clearError,
    filter,
    setFilter,
    search,
    setSearch,
    stats,
    addTodo,
    toggleTodo,
    editTodo,
    removeTodo,
  } = useTodos();

  // Applique le thème sur <html> et le mémorise dans localStorage
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return (
    <div className="app-shell">
      <div className="bg-glow" aria-hidden="true" />

      <div className="container">
        {/* Bandeau de statut du déploiement toujours visible */}
        <StatusBanner />

        <header className="app-header">
          <div className="brand">
            <div className="brand-icon" aria-hidden="true">
              <CheckSquare size={22} />
            </div>
            <div>
              <h1>TaskFlow</h1>
              <p className="subtitle">Mini-application Todo · Pipeline CI/CD GHCR &amp; EC2</p>
            </div>
          </div>

          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'}
            title={theme === 'dark' ? 'Thème clair' : 'Thème sombre'}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            <span>{theme === 'dark' ? 'Clair' : 'Sombre'}</span>
          </button>
        </header>

        <main className="card">
          <TodoForm onAdd={addTodo} submitting={submitting} />

          {error && (
            <div className="error-banner" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{error}</span>
              <button
                type="button"
                className="icon-btn subtle"
                onClick={clearError}
                aria-label="Fermer le message d'erreur"
              >
                <X size={14} />
              </button>
            </div>
          )}

          <FilterBar
            filter={filter}
            onFilterChange={setFilter}
            search={search}
            onSearchChange={setSearch}
            stats={stats}
          />

          <TodoList
            todos={todos}
            loading={loading}
            hasSearchOrFilter={filter !== 'all' || search.trim().length > 0}
            onToggle={toggleTodo}
            onEdit={editTodo}
            onDelete={removeTodo}
          />
        </main>

        <footer className="app-footer">
          <span>
            Conteneur unique Node 20 + React 18 · Double-cliquez sur une tâche pour éditer
          </span>
        </footer>
      </div>
    </div>
  );
}
