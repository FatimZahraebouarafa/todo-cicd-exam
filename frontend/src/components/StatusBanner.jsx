import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Clock,
  ExternalLink,
  GitCommitHorizontal,
  Package,
  RefreshCw,
} from 'lucide-react';
import { api } from '../api';

// URL du dépôt GitHub injectée au build Docker (ex: https://github.com/OWNER/REPO)
const REPO_URL = (import.meta.env.VITE_GITHUB_REPO_URL || '').replace(/\/$/, '');

// Formate l'uptime en format lisible (ex: 2h 14m 05s)
function formatUptime(seconds) {
  if (typeof seconds !== 'number' || Number.isNaN(seconds)) return '--';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

// Formate la date de build ISO en date française concise
function formatBuildTime(raw) {
  if (!raw || raw === 'unknown') return 'unknown';
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

// Bandeau toujours visible prouvant la santé du service et la version déployée en démo
export function StatusBanner() {
  const [health, setHealth] = useState({ status: 'loading', uptime: null });
  const [versionInfo, setVersionInfo] = useState({
    version: '...',
    gitSha: '...',
    buildTime: '...',
  });
  const [checking, setChecking] = useState(false);

  const checkHealth = useCallback(async () => {
    setChecking(true);
    try {
      const data = await api.getHealth();
      setHealth({ status: data.status === 'ok' ? 'ok' : 'error', uptime: data.uptime });
    } catch {
      setHealth({ status: 'error', uptime: null });
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    // Charge la version une fois au montage
    api
      .getVersion()
      .then((data) => setVersionInfo(data))
      .catch(() =>
        setVersionInfo({
          version: 'unknown',
          gitSha: 'unknown',
          buildTime: 'unknown',
        })
      );

    // Vérifie la santé immédiatement puis toutes les 10 secondes
    checkHealth();
    const timer = setInterval(checkHealth, 10000);
    return () => clearInterval(timer);
  }, [checkHealth]);

  const isHealthy = health.status === 'ok';
  const isError = health.status === 'error';
  const shortSha =
    versionInfo.gitSha && versionInfo.gitSha !== 'unknown' && versionInfo.gitSha !== '...'
      ? versionInfo.gitSha.slice(0, 7)
      : versionInfo.gitSha;
  const commitUrl =
    REPO_URL &&
    versionInfo.gitSha &&
    versionInfo.gitSha !== 'unknown' &&
    versionInfo.gitSha !== '...'
      ? `${REPO_URL}/commit/${versionInfo.gitSha}`
      : null;

  return (
    <section className="status-banner" aria-label="Statut du déploiement">
      <div className="status-banner-left">
        <div className={`health-pill ${isHealthy ? 'ok' : isError ? 'error' : 'loading'}`}>
          <span className="health-dot" aria-hidden="true" />
          <Activity size={14} aria-hidden="true" />
          <span>
            {isHealthy ? 'API en ligne' : isError ? 'API indisponible' : 'Vérification...'}
          </span>
          {isHealthy && health.uptime !== null && (
            <span className="health-uptime">· {formatUptime(health.uptime)}</span>
          )}
        </div>

        <button
          type="button"
          className="icon-btn subtle"
          onClick={checkHealth}
          title="Actualiser /api/health"
          aria-label="Actualiser le statut de santé"
        >
          <RefreshCw size={14} className={checking ? 'spin' : ''} />
        </button>
      </div>

      <div className="status-meta">
        <span className="meta-chip" title="Version applicative (APP_VERSION)">
          <Package size={13} aria-hidden="true" />
          <strong>{versionInfo.version}</strong>
        </span>

        <span className="meta-chip" title={`Commit complet : ${versionInfo.gitSha}`}>
          <GitCommitHorizontal size={14} aria-hidden="true" />
          {commitUrl ? (
            <a href={commitUrl} target="_blank" rel="noreferrer" className="sha-link">
              <code>{shortSha}</code>
              <ExternalLink size={11} aria-hidden="true" />
            </a>
          ) : (
            <code>{shortSha}</code>
          )}
        </span>

        <span className="meta-chip" title={`Date de build UTC : ${versionInfo.buildTime}`}>
          <Clock size={13} aria-hidden="true" />
          <span>{formatBuildTime(versionInfo.buildTime)}</span>
        </span>
      </div>
    </section>
  );
}
