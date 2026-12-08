#!/usr/bin/env bash
# Met en ligne Pulsar sur le VPS (à lancer depuis le PC, dans Git Bash) : ./deploy.sh
# Copie les fichiers du site dans ~/pulsar/site et (re)démarre le conteneur nginx.
set -euo pipefail
HOST="${PULSAR_HOST:?Indique ton serveur : PULSAR_HOST=utilisateur@serveur ./deploy.sh}"
cd "$(dirname "$0")"

ssh "$HOST" 'mkdir -p ~/pulsar/site'
tar -cf - index.html output.html style.css src | ssh "$HOST" 'cd ~/pulsar/site && rm -rf src && tar -xf -'
scp -q docker-compose.yml "$HOST:~/pulsar/docker-compose.yml"
ssh "$HOST" 'cd ~/pulsar && docker compose up -d'
echo "Fichiers envoyés. Vérifier : curl -I https://pulsar.julioju.com/output.html"
