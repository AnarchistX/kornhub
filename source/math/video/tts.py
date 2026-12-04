"""Narration for every video: one Kokoro clip per beat -> audio.wav + timing.json + captions.vtt per video.
usage: python3 tts.py [video_id ...]"""
import json, os, re, sys, time
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
TTS = os.environ.get('KOKORO_DIR', os.path.join(HERE, 'models'))  # folder with kokoro-v1.0.onnx and voices-v1.0.bin
cfg = json.load(open(os.path.join(HERE, 'scripts.json')))
only = set(sys.argv[1:])
k = Kokoro(os.path.join(TTS, 'kokoro-v1.0.onnx'), os.path.join(TTS, 'voices-v1.0.bin'))
SR = 24000
LEAD, GAP, TAIL = 1.3, 0.38, 0.4

def vtt_time(t):
    h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f'{h:02d}:{m:02d}:{s:06.3f}'

def cues_for(text, start, end):
    # split into sentences, then long sentences at commas, and share the time by length
    parts = [p.strip() for p in re.split(r'(?<=[.!?:])\s+', text) if p.strip()]
    out = []
    for p in parts:
        if len(p) <= 95:
            out.append(p); continue
        chunk = ''
        for w in re.split(r'(?<=,)\s+', p):
            if chunk and len(chunk) + len(w) > 90:
                out.append(chunk.strip()); chunk = ''
            chunk += (' ' if chunk else '') + w
        if chunk: out.append(chunk.strip())
    total = sum(len(p) for p in out) or 1
    t, res = start, []
    for p in out:
        d = (end - start) * len(p) / total
        res.append((t, t + d, p)); t += d
    return res

for v in cfg['videos']:
    if only and v['id'] not in only: continue
    od = os.path.join(HERE, 'out', v['id']); os.makedirs(od, exist_ok=True)
    clips, beats, t = [], [], LEAD
    t0 = time.time()
    for b in v['beats']:
        samples, sr = k.create(b['text'], voice=cfg['voice'], speed=cfg['speed'], lang='en-us')
        assert sr == SR
        samples = np.asarray(samples, dtype=np.float32)
        # trim leading/trailing near-silence so gaps are consistent
        nz = np.where(np.abs(samples) > 0.01)[0]
        if len(nz): samples = samples[max(0, nz[0] - 600): min(len(samples), nz[-1] + 1800)]
        dur = len(samples) / SR
        beats.append({'id': b['id'], 'start': round(t, 3), 'end': round(t + dur, 3), 'text': b['text']})
        clips.append((t, samples))
        t += dur + GAP + b.get('pause', 0)
    total = t + TAIL
    audio = np.zeros(int(total * SR) + SR, dtype=np.float32)
    for st, s in clips:
        i = int(st * SR); audio[i:i + len(s)] += s
    audio = audio[:int(total * SR)]
    peak = np.max(np.abs(audio)) or 1
    audio = audio * (0.89 / peak)
    sf.write(os.path.join(od, 'audio.wav'), audio, SR)
    json.dump({'id': v['id'], 'title': v['title'], 'sub': v['sub'], 'lead': LEAD, 'total': round(total, 3), 'beats': beats},
              open(os.path.join(od, 'timing.json'), 'w'), indent=1)
    lines = ['WEBVTT', '']
    n = 1
    for b in beats:
        for (a, e, txt) in cues_for(b['text'], b['start'], b['end']):
            lines += [str(n), f'{vtt_time(a)} --> {vtt_time(e)}', txt, '']; n += 1
    open(os.path.join(od, 'captions.vtt'), 'w').write('\n'.join(lines))
    print(f"{v['id']}: {len(beats)} beats, {total:.1f}s audio, synth {time.time() - t0:.0f}s", flush=True)
print('done')
