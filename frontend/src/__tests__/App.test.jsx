import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

// Helper pour simuler une réponse fetch JSON
function mockJsonResponse(data, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(data),
  });
}

describe('Application TaskFlow (Frontend)', () => {
  let todosStore;

  beforeEach(() => {
    window.localStorage.clear();
    todosStore = [
      {
        id: 'todo-1',
        title: 'Configurer le workflow CI',
        priority: 'high',
        done: false,
        createdAt: '2026-01-15T09:00:00Z',
      },
      {
        id: 'todo-2',
        title: 'Publier dans GHCR',
        priority: 'medium',
        done: true,
        createdAt: '2026-01-15T09:05:00Z',
      },
    ];

    // Mock global de fetch pour isoler le frontend du backend
    global.fetch = vi.fn((url, options = {}) => {
      const method = (options.method || 'GET').toUpperCase();

      if (url === '/api/health') {
        return mockJsonResponse({ status: 'ok', uptime: 125 });
      }

      if (url === '/api/version') {
        return mockJsonResponse({
          version: 'sha-a1b2c3d',
          gitSha: 'a1b2c3d4e5f6789012345678901234567890abcd',
          buildTime: '2026-01-15T10:30:00Z',
        });
      }

      if (url === '/api/todos' && method === 'GET') {
        return mockJsonResponse(todosStore);
      }

      if (url === '/api/todos' && method === 'POST') {
        const body = JSON.parse(options.body);
        const created = {
          id: `todo-${todosStore.length + 1}`,
          title: body.title,
          priority: body.priority || 'medium',
          done: false,
          createdAt: '2026-01-15T10:00:00Z',
        };
        todosStore = [created, ...todosStore];
        return mockJsonResponse(created, 201);
      }

      if (url.startsWith('/api/todos/') && method === 'PATCH') {
        const id = url.replace('/api/todos/', '');
        const body = JSON.parse(options.body);
        todosStore = todosStore.map((item) => (item.id === id ? { ...item, ...body } : item));
        const updated = todosStore.find((item) => item.id === id);
        return mockJsonResponse(updated, 200);
      }

      return mockJsonResponse({ error: 'Non trouvé' }, 404);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('affiche la liste initiale des tâches récupérées depuis /api/todos', async () => {
    render(<App />);

    expect(await screen.findByText('Configurer le workflow CI')).toBeInTheDocument();
    expect(screen.getByText('Publier dans GHCR')).toBeInTheDocument();
  });

  it('affiche la version, le SHA court et la santé dans StatusBanner', async () => {
    render(<App />);

    expect(await screen.findByText('API en ligne')).toBeInTheDocument();
    expect(await screen.findByText('sha-a1b2c3d')).toBeInTheDocument();
    expect(screen.getByText('a1b2c3d')).toBeInTheDocument();
  });

  it('permet d’ajouter une nouvelle tâche avec une priorité choisie', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Configurer le workflow CI');

    const input = screen.getByLabelText('Titre de la tâche');
    await user.type(input, 'Déployer sur EC2');
    await user.click(screen.getByRole('button', { name: 'Haute' }));
    await user.click(screen.getByRole('button', { name: /Ajouter/i }));

    expect(await screen.findByText('Déployer sur EC2')).toBeInTheDocument();
  });

  it('permet de basculer une tâche vers l’état terminée (done)', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Configurer le workflow CI');

    const checkbox = screen.getByRole('checkbox', {
      name: /Marquer "Configurer le workflow CI" comme terminée/i,
    });
    expect(checkbox).toHaveAttribute('aria-checked', 'false');

    await user.click(checkbox);

    await waitFor(() => {
      expect(
        screen.getByRole('checkbox', {
          name: /Marquer "Configurer le workflow CI" comme active/i,
        })
      ).toHaveAttribute('aria-checked', 'true');
    });
  });
});
