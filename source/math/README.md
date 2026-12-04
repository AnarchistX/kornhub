# Proof Lab (kxrnage.com/math)

Unlisted study site for Big Ideas Geometry 5.8, Coordinate Proofs. Not linked from the hub, and every page has `<meta name="robots" content="noindex, nofollow">`.

The site in `/math/` is plain static HTML/CSS/JS with no build step. Edit the files directly.

| Path | What it is |
| --- | --- |
| `math/index.html`, `math/home.js` | Home: game plan, "I'm stuck" helper, badges |
| `math/learn/` | Toolkit with draggable explorers, placement rules, proof recipe, mistakes, vocab |
| `math/solutions/data.js` | Every worked solution (#1–33, lesson examples, class notes). TeX inside `$...$`. |
| `math/videos/` | 6 narrated lessons (MP4 + WebVTT captions + posters) |
| `math/games/<name>/` | 9 games; shared code in `games/game.js` and `games/games.css` |
| `math/practice/`, `math/test/` | Unlimited practice generator and practice test |
| `math/cheatsheet/`, `math/flashcards/` | Printable cheat sheet and flashcards |
| `math/assets/` | `core.js` (SVG coordinate planes, KaTeX helpers, progress), `site.css`, fonts, KaTeX |

Progress is saved in `localStorage` under the `kxmath:` prefix.

## Rebuilding the videos

Videos are drawn in code (`video/stage/stage.js`) and narrated with Kokoro TTS (`video/tts.py`).

1. `pip install kokoro-onnx soundfile playwright` and download `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the kokoro-onnx GitHub releases.
2. Edit the narration in `video/scripts.json`, then run `python3 tts.py` to write `out/<id>/audio.wav`, `timing.json`, and `captions.vtt`.
3. Serve a folder that contains both `math/` and `_stage/` (copy `video/stage/` to `_stage/` and link `_stage/out` to `video/out`) on port 8000.
4. Check stills: `python3 render.py v1 --frames 10,40,90`. Then do the full render with `python3 render.py v1` or `./render_all.sh`.
5. Copy `out/<id>/<id>.mp4` and `captions.vtt` into `math/videos/` as `<id>.mp4` and `<id>.vtt`.

`verify/verify_all.py` re-checks every homework answer with SymPy.
