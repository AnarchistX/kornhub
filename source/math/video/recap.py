"""Rebuild captions.vtt from timing.json, merging very short sentences so cues don't flicker."""
import json, re, os
def vtt_time(t):
    h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f'{h:02d}:{m:02d}:{s:06.3f}'
def pieces(text):
    parts = [p.strip() for p in re.split(r'(?<=[.!?:])\s+', text) if p.strip()]
    out = []
    for p in parts:
        if len(p) <= 95: out.append(p); continue
        chunk = ''
        for w in re.split(r'(?<=,)\s+', p):
            if chunk and len(chunk) + len(w) > 90: out.append(chunk.strip()); chunk = ''
            chunk += (' ' if chunk else '') + w
        if chunk: out.append(chunk.strip())
    merged = []
    for p in out:
        if merged and (len(merged[-1]) < 28 or len(p) < 18) and len(merged[-1]) + len(p) < 110: merged[-1] += ' ' + p
        else: merged.append(p)
    return merged
for v in ['v1','v2','v3','v4','v5','v6']:
    t = json.load(open(f'out/{v}/timing.json'))
    lines = ['WEBVTT', '']; n = 1
    for b in t['beats']:
        ps = pieces(b['text']); total = sum(len(p) for p in ps) or 1; s = b['start']
        for p in ps:
            d = (b['end'] - b['start']) * len(p) / total
            lines += [str(n), f'{vtt_time(s)} --> {vtt_time(s + d)}', p, '']; n += 1; s += d
    open(f'out/{v}/captions.vtt', 'w').write('\n'.join(lines))
    os.system(f'cp out/{v}/captions.vtt /home/claude/work/site/math/videos/{v}.vtt')
    print(v, n - 1, 'cues')
