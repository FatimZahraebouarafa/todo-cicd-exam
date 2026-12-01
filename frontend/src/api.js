// Client HTTP léger basé sur fetch pour dialoguer avec l'API Express (/api)

async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Erreur HTTP ${response.status}`;
    try {
      const data = await response.json();
      if (data?.error) message = data.error;
    } catch {
      // Corps non JSON : on garde le message générique
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export const api = {
  getHealth: () => request('/api/health'),
  getVersion: () => request('/api/version'),
  getTodos: () => request('/api/todos'),
  createTodo: (payload) =>
    request('/api/todos', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateTodo: (id, payload) =>
    request(`/api/todos/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteTodo: (id) =>
    request(`/api/todos/${id}`, {
      method: 'DELETE',
    }),
};
