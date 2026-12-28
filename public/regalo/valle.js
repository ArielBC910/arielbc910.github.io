// Each petal is a small pixel sprite. Wind and the sprite's phase vary independently.
const valley = (() => {
  const canvas = document.querySelector('#petals');
  const ctx = canvas.getContext('2d');
  const motion = document.querySelector('#motion');
  const sound = document.querySelector('#sound');
  const tau = Math.PI * 2;
  const rand = n => Math.random() * n;
  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let time = 0, width, height, last, frame, audio;
  let petals = [], lights = [], sparks = [];

  function resize() {
    width = canvas.width = innerWidth;
    height = canvas.height = innerHeight;
    const count = Math.min(155, Math.max(48, width * height / 11200));
    petals = Array.from({length: count}, () => ({
      x: rand(width), y: rand(height), phase: rand(tau),
      size: 1 + Math.floor(rand(3.4)), speed: 20 + rand(34), flip: .9 + rand(2)
    }));
    lights = Array.from({length: count}, () => ({
      x: rand(width), y: rand(height), phase: rand(tau), speed: 1 + rand(3)
    }));
    if (!paused) draw(0);
  }

  function blossom(p, t) {
    const sway = Math.sin(t * 1.25 + p.phase);
    const x = Math.round(p.x + sway * 30), y = Math.round(p.y + 6 * Math.cos(t + p.phase));
    const angle = p.phase + t * p.flip;
    const s = p.size, w = Math.max(1, Math.round(s * Math.abs(Math.cos(angle))));
    const dir = Math.sin(angle) > 0 ? 1 : -1;
    ctx.globalAlpha = .43 + s * .14;
    ctx.fillStyle = '#e95998';
    ctx.fillRect(x, y + s, 3*w, 2*s);
    ctx.fillStyle = '#ff9fc7';
    ctx.fillRect(x, y, 3*w, 2*s);
    ctx.fillRect(x + dir*w, y + s, 3*w, 2*s);
    ctx.fillStyle = '#ffe4ee';
    ctx.fillRect(x + dir*w, y, 2*w, s);
  }

  function draw(dt) {
    time += dt;
    ctx.clearRect(0, 0, width, height);
    for (const l of lights) {
      const a = Math.sin(l.phase + time * l.speed);
      const lake = l.y > height * .74 && l.y < height * .9;
      ctx.fillStyle = lake ? '#ffedac' : '#fff6ce';
      ctx.globalAlpha = Math.max(0, a) * .84;
      const x = Math.floor(l.x + 8 * Math.sin(time + l.phase));
      ctx.fillRect(x, l.y, lake ? 10 : 3, 3);
      if (!lake && a > .86) {
        ctx.fillRect(x + 1, l.y - 3, 1, 9);
        ctx.fillRect(x - 3, l.y + 1, 9, 1);
      }
    }
    for (const p of petals) {
      p.x += dt * (13 + 27 * Math.sin(time * .56) + p.phase);
      p.y += dt * (p.speed + 5*p.size);
      if (p.y > height + 10) {
        p.y = -10;
        p.x = Math.random() < .65 ? rand(width * .28) + (Math.random() < .5 ? 0 : width * .72) : rand(width);
      }
      if (p.x > width + 40) p.x = -40;
      blossom(p, time);
    }
    sparks = sparks.filter(p => (p.life -= dt) > 0);
    for (const p of sparks) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.r, p.r);
    }
  }

  function animate(now) {
    if (paused) return;
    draw(Math.min(.05, (now-last)/1000));
    last = now;
    frame = requestAnimationFrame(animate);
  }

  function burst() {
    if (paused) return;
    const box = document.querySelector('.treasure').getBoundingClientRect();
    for (let i = 0; i < 115; i++) {
      const angle = rand(tau), speed = 95 + rand(450);
      sparks.push({
        x: width/2, y: box.top + box.height*.45, r: 3 + rand(7),
        vx: Math.cos(angle)*speed, vy: Math.sin(angle)*speed - 230,
        life: .55 + rand(1.3), color: ['#fff4b1','#ff5996','#fff','#ffb348','#ffbed8'][i%5]
      });
    }
  }

  function updateMotion() {
    document.body.classList.toggle('still', paused);
    document.body.classList.toggle('resume', !paused);
    motion.ariaLabel = motion.title = paused ? 'Activar animaciones' : 'Pausar animaciones';
    cancelAnimationFrame(frame);
    last = performance.now();
    if (!paused) animate(last);
    else ctx.clearRect(0,0,width,height);
  }

  // Short synthesized sound effects for the latch and the sparkle.
  function effect(sparkle = false) {
    if (sound.classList.contains('quiet') || !window.AudioContext) return;
    try {
      audio ??= new AudioContext();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const t = audio.currentTime;
      const wave = audio.createOscillator(), gain = audio.createGain();
      wave.type = sparkle ? 'sine' : 'triangle';
      wave.frequency.setValueAtTime(sparkle ? 600 : 330,t);
      wave.frequency.exponentialRampToValueAtTime(sparkle ? 1550 : 85,t+.12);
      gain.gain.setValueAtTime(.001,t);
      gain.gain.exponentialRampToValueAtTime(.085,t+.012);
      gain.gain.exponentialRampToValueAtTime(.001,t+(sparkle ? .55 : .16));
      wave.connect(gain).connect(audio.destination);
      wave.start(t);
      wave.stop(t+.6);
    } catch { /* Sound is optional. */ }
  }
  motion.onclick = () => { paused = !paused; updateMotion(); };
  sound.onclick = () => {
    const muted = sound.classList.toggle('quiet');
    sound.ariaLabel = sound.title = muted ? 'Activar efectos' : 'Silenciar efectos';
    if (!muted) effect();
  };
  addEventListener('resize', resize);
  resize();
  updateMotion();
  return { burst, effect, get paused() { return paused; } };
})();
