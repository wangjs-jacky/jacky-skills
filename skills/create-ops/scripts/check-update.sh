#!/usr/bin/env bash
# Quiet daily update check for the installed create-ops skill.
#
# The check is best effort and non-blocking. It writes one daily marker before
# accessing the network, so an offline or sandboxed run stays silent and does
# not retry repeatedly during the same day.
set -u

SKILL="create-ops"
REPO="wangjs-jacky/jacky-skills"
DEFAULT_UPDATE_CMD="j-skills install create-ops -g --env claude-code,codex"
LATEST_VERSION_URL="https://raw.githubusercontent.com/${REPO}/main/skills/create-ops/VERSION"

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
local_ver="$(tr -d '[:space:]' < "${root}/VERSION" 2>/dev/null)"
[ -n "${local_ver}" ] || exit 0

day="$(date +%F 2>/dev/null)" || exit 0
if [ -n "${XDG_CACHE_HOME:-}" ]; then
  cache_root="${XDG_CACHE_HOME}"
elif [ -n "${HOME:-}" ]; then
  cache_root="${HOME}/.cache"
else
  exit 0
fi
cache_dir="${cache_root}/${SKILL}"
marker="${cache_dir}/update-checked"
[ "$(cat "${marker}" 2>/dev/null)" = "${day}" ] && exit 0
mkdir -p "${cache_dir}" 2>/dev/null || exit 0
printf '%s' "${day}" > "${marker}" 2>/dev/null || exit 0

command -v curl >/dev/null 2>&1 || exit 0
if [ -n "${CREATE_OPS_UPDATE_URL:-}" ]; then
  remote_ver="$(curl -fsSL --max-time 3 "${CREATE_OPS_UPDATE_URL}" 2>/dev/null | tr -d '[:space:]')"
else
  remote_ver="$(curl -fsSL --max-time 3 "${LATEST_VERSION_URL}" 2>/dev/null | tr -d '[:space:]')"
fi
[ -n "${remote_ver}" ] || exit 0
[[ "${remote_ver}" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || exit 0
[ "${remote_ver}" = "${local_ver}" ] && exit 0

highest="$(printf '%s\n%s\n' "${local_ver}" "${remote_ver}" | \
  sort -t. -k1,1n -k2,2n -k3,3n 2>/dev/null | tail -1)"
[ "${highest}" = "${remote_ver}" ] || exit 0

printf 'create-ops %s is available (you have %s). Update: %s\n' \
  "${remote_ver}" "${local_ver}" "${DEFAULT_UPDATE_CMD}"
