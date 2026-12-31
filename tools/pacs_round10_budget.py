"""Comparison only. The scenario cannot grant admission."""
import math
from pacs_round8_models import guard

# MiB. Sensitivity inputs, not measured allocation maxima.
A_MIN = 1489 + 168 + 2048 + 1536 + 512
I_MIN = 168 + 256 + 512


def strict(b, m, admission=False):
    for k in ('swapin','swapout','pageout'):
        if any(type(r.get(k)) is not int or r[k]<0 for r in (b,m)) or m[k]<b[k]:
            return 'unknown'
    for r in (b,m):
        for k in ('free','purgeable','filebacked','wired','scheduler','t'):
            if type(r.get(k)) not in (float,int) or not math.isfinite(r[k]) or r[k]<0:
                return 'unknown'
        if r['free']+r['purgeable']!=r.get('immediate') or r['immediate']+r['filebacked']!=r.get('available'):
            return 'unknown'
    if m['t']<b['t']:
        return 'unknown'
    return guard(b,m,admission)


def scenario(b,m):
    if strict(b,m) in ('stop','unknown'):
        return False
    return m['available']>=A_MIN and m['immediate']>I_MIN
