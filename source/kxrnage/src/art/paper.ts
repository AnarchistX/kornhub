// Bone paper: a small tile of fibres and foxing, made once and used as a background everywhere.

let url: string | null = null;

export function paperTexture(): string {
  if (url) return url;
  const n = 160;
  const c = document.createElement('canvas');
  c.width = n;
  c.height = n;
  const g = c.getContext('2d')!;
  const img = g.createImageData(n, n);
  let seed = 1234567;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < n * n; i++) {
    const v = rnd();
    const dark = v < 0.5 ? 0 : 255;
    img.data[i * 4] = dark ? 255 : 60;
    img.data[i * 4 + 1] = dark ? 250 : 40;
    img.data[i * 4 + 2] = dark ? 235 : 25;
    img.data[i * 4 + 3] = Math.floor(rnd() * 22);
  }
  g.putImageData(img, 0, 0);
  // fibres
  g.globalAlpha = 0.08;
  g.strokeStyle = '#3a2a18';
  for (let i = 0; i < 40; i++) {
    g.lineWidth = 0.5;
    g.beginPath();
    const x = rnd() * n;
    const y = rnd() * n;
    g.moveTo(x, y);
    g.quadraticCurveTo(x + (rnd() - 0.5) * 20, y + (rnd() - 0.5) * 20, x + (rnd() - 0.5) * 30, y + (rnd() - 0.5) * 30);
    g.stroke();
  }
  // a few foxing spots
  for (let i = 0; i < 5; i++) {
    const x = rnd() * n;
    const y = rnd() * n;
    const r = 2 + rnd() * 5;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(120,70,20,0.25)');
    gr.addColorStop(1, 'rgba(120,70,20,0)');
    g.globalAlpha = 1;
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  url = c.toDataURL('image/png');
  document.documentElement.style.setProperty('--kx-paper', `url(${url})`);
  return url;
}
