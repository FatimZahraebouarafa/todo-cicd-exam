#!/usr/bin/env bash
set -euo pipefail

# Script de vérification post-déploiement sur Amazon EC2
# Usage : ./scripts/verify.sh <BASE_URL> <EXPECTED_TAG>
# Exemple : ./scripts/verify.sh http://13.38.10.20 sha-a1b2c3d

BASE_URL="${1:?Usage: $0 <BASE_URL> <EXPECTED_TAG>}"
EXPECTED_TAG="${2:?Usage: $0 <BASE_URL> <EXPECTED_TAG>}"

# Retire un éventuel slash final de l'URL
BASE_URL="${BASE_URL%/}"
EXPECTED_SHORT_SHA="${EXPECTED_TAG#sha-}"

MAX_ATTEMPTS=10
SLEEP_SECONDS=5
HEALTH_STATUS="000"
HEALTH_BODY=""

echo "=== Vérification de santé : ${BASE_URL}/api/health (${MAX_ATTEMPTS} tentatives max) ==="

for attempt in $(seq 1 "${MAX_ATTEMPTS}"); do
  TMP_BODY=$(mktemp)
  HEALTH_STATUS=$(curl -sS -o "${TMP_BODY}" -w "%{http_code}" --max-time 5 "${BASE_URL}/api/health" || echo "000")
  HEALTH_BODY=$(cat "${TMP_BODY}")
  rm -f "${TMP_BODY}"

  echo "Tentative ${attempt}/${MAX_ATTEMPTS} -> HTTP ${HEALTH_STATUS} | ${HEALTH_BODY}"

  if [ "${HEALTH_STATUS}" = "200" ]; then
    echo "Service opérationnel (HTTP 200)."
    break
  fi

  if [ "${attempt}" -lt "${MAX_ATTEMPTS}" ]; then
    sleep "${SLEEP_SECONDS}"
  fi
done

# Expose le statut HTTP dans GITHUB_OUTPUT si exécuté dans GitHub Actions
if [ -n "${GITHUB_OUTPUT:-}" ]; then
  echo "health_status=${HEALTH_STATUS}" >> "${GITHUB_OUTPUT}"
fi

if [ "${HEALTH_STATUS}" != "200" ]; then
  echo "ERREUR : /api/health n'a pas répondu 200 après ${MAX_ATTEMPTS} tentatives (dernier statut : ${HEALTH_STATUS})."
  exit 1
fi

echo "=== Vérification de version : ${BASE_URL}/api/version ==="
VERSION_JSON=$(curl -fsS --max-time 5 "${BASE_URL}/api/version")
echo "Réponse /api/version : ${VERSION_JSON}"

if [ -n "${GITHUB_OUTPUT:-}" ]; then
  {
    echo "version_json<<EOF"
    echo "${VERSION_JSON}"
    echo "EOF"
  } >> "${GITHUB_OUTPUT}"
fi

# Extraction du champ gitSha depuis le JSON
if command -v jq >/dev/null 2>&1; then
  DEPLOYED_SHA=$(printf '%s' "${VERSION_JSON}" | jq -r '.gitSha // ""')
else
  DEPLOYED_SHA=$(node -e "const d = JSON.parse(process.argv[1]); console.log(d.gitSha || '');" "${VERSION_JSON}")
fi

echo "SHA déployé : ${DEPLOYED_SHA}"
echo "Préfixe attendu (depuis ${EXPECTED_TAG}) : ${EXPECTED_SHORT_SHA}"

if [[ "${DEPLOYED_SHA}" != "${EXPECTED_SHORT_SHA}"* ]]; then
  echo "ERREUR : Le gitSha déployé (${DEPLOYED_SHA}) ne commence pas par ${EXPECTED_SHORT_SHA} !"
  exit 1
fi

echo "SUCCÈS : La version en ligne correspond bien au tag ${EXPECTED_TAG}."
