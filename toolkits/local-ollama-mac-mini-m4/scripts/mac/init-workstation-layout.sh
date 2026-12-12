#!/bin/bash
# Create only the agreed external-volume workspace directories.
set -euo pipefail
umask 077
VOL=/Volumes/SSD
die() { printf 'BLOCKED: %s\n' "$*" >&2; exit 1; }
[[ "$(uname -s)" == Darwin ]] || die "macOS required"
[[ -d "$VOL" && ! -L "$VOL" ]] || die "SSD path missing or symlink"
mount | grep -F " on $VOL (" >/dev/null || die "SSD is not mounted"
[[ -w "$VOL" ]] || die "SSD not writable"
free_kb="$(df -Pk "$VOL" | awk 'NR==2 {print $4}')"
[[ "$free_kb" =~ ^[0-9]+$ ]] || die "disk free unknown"
[[ "$free_kb" -ge 104857600 ]] || die "SSD free below 100 GiB"
dirs=(
  AI-Workspace
  AI-Workspace/toolbox
  AI-Workspace/toolbox/tests
  AI-Workspace/task-state
  AI-Workspace/evidence
  AI-Workspace/integrations
  AI-Workspace/integrations/dsh
  AI-Workspace/integrations/wechat
  CI-Workspace
  CI-Workspace/virtual-machines
  CI-Workspace/virtual-machines/arm64
  CI-Workspace/virtual-machines/arm64/github
  CI-Workspace/virtual-machines/arm64/gitee
  CI-Workspace/iso
  CI-Workspace/cache
  CI-Workspace/cache/github
  CI-Workspace/cache/gitee
  CI-Workspace/artifacts
  CI-Workspace/logs
  CI-Workspace/control
  Projects
)
# Validate all paths first, including existing parent directories.
for rel in "${dirs[@]}"; do
  p="$VOL/$rel"
  [[ ! -L "$p" ]] || die "symlink at $p"
  [[ ! -e "$p" || -d "$p" ]] || die "not a directory: $p"
done
for rel in "${dirs[@]}"; do
  mount | grep -F " on $VOL (" >/dev/null || die "SSD unmounted"
  p="$VOL/$rel"
  [[ ! -L "$p" ]] || die "symlink at $p"
  mkdir -p "$p"
  [[ -d "$p" && ! -L "$p" ]] || die "directory verification failed"
  printf 'DIR_OK %s\n' "$p"
done
df -h "$VOL"
printf 'LAYOUT=PASS (directories only; no quota, VM, runner or service created)\n'
