import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api';

// Hook personnalisé qui encapsule le chargement, les filtres et les mutations CRUD des tâches
export function useTodos() {
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all'); // 'all' | 'active' | 'completed'
  const [search, setSearch] = useState('');

  // Charge la liste initiale depuis le backend
  const fetchTodos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getTodos();
      setTodos(data);
    } catch (err) {
      setError(err.message || 'Impossible de charger les tâches.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTodos();
  }, [fetchTodos]);

  // Ajoute une nouvelle tâche
  const addTodo = useCallback(async ({ title, priority }) => {
    setSubmitting(true);
    setError(null);
    try {
      const created = await api.createTodo({ title, priority });
      setTodos((prev) => [created, ...prev]);
      return true;
    } catch (err) {
      setError(err.message || "Échec lors de l'ajout de la tâche.");
      return false;
    } finally {
      setSubmitting(false);
    }
  }, []);

  // Inverse le statut done d'une tâche
  const toggleTodo = useCallback(async (id, currentDone) => {
    setError(null);
    try {
      const updated = await api.updateTodo(id, { done: !currentDone });
      setTodos((prev) => prev.map((item) => (item.id === id ? updated : item)));
    } catch (err) {
      setError(err.message || 'Échec lors de la mise à jour de la tâche.');
    }
  }, []);

  // Met à jour le titre (et éventuellement la priorité) d'une tâche
  const editTodo = useCallback(async (id, updates) => {
    setError(null);
    try {
      const updated = await api.updateTodo(id, updates);
      setTodos((prev) => prev.map((item) => (item.id === id ? updated : item)));
      return true;
    } catch (err) {
      setError(err.message || "Échec lors de l'édition de la tâche.");
      return false;
    }
  }, []);

  // Supprime une tâche
  const removeTodo = useCallback(async (id) => {
    setError(null);
    try {
      await api.deleteTodo(id);
      setTodos((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err.message || 'Échec lors de la suppression de la tâche.');
    }
  }, []);

  // Liste filtrée selon l'onglet actif et le texte de recherche
  const filteredTodos = useMemo(() => {
    const query = search.trim().toLowerCase();
    return todos.filter((todo) => {
      if (filter === 'active' && todo.done) return false;
      if (filter === 'completed' && !todo.done) return false;
      if (query && !todo.title.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [todos, filter, search]);

  // Compteurs globaux pour la barre de progression et les onglets
  const stats = useMemo(() => {
    const total = todos.length;
    const completed = todos.filter((t) => t.done).length;
    const active = total - completed;
    const progress = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, active, progress };
  }, [todos]);

  return {
    todos: filteredTodos,
    loading,
    submitting,
    error,
    clearError: () => setError(null),
    filter,
    setFilter,
    search,
    setSearch,
    stats,
    addTodo,
    toggleTodo,
    editTodo,
    removeTodo,
    reload: fetchTodos,
  };
}
