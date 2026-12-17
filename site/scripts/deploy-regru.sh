#!/usr/bin/env bash
# Обновляет ветку deploy-regru свежей сборкой для вашкассир.рф.
# Хостинг по расписанию (cron) забирает эту ветку и кладёт файлы в папку сайта.
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build:regru
W="$(mktemp -d)"
git worktree add --detach "$W" >/dev/null
( cd "$W" && git checkout -q --orphan deploy-regru && git rm -rfq . 2>/dev/null || true
  rm -rf "$W"/* 2>/dev/null || true
  cp -a "$OLDPWD/dist-regru/." "$W/"
  git add -A && git commit -q -m "Сборка для вашкассир.рф" && git push -f origin deploy-regru )
git worktree remove --force "$W"; git branch -D deploy-regru >/dev/null 2>&1 || true
echo "deploy-regru обновлена"
