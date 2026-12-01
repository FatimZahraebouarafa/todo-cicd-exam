const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');

// Priorités autorisées pour une tâche
const VALID_PRIORITIES = new Set(['low', 'medium', 'high']);

// Tâches initiales affichées au démarrage pour rendre la démo immédiatement vivante
function createInitialTodos() {
  const now = new Date().toISOString();
  return [
    {
      id: crypto.randomUUID(),
      title: 'Vérifier les jobs lint et tests dans GitHub Actions',
      priority: 'high',
      done: true,
      createdAt: now,
    },
    {
      id: crypto.randomUUID(),
      title: 'Contrôler le tag sha-<commit> publié dans GHCR',
      priority: 'medium',
      done: false,
      createdAt: now,
    },
    {
      id: crypto.randomUUID(),
      title: 'Déployer manuellement sur EC2 et valider /api/version',
      priority: 'high',
      done: false,
      createdAt: now,
    },
  ];
}

// Crée et configure l'application Express (sans démarrer le serveur HTTP)
function createApp({ seedInitialTodos = true } = {}) {
  const app = express();
  app.use(express.json());

  // Stockage en mémoire (réinitialisé à chaque redémarrage du conteneur)
  let todos = seedInitialTodos ? createInitialTodos() : [];

  // Utilitaire de réinitialisation utilisé par la suite de tests
  app.resetTodos = (initialList = []) => {
    todos = initialList.map((item) => ({ ...item }));
  };

  // --- Routes système (observabilité et preuve de version) ---

  // Vérification de l'état de santé du service
  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      uptime: Math.floor(process.uptime()),
    });
  });

  // Exposition des métadonnées de build injectées dans l'image Docker
  app.get('/api/version', (_req, res) => {
    res.status(200).json({
      version: process.env.APP_VERSION || 'unknown',
      gitSha: process.env.GIT_SHA || 'unknown',
      buildTime: process.env.BUILD_TIME || 'unknown',
    });
  });

  // --- Routes CRUD des tâches ---

  // Récupère la liste complète des tâches
  app.get('/api/todos', (_req, res) => {
    res.status(200).json(todos);
  });

  // Crée une nouvelle tâche après validation stricte des entrées
  app.post('/api/todos', (req, res) => {
    const { title, priority = 'medium' } = req.body || {};

    if (typeof title !== 'string' || title.trim().length === 0) {
      return res.status(400).json({
        error: 'Le champ "title" est obligatoire et doit être une chaîne non vide.',
      });
    }

    if (typeof priority !== 'string' || !VALID_PRIORITIES.has(priority)) {
      return res.status(400).json({
        error: 'Le champ "priority" doit valoir "low", "medium" ou "high".',
      });
    }

    const newTodo = {
      id: crypto.randomUUID(),
      title: title.trim(),
      priority,
      done: false,
      createdAt: new Date().toISOString(),
    };

    todos.unshift(newTodo);
    return res.status(201).json(newTodo);
  });

  // Met à jour l'état "done", le titre et/ou la priorité d'une tâche existante
  app.patch('/api/todos/:id', (req, res) => {
    const todo = todos.find((item) => item.id === req.params.id);
    if (!todo) {
      return res.status(404).json({ error: 'Tâche introuvable.' });
    }

    const { done, title, priority } = req.body || {};
    const hasUpdate = done !== undefined || title !== undefined || priority !== undefined;

    if (!hasUpdate) {
      return res.status(400).json({
        error: 'Aucun champ valide fourni (done, title ou priority).',
      });
    }

    if (done !== undefined && typeof done !== 'boolean') {
      return res.status(400).json({
        error: 'Le champ "done" doit être un booléen.',
      });
    }

    if (title !== undefined && (typeof title !== 'string' || title.trim().length === 0)) {
      return res.status(400).json({
        error: 'Le champ "title" doit être une chaîne non vide.',
      });
    }

    if (
      priority !== undefined &&
      (typeof priority !== 'string' || !VALID_PRIORITIES.has(priority))
    ) {
      return res.status(400).json({
        error: 'Le champ "priority" doit valoir "low", "medium" ou "high".',
      });
    }

    if (done !== undefined) todo.done = done;
    if (title !== undefined) todo.title = title.trim();
    if (priority !== undefined) todo.priority = priority;

    return res.status(200).json(todo);
  });

  // Supprime une tâche par identifiant
  app.delete('/api/todos/:id', (req, res) => {
    const index = todos.findIndex((item) => item.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: 'Tâche introuvable.' });
    }

    todos.splice(index, 1);
    return res.status(204).send();
  });

  // Toute route /api inconnue renvoie une 404 JSON propre
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API introuvable.' });
  });

  // --- Service du frontend React en production (conteneur unique) ---
  const publicDir = path.join(__dirname, '..', 'public');
  const indexHtmlPath = path.join(publicDir, 'index.html');

  if (fs.existsSync(indexHtmlPath)) {
    app.use(express.static(publicDir));
    // Fallback SPA vers index.html pour les routes frontend
    app.get('*', (_req, res) => {
      res.sendFile(indexHtmlPath);
    });
  }

  return app;
}

const app = createApp();
app.createApp = createApp;

module.exports = app;
