window.BikiniSlot = window.BikiniSlot || {};

/**
 * Lightweight HTML5 Canvas particle, laser beam & floating text overlay
 * layered over the 6x5 slot grid.
 */
window.BikiniSlot.Particles = (function () {
  let canvas = null;
  let ctx = null;
  let particles = [];
  let beams = [];
  let texts = [];
  let rafId = null;

  function resize() {
    if (!canvas) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    loop();
  }

  function burst(x, y, color = '#fde047', count = 18, speed = 4.5) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.4 + Math.random() * 0.9);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 1.2,
        gravity: 0.16,
        size: 3 + Math.random() * 5,
        color,
        alpha: 1,
        decay: 0.02 + Math.random() * 0.02,
        shape: Math.random() > 0.4 ? 'circle' : 'diamond'
      });
    }
  }

  function bombBeam(x, yTop, yBottom, upgraded = false) {
    beams.push({
      type: 'column',
      x,
      yTop,
      yBottom,
      color: upgraded ? '#e879f9' : '#fb923c',
      core: '#fef08a',
      alpha: 1,
      width: upgraded ? 56 : 42
    });
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const yy = yTop + ((yBottom - yTop) * i) / steps;
      burst(x, yy, upgraded ? '#f0abfc' : '#fb923c', 10, 5.5);
    }
  }

  function lightning(x1, y1, x2, y2, color = '#f0abfc') {
    beams.push({
      type: 'bolt',
      x1,
      y1,
      x2,
      y2,
      color,
      alpha: 1
    });
    burst(x2, y2, color, 10, 3.5);
  }

  function floatText(x, y, text, color = '#fde047', size = 22) {
    texts.push({
      x,
      y,
      vy: -1.35,
      text,
      color,
      size,
      alpha: 1,
      decay: 0.016
    });
  }

  function celebrationConfetti() {
    if (!canvas) return;
    const w = canvas.clientWidth || 600;
    const colors = ['#fde047', '#f472b6', '#38bdf8', '#34d399', '#fb923c', '#c084fc'];
    for (let i = 0; i < 90; i++) {
      particles.push({
        x: Math.random() * w,
        y: -10 - Math.random() * 120,
        vx: (Math.random() - 0.5) * 3.5,
        vy: 2 + Math.random() * 4.5,
        gravity: 0.06,
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        alpha: 1,
        decay: 0.008 + Math.random() * 0.008,
        shape: 'diamond'
      });
    }
  }

  function loop() {
    rafId = requestAnimationFrame(loop);
    if (!ctx || !canvas) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);

    // Draw beams
    for (let i = beams.length - 1; i >= 0; i--) {
      const b = beams[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.alpha);
      if (b.type === 'column') {
        const grad = ctx.createLinearGradient(b.x - b.width / 2, 0, b.x + b.width / 2, 0);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(0.3, b.color);
        grad.addColorStop(0.5, b.core);
        grad.addColorStop(0.7, b.color);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.fillRect(b.x - b.width / 2, b.yTop, b.width, b.yBottom - b.yTop);
        b.alpha -= 0.045;
        b.width *= 0.96;
      } else if (b.type === 'bolt') {
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 4;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        const mx = (b.x1 + b.x2) / 2 + (Math.random() - 0.5) * 28;
        const my = (b.y1 + b.y2) / 2 + (Math.random() - 0.5) * 28;
        ctx.lineTo(mx, my);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        b.alpha -= 0.055;
      }
      ctx.restore();
      if (b.alpha <= 0) beams.splice(i, 1);
    }

    // Draw particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.alpha -= p.decay;
      if (p.alpha <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.alpha * 6);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      }
      ctx.restore();
    }

    // Draw floating texts
    for (let i = texts.length - 1; i >= 0; i--) {
      const t = texts[i];
      t.y += t.vy;
      t.alpha -= t.decay;
      if (t.alpha <= 0) {
        texts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, t.alpha);
      ctx.font = `900 ${t.size}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(9, 9, 15, 0.9)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }

  return {
    init,
    resize,
    burst,
    bombBeam,
    lightning,
    floatText,
    celebrationConfetti
  };
})();
