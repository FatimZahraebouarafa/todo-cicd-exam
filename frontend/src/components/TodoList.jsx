import { CheckCircle2, Loader2 } from 'lucide-react';
import { TodoItem } from './TodoItem';

// Affiche la liste des tâches, l'état de chargement ou un état vide propre
export function TodoList({ todos, loading, hasSearchOrFilter, onToggle, onEdit, onDelete }) {
  if (loading) {
    return (
      <div className="state-box" role="status">
        <Loader2 size={24} className="spin" aria-hidden="true" />
        <p>Chargement des tâches...</p>
      </div>
    );
  }

  if (todos.length === 0) {
    return (
      <div className="state-box empty">
        <CheckCircle2 size={32} aria-hidden="true" />
        <p>
          {hasSearchOrFilter
            ? 'Aucune tâche ne correspond à vos filtres.'
            : 'Aucune tâche pour le moment. Ajoutez-en une ci-dessus !'}
        </p>
      </div>
    );
  }

  return (
    <ul className="todo-list" aria-label="Liste des tâches">
      {todos.map((todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          onToggle={onToggle}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
