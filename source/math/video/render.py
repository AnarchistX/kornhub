"""Render a lesson video from the code stage.
  python3 render.py v1 --frames 3,20.5,60        -> PNG stills to out/v1/frames/ (for checking)
  python3 render.py v1                            -> out/v1/v1.mp4 (H.264 + AAC, faststart)
Frames that haven't changed since the last one are reused instead of re-captured."""
import argparse, asyncio, os, subprocess, time, json
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument('vid'); ap.add_argument('--frames', default=None)
ap.add_argument('--scale', type=float, default=1.5); ap.add_argument('--fps', type=int, default=30)
ap.add_argument('--port', default='8000')
a = ap.parse_args()
OUT = os.path.join(HERE, 'out', a.vid)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--force-color-profile=srgb'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 720}, device_scale_factor=a.scale)
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto(f'http://localhost:{a.port}/_stage/index.html', wait_until='networkidle')
        total = await pg.evaluate(f'loadVideo("{a.vid}")')
        clip = {'x': 0, 'y': 0, 'width': 1280, 'height': 720}
        if a.frames:
            fd = os.path.join(OUT, 'frames'); os.makedirs(fd, exist_ok=True)
            for t in [float(x) for x in a.frames.split(',')]:
                await pg.evaluate(f'renderAt({t})')
                path = os.path.join(fd, f'{a.vid}_{t:07.2f}.jpg')
                await pg.screenshot(path=path, clip=clip, type='jpeg', quality=90)
                print(path)
            if errs: print('ERRORS:', errs[:10])
            await b.close(); return
        n = int(total * a.fps) + 1
        tmp = os.path.join(OUT, f'{a.vid}.tmp.mp4'); final = os.path.join(OUT, f'{a.vid}.mp4')
        ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(a.fps), '-c:v', 'mjpeg', '-i', '-',
                               '-i', os.path.join(OUT, 'audio.wav'),
                               '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p', '-r', str(a.fps),
                               '-c:a', 'aac', '-b:a', '96k', '-ac', '1', '-shortest', '-movflags', '+faststart', tmp], stdin=subprocess.PIPE)
        prev, prev_mov, shots, t0 = None, True, 0, time.time()
        for i in range(n):
            mov = await pg.evaluate(f'renderAt({i / a.fps})')
            if prev is None or mov or prev_mov:
                prev = await pg.screenshot(clip=clip, type='jpeg', quality=92); shots += 1
            ff.stdin.write(prev)
            prev_mov = mov
            if i % 600 == 0: print(f'{a.vid}: frame {i}/{n} shots={shots} {time.time() - t0:.0f}s', flush=True)
        ff.stdin.close(); rc = ff.wait()
        if errs: print('ERRORS:', errs[:10])
        if rc == 0:
            os.replace(tmp, final)
            print(f'{a.vid}: done {n} frames ({shots} captured) in {time.time() - t0:.0f}s -> {final}', flush=True)
        else:
            print('ffmpeg failed', rc)
        await b.close()

asyncio.run(main())
