import { useState } from 'react';
import { Check, Pencil, Trash2, X } from 'lucide-react';

const PRIORITY_LABELS = {
  low: 'Basse',
  medium: 'Moyenne',
  high: 'Haute',
};

// Élément de tâche interactif : validation, édition inline et suppression animée
export function TodoItem({ todo, onToggle, onEdit, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(todo.title);
  const [removing, setRemoving] = useState(false);

  const handleSave = async () => {
    const cleaned = draft.trim();
    if (!cleaned) return;
    if (cleaned !== todo.title) {
      const ok = await onEdit(todo.id, { title: cleaned });
      if (!ok) return;
    }
    setEditing(false);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleSave();
    } else if (event.key === 'Escape') {
      setDraft(todo.title);
      setEditing(false);
    }
  };

  const handleDelete = () => {
    setRemoving(true);
    // Courte pause pour laisser jouer la transition de sortie
    setTimeout(() => {
      onDelete(todo.id);
    }, 180);
  };

  return (
    <li className={`todo-item ${todo.done ? 'done' : ''} ${removing ? 'removing' : ''}`}>
      <button
        type="button"
        role="checkbox"
        aria-checked={todo.done}
        aria-label={`Marquer "${todo.title}" comme ${todo.done ? 'active' : 'terminée'}`}
        className={`todo-checkbox ${todo.done ? 'checked' : ''}`}
        onClick={() => onToggle(todo.id, todo.done)}
      >
        {todo.done && <Check size={14} strokeWidth={3} aria-hidden="true" />}
      </button>

      <div className="todo-content">
        {editing ? (
          <input
            type="text"
            className="todo-edit-input"
            aria-label="Modifier le titre de la tâche"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            maxLength={140}
          />
        ) : (
          <span className="todo-title" onDoubleClick={() => setEditing(true)}>
            {todo.title}
          </span>
        )}
      </div>

      <span className={`badge badge-${todo.priority}`}>
        {PRIORITY_LABELS[todo.priority] || todo.priority}
      </span>

      <div className="todo-actions">
        {editing ? (
          <>
            <button
              type="button"
              className="icon-btn success"
              onClick={handleSave}
              aria-label="Enregistrer la modification"
              title="Enregistrer"
            >
              <Check size={15} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => {
                setDraft(todo.title);
                setEditing(false);
              }}
              aria-label="Annuler la modification"
              title="Annuler"
            >
              <X size={15} />
            </button>
          </>
        ) : (
          <button
            type="button"
            className="icon-btn"
            onClick={() => {
              setDraft(todo.title);
              setEditing(true);
            }}
            aria-label={`Modifier "${todo.title}"`}
            title="Modifier"
          >
            <Pencil size={15} />
          </button>
        )}

        <button
          type="button"
          className="icon-btn danger"
          onClick={handleDelete}
          aria-label={`Supprimer "${todo.title}"`}
          title="Supprimer"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </li>
  );
}
