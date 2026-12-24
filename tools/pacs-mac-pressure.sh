#!/bin/sh
# Read-only, local output only. No arguments, titles or full paths in the report.
set -eu
export LC_ALL=C
if [ "$(uname -s)" != Darwin ]; then
  echo 'macOS only' >&2
  exit 1
fi
sysctl -n hw.memsize
i=0
while [ "$i" -lt 4 ]; do
  date '+%Y-%m-%d %H:%M:%S %z'
  sysctl vm.swapusage
  sysctl kern.memorystatus_vm_pressure_level 2>/dev/null || echo 'pressure level unavailable'
  vm_stat | awk '/page size|Pages free|Pages wired|Pages occupied by compressor|Pageouts|Swapins|Swapouts/'
  rows=$(ps -axww -o pid=,ppid=,rss=,%cpu=,comm=)
  printf '%s\n' "$rows" | awk '
    $1 ~ /^[0-9]+$/ && $3 ~ /^[0-9]+$/ {
      pid=$1; parent=$2; rss=$3; cpu=$4
      sub(/^[[:space:]]*[0-9]+[[:space:]]+[0-9]+[[:space:]]+[0-9]+[[:space:]]+[^[:space:]]+[[:space:]]+/,"")
      app=$0; sub(/\.app\/.*/, ".app",app); sub(/^.*\//,"",app)
      name=$0; sub(/^.*\//,"",name)
      if (app=="") app="unknown"
      total[app]+=rss; n[app]++
      printf "P %.1f %s %s %s %s | %s\n",rss/1024,pid,parent,cpu,app,name
    }
    END {for (a in total) printf "A %.1f %d %s\n",total[a]/1024,n[a],a}
  ' | sort -k2,2nr | awk '
    BEGIN {print "A RSS-sum-MiB processes app | P RSS-MiB PID PPID CPU% app | executable"}
    $1=="A" && ++a<=15 {print}
    $1=="P" && ++p<=20 {print}
  '
  i=$((i+1))
  if [ "$i" -lt 4 ]; then sleep 10; fi
done
