import { useState } from 'react';
import { Plus } from 'lucide-react';

const PRIORITIES = [
  { value: 'low', label: 'Basse' },
  { value: 'medium', label: 'Moyenne' },
  { value: 'high', label: 'Haute' },
];

// Formulaire de création d'une nouvelle tâche avec choix de priorité
export function TodoForm({ onAdd, submitting }) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('medium');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const cleaned = title.trim();
    if (!cleaned || submitting) return;

    const ok = await onAdd({ title: cleaned, priority });
    if (ok) {
      setTitle('');
      setPriority('medium');
    }
  };

  return (
    <form className="todo-form" onSubmit={handleSubmit}>
      <div className="todo-input-row">
        <input
          type="text"
          className="todo-input"
          placeholder="Ajouter une nouvelle tâche DevOps..."
          aria-label="Titre de la tâche"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={submitting}
          maxLength={140}
        />
        <button
          type="submit"
          className="btn-primary"
          disabled={submitting || title.trim().length === 0}
        >
          <Plus size={18} aria-hidden="true" />
          <span>{submitting ? 'Ajout...' : 'Ajouter'}</span>
        </button>
      </div>

      <div className="priority-selector" role="group" aria-label="Priorité de la tâche">
        <span className="priority-label">Priorité :</span>
        {PRIORITIES.map((item) => (
          <button
            key={item.value}
            type="button"
            className={`priority-pill priority-${item.value} ${
              priority === item.value ? 'selected' : ''
            }`}
            onClick={() => setPriority(item.value)}
            aria-pressed={priority === item.value}
          >
            {item.label}
          </button>
        ))}
      </div>
    </form>
  );
}
