// The voices on late-night television, borrowed from the browser's speech synthesis.
let voices: SpeechSynthesisVoice[] = [];
function load() {
  try {
    voices = speechSynthesis.getVoices();
  } catch {
    voices = [];
  }
}
if (typeof speechSynthesis !== 'undefined') {
  load();
  speechSynthesis.onvoiceschanged = load;
}

export function say(text: string, style: 'ad' | 'news' = 'ad') {
  if (typeof speechSynthesis === 'undefined') return;
  try {
    const u = new SpeechSynthesisUtterance(text);
    const en = voices.filter((v) => v.lang.startsWith('en'));
    const deep = en.find((v) => /daniel|fred|alex|male|guy|david|george/i.test(v.name)) ?? en[0];
    if (deep) u.voice = deep;
    u.rate = style === 'news' ? 1.05 : 0.92;
    u.pitch = style === 'news' ? 1 : 0.7;
    u.volume = 0.9;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch {
    /* no voice tonight */
  }
}

export function hush() {
  try {
    speechSynthesis.cancel();
  } catch {
    /* nothing to stop */
  }
}
