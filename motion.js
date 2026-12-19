/* Enhanced 2.5D interactive motion graphics engine for Anji Ayman Hamwi's portfolio.
   Pure HTML5 Canvas 2D — zero dependencies. Each scene renders on an 800x500 virtual stage. */
(function(){
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COL = {
    red:'#ff4d5a', yellow:'#ffc845', blue:'#4d8dff', green:'#2ed38a',
    purple:'#9b7bff', cyan:'#3ddcff', orange:'#ff8a3d', pink:'#ff6fae',
    slate:'#28314a', slate2:'#354263', ink:'#eef1f7', ink2:'#9aa3b5',
    ink3:'#5b6377', line:'#1e2436'
  };

  /* ---- Math & Easing ---- */
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const seg = (t, a, b) => cl((t - a) / (b - a));
  const lerp = (a, b, k) => a + (b - a) * k;
  const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const out = t => 1 - Math.pow(1 - t, 3);
  const outQuad = t => 1 - (1 - t) * (1 - t);
  const back = t => { const c = 1.65; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const elastic = t => t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -9 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI / 3)) + 1;
  const win = (t, a, b, c, d) => Math.min(seg(t, a, b), 1 - seg(t, c, d));

  /* ---- Color helpers ---- */
  const rgbCache = new Map();
  function hexRgb(hex){
    if(rgbCache.has(hex)) return rgbCache.get(hex);
    const h = hex.replace('#', '');
    const v = [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)];
    rgbCache.set(hex, v);
    return v;
  }
  function rgba(hex, a){
    if(hex[0] !== '#') return hex;
    const [r,g,b] = hexRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
  }
  function mixCol(a, b, k){
    const A = hexRgb(a), B = hexRgb(b);
    return `rgb(${Math.round(A[0]+(B[0]-A[0])*k)},${Math.round(A[1]+(B[1]-A[1])*k)},${Math.round(A[2]+(B[2]-A[2])*k)})`;
  }
  function shade(hex, f){
    if(hex[0] !== '#') return hex;
    const [r,g,b] = hexRgb(hex);
    return `rgb(${cl(Math.round(r*f),0,255)},${cl(Math.round(g*f),0,255)},${cl(Math.round(b*f),0,255)})`;
  }

  /* ---- Geometry & Path helpers ---- */
  function rr(c, x, y, w, h, r){ c.beginPath(); c.roundRect(x, y, w, h, r); }
  function bez(ax, ay, bx, by, p){
    const mx = (ax + bx) / 2, q = 1 - p;
    return [
      q*q*q*ax + 3*q*q*p*mx + 3*q*p*p*mx + p*p*p*bx,
      q*q*q*ay + 3*q*q*p*ay + 3*q*p*p*by + p*p*p*by
    ];
  }
  function curve(c, ax, ay, bx, by){
    const mx = (ax + bx) / 2;
    c.beginPath(); c.moveTo(ax, ay); c.bezierCurveTo(mx, ay, mx, by, bx, by);
  }
  function arcPath(ax, ay, bx, by, h, p){
    return [lerp(ax, bx, p), lerp(ay, by, p) - Math.sin(Math.PI * p) * h];
  }

  /* ---- Lightweight Per-Scene Particle & Shockwave FX ---- */
  function createFX(){
    const parts = [];
    const rings = [];
    const fired = new Set();
    let prevT = -1;
    return {
      sync(t){
        if(t < prevT - .5){ fired.clear(); }
        prevT = t;
      },
      once(key, cond, fn){
        if(cond && !fired.has(key)){ fired.add(key); fn(); }
      },
      burst(x, y, col, n = 10, spd = 95){
        if(RM) return;
        for(let i = 0; i < n; i++){
          const ang = (Math.PI * 2 * i) / n + (Math.random() - .5) * .45;
          const v = spd * (.45 + Math.random() * .75);
          parts.push({
            x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 18,
            life: 0, max: .42 + Math.random() * .32,
            r: 1.8 + Math.random() * 2.2, col, shape: i % 2
          });
        }
      },
      ring(x, y, col, rMax = 44, dur = .55){
        if(RM) return;
        rings.push({ x, y, col, rMax, life: 0, max: dur });
      },
      update(c, dt){
        for(let i = rings.length - 1; i >= 0; i--){
          const rg = rings[i];
          rg.life += dt;
          if(rg.life >= rg.max){ rings.splice(i, 1); continue; }
          const p = out(rg.life / rg.max);
          c.save();
          c.globalAlpha = (1 - p) * .75;
          c.strokeStyle = rg.col;
          c.lineWidth = Math.max(.8, 2.5 * (1 - p));
          c.beginPath(); c.arc(rg.x, rg.y, 6 + p * rg.rMax, 0, Math.PI * 2); c.stroke();
          c.restore();
        }
        for(let i = parts.length - 1; i >= 0; i--){
          const pt = parts[i];
          pt.life += dt;
          if(pt.life >= pt.max){ parts.splice(i, 1); continue; }
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vx *= Math.pow(.18, dt);
          pt.vy = pt.vy * Math.pow(.25, dt) + 120 * dt;
          const a = 1 - pt.life / pt.max;
          c.save();
          c.globalAlpha = a;
          c.fillStyle = pt.col;
          c.shadowColor = pt.col; c.shadowBlur = 8;
          if(pt.shape === 0){
            c.beginPath(); c.arc(pt.x, pt.y, pt.r * a, 0, Math.PI * 2); c.fill();
          } else {
            const s = pt.r * 1.4 * a;
            c.translate(pt.x, pt.y); c.rotate(Math.PI / 4);
            c.fillRect(-s/2, -s/2, s, s);
          }
          c.restore();
        }
      }
    };
  }

  /* ---- 2.5D Tactile LEGO Brick Renderer ---- */
  function brick(c, x, y, w, h, col, o = {}){
    const a = o.a ?? 1;
    if(a <= .002) return;
    c.save();
    c.globalAlpha *= a;

    // Squash & stretch / rotation around center-bottom for natural landing weight
    const sx = o.sx ?? 1, sy = o.sy ?? 1, rot = o.rot || 0;
    const cx = x + w / 2, cy = y + h / 2;
    if(rot || sx !== 1 || sy !== 1){
      c.translate(cx, y + h);
      if(rot) c.rotate(rot);
      c.scale(sx, sy);
      c.translate(-cx, -(y + h));
    }

    // Cast shadow for floating/lifted bricks
    const lift = o.lift || 0;
    if(lift > .5){
      c.save();
      c.fillStyle = `rgba(0,0,0,${cl(.32 - lift * .0015, .08, .35)})`;
      c.beginPath();
      c.ellipse(cx, y + h + 6 + lift * .35, w * (.48 - lift * .0006), Math.max(3, 5 + lift * .04), 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // Optional neon aura glow
    if(o.glow){
      c.shadowColor = col;
      c.shadowBlur = o.glow;
    }

    // 3D LEGO Studs along top
    const n = o.studs ?? Math.max(1, Math.round(w / 34));
    const sw = Math.min(18, (w / Math.max(1, n)) * .46);
    if(n > 0){
      for(let i = 0; i < n; i++){
        const stx = x + (w / n) * (i + .5) - sw / 2;
        const sty = y - 6.5;
        const sg = c.createLinearGradient(stx, sty, stx + sw, sty);
        sg.addColorStop(0, shade(col, .82));
        sg.addColorStop(.35, shade(col, 1.18));
        sg.addColorStop(1, shade(col, .74));
        c.fillStyle = sg;
        rr(c, stx, sty, sw, 9.5, [3.5, 3.5, 1, 1]);
        c.fill();
        // Top specular rim on stud
        c.fillStyle = 'rgba(255,255,255,.32)';
        rr(c, stx + 1.5, sty + 1, sw - 3, 2.2, 1.2);
        c.fill();
      }
    }

    // Main ABS-plastic brick body with directional 2.5D shading
    const bg = c.createLinearGradient(x, y, x, y + h);
    bg.addColorStop(0, shade(col, 1.12));
    bg.addColorStop(.18, col);
    bg.addColorStop(.82, shade(col, .88));
    bg.addColorStop(1, shade(col, .68));
    c.fillStyle = bg;
    rr(c, x, y, w, h, 7.5);
    c.fill();
    c.shadowBlur = 0;

    // Top beveled gloss highlight
    c.fillStyle = 'rgba(255,255,255,.24)';
    rr(c, x + 3, y + 2.5, Math.max(0, w - 6), Math.max(2.5, Math.min(6, h * .18)), 3);
    c.fill();

    // Subtle bottom recess shadow
    c.fillStyle = 'rgba(0,0,0,.22)';
    rr(c, x + 1, y + h - 5.5, Math.max(0, w - 2), 5.5, [0, 0, 6.5, 6.5]);
    c.fill();

    // Crisp rim outline
    c.strokeStyle = 'rgba(255,255,255,.16)';
    c.lineWidth = 1;
    rr(c, x + .5, y + .5, w - 1, h - 1, 7);
    c.stroke();

    // Label
    if(o.label){
      c.fillStyle = o.tc || '#fff';
      c.font = `600 ${o.fs || 14.5}px Inter,system-ui,sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      if(!o.tc || o.tc === '#fff'){
        c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 4;
      }
      c.fillText(o.label, cx, cy + .5);
      c.shadowBlur = 0;
    }
    c.restore();
  }

  /* ---- UI Primitives ---- */
  function pill(c, str, x, y, o = {}){
    const a = o.a ?? 1;
    if(a <= .002) return 0;
    c.save();
    c.globalAlpha *= a;
    c.font = `600 ${o.fs || 13.5}px "Space Grotesk",Inter,sans-serif`;
    const w = c.measureText(str).width + (o.dot ? 42 : 28);
    const h = o.h || 32;
    const X = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2;
    c.fillStyle = o.bg || 'rgba(12,16,28,.82)';
    c.strokeStyle = o.stroke || 'rgba(255,255,255,.14)';
    c.lineWidth = 1.1;
    rr(c, X, y - h / 2, w, h, h / 2);
    c.fill(); c.stroke();
    if(o.dot){
      c.fillStyle = o.dot;
      c.shadowColor = o.dot; c.shadowBlur = 12;
      c.beginPath(); c.arc(X + 17, y, 4.2, 0, Math.PI * 2); c.fill();
      c.shadowBlur = 0;
    }
    c.fillStyle = o.color || COL.ink;
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(str, X + (o.dot ? 30 : 14), y + .5);
    c.restore();
    return w;
  }

  function text(c, s, x, y, o = {}){
    if((o.a ?? 1) <= .002) return;
    c.save();
    c.globalAlpha *= o.a ?? 1;
    c.font = `${o.w || 500} ${o.fs || 13}px ${o.mono ? '"JetBrains Mono",monospace' : 'Inter,sans-serif'}`;
    c.fillStyle = o.color || COL.ink2;
    c.textAlign = o.align || 'center';
    c.textBaseline = 'middle';
    c.fillText(s, x, y);
    c.restore();
  }

  function glowDot(c, x, y, r, col, a = 1){
    if(a <= .002) return;
    c.save();
    c.globalAlpha *= a;
    const g = c.createRadialGradient(x, y, 0, x, y, r * 4.2);
    g.addColorStop(0, col);
    g.addColorStop(.45, rgba(col, .35));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, r * 4.2, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(x, y, r * .65, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  /* Luminous comet traveling along a pathFn(p) -> [x, y] */
  function comet(c, pathFn, p, r, col, a = 1, steps = 7, span = .09){
    if(a <= .005 || p < 0 || p > 1) return;
    c.save();
    for(let i = steps; i >= 1; i--){
      const tp = cl(p - (i / steps) * span, 0, 1);
      const [tx, ty] = pathFn(tp);
      const k = 1 - i / (steps + 1);
      c.globalAlpha = a * k * .48;
      c.fillStyle = col;
      c.beginPath(); c.arc(tx, ty, r * (.4 + k * .75), 0, Math.PI * 2); c.fill();
    }
    const [hx, hy] = pathFn(p);
    glowDot(c, hx, hy, r, col, a);
    c.restore();
  }

  /* Subtle blueprint ambient backdrop inside each stage */
  function stageBg(c, accent, ptr, a = 1){
    c.save();
    c.globalAlpha = a;
    const px = (ptr.x - 400) * .03;
    const py = (ptr.y - 250) * .03;
    const g = c.createRadialGradient(400 + px * 2, 240 + py * 2, 20, 400, 250, 380);
    g.addColorStop(0, rgba(accent, .09));
    g.addColorStop(.6, rgba(accent, .02));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 800, 500);
    // Faint stud coordinate dots
    c.fillStyle = 'rgba(154,163,181,.09)';
    for(let gx = 40; gx <= 760; gx += 40){
      for(let gy = 40; gy <= 460; gy += 40){
        c.fillRect(gx - px * .4, gy - py * .4, 1.5, 1.5);
      }
    }
    c.restore();
  }

  /* ---- Scene Runtime with Controls, Parallax & Step Scrubbing ---- */
  function scene(id, dur, draw, steps){
    const cv = document.getElementById(id);
    if(!cv) return;
    const c = cv.getContext('2d');
    const stage = cv.closest('.stage');
    const fx = createFX();

    let vis = false, paused = false, acc = 0, last = performance.now(), d = 1;
    const ptr = { x: 400, y: 250, tx: 400, ty: 250, inside: false, clicks: [] };

    function size(){
      d = Math.min(devicePixelRatio || 1, 2);
      const W = cv.clientWidth || 800, H = cv.clientHeight || 500;
      cv.width = W * d; cv.height = H * d;
      const s = Math.min(W / 800, H / 500);
      cv._t = [d * s, d * (W - 800 * s) / 2, d * (H - 500 * s) / 2, s, (W - 800 * s) / 2, (H - 500 * s) / 2];
    }
    let sizeQueued = false;
    new ResizeObserver(() => {
      if(sizeQueued) return;
      sizeQueued = true;
      requestAnimationFrame(() => { sizeQueued = false; size(); });
    }).observe(cv);
    size();

    new IntersectionObserver(es => {
      vis = es[0].isIntersecting;
      last = performance.now();
    }, { threshold: .05 }).observe(cv);

    // Pointer tracking mapped cleanly to 800x500 stage space
    cv.addEventListener('pointermove', ev => {
      const r = cv.getBoundingClientRect();
      const s = cv._t[3] || 1, ox = cv._t[4] || 0, oy = cv._t[5] || 0;
      ptr.tx = cl((ev.clientX - r.left - ox) / s, 0, 800);
      ptr.ty = cl((ev.clientY - r.top - oy) / s, 0, 500);
      ptr.inside = true;
    }, { passive: true });
    cv.addEventListener('pointerleave', () => {
      ptr.inside = false; ptr.tx = 400; ptr.ty = 250;
    });
    cv.addEventListener('click', ev => {
      const r = cv.getBoundingClientRect();
      const s = cv._t[3] || 1, ox = cv._t[4] || 0, oy = cv._t[5] || 0;
      const cx = cl((ev.clientX - r.left - ox) / s, 0, 800);
      const cy = cl((ev.clientY - r.top - oy) / s, 0, 500);
      ptr.clicks.push({ x: cx, y: cy, age: 0 });
      fx.ring(cx, cy, COL.ink2, 32, .45);
    });

    // Inject subtle on-hover playback controls only on step-guided scenes (keep Hero pure & uncluttered)
    let ppBtn = null;
    if(stage && !RM && steps){
      const ui = document.createElement('div');
      ui.className = 'stage-ui';
      ppBtn = document.createElement('button');
      ppBtn.type = 'button';
      ppBtn.className = 'stage-btn';
      ppBtn.setAttribute('aria-label', 'Pause or play animation');
      ppBtn.textContent = '❚❚ Pause';
      ppBtn.addEventListener('click', ev => {
        ev.stopPropagation();
        paused = !paused;
        stage.classList.toggle('paused', paused);
        ppBtn.textContent = paused ? '▶ Play' : '❚❚ Pause';
        last = performance.now();
      });

      const rpBtn = document.createElement('button');
      rpBtn.type = 'button';
      rpBtn.className = 'stage-btn';
      rpBtn.setAttribute('aria-label', 'Replay animation');
      rpBtn.textContent = '↺';
      rpBtn.addEventListener('click', ev => {
        ev.stopPropagation();
        acc = 0; paused = false;
        stage.classList.remove('paused');
        ppBtn.textContent = '❚❚ Pause';
        fx.sync(-1);
        last = performance.now();
      });

      ui.append(ppBtn, rpBtn);
      stage.appendChild(ui);
    }

    // Make step list items interactive! Click any step to jump straight to it
    const stepEl = steps && document.getElementById(steps[0]);
    if(stepEl){
      [...stepEl.children].forEach((li, idx) => {
        li.title = 'Jump to this step';
        li.addEventListener('click', () => {
          const range = steps[1][idx];
          if(!range) return;
          acc = range[0] + .02;
          fx.sync(-1);
          if(paused && ppBtn){
            paused = false;
            stage && stage.classList.remove('paused');
            ppBtn.textContent = '❚❚ Pause';
          }
          last = performance.now();
        });
      });
    }

    function frame(now){
      requestAnimationFrame(frame);
      if(!vis) return;
      const rawDt = Math.min(.05, Math.max(0, (now - last) / 1000));
      last = now;
      const dt = paused ? 0 : rawDt;
      if(!RM && !paused) acc += dt;
      const t = RM ? dur * .45 : acc % dur;

      // Smooth pointer interpolation
      const damp = 1 - Math.pow(.001, rawDt || .016);
      ptr.x = lerp(ptr.x, ptr.tx, damp);
      ptr.y = lerp(ptr.y, ptr.ty, damp);
      for(let i = ptr.clicks.length - 1; i >= 0; i--){
        ptr.clicks[i].age += rawDt;
        if(ptr.clicks[i].age > 1.2) ptr.clicks.splice(i, 1);
      }

      fx.sync(t);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, cv.width, cv.height);
      const [k, ox, oy] = cv._t;
      c.setTransform(k, 0, 0, k, ox, oy);

      draw(c, t, acc, dt, fx, ptr);
      fx.update(c, dt);

      if(stepEl){
        const idx = steps[1].findIndex(([a, b]) => t >= a && t < b);
        [...stepEl.children].forEach((li, j) => {
          const on = j === idx;
          li.classList.toggle('on', on);
          if(on){
            const [a, b] = steps[1][j];
            li.style.setProperty('--p', cl((t - a) / Math.max(.001, b - a)).toFixed(3));
          } else {
            li.style.setProperty('--p', '0');
          }
        });
      }
    }
    requestAnimationFrame(frame);
  }

  /* =========================================================================
     01. HERO: Pure-LEGO Cinematic Dissection & Modular AI Constellation
         Opaque AI Monolith -> Laser Dissection -> 6 Glowing LEGO Pillars
         Orbiting an S(AI) Core -> Live Cross-Model Brick Transfer
     ========================================================================= */
  (function(){
    const BW = 192, BH = 58;
    const CX = 400, CY = 252;

    // 6 LEGO Research Pillars arranged in a balanced hexagonal constellation around the S(AI) Core
    const ITEMS = [
      { l1: 'LEGO Security',    l2: 'FL-TWIN',       col: COL.blue,   tc: '#ffffff', icon: 'shield', href: '#security', x: 184, y: 112 },
      { l1: 'LEGO Language',    l2: 'Modular NLP',   col: COL.red,    tc: '#ffffff', icon: 'lang',   href: '#language', x: 616, y: 112 },
      { l1: 'LEGO Task',        l2: '& Knowledge',   col: COL.yellow, tc: '#141720', icon: 'task',   href: '#task',     x: 132, y: 252 },
      { l1: 'LEGO Inference',   l2: '& Compression', col: COL.cyan,   tc: '#06131c', icon: 'wave',   href: '#speed',    x: 668, y: 252 },
      { l1: 'LEGO FlyMind',     l2: 'Super AI',      col: COL.purple, tc: '#ffffff', icon: 'fly',    href: '#flymind',  x: 184, y: 392 },
      { l1: 'LEGO Physical AI', l2: 'Vision & Mind', col: COL.green,  tc: '#05160e', icon: 'vision', href: '#physical', x: 616, y: 392 }
    ];

    // Tight packed positions inside the initial 2x3 "Opaque AI Monolith" before dissection
    ITEMS.forEach((it, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      it.mx = CX + (col === 0 ? -52 : 52);
      it.my = CY + (row - 1) * 44;
      it.ph = i * 1.05;
      it.act = 0;
    });

    // Outer constellation ring + cross-links
    const OUTER_LINKS = [[0,2],[2,4],[4,5],[5,3],[3,1],[1,0]];
    const clickWaves = [];

    // Crisp bespoke vector icons inside each LEGO pillar
    function drawBrickIcon(c, type, x, y, col){
      c.save();
      c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 1.8; c.lineCap = 'round'; c.lineJoin = 'round';
      if(type === 'shield'){
        c.beginPath();
        c.moveTo(x, y - 10);
        c.quadraticCurveTo(x + 9, y - 10, x + 9, y - 3);
        c.quadraticCurveTo(x + 9, y + 6, x, y + 10);
        c.quadraticCurveTo(x - 9, y + 6, x - 9, y - 3);
        c.quadraticCurveTo(x - 9, y - 10, x, y - 10);
        c.stroke();
        c.beginPath(); c.moveTo(x - 3.5, y); c.lineTo(x - .8, y + 2.8); c.lineTo(x + 4, y - 3); c.stroke();
      } else if(type === 'lang'){
        c.beginPath(); c.arc(x, y, 9.5, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.ellipse(x, y, 4.5, 9.5, 0, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x + 9, y); c.stroke();
      } else if(type === 'task'){
        c.beginPath();
        c.moveTo(x, y - 10); c.lineTo(x + 3.2, y - 3.2); c.lineTo(x + 10, y);
        c.lineTo(x + 3.2, y + 3.2); c.lineTo(x, y + 10); c.lineTo(x - 3.2, y + 3.2);
        c.lineTo(x - 10, y); c.lineTo(x - 3.2, y - 3.2); c.closePath();
        c.fill();
      } else if(type === 'wave'){
        c.beginPath();
        for(let k = -10; k <= 10; k += 2){
          const wy = y - Math.sin(k * .42) * 7.5 * Math.exp(-(k * k) / 90);
          k === -10 ? c.moveTo(x + k, wy) : c.lineTo(x + k, wy);
        }
        c.stroke();
      } else if(type === 'fly'){
        const pts = [[x - 7, y - 5], [x + 7, y - 4], [x, y + 7]];
        c.beginPath();
        c.moveTo(pts[0][0], pts[0][1]); c.lineTo(pts[1][0], pts[1][1]);
        c.lineTo(pts[2][0], pts[2][1]); c.closePath(); c.stroke();
        pts.forEach(([px2, py2]) => { c.beginPath(); c.arc(px2, py2, 2.7, 0, Math.PI * 2); c.fill(); });
      } else {
        // Pure optical vision sensor lens icon (no robot head!)
        c.beginPath();
        c.moveTo(x - 10, y);
        c.quadraticCurveTo(x, y - 8, x + 10, y);
        c.quadraticCurveTo(x, y + 8, x - 10, y);
        c.closePath(); c.stroke();
        c.beginPath(); c.arc(x, y, 3.2, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    }

    const hitBoxes = ITEMS.map(() => null);
    const heroCv = document.getElementById('c-hero');
    if(heroCv){
      heroCv.addEventListener('click', ev => {
        const r = heroCv.getBoundingClientRect();
        const s = heroCv._t[3] || 1, ox = heroCv._t[4] || 0, oy = heroCv._t[5] || 0;
        const mx = (ev.clientX - r.left - ox) / s, my = (ev.clientY - r.top - oy) / s;
        for(let i = 0; i < ITEMS.length; i++){
          const hb = hitBoxes[i];
          if(hb && mx >= hb.x && mx <= hb.x + hb.w && my >= hb.y && my <= hb.y + hb.h){
            const sec = document.querySelector(ITEMS[i].href);
            if(sec) sec.scrollIntoView({ behavior: 'smooth' });
            return;
          }
        }
        // Clicking anywhere else (or the central S(AI) core) fires a radial Super-AI pulse!
        clickWaves.push({ p: 0 });
      });
    }

    scene('c-hero', 16.0, (c, t, T, dt, fx, ptr) => {
      const px = (ptr.x - 400) * .02, py = (ptr.y - 250) * .02;
      const cx = CX + px * .5, cy = CY + py * .5;

      // Update interactive pulse waves
      for(let i = clickWaves.length - 1; i >= 0; i--){
        clickWaves[i].p += dt * 1.35;
        if(clickWaves[i].p > 1.2) clickWaves.splice(i, 1);
      }

      // Phase Timeline (16s seamless loop):
      // [0.0 .. 2.6]: Opaque AI Monolith + Cyan Dissection Laser Scan
      // [2.6 .. 4.4]: Explosive Dissection into 6 Glowing LEGO Pillars + S(AI) Core Awakens
      // [4.4 .. 13.4]: Living Modular Intelligence Constellation + Cross-Model Brick Transfer (8.4..11.2)
      // [13.4 .. 16.0]: Smooth Magnetic Re-Assembly into Monolith
      const expand = io(seg(t, 2.55, 4.25)) * (1 - io(seg(t, 13.7, 15.2)));
      const monoVis = (1 - seg(t, 2.5, 3.2)) + seg(t, 14.5, 15.3);
      const netVis = seg(t, 3.85, 4.75) * (1 - seg(t, 13.3, 14.0));

      // Ambient Studio Aura
      const auraCol = (t > 8.6 && t < 11.4) ? COL.pink : (expand > .5 ? COL.cyan : COL.blue);
      const ag = c.createRadialGradient(cx + px, cy + py, 24, cx, cy, 360);
      ag.addColorStop(0, rgba(auraCol, .16));
      ag.addColorStop(.55, rgba(COL.purple, .07));
      ag.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = ag;
      c.fillRect(0, 0, 800, 500);

      // Dramatic one-shot FX bursts
      fx.once('hero-crack', t > 2.6, () => {
        fx.ring(cx, cy, COL.cyan, 165, .85);
        fx.ring(cx, cy, COL.purple, 110, .65);
        fx.burst(cx, cy, COL.cyan, 16, 155);
        fx.burst(cx, cy, COL.yellow, 10, 125);
      });
      fx.once('hero-transfer-snap', t > 10.35, () => {
        const dst = ITEMS[5];
        fx.ring(dst.x + px * .7, dst.y + py * .7, COL.pink, 72, .7);
        fx.burst(dst.x + px * .7, dst.y + py * .7, COL.pink, 14, 115);
      });

      // ---- 1. Orbiting Quantum Rings & Synaptic Links (Act 2 & 3) ----
      if(netVis > .005){
        c.save(); c.globalAlpha = netVis * .26;
        c.strokeStyle = COL.cyan; c.lineWidth = 1.1; c.setLineDash([6, 10]); c.lineDashOffset = -T * 20;
        c.beginPath(); c.ellipse(cx, cy, 295, 188, 0, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = COL.purple; c.lineDashOffset = T * 15;
        c.beginPath(); c.ellipse(cx, cy, 168, 112, 0, 0, Math.PI * 2); c.stroke();
        c.restore();

        // Outer ring bridges between adjacent pillars
        OUTER_LINKS.forEach(([ia, ib]) => {
          const A = ITEMS[ia], B = ITEMS[ib];
          c.save(); c.globalAlpha = netVis * .16;
          c.strokeStyle = mixCol(A.col, B.col, .5); c.lineWidth = 1.2;
          curve(c, A.x + px * .7, A.y + py * .7, B.x + px * .7, B.y + py * .7);
          c.stroke(); c.restore();
        });

        // Radial spokes from every LEGO Pillar into the central S(AI) Core + flowing comets!
        ITEMS.forEach((it, i) => {
          const ix = it.x + px * .7, iy = it.y + py * .7;
          c.save(); c.globalAlpha = netVis * .3;
          c.strokeStyle = it.col; c.lineWidth = 1.3;
          curve(c, ix, iy, cx, cy);
          c.stroke(); c.restore();

          // Continuous bi-directional intelligence comets
          const p = (T * .48 + i * .17) % 1;
          const dir = i % 2 === 0;
          const path = dir ? (u => bez(ix, iy, cx, cy, u)) : (u => bez(cx, cy, ix, iy, u));
          comet(c, path, p, 2.9, it.col, netVis * Math.sin(p * Math.PI) * .92, 6, .12);
          if(!dir && p > .92) it.act = Math.max(it.act, .6);

          // Interactive click wave shooting outward from S(AI) Core to all 6 bricks!
          clickWaves.forEach(w => {
            if(w.p > 0 && w.p < 1){
              comet(c, u => bez(cx, cy, ix, iy, u), io(w.p), 3.8, COL.cyan, netVis * Math.sin(w.p * Math.PI), 7, .14);
              if(w.p > .88) it.act = 1;
            }
          });
        });

        // ---- Central S(AI) Modular Super-AI Core ----
        const corePop = back(seg(t, 3.6, 4.35)) * (1 - seg(t, 13.4, 14.0));
        if(corePop > .01){
          const r = 46 * corePop;
          c.save(); c.globalAlpha = netVis;
          // Outer rotating segmented ring
          c.save(); c.translate(cx, cy); c.rotate(T * .6);
          c.strokeStyle = rgba(COL.cyan, .65); c.lineWidth = 1.8; c.setLineDash([12, 8]);
          c.beginPath(); c.arc(0, 0, r + 11, 0, Math.PI * 2); c.stroke();
          c.restore();

          // Core glass sphere
          const cg = c.createRadialGradient(cx - 10, cy - 12, 4, cx, cy, r);
          cg.addColorStop(0, 'rgba(61,220,255,.26)');
          cg.addColorStop(.6, 'rgba(15,20,38,.92)');
          cg.addColorStop(1, 'rgba(155,123,255,.34)');
          c.fillStyle = cg;
          c.strokeStyle = rgba(COL.cyan, .78); c.lineWidth = 1.8;
          c.shadowColor = COL.cyan; c.shadowBlur = 22;
          c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill(); c.stroke();
          c.shadowBlur = 0;

          // Mini 2x2 glowing LEGO stud emblem inside the Core + S(AI) text
          const cols4 = [COL.red, COL.yellow, COL.blue, COL.green];
          for(let k = 0; k < 4; k++){
            const bx2 = cx - 10 + (k % 2) * 12, by2 = cy - 19 + Math.floor(k / 2) * 10;
            c.fillStyle = cols4[k]; c.shadowColor = cols4[k]; c.shadowBlur = 8;
            rr(c, bx2, by2, 8, 7, 2); c.fill();
          }
          c.shadowBlur = 0;
          text(c, 'S(AI)', cx, cy + 14, { fs: 13.5, w: 700, color: '#fff', a: netVis });
          c.restore();
        }
      }

      // ---- 2. Opaque Black-Box Monolith Shell (Act 1 before dissection) ----
      if(monoVis > .01){
        const ma = cl(monoVis);
        c.save(); c.globalAlpha = ma;
        const pulse = Math.sin(T * 3.2) * .5 + .5;
        c.fillStyle = 'rgba(14,19,34,.75)';
        c.strokeStyle = rgba(COL.cyan, .32 + pulse * .25);
        c.lineWidth = 1.8;
        c.shadowColor = COL.blue; c.shadowBlur = 24;
        rr(c, cx - 118, cy - 86, 236, 172, 22); c.fill(); c.stroke();
        c.shadowBlur = 0;
        text(c, 'MONOLITHIC AI', cx, cy + 106, { mono: 1, fs: 11.5, a: ma * .85, color: COL.ink2 });
        c.restore();
      }

      // ---- 3. Draw All 6 LEGO Pillars (Packed Monolith <-> Hexagonal Constellation) ----
      ITEMS.forEach((it, i) => {
        it.act = Math.max(0, it.act - dt * 2.2);

        // Slight stagger on outward burst so dissection feels alive & organic
        const pOut = io(seg(t, 2.55 + i * .09, 3.85 + i * .09));
        const pBack = io(seg(t, 13.6 + i * .08, 14.9 + i * .08));
        const k = t < 13.5 ? pOut : (1 - pBack);

        const srcX = it.mx + px * .5, srcY = it.my + py * .5;
        const dstX = it.x + px * .75, dstY = it.y + py * .75;
        const arcH = (i % 2 === 0 ? -1 : 1) * 34;
        const path = u => arcPath(srcX, srcY, dstX, dstY, arcH, u);
        let [bx, by] = path(k);

        // Snap sparks on landing into hexagonal slots
        fx.once('hslot-' + i, t > 3.85 + i * .09, () => {
          fx.burst(dstX, dstY, it.col, 7, 72);
        });

        // Comet trails during dissection burst!
        if(t >= 2.55 && t < 4.4 && pOut > .04 && pOut < .96){
          comet(c, path, pOut, 3.4, it.col, Math.sin(pOut * Math.PI) * .9, 7, .16);
        }

        const w = lerp(92, BW, k);
        const h = lerp(34, BH, k);
        const rot = Math.sin(k * Math.PI) * (i % 2 === 0 ? -.18 : .18);
        let lift = Math.sin(k * Math.PI) * 42;
        const contentA = seg(k, .58, .96);

        // Squash-and-stretch on landing
        let sq = 0;
        const lb = seg(t, 3.8 + i * .09, 4.12 + i * .09);
        if(lb > 0 && lb < 1) sq = Math.sin(lb * Math.PI) * .11;

        // Interactive hover elevation & click hitbox when expanded
        const expanded = k > .95;
        let hov = 0;
        if(expanded){
          hitBoxes[i] = { x: bx - w/2, y: by - h/2, w, h };
          if(ptr.inside && ptr.x >= bx - w/2 && ptr.x <= bx + w/2 && ptr.y >= by - h/2 && ptr.y <= by + h/2){
            hov = 1;
          }
          by += Math.sin(T * 1.9 + it.ph) * 3.0 - hov * 6;
          lift += hov * 18;
        } else {
          hitBoxes[i] = null;
        }

        // Color transitions from dark monolith slate -> vibrant LEGO color as laser dissects!
        const lit = seg(t, 1.35 + Math.floor(i / 2) * .32, 2.2 + Math.floor(i / 2) * .32) * (1 - seg(t, 14.3, 15.1));
        const col = lit > .05 ? mixCol(COL.slate2, it.col, lit) : COL.slate2;
        const glow = (expanded ? 12 : 4 + lit * 10) + it.act * 18 + hov * 20;

        brick(c, bx - w/2, by - h/2, w, h, col, {
          a: 1, glow, sx: 1 + sq, sy: 1 - sq, rot, lift,
          studs: w < 110 ? 2 : 4
        });

        if(contentA > .02){
          c.save();
          c.globalAlpha = contentA;
          const lx = bx - w/2;
          c.fillStyle = it.tc === '#ffffff' ? 'rgba(0,0,0,.22)' : 'rgba(255,255,255,.26)';
          c.beginPath(); c.arc(lx + 24, by, 15.5, 0, Math.PI * 2); c.fill();
          drawBrickIcon(c, it.icon, lx + 24, by, it.tc);

          c.fillStyle = it.tc;
          c.textAlign = 'left'; c.textBaseline = 'middle';
          if(it.tc === '#ffffff'){ c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 4; }
          c.font = '700 13px "Space Grotesk",Inter,sans-serif';
          c.fillText(it.l1, lx + 46, by - 7.5);
          c.shadowBlur = 0;
          c.globalAlpha = contentA * (it.tc === '#ffffff' ? .82 : .76);
          c.font = '600 10.8px "JetBrains Mono",monospace';
          c.fillText(it.l2, lx + 46, by + 10);
          c.restore();
        }
      });

      // ---- 4. Volumetric Cyan Dissection Laser Sweeping the Monolith (t = 0.7..2.5s) ----
      if(t > .65 && t < 2.65){
        const lp = seg(t, .75, 2.45);
        const ly = lerp(cy - 98, cy + 98, lp);
        c.save(); c.globalAlpha = win(t, .65, .95, 2.35, 2.65);
        const lg = c.createLinearGradient(0, ly - 34, 0, ly + 8);
        lg.addColorStop(0, 'rgba(61,220,255,0)');
        lg.addColorStop(.8, 'rgba(61,220,255,.42)');
        lg.addColorStop(1, 'rgba(61,220,255,0)');
        c.fillStyle = lg;
        c.fillRect(cx - 134, ly - 34, 268, 42);
        c.fillStyle = '#fff'; c.shadowColor = COL.cyan; c.shadowBlur = 16;
        c.fillRect(cx - 134, ly, 268, 2.4);
        c.restore();
      }

      // ---- 5. Act 3 Signature Moment: Live Cross-Model Brick Transfer! ----
      // Shows extracting a useful skill brick from LEGO Language and snapping it onto LEGO Physical AI!
      if(t > 8.4 && t < 11.4){
        const tp = io(seg(t, 8.6, 10.4));
        const ta = win(t, 8.4, 8.7, 10.7, 11.35) * netVis;
        const src = ITEMS[1], dst = ITEMS[5];
        const path = u => arcPath(src.x + px * .75, src.y + py * .75, dst.x + px * .75, dst.y + py * .75, -125, u);
        const [tx, ty] = path(tp);
        if(tp > .02 && tp < .98){
          comet(c, path, tp, 4.0, COL.pink, ta, 9, .18);
        }
        brick(c, tx - 26, ty - 11, 52, 22, COL.pink, {
          a: ta, studs: 2, glow: 22, rot: Math.sin(tp * Math.PI) * .22
        });
        if(tp > .95) dst.act = 1;
        pill(c, 'transfer a useful brick', cx, 462, { a: ta, fs: 12, dot: COL.pink });
      }

      // Subtle floating title badge above the constellation
      const crownA = win(t, 4.4, 4.95, 13.1, 13.6);
      if(crownA > .01){
        pill(c, 'LEGO AI Universe · Click any brick', cx, 32, { a: crownA, fs: 11.5, dot: COL.cyan });
      }
    });
  })();

  /* =========================================================================
     02. SECURE AI (FL-TWIN): Visual-First Cyber-Constellation
         Local Privacy Domes -> Encrypted Updates & Poisoning Attempt ->
         Purification Defense Ring & Blockchain Seal ->
         Edge Digital Twin Snapshot Rollback -> Unified DDoS Shield Dome
     ========================================================================= */
  (function(){
    // 4 Edge Client Habitats arranged in a graceful cyber-amphitheater arc
    const nodes = [
      { x: 118, y: 378, col: COL.green,  type: 'hosp' },
      { x: 304, y: 414, col: COL.yellow, type: 'bank' },
      { x: 496, y: 414, col: COL.cyan,   type: 'iot'  },
      { x: 682, y: 378, col: COL.orange, type: 'fact' } // targeted by adversary, purified, rolled back by DT!
    ];
    const CORE = { x: 400, y: 178 };
    const ATT_IDX = 3;

    // Pre-seeded deterministic DDoS swarm darts approaching from left & right flanks
    const ddos = [...Array(26)].map((_, i) => ({
      side: i % 2 === 0 ? -1 : 1,
      ang: (i % 2 === 0 ? Math.PI : 0) + (((i * 37) % 100) / 100 - .5) * 1.15,
      o: (i * .173) % 1,
      spd: .72 + (i % 5) * .12
    }));

    // Draw crisp bespoke vector icons inside each edge client dome (zero text needed!)
    function drawClientIcon(c, type, x, y, col, T){
      c.save();
      c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 1.8; c.lineCap = 'round'; c.lineJoin = 'round';
      if(type === 'hosp'){
        // Medical cross
        rr(c, x - 3.5, y - 11, 7, 22, 2); c.fill();
        rr(c, x - 11, y - 3.5, 22, 7, 2); c.fill();
      } else if(type === 'bank'){
        // Classical vault / bank columns
        c.beginPath(); c.moveTo(x - 13, y - 5); c.lineTo(x, y - 13); c.lineTo(x + 13, y - 5); c.closePath(); c.stroke();
        [-8, 0, 8].forEach(dx => { c.beginPath(); c.moveTo(x + dx, y - 3); c.lineTo(x + dx, y + 7); c.stroke(); });
        c.beginPath(); c.moveTo(x - 13, y + 9); c.lineTo(x + 13, y + 9); c.stroke();
      } else if(type === 'iot'){
        // Smartphone / IoT node + signal arcs
        rr(c, x - 7, y - 11, 14, 22, 3); c.stroke();
        c.beginPath(); c.arc(x, y + 7, 1.5, 0, Math.PI * 2); c.fill();
        c.strokeStyle = rgba(col, .65); c.lineWidth = 1.3;
        c.beginPath(); c.arc(x, y - 2, 13, -.8, .8); c.stroke();
        c.beginPath(); c.arc(x, y - 2, 13, Math.PI - .8, Math.PI + .8); c.stroke();
      } else {
        // Rotating factory / edge gear
        c.translate(x, y); c.rotate(T * .65);
        for(let k = 0; k < 6; k++){
          const a = (k / 6) * Math.PI * 2;
          c.save(); c.rotate(a); rr(c, -2.5, -13, 5, 5, 1); c.fill(); c.restore();
        }
        c.beginPath(); c.arc(0, 0, 8.5, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.arc(0, 0, 3.2, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    }

    function drawMiniLock(c, x, y, col, a){
      if(a <= .01) return;
      c.save(); c.globalAlpha *= a;
      c.fillStyle = '#090d18';
      c.beginPath(); c.arc(x, y, 11, 0, Math.PI * 2); c.fill();
      c.strokeStyle = rgba(col, .6); c.lineWidth = 1.2; c.stroke();
      c.strokeStyle = col; c.lineWidth = 1.7;
      c.beginPath(); c.arc(x, y - 2.5, 3.6, Math.PI, 0); c.stroke();
      c.fillStyle = col;
      rr(c, x - 5, y - 2, 10, 7.5, 2); c.fill();
      c.restore();
    }

    function drawHex(c, x, y, r, rot = 0){
      c.beginPath();
      for(let i = 0; i < 6; i++){
        const a = rot + (i / 6) * Math.PI * 2 - Math.PI / 6;
        const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        i === 0 ? c.moveTo(px, py) : c.lineTo(px, py);
      }
      c.closePath();
    }

    // Spiky corrupted poison packet graphic
    function drawPoisonPacket(c, x, y, T, a){
      if(a <= .01) return;
      c.save(); c.globalAlpha *= a;
      c.translate(x, y); c.rotate(T * 4.5);
      c.fillStyle = COL.red; c.shadowColor = COL.red; c.shadowBlur = 18;
      c.beginPath();
      for(let i = 0; i < 12; i++){
        const r = i % 2 === 0 ? 14 : 6.5;
        const ang = (i / 12) * Math.PI * 2;
        i === 0 ? c.moveTo(Math.cos(ang)*r, Math.sin(ang)*r) : c.lineTo(Math.cos(ang)*r, Math.sin(ang)*r);
      }
      c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 3.2, 0, Math.PI * 2); c.fill();
      c.restore();
    }

    scene('c-sec', 20, (c, t, T, dt, fx, ptr) => {
      const fade = 1 - seg(t, 19.2, 20);
      const px = (ptr.x - 400) * .018, py = (ptr.y - 250) * .018;
      const coreX = CORE.x + px * .7, coreY = CORE.y + py * .7;

      // Ambient cyber-radar backdrop
      const isAlert = t > 4.6 && t < 13.8;
      const isShield = t > 15.8;
      stageBg(c, isShield ? COL.cyan : isAlert ? COL.purple : COL.blue, ptr, fade);

      // Subtle concentric radar rings radiating from the FL-TWIN Core
      c.save(); c.globalAlpha = .16 * fade;
      c.strokeStyle = COL.blue; c.lineWidth = 1;
      [105, 172, 232].forEach((r, idx) => {
        c.setLineDash(idx === 1 ? [3, 9] : []);
        c.beginPath(); c.arc(coreX, coreY + 42, r, 0, Math.PI * 2); c.stroke();
      });
      c.restore();

      // ---- Key Phase States ----
      const intro = seg(t, .15, 1.0);
      // Poisoning infection on Node 3 (strikes at t=4.6s, cured by Digital Twin rollback at t=14.4s!)
      const poisoned = seg(t, 4.6, 5.0) * (1 - seg(t, 14.2, 14.8));
      const dtReveal = io(seg(t, 11.8, 12.8)); // Holographic Digital Twins emerge
      const shieldUp = io(seg(t, 15.8, 16.9)); // Unified network-wide DDoS cyber-dome

      // One-shot dramatic FX triggers
      fx.once('sec-infect', t > 4.65, () => {
        fx.ring(nodes[ATT_IDX].x, nodes[ATT_IDX].y, COL.red, 68, .65);
        fx.burst(nodes[ATT_IDX].x, nodes[ATT_IDX].y, COL.red, 14, 110);
      });
      fx.once('sec-zap', t > 8.65, () => {
        // Poison packet intercepted & zapped on the Purification Defense Ring!
        const zx = lerp(nodes[ATT_IDX].x, coreX, .72), zy = lerp(nodes[ATT_IDX].y - 54, coreY + 35, .72);
        fx.ring(zx, zy, COL.cyan, 56, .6);
        fx.burst(zx, zy, COL.red, 16, 130);
        fx.burst(zx, zy, COL.cyan, 10, 95);
      });
      fx.once('sec-fuse', t > 9.3, () => {
        fx.ring(coreX, coreY, COL.blue, 118, .85);
        fx.burst(coreX, coreY, COL.cyan, 16, 125);
      });
      fx.once('sec-chain', t > 10.25, () => {
        fx.ring(474 + px * .5, 44 + py * .4, COL.cyan, 44, .55);
        fx.burst(474 + px * .5, 44 + py * .4, COL.yellow, 10, 85);
      });
      fx.once('sec-heal', t > 14.35, () => {
        fx.ring(nodes[ATT_IDX].x, nodes[ATT_IDX].y, COL.green, 78, .75);
        fx.burst(nodes[ATT_IDX].x, nodes[ATT_IDX].y, COL.cyan, 14, 105);
      });
      fx.once('sec-dome', t > 16.2, () => {
        fx.ring(400, 270, COL.cyan, 330, 1.1);
      });

      // ---- 1. Top Immutable Permissioned Blockchain Ledger Strip ----
      const chainA = seg(t, .4, 1.0) * fade;
      const newBlockP = back(seg(t, 9.75, 10.45));
      const bxArr = [326, 400, 474];
      c.save(); c.globalAlpha = chainA;
      // Connecting glowing hash chain links
      for(let i = 0; i < 2; i++){
        const aLink = i === 1 ? seg(t, 9.8, 10.35) : .55;
        c.strokeStyle = i === 1 ? rgba(COL.cyan, aLink) : 'rgba(130,160,220,.32)';
        c.lineWidth = i === 1 ? 2.2 : 1.5;
        c.beginPath(); c.moveTo(bxArr[i] + 20 + px * .5, 44 + py * .4); c.lineTo(bxArr[i+1] - 20 + px * .5, 44 + py * .4); c.stroke();
      }
      // Vertical hash beam from Core up to new block
      if(t > 9.3 && t < 11.4){
        const ba = win(t, 9.3, 9.7, 10.8, 11.4);
        c.save(); c.globalAlpha = ba * fade * .75;
        c.strokeStyle = COL.cyan; c.lineWidth = 1.6; c.setLineDash([3, 4]);
        c.beginPath(); c.moveTo(coreX, coreY - 62); c.lineTo(474 + px * .5, 60 + py * .4); c.stroke();
        c.restore();
      }
      bxArr.forEach((bx, i) => {
        const isNew = i === 2;
        const a = isNew ? seg(t, 9.7, 10.0) : .72;
        if(a <= .01) return;
        const x = bx + px * .5, y = 44 + py * .4 - (isNew ? (1 - newBlockP) * 28 : 0);
        c.save(); c.globalAlpha = a * chainA;
        c.fillStyle = isNew ? 'rgba(61,220,255,.18)' : 'rgba(20,27,45,.85)';
        c.strokeStyle = isNew ? COL.cyan : 'rgba(130,155,210,.35)';
        c.lineWidth = isNew ? 1.8 : 1.2;
        if(isNew){ c.shadowColor = COL.cyan; c.shadowBlur = 16; }
        drawHex(c, x, y, 18, Math.PI / 6); c.fill(); c.stroke();
        c.shadowBlur = 0;
        // Tiny inner ledger lines / cryptographic seal dot
        c.fillStyle = isNew ? '#fff' : COL.ink3;
        c.beginPath(); c.arc(x, y, isNew ? 4.2 : 2.8, 0, Math.PI * 2); c.fill();
        c.restore();
      });
      c.restore();

      // ---- 2. Fiber-Optic Conduits Connecting Edge Nodes to FL-TWIN Core ----
      nodes.forEach((nd, i) => {
        const nx = nd.x + px, ny = nd.y + py;
        const isComp = i === ATT_IDX && poisoned > .3;
        c.save();
        c.globalAlpha = intro * fade * (isComp ? .5 : .24);
        c.strokeStyle = isComp ? COL.red : nd.col;
        c.lineWidth = isComp ? 1.8 : 1.2;
        c.setLineDash([4, 7]); c.lineDashOffset = -T * 24;
        c.beginPath();
        c.moveTo(nx, ny - 48);
        c.quadraticCurveTo(lerp(nx, coreX, .5), lerp(ny, coreY, .62), coreX, coreY + 56);
        c.stroke();
        c.restore();
      });

      // ---- 3. Central FL-TWIN Global Core + Rotating Purification Defense Ring ----
      const coreScale = out(seg(t, .2, .95));
      const coreBoost = seg(t, 9.25, 9.95);
      c.save(); c.globalAlpha = coreScale * fade;

      // Soft central reactor glow
      const cg = c.createRadialGradient(coreX, coreY, 10, coreX, coreY, 105);
      cg.addColorStop(0, rgba(shieldUp > .3 ? COL.cyan : COL.blue, .26 + coreBoost * .16));
      cg.addColorStop(.55, rgba(COL.purple, .08));
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = cg; c.beginPath(); c.arc(coreX, coreY, 105, 0, Math.PI * 2); c.fill();

      // Outer Rotating Purification Defense Ring (LUP + DP-SGD + Dual Aggregation + TracIn)
      c.save(); c.translate(coreX, coreY); c.rotate(T * .35);
      c.strokeStyle = t > 8.1 && t < 9.4 ? COL.cyan : 'rgba(77,141,255,.45)';
      c.lineWidth = t > 8.1 && t < 9.4 ? 2.4 : 1.4;
      c.setLineDash([16, 8]);
      drawHex(c, 0, 0, 74, 0); c.stroke();
      c.restore();

      // Inner counter-rotating purification prism circle
      c.save(); c.translate(coreX, coreY); c.rotate(-T * .55);
      c.strokeStyle = rgba(COL.cyan, .38 + coreBoost * .4);
      c.lineWidth = 1.4;
      c.setLineDash([6, 10]);
      c.beginPath(); c.arc(0, 0, 58, 0, Math.PI * 2); c.stroke();
      // 4 glowing defense-stage prisms orbiting the purification ring!
      for(let k = 0; k < 4; k++){
        const a = (k / 4) * Math.PI * 2;
        c.fillStyle = [COL.cyan, COL.blue, COL.purple, COL.green][k];
        c.shadowColor = c.fillStyle; c.shadowBlur = 10;
        c.beginPath(); c.arc(Math.cos(a) * 58, Math.sin(a) * 58, 3.6, 0, Math.PI * 2); c.fill();
      }
      c.restore();

      // Core container disc
      c.fillStyle = 'rgba(10,14,26,.88)';
      c.strokeStyle = rgba(shieldUp > .3 ? COL.cyan : COL.blue, .55);
      c.lineWidth = 1.6;
      c.beginPath(); c.arc(coreX, coreY, 47, 0, Math.PI * 2); c.fill(); c.stroke();

      // Stacked 2.5D LEGO Global Model Core inside
      const numCoreBricks = t > 9.3 ? 3 : 2;
      for(let k = 0; k < numCoreBricks; k++){
        const d = k < 2 ? 1 : back(seg(t, 9.3, 9.95));
        const bw = 54 - k * 4, bh = 15;
        brick(c, coreX - bw/2, coreY + 14 - k * 18 - (1 - d) * 26, bw, bh, k === 2 ? COL.cyan : k === 1 ? COL.blue : COL.slate2, {
          a: k < 2 ? 1 : seg(t, 9.3, 9.6), studs: 2, glow: k === 2 ? 20 : 8
        });
      }
      text(c, 'FL-TWIN', coreX, coreY + 88, { mono: 1, fs: 10.5, a: .75, color: '#9abaff' });
      c.restore();

      // ---- 4. Holographic Edge-Resident Digital Twins (with Versioned Snapshot Ring Buffers!) ----
      if(dtReveal > .01){
        // Glowing Twin Mesh connecting all 4 Digital Twins horizontally
        c.save(); c.globalAlpha = dtReveal * fade * .42;
        c.strokeStyle = COL.cyan; c.lineWidth = 1.3; c.setLineDash([4, 6]); c.lineDashOffset = -T * 22;
        c.beginPath();
        nodes.forEach((nd, i) => {
          const tx = nd.x + px, ty = nd.y + py - 118;
          i === 0 ? c.moveTo(tx, ty) : c.lineTo(tx, ty);
        });
        c.stroke();
        c.restore();

        nodes.forEach((nd, i) => {
          const nx = nd.x + px, ny = nd.y + py;
          const tx = nx, ty = ny - 118;
          const isTarget = i === ATT_IDX;
          const rewindP = isTarget ? io(seg(t, 12.9, 14.35)) : 0;
          const rewinding = isTarget && t > 12.8 && t < 14.65;

          // Volumetric projection beam from physical node up to its Digital Twin
          c.save(); c.globalAlpha = dtReveal * fade * .22;
          const bg = c.createLinearGradient(tx, ny - 44, tx, ty + 24);
          bg.addColorStop(0, rewinding ? COL.yellow : COL.cyan);
          bg.addColorStop(1, 'rgba(61,220,255,0)');
          c.fillStyle = bg;
          c.beginPath();
          c.moveTo(nx - 24, ny - 42); c.lineTo(nx + 24, ny - 42);
          c.lineTo(tx + 36, ty + 22); c.lineTo(tx - 36, ty + 22);
          c.closePath(); c.fill();
          c.restore();

          // Digital Twin holographic node
          c.save(); c.globalAlpha = dtReveal * fade;
          const dtCol = rewinding ? COL.yellow : COL.cyan;
          c.fillStyle = rgba(dtCol, .08);
          c.strokeStyle = rgba(dtCol, .72);
          c.lineWidth = 1.4;
          c.setLineDash([3, 3]);
          c.beginPath(); c.arc(tx, ty, 24, 0, Math.PI * 2); c.fill(); c.stroke();
          c.setLineDash([]);

          // Mini holographic wireframe mirror of client icon inside DT
          c.save(); c.globalAlpha *= .78;
          c.translate(tx, ty); c.scale(.65, .65);
          drawClientIcon(c, nd.type, 0, 0, dtCol, T);
          c.restore();

          // Versioned Snapshot Ring Buffer (6 checkpoint nodes orbiting the Twin!)
          const ringRot = rewinding ? -rewindP * Math.PI * 1.4 : T * .5 + i;
          for(let s = 0; s < 6; s++){
            const ang = ringRot + (s / 6) * Math.PI * 2;
            const sx = tx + Math.cos(ang) * 32, sy = ty + Math.sin(ang) * 32;
            const activeSnap = (rewinding && s === 0) || (!rewinding && s === 0);
            c.fillStyle = (rewinding && s === 0) ? COL.green : (isTarget && poisoned > .4 && s > 3 ? COL.red : dtCol);
            c.globalAlpha = dtReveal * fade * (activeSnap ? 1 : .5);
            c.beginPath(); c.arc(sx, sy, activeSnap ? 3.5 : 2.1, 0, Math.PI * 2); c.fill();
          }

          // Visible Golden Rollback Arc (↺) + Healing Restoration Beam on compromised Node 3!
          if(rewinding){
            c.save(); c.globalAlpha = win(t, 12.8, 13.1, 14.3, 14.65) * fade;
            c.strokeStyle = COL.yellow; c.lineWidth = 2.4; c.shadowColor = COL.yellow; c.shadowBlur = 12;
            c.beginPath(); c.arc(tx, ty, 38, -Math.PI * .2, -Math.PI * .2 - rewindP * Math.PI * 1.35, true); c.stroke();
            c.restore();
          }
          if(isTarget && t > 13.85 && t < 15.1){
            const hp = io(seg(t, 13.85, 14.55));
            const ha = win(t, 13.85, 14.05, 14.65, 15.1) * fade;
            comet(c, u => [tx, lerp(ty + 24, ny - 26, u)], hp, 4.4, COL.green, ha, 8, .22);
          }
          c.restore();
        });
      }

      // ---- 5. 4 Edge Client Privacy Domes (Raw Data Strictly Contained Inside!) ----
      nodes.forEach((nd, i) => {
        const d = seg(t, .25 + i * .12, .9 + i * .12);
        const nx = nd.x + px, ny = nd.y + py + (1 - out(d)) * 32;
        const isComp = i === ATT_IDX && poisoned > .1;
        const domeCol = isComp ? mixCol(nd.col, COL.red, poisoned) : nd.col;

        c.save(); c.globalAlpha = d * fade;

        // Soft glowing base pad
        const pg = c.createRadialGradient(nx, ny + 26, 4, nx, ny + 26, 56);
        pg.addColorStop(0, rgba(domeCol, .25));
        pg.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = pg; c.beginPath(); c.ellipse(nx, ny + 26, 56, 18, 0, 0, Math.PI * 2); c.fill();

        // Glass privacy shield dome (hemisphere)
        const dg = c.createRadialGradient(nx - 12, ny - 18, 6, nx, ny, 52);
        dg.addColorStop(0, rgba(domeCol, .16));
        dg.addColorStop(.7, 'rgba(12,16,28,.82)');
        dg.addColorStop(1, rgba(domeCol, .28));
        c.fillStyle = dg;
        c.strokeStyle = rgba(domeCol, isComp ? .9 : .58);
        c.lineWidth = isComp ? 2.2 : 1.5;
        if(isComp){ c.shadowColor = COL.red; c.shadowBlur = 18; }
        c.beginPath(); c.arc(nx, ny + 8, 46, Math.PI, 0); c.lineTo(nx + 46, ny + 22);
        c.quadraticCurveTo(nx, ny + 34, nx - 46, ny + 22); c.closePath();
        c.fill(); c.stroke(); c.shadowBlur = 0;

        // Private raw data particles orbiting STRICTLY inside the dome (never leaving!)
        for(let p = 0; p < 6; p++){
          const ang = T * (1.4 + (p % 3) * .35) + p * 1.05 + i;
          const rx = Math.cos(ang) * 32, ry = Math.sin(ang) * 14 - 4;
          c.fillStyle = domeCol; c.globalAlpha = d * fade * .75;
          c.beginPath(); c.arc(nx + rx, ny + ry, 2.2, 0, Math.PI * 2); c.fill();
        }
        c.globalAlpha = d * fade;

        // Bespoke client vector icon inside dome
        drawClientIcon(c, nd.type, nx - 12, ny + 2, domeCol, T);

        // Local 2.5D LEGO model brick training inside dome
        const pulse = t > 2.0 && t < 4.5 ? (Math.sin(T * 7 + i) * .5 + .5) : 0;
        brick(c, nx + 7, ny - 6, 26, 14, domeCol, { studs: 1, glow: 6 + pulse * 14, a: d * fade });

        // Privacy padlock crest sealed atop the dome
        drawMiniLock(c, nx, ny - 38, isComp ? COL.red : domeCol, d * fade * seg(t, 1.0, 1.5));

        c.restore();
      });

      // ---- 6. Adversarial Attack Bolt Striking Node 3 (t = 4.2..4.9s) ----
      if(t > 4.15 && t < 4.95){
        const p = io(seg(t, 4.15, 4.72));
        const a = win(t, 4.15, 4.3, 4.7, 4.95) * fade;
        const path = u => [lerp(792, nodes[ATT_IDX].x + px + 26, u), lerp(285, nodes[ATT_IDX].y + py - 10, u)];
        comet(c, path, p, 4.5, COL.red, a, 9, .24);
      }

      // ---- 7. Encrypted Federated Updates Traveling Up + Poison Packet Zapped! ----
      if(t > 4.6 && t < 9.5){
        nodes.forEach((nd, i) => {
          const nx = nd.x + px, ny = nd.y + py - 46;
          const isBad = i === ATT_IDX;
          const start = 4.9 + i * .22;
          const end = isBad ? 8.7 : 9.25;
          const p = io(seg(t, start, end));
          if(p <= .01 || (isBad && t > 8.72)) return;

          // Curved conduit path from edge dome to FL-TWIN core
          const mx = lerp(nx, coreX, .5), my = lerp(ny, coreY, .62);
          const path = u => {
            const q = 1 - u;
            const targetX = isBad ? lerp(nx, coreX, .74) : coreX;
            const targetY = isBad ? lerp(ny, coreY + 42, .74) : coreY + 12;
            return [q*q*nx + 2*q*u*mx + u*u*targetX, q*q*ny + 2*q*u*my + u*u*targetY];
          };
          const [ux, uy] = path(p);
          const wa = fade * win(t, start, start + .2, end - .12, end + .08);

          if(isBad){
            comet(c, path, p, 4.0, COL.red, wa, 8, .18);
            drawPoisonPacket(c, ux, uy, T, wa);
            // Cyan laser scanner beam from Defense Ring zapping the poison packet!
            if(t > 8.2 && t < 8.75){
              c.save(); c.globalAlpha = fade;
              c.strokeStyle = COL.cyan; c.lineWidth = 2.6; c.shadowColor = COL.cyan; c.shadowBlur = 16;
              c.beginPath(); c.moveTo(coreX + 42, coreY + 34); c.lineTo(ux, uy); c.stroke();
              // Targeting reticle around poisoned packet
              c.lineWidth = 1.6;
              c.beginPath(); c.arc(ux, uy, 22, 0, Math.PI * 2); c.stroke();
              c.restore();
            }
          } else {
            comet(c, path, p, 3.2, nd.col, wa, 7, .14);
            // Shimmering DP-SGD privacy ring around each honest encrypted brick
            c.save(); c.globalAlpha = wa * .55;
            c.strokeStyle = COL.cyan; c.lineWidth = 1.2; c.setLineDash([3, 3]);
            c.beginPath(); c.arc(ux, uy, 17, T * 3, T * 3 + Math.PI * 2); c.stroke();
            c.restore();
            brick(c, ux - 13, uy - 6, 26, 12, nd.col, { a: wa, studs: 1, glow: 16 });
          }
        });
      }

      // ---- 8. Step 5: Unified FL-TWIN Cyber-Shield Dome Deflecting Live DDoS Swarm! ----
      if(shieldUp > .01){
        // Protective cyber-dome cleanly encompassing the entire constellation (all 4 edge domes + twins + core)
        c.save(); c.globalAlpha = shieldUp * fade;
        const domeX = 400 + px * .4, domeY = 264 + py * .4;
        const rx = 374, ry = 224;
        const sg = c.createRadialGradient(domeX, domeY, 190, domeX, domeY, rx);
        sg.addColorStop(0, 'rgba(61,220,255,0)');
        sg.addColorStop(.82, 'rgba(61,220,255,.06)');
        sg.addColorStop(1, 'rgba(61,220,255,.26)');
        c.fillStyle = sg;
        c.beginPath(); c.ellipse(domeX, domeY, rx * shieldUp, ry * shieldUp, 0, 0, Math.PI * 2); c.fill();

        c.strokeStyle = rgba(COL.cyan, .68); c.lineWidth = 2;
        c.shadowColor = COL.cyan; c.shadowBlur = 16;
        c.beginPath(); c.ellipse(domeX, domeY, rx * shieldUp, ry * shieldUp, 0, 0, Math.PI * 2); c.stroke();
        c.shadowBlur = 0;

        // Live DDoS Swarm firing from outer edges & deflecting off the cyber-dome!
        const swA = seg(t, 16.3, 16.8) * fade;
        if(swA > .01){
          ddos.forEach(d => {
            const q = (T * d.spd + d.o) % 1;
            const startX = domeX + Math.cos(d.ang) * 460;
            const startY = domeY + Math.sin(d.ang) * 290;
            const hitX = domeX + Math.cos(d.ang) * rx;
            const hitY = domeY + Math.sin(d.ang) * ry;

            if(q < .78){
              const u = q / .78;
              const x = lerp(startX, hitX, u), y = lerp(startY, hitY, u);
              const tx = lerp(startX, hitX, Math.max(0, u - .12)), ty = lerp(startY, hitY, Math.max(0, u - .12));
              c.save(); c.globalAlpha = swA * .9;
              c.strokeStyle = COL.red; c.lineWidth = 2.2;
              c.beginPath(); c.moveTo(tx, ty); c.lineTo(x, y); c.stroke();
              c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 2.2, 0, Math.PI * 2); c.fill();
              c.restore();
            } else {
              // Deflection spark ripple right on the shield boundary!
              const rp = (q - .78) / .22;
              c.save(); c.globalAlpha = swA * (1 - rp) * .85;
              c.strokeStyle = COL.cyan; c.lineWidth = 1.8;
              c.beginPath(); c.arc(hitX, hitY, 5 + rp * 20, 0, Math.PI * 2); c.stroke();
              c.restore();
            }
          });
        }

        // Crisp glowing verified shield emblem blooming over the Core
        const chk = back(seg(t, 16.9, 17.55));
        if(chk > .01){
          const r = 24 * chk;
          c.save(); c.globalAlpha = fade;
          c.fillStyle = 'rgba(46,211,138,.22)'; c.strokeStyle = COL.green; c.lineWidth = 2.4;
          c.shadowColor = COL.green; c.shadowBlur = 18;
          c.beginPath();
          c.moveTo(coreX, coreY - r);
          c.quadraticCurveTo(coreX + r, coreY - r, coreX + r, coreY - r * .36);
          c.quadraticCurveTo(coreX + r, coreY + r * .62, coreX, coreY + r);
          c.quadraticCurveTo(coreX - r, coreY + r * .62, coreX - r, coreY - r * .36);
          c.quadraticCurveTo(coreX - r, coreY - r, coreX, coreY - r);
          c.fill(); c.stroke(); c.shadowBlur = 0;

          c.strokeStyle = '#fff'; c.lineWidth = 2.8; c.lineCap = 'round'; c.lineJoin = 'round';
          c.beginPath();
          c.moveTo(coreX - 8 * chk, coreY + 1);
          c.lineTo(coreX - 2 * chk, coreY + 7 * chk);
          c.lineTo(coreX + 9 * chk, coreY - 7 * chk);
          c.stroke();
          c.restore();
        }
        c.restore();
      }
    }, ['st-sec', [[0, 4.1], [4.1, 8.2], [8.2, 12.0], [12.0, 15.8], [15.8, 20]]]);
  })();

  /* =========================================================================
     03. LEGO LANGUAGE: Global 6-Language Modularity (Arabic, English,
         Russian, Hindi, German, Turkish) with Globe Meridian Backdrop
     ========================================================================= */
  (function(){
    const W = 186, H = 36, GAP = 7, ax = 124, bx = 490, base = 408;
    // 6 truly global languages stacked cleanly inside Model A!
    const A = [
      { l:'Türkçe · Turkish',  c:COL.orange, tc:'#150d06' },
      { l:'Deutsch · German',  c:COL.purple, tc:'#ffffff' },
      { l:'हिन्दी · Hindi',     c:COL.yellow, tc:'#19160a' },
      { l:'Русский · Russian', c:COL.red,    tc:'#ffffff' },
      { l:'English',           c:COL.blue,   tc:'#ffffff' },
      { l:'العربية · Arabic',  c:COL.green,  tc:'#04140c' }
    ];
    const Bt = [{ c:COL.slate }, { c:COL.slate2 }, { c:COL.slate }, { c:COL.slate2 }];
    const arIdx = 5; // Arabic (top) & Russian (idx 3) showcase detach + global transfer!
    const ruIdx = 3;
    const greetings = [
      ['مرحباً', COL.green, -66, -42],
      ['Привет!', COL.red, 64, -36],
      ['Hello', COL.blue, -78, 12],
      ['Hallo', COL.purple, 78, 14],
      ['नमस्ते', COL.yellow, -44, -84],
      ['Merhaba', COL.orange, 48, -82]
    ];

    scene('c-lang', 15.0, (c, t, T, dt, fx, ptr) => {
      const fade = 1 - seg(t, 14.2, 15.0);
      const px = (ptr.x - 400) * .016, py = (ptr.y - 250) * .016;
      stageBg(c, COL.red, ptr, fade);

      // Subtle glowing rotating global meridian sphere behind the two models
      c.save(); c.globalAlpha = .16 * fade;
      const gx = 400 + px * .5, gy = 238 + py * .5, gr = 158;
      c.strokeStyle = COL.cyan; c.lineWidth = 1.1;
      c.beginPath(); c.arc(gx, gy, gr, 0, Math.PI * 2); c.stroke();
      // Rotating longitudes
      for(let m = 0; m < 4; m++){
        const ph = (T * .22 + m * .25) % 1;
        const rx = Math.abs(Math.cos(ph * Math.PI)) * gr;
        c.beginPath(); c.ellipse(gx, gy, Math.max(4, rx), gr, 0, 0, Math.PI * 2); c.stroke();
      }
      // Latitudes
      [-.52, 0, .52].forEach(f => {
        const y = gy + f * gr, rw = Math.sqrt(Math.max(0, 1 - f * f)) * gr;
        c.beginPath(); c.ellipse(gx, y, rw, rw * .22, 0, 0, Math.PI * 2); c.stroke();
      });
      c.restore();

      // Architectural Baseplates
      [ax, bx].forEach((tx, idx) => {
        c.save(); c.globalAlpha = fade;
        c.fillStyle = '#141928'; c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1.2;
        rr(c, tx - 16, base + H + 5, W + 32, 10, 5); c.fill(); c.stroke();
        c.restore();
        text(c, idx === 0 ? 'MODEL A' : 'MODEL B', tx + W / 2, base + H + 32, { mono: 1, fs: 11.5, a: fade });
      });

      const stepH = H + GAP;
      const out1 = io(seg(t, 3.4, 4.4)) - io(seg(t, 5.2, 6.2));

      // Dramatic spark bursts on snap-back & dual-language transfer landings!
      fx.once('lang-in', t > 6.15, () => {
        fx.ring(ax + W/2, base - ruIdx * stepH + H/2, COL.red, 58, .55);
        fx.burst(ax + W/2, base - ruIdx * stepH + H/2, COL.red, 12, 105);
      });
      fx.once('lang-land1', t > 8.65, () => {
        fx.ring(bx + W/2, base - 4 * stepH + H/2, COL.green, 64, .65);
        fx.burst(bx + W/2, base - 4 * stepH + H/2, COL.green, 14, 115);
      });
      fx.once('lang-land2', t > 9.45, () => {
        fx.ring(bx + W/2, base - 5 * stepH + H/2, COL.red, 68, .7);
        fx.burst(bx + W/2, base - 5 * stepH + H/2, COL.red, 16, 125);
      });

      // Magnetic extraction laser rails when Russian brick slides cleanly out
      if(out1 > .04){
        const sy = base - ruIdx * stepH + H / 2;
        c.save(); c.globalAlpha = out1 * .6 * fade;
        c.setLineDash([4, 5]); c.strokeStyle = COL.red; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(ax + W, sy); c.lineTo(ax + W + out1 * 188, sy - out1 * 24); c.stroke();
        c.restore();
      }

      // Model A Tower — all 6 global languages illuminate as the scanner passes!
      A.forEach((b, i) => {
        const d = seg(t, .06 + i * .09, .62 + i * .09);
        let y = base - i * stepH - (1 - back(d)) * 165;
        let x = ax;
        const scanHit = t > 1.15 + i * .26;
        if(i === ruIdx){
          x += out1 * 188;
          y -= out1 * 24;
        } else if(i > ruIdx){
          y += out1 * stepH;
        }
        const snapBounce = i === ruIdx ? seg(t, 6.1, 6.45) : 0;
        const sq = snapBounce > 0 && snapBounce < 1 ? Math.sin(snapBounce * Math.PI) * .13 : 0;
        const col = scanHit ? b.c : (i % 2 ? COL.slate2 : COL.slate);
        brick(c, x, y, W, H, col, {
          a: d * fade, label: scanHit ? b.l : '', tc: b.tc, fs: 13,
          glow: i === ruIdx && out1 > 0 ? 26 : (scanHit ? 10 : 0),
          lift: i === ruIdx ? out1 * 34 : 0, sx: 1 + sq, sy: 1 - sq
        });
      });

      // Volumetric laser scan beam discovering all 6 global languages
      if(t > 1.0 && t < 3.1){
        const p = seg(t, 1.0, 2.85);
        const sy = lerp(base + H, base - 5.5 * stepH, p);
        c.save(); c.globalAlpha = win(t, 1.0, 1.25, 2.75, 3.1) * fade;
        const g = c.createLinearGradient(0, sy - 40, 0, sy + 6);
        g.addColorStop(0, 'rgba(61,220,255,0)');
        g.addColorStop(.82, 'rgba(255,77,90,.38)');
        g.addColorStop(1, 'rgba(255,77,90,0)');
        c.fillStyle = g; c.fillRect(ax - 22, sy - 40, W + 44, 46);
        c.fillStyle = '#fff'; c.shadowColor = COL.red; c.shadowBlur = 14;
        c.fillRect(ax - 22, sy, W + 44, 2.2);
        c.restore();
      }

      // Model B Foundation Tower
      Bt.forEach((b, i) => {
        const d = seg(t, .4 + i * .1, .95 + i * .1);
        brick(c, bx, base - i * stepH - (1 - back(d)) * 165, W, H, b.c, { a: d * fade });
      });

      // Target ghost blueprint slots atop Model B
      if(t > 6.8 && t < 9.5){
        const ga = win(t, 6.8, 7.2, 9.1, 9.5) * fade;
        [4, 5].forEach((slot, k) => {
          c.save(); c.globalAlpha = ga * .6;
          c.setLineDash([5, 5]); c.strokeStyle = k === 0 ? COL.green : COL.red; c.lineWidth = 1.5;
          rr(c, bx, base - slot * stepH, W, H, 7); c.stroke();
          c.restore();
        });
      }

      // Exciting Dual Global Language Transfer: Arabic + Russian soar across the globe onto Model B!
      const mv1 = io(seg(t, 7.0, 8.7));
      if(t > 6.95){
        const sx = ax, sy = base - arIdx * stepH, tx = bx, ty = base - 4 * stepH;
        const path = u => arcPath(sx, sy, tx, ty, 118, u);
        const [x, y] = path(mv1);
        if(mv1 > .02 && mv1 < .98){
          comet(c, u => { const [px2, py2] = path(u); return [px2 + W/2, py2 + H/2]; }, mv1, 4, COL.green, fade * .9, 9, .15);
        }
        const lb = seg(t, 8.6, 8.95);
        const sq = lb > 0 && lb < 1 ? Math.sin(lb * Math.PI) * .14 : 0;
        brick(c, x, y, W, H, COL.green, {
          a: fade * (1 - seg(t, 13.7, 14.2)), label: 'العربية · Arabic', tc: '#04140c', fs: 13,
          glow: mv1 < 1 ? 26 : 12, lift: Math.sin(mv1 * Math.PI) * 50,
          rot: Math.sin(mv1 * Math.PI) * .08, sx: 1 + sq, sy: 1 - sq
        });
      }

      const mv2 = io(seg(t, 7.8, 9.5));
      if(t > 7.75){
        const sx = ax, sy = base - ruIdx * stepH, tx = bx, ty = base - 5 * stepH;
        const path = u => arcPath(sx, sy, tx, ty, 155, u);
        const [x, y] = path(mv2);
        if(mv2 > .02 && mv2 < .98){
          comet(c, u => { const [px2, py2] = path(u); return [px2 + W/2, py2 + H/2]; }, mv2, 4, COL.red, fade * .9, 9, .15);
        }
        const lb = seg(t, 9.4, 9.75);
        const sq = lb > 0 && lb < 1 ? Math.sin(lb * Math.PI) * .14 : 0;
        brick(c, x, y, W, H, COL.red, {
          a: fade * (1 - seg(t, 13.7, 14.2)), label: 'Русский · Russian', tc: '#ffffff', fs: 13,
          glow: mv2 < 1 ? 26 : 12, lift: Math.sin(mv2 * Math.PI) * 54,
          rot: Math.sin(mv2 * Math.PI) * -.08, sx: 1 + sq, sy: 1 - sq
        });
      }

      // Radiant Multilingual Greeting Constellation blooming above Model B!
      if(t > 9.65){
        const cxB = bx + W / 2, cyB = base - 5 * stepH - 36;
        greetings.forEach(([word, col, dx, dy], gi) => {
          const st = 9.65 + gi * .14;
          const pop = back(seg(t, st, st + .42));
          const ka = win(t, st, st + .28, 13.4, 14.1) * fade;
          if(ka <= .01) return;
          const fx2 = cxB + dx * pop;
          const fy2 = cyB + dy * .65 * pop + Math.sin(T * 2.4 + gi) * 3.5;
          pill(c, word, fx2, fy2, { a: ka, fs: 12.5, h: 27, dot: col, stroke: rgba(col, .5) });
        });
      }

      const cap = t < 1.1 ? '' : t < 3.3 ? '6 global languages located inside Model A' : t < 5.1 ? 'Cut any language cleanly' : t < 6.8 ? 'Snap back with zero damage' : t < 9.6 ? 'Transplant languages across models' : 'Model B speaks across borders';
      if(cap) pill(c, cap, 400, 38, { a: fade * seg(t, 1.1, 1.5), dot: t > 6.8 ? COL.green : COL.red });
    }, ['st-lang', [[0, 3.3], [3.3, 5.1], [5.1, 6.8], [6.8, 15.0]]]);
  })();

  /* =========================================================================
     04. LEGO TASK & KNOWLEDGE (Unified): Dual-Bay Modular Core
         Left Bay: Reusable Skill Bricks | Center: Untouched Base Core
         Right Bay: Plug-in Knowledge Bricks | Clean Live Recomposition
     ========================================================================= */
  (function(){
    const CORE_X = 400, CORE_Y = 248;
    // Left Bay Skills (two specialist sets that swap cleanly!)
    const SKILLS = [
      { l:'Reason', c:COL.purple, tc:'#fff',    slot:0, set:0, shelf:[86, 138] },
      { l:'Code',   c:COL.orange, tc:'#150b04', slot:1, set:0, shelf:[86, 212] },
      { l:'Create', c:COL.yellow, tc:'#181406', slot:0, set:1, shelf:[86, 294] },
      { l:'Math',   c:COL.blue,   tc:'#fff',    slot:1, set:1, shelf:[86, 368] }
    ];
    // Right Bay Knowledge (two live plug-in domains!)
    const KNOW = [
      { l:'Science 2026', c:COL.green, tc:'#04140c', set:0, shelf:[714, 174] },
      { l:'Medicine',     c:COL.cyan,  tc:'#04141b', set:1, shelf:[714, 326] }
    ];

    scene('c-tk', 15.0, (c, t, T, dt, fx, ptr) => {
      const fade = 1 - seg(t, 14.3, 15.0);
      const px = (ptr.x - 400) * .016, py = (ptr.y - 250) * .016;
      const cx = CORE_X + px * .4, cy = CORE_Y + py * .4;
      stageBg(c, t > 6.0 && t < 9.8 ? COL.green : t > 9.8 ? COL.cyan : COL.yellow, ptr, fade);

      const intro = seg(t, .15, 1.0);
      // Set 0 docks (Skills at 2.6..4.0, Knowledge at 6.0..7.3), undocks at 9.8..10.7; Set 1 docks at 10.6..11.9!
      const s0In = io(seg(t, 2.7, 3.9)) * (1 - io(seg(t, 9.7, 10.6)));
      const k0In = io(seg(t, 6.0, 7.2)) * (1 - io(seg(t, 9.7, 10.6)));
      const s1In = io(seg(t, 10.6, 11.8));
      const k1In = io(seg(t, 11.0, 12.1));

      // FX bursts on key docking moments
      fx.once('tk-s0', t > 3.85, () => {
        fx.ring(cx - 122, cy, COL.yellow, 62, .6);
        fx.burst(cx - 122, cy, COL.yellow, 12, 95);
      });
      fx.once('tk-k0', t > 7.15, () => {
        fx.ring(cx + 122, cy, COL.green, 66, .65);
        fx.burst(cx + 122, cy, COL.green, 14, 105);
      });
      fx.once('tk-s1', t > 11.95, () => {
        fx.ring(cx, cy, COL.cyan, 115, .8);
        fx.burst(cx - 122, cy, COL.yellow, 10, 90);
        fx.burst(cx + 122, cy, COL.cyan, 12, 105);
      });

      // ---- 1. Left & Right Dock Circuit Rails ----
      const railA = intro * fade;
      c.save(); c.globalAlpha = railA;
      // Left bay label & dock frame
      text(c, 'SKILLS', 92, 86, { mono: 1, fs: 11, color: COL.yellow, a: .85 });
      text(c, 'KNOWLEDGE', 708, 86, { mono: 1, fs: 11, color: COL.green, a: .85 });

      // Glowing magnetic docking sockets flanking the central core
      const leftSlotY = [cy - 30, cy + 28];
      leftSlotY.forEach(sy => {
        c.strokeStyle = rgba(COL.yellow, s0In > .5 || s1In > .5 ? .7 : .28);
        c.lineWidth = 1.4; c.setLineDash([4, 5]);
        rr(c, cx - 186, sy - 20, 108, 40, 8); c.stroke();
      });
      c.strokeStyle = rgba(COL.green, k0In > .5 || k1In > .5 ? .75 : .28);
      rr(c, cx + 78, cy - 22, 122, 44, 8); c.stroke();
      c.setLineDash([]);

      // Horizontal magnetic bus lines linking Left Bay <-> Core <-> Right Bay
      c.strokeStyle = 'rgba(255,255,255,.15)'; c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(cx - 78, cy); c.lineTo(cx - 56, cy);
      c.moveTo(cx + 56, cy); c.lineTo(cx + 78, cy);
      c.stroke();
      c.restore();

      // ---- 2. Central Untouched Base Model Core ----
      c.save(); c.globalAlpha = intro * fade;
      // Protective integrity halo around untouched base model
      const intactPulse = t > 7.2 && t < 9.5 ? .65 : .28;
      const cg = c.createRadialGradient(cx, cy, 12, cx, cy, 92);
      cg.addColorStop(0, rgba(t > 11.4 ? COL.cyan : t > 7.1 ? COL.green : COL.blue, .22));
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = cg; c.beginPath(); c.arc(cx, cy, 92, 0, Math.PI * 2); c.fill();

      c.fillStyle = '#0d111e';
      c.strokeStyle = rgba(t > 7.1 && t < 9.6 ? COL.green : COL.ink2, intactPulse);
      c.lineWidth = 1.8;
      rr(c, cx - 58, cy - 72, 116, 144, 18); c.fill(); c.stroke();

      // 3x2 untouched slate core bricks inside foundation (NEVER change color!)
      for(let r = 0; r < 3; r++){
        for(let k = 0; k < 2; k++){
          const bx2 = cx - 44 + k * 46, by2 = cy - 48 + r * 34;
          brick(c, bx2, by2, 42, 24, (r + k) % 2 ? COL.slate2 : COL.slate, { studs: 1, a: intro * fade });
        }
      }
      text(c, 'BASE CORE', cx, cy + 92, { mono: 1, fs: 11, color: COL.ink2, a: .9 });
      if(t > 7.3 && t < 13.8){
        const ua = win(t, 7.3, 7.7, 13.2, 13.8) * fade;
        text(c, 'untouched ✓', cx, cy + 110, { mono: 1, fs: 10.5, color: COL.green, a: ua });
      }
      c.restore();

      // Emerald integrity sweep pulsing cleanly over the core when Knowledge plugs in
      if(t > 7.15 && t < 8.6){
        const sp = seg(t, 7.15, 8.45);
        const sy = lerp(cy - 70, cy + 70, sp);
        c.save(); c.globalAlpha = win(t, 7.15, 7.35, 8.2, 8.6) * fade;
        const sg = c.createLinearGradient(0, sy - 24, 0, sy + 8);
        sg.addColorStop(0, 'rgba(46,211,138,0)');
        sg.addColorStop(.75, 'rgba(46,211,138,.42)');
        sg.addColorStop(1, 'rgba(46,211,138,0)');
        c.fillStyle = sg; c.fillRect(cx - 56, sy - 24, 112, 32);
        c.restore();
      }

      // ---- 3. Draw Left-Bay Skill Bricks (Shelf <-> Docked on Core) ----
      SKILLS.forEach((sk, i) => {
        const k = sk.set === 0 ? s0In : s1In;
        const sx = sk.shelf[0], sy = sk.shelf[1];
        const dx = cx - 132, dy = leftSlotY[sk.slot];
        const path = u => arcPath(sx, sy, dx, dy, sk.slot === 0 ? 48 : -44, u);
        const [bx, by] = path(k);

        if(k > .04 && k < .96){
          comet(c, path, k, 3.2, sk.c, fade * Math.sin(k * Math.PI), 6, .14);
        }
        const bw = lerp(94, 108, k), bh = lerp(34, 38, k);
        brick(c, bx - bw/2, by - bh/2, bw, bh, sk.c, {
          a: intro * fade * (k > .1 ? 1 : .68), label: sk.l, tc: sk.tc, fs: 13,
          studs: 2, glow: k > .5 ? 16 : 4, lift: Math.sin(k * Math.PI) * 32
        });
      });

      // ---- 4. Draw Right-Bay Knowledge Bricks (Shelf <-> Docked on Core) ----
      KNOW.forEach((kn, i) => {
        const k = kn.set === 0 ? k0In : k1In;
        const sx = kn.shelf[0], sy = kn.shelf[1];
        const dx = cx + 139, dy = cy;
        const path = u => arcPath(sx, sy, dx, dy, i === 0 ? 54 : -54, u);
        const [bx, by] = path(k);

        if(k > .04 && k < .96){
          comet(c, path, k, 3.5, kn.c, fade * Math.sin(k * Math.PI), 7, .14);
        }
        const bw = lerp(112, 122, k), bh = lerp(36, 42, k);
        brick(c, bx - bw/2, by - bh/2, bw, bh, kn.c, {
          a: intro * fade * (k > .1 ? 1 : .68), label: kn.l, tc: kn.tc, fs: 12.5,
          studs: 2, glow: k > .5 ? 20 : 4, lift: Math.sin(k * Math.PI) * 36
        });
      });

      // Live energy flow comets pulsing through the docked modular specialist!
      const activeMode1 = win(t, 4.0, 4.4, 9.4, 9.8);
      const activeMode2 = win(t, 11.9, 12.3, 14.0, 14.4);
      if(activeMode1 > .02){
        const p = (T * 1.1) % 1;
        comet(c, u => [lerp(cx - 130, cx + 135, u), cy], p, 3.2, k0In > .5 ? COL.green : COL.yellow, activeMode1 * fade, 7, .16);
        pill(c, k0In > .5 ? 'Specialist: Scientific Coding AI ✓' : 'Task Active: Build & Reason ⚡', cx, 114, {
          a: activeMode1 * fade, dot: k0In > .5 ? COL.green : COL.yellow
        });
      }
      if(activeMode2 > .02){
        const p = (T * 1.15) % 1;
        comet(c, u => [lerp(cx - 130, cx + 135, u), cy], p, 3.4, COL.cyan, activeMode2 * fade, 7, .16);
        pill(c, 'New Specialist: Medical Research AI ✓', cx, 114, { a: activeMode2 * fade, dot: COL.cyan });
      }

      const cap = t < 2.6 ? 'One untouched base model' : t < 5.9 ? 'Snap in modular skill bricks' : t < 9.7 ? 'Plug in fresh knowledge cleanly' : 'Swap & recompose into a new specialist';
      pill(c, cap, 400, 452, { a: fade * seg(t, .3, .7), dot: t < 5.9 ? COL.yellow : t < 9.7 ? COL.green : COL.cyan });
    }, ['st-tk', [[0, 2.6], [2.6, 5.9], [5.9, 9.7], [9.7, 15.0]]]);
  })();

  /* =========================================================================
     05. ACCELERATED INFERENCE: Dynamic Adaptive Compute Pathways
     ========================================================================= */
  (function(){
    const signals = [
      ['Signal A', 1], ['Complex', 5], ['Fast', 2], ['Direct', 4], ['Multi-step', 3], ['Deep Logic', 5]
    ];
    const LX = [180, 280, 380, 480, 580];
    const LAST = 690;

    scene('c-qira', 10.5, (c, t, T, dt, fx, ptr) => {
      const fade = 1 - seg(t, 9.8, 10.5);
      stageBg(c, COL.cyan, ptr, fade);

      const tokPos = signals.map(([w, ex], i) => {
        const y0 = 104 + i * 48;
        const startT = .75 + i * .08;
        const go = seg(t, startT, startT + 6.4);
        const xEnd = ex >= 5 ? LAST : LX[ex - 1];
        const reach = Math.min(go * (LAST - 60), xEnd - 60);
        const x = 60 + reach;
        const done = x >= xEnd - 1 && ex < 5;
        const exitStart = startT + ((xEnd - 60) / (LAST - 60)) * 6.4;
        const dp = done ? seg(t, exitStart + .05, exitStart + .85) : 0;
        const y = lerp(y0, 426, io(dp));
        return { w, ex, x, y, y0, go, dp, done, exitStart };
      });

      // Reactive neural layer chambers
      LX.forEach((lx, li) => {
        let energy = 0;
        tokPos.forEach(tk => {
          const dist = Math.abs(tk.x - lx);
          if(dist < 42 && tk.dp < .45) energy = Math.max(energy, 1 - dist / 42);
        });
        c.save(); c.globalAlpha = fade;
        c.fillStyle = rgba(COL.cyan, .04 + energy * .14);
        c.strokeStyle = rgba(COL.cyan, .24 + energy * .62);
        c.lineWidth = 1.4 + energy * 1.1;
        if(energy > .3){ c.shadowColor = COL.cyan; c.shadowBlur = 16 * energy; }
        rr(c, lx - 30, 72, 60, 298, 14); c.fill(); c.stroke();
        c.restore();
        text(c, 'L' + (li + 1), lx, 386, { mono: 1, fs: 11, a: fade, color: energy > .3 ? COL.cyan : COL.ink3 });
      });
      text(c, 'ADAPTIVE NEURAL LAYERS', 380, 50, { mono: 1, fs: 11, a: fade, color: COL.ink3 });

      // Fast express lane
      c.save(); c.globalAlpha = fade * .42;
      c.strokeStyle = COL.cyan; c.setLineDash([5, 6]); c.lineDashOffset = -T * 34;
      c.beginPath(); c.moveTo(96, 426); c.lineTo(710, 426); c.stroke();
      c.restore();
      text(c, 'accelerated express path ↓', 110, 456, { mono: 1, fs: 11, a: fade * seg(t, 1.4, 2.0), color: COL.cyan, align: 'left' });

      tokPos.forEach((tk, i) => {
        const col = tk.ex >= 5 ? COL.orange : (tk.dp > 0 ? COL.cyan : COL.ink);
        const a = fade * seg(t, .2 + i * .06, .6 + i * .06);

        if(tk.ex < 5){
          fx.once('qira-ex-' + i, tk.dp > .06, () => {
            fx.ring(tk.x, tk.y0, COL.cyan, 28, .48);
            fx.burst(tk.x, tk.y0, COL.cyan, 6, 55);
          });
        }

        if(tk.go > .02 && tk.dp < .2){
          c.save(); c.globalAlpha = a * .35;
          const tg = c.createLinearGradient(tk.x - 54, tk.y, tk.x, tk.y);
          tg.addColorStop(0, 'rgba(0,0,0,0)'); tg.addColorStop(1, col);
          c.strokeStyle = tg; c.lineWidth = 3;
          c.beginPath(); c.moveTo(Math.max(40, tk.x - 54), tk.y); c.lineTo(tk.x, tk.y); c.stroke();
          c.restore();
        }
        if(tk.dp > .02 && tk.dp < .98){
          c.save(); c.globalAlpha = a * .45;
          c.strokeStyle = COL.cyan; c.lineWidth = 2; c.setLineDash([3, 4]);
          c.beginPath(); c.moveTo(tk.x, tk.y0); c.lineTo(tk.x, tk.y); c.stroke();
          c.restore();
        }

        c.save(); c.globalAlpha = a;
        c.font = '600 13.5px Inter,sans-serif';
        const tw = c.measureText(tk.w).width + 22;
        c.fillStyle = tk.ex >= 5 ? 'rgba(255,138,61,.2)' : tk.dp > 0 ? 'rgba(61,220,255,.18)' : 'rgba(255,255,255,.07)';
        c.strokeStyle = col; c.lineWidth = 1.4;
        if((tk.ex >= 5 && tk.go > .55) || (tk.dp > .2 && tk.dp < .9)){
          c.shadowColor = col; c.shadowBlur = 16;
        }
        rr(c, tk.x - tw/2, tk.y - 14, tw, 28, 10); c.fill(); c.stroke();
        c.shadowBlur = 0;
        c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(tk.w, tk.x, tk.y + .5);
        c.restore();
      });

      if(t > 6.6){
        const k = win(t, 6.6, 7.0, 9.3, 9.8);
        pill(c, 'deep compute when needed', LAST + 16, 48, { a: k * fade, fs: 11.5, dot: COL.orange, align: 'right' });
      }

      // Live velocity gauge
      const sp = io(seg(t, 1.6, 7.8));
      const mult = (1 + sp * 2.0).toFixed(1);
      c.save(); c.globalAlpha = fade;
      c.fillStyle = 'rgba(255,255,255,.07)'; rr(c, 535, 452, 175, 9, 4.5); c.fill();
      const bg = c.createLinearGradient(535, 0, 710, 0);
      bg.addColorStop(0, COL.blue); bg.addColorStop(1, COL.cyan);
      c.fillStyle = bg; c.shadowColor = COL.cyan; c.shadowBlur = 10;
      rr(c, 535, 452, Math.max(8, 175 * sp), 9, 4.5); c.fill();
      c.restore();
      text(c, `${mult}× faster`, 522, 456.5, { mono: 1, fs: 11.5, a: fade, align: 'right', color: sp > .5 ? COL.cyan : COL.ink3 });
    }, ['st-qira', [[0, 1.5], [1.5, 6.6], [6.6, 10.5]]]);
  })();

  /* =========================================================================
     06. ADAPTIVE COMPRESSION: Guided by Physics, Chemistry, Math & Quantum
     ========================================================================= */
  (function(){
    const G = [];
    for(let r = 0; r < 6; r++){
      for(let k = 0; k < 9; k++) G.push({ x: 186 + k * 53, y: 126 + r * 44, i: r * 9 + k });
    }
    const keep = new Set([3, 10, 14, 20, 22, 29, 33, 40, 47]);
    const gold = new Set([14, 29, 40]);
    const K = [...keep];
    const pal = [COL.purple, COL.blue, '#7b6dff', COL.cyan];
    G.forEach(g => g.c = gold.has(g.i) ? COL.yellow : pal[g.i % 4]);

    scene('c-comp', 11.5, (c, t, T, dt, fx, ptr) => {
      const fade = 1 - seg(t, 10.8, 11.5);
      stageBg(c, t > 5.8 ? COL.yellow : COL.purple, ptr, fade);

      const sp = win(t, 2.0, 2.9, 5.0, 5.7);
      const col = io(seg(t, 5.1, 6.7));

      fx.once('comp-snap', t > 6.55, () => {
        fx.ring(400, 250, COL.yellow, 115, .85);
        fx.burst(400, 250, COL.yellow, 18, 130);
        fx.burst(400, 250, COL.cyan, 12, 95);
      });

      // Multi-Science Natural-Law Field (Physics Wave + Molecular Hex Lattice + Math Orbits)
      const fieldA = Math.max(sp, (t > 4.6 && t < 6.7 ? 1 - col : 0)) * fade;
      if(fieldA > .01){
        // Ambient energy nebula
        c.save(); c.globalAlpha = fieldA * .25;
        const qg = c.createRadialGradient(400, 250, 10, 400, 250, 235);
        qg.addColorStop(0, COL.purple); qg.addColorStop(.6, COL.cyan); qg.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = qg; c.beginPath(); c.ellipse(400, 250, 265, 125, 0, 0, Math.PI * 2); c.fill();
        c.restore();

        // Mathematical / Atomic Orbital Symmetries
        c.save(); c.globalAlpha = fieldA * .35;
        c.strokeStyle = COL.cyan; c.lineWidth = 1.2;
        [0, Math.PI / 3, -Math.PI / 3].forEach((rot, idx) => {
          c.save(); c.translate(400, 250); c.rotate(rot + T * .25 * (idx % 2 ? -1 : 1));
          c.beginPath(); c.ellipse(0, 0, 195 * (1 - col * .6), 62 * (1 - col * .6), 0, 0, Math.PI * 2); c.stroke();
          c.restore();
        });
        c.restore();

        // Chemical / Molecular Hexagonal Bond Ring at center
        c.save(); c.globalAlpha = fieldA * .45;
        c.strokeStyle = COL.green; c.lineWidth = 1.4;
        c.beginPath();
        for(let h = 0; h < 6; h++){
          const a = T * .4 + (h / 6) * Math.PI * 2;
          const hx = 400 + Math.cos(a) * 86 * (1 - col * .45);
          const hy = 250 + Math.sin(a) * 86 * (1 - col * .45);
          h === 0 ? c.moveTo(hx, hy) : c.lineTo(hx, hy);
        }
        c.closePath(); c.stroke();
        c.restore();

        // Harmonic Physics & Quantum Wave Ribbons
        [1, -1].forEach((dir, idx) => {
          c.save();
          c.globalAlpha = fieldA * (idx === 0 ? .88 : .42);
          c.strokeStyle = idx === 0 ? COL.purple : COL.cyan;
          c.lineWidth = idx === 0 ? 2.2 : 1.3;
          c.shadowColor = idx === 0 ? COL.purple : COL.cyan;
          c.shadowBlur = 12;
          c.beginPath();
          for(let x = 60; x <= 740; x += 4){
            const env = Math.exp(-Math.pow((x - 400) / 185, 2));
            const y = 250 - Math.sin(x * (.048 + idx * .018) - T * 3.4 * dir) * (88 - idx * 26) * env * (1 - col);
            x === 60 ? c.moveTo(x, y) : c.lineTo(x, y);
          }
          c.stroke();
          c.restore();
        });

        text(c, 'Physics · Chemistry · Math · Quantum', 400, 74, { mono: 1, fs: 11.5, color: COL.cyan, a: sp * fade * .9 });
      }

      // Golden structural frame around the condensed compact model
      if(t > 6.5){
        const ga = seg(t, 6.5, 7.1) * fade;
        c.save(); c.globalAlpha = ga * .48;
        c.strokeStyle = COL.yellow; c.lineWidth = 1.6;
        rr(c, 316, 176, 168, 152, 16); c.stroke();
        c.restore();
      }

      // Weight bricks morphing: Massive Matrix -> Natural-Law Field -> Lean Compact 3x3 Core
      G.forEach((g, j) => {
        const ki = K.indexOf(g.i);
        const tx = ki >= 0 ? 344 + (ki % 3) * 56 : 400 + Math.cos(j * 1.7) * 80;
        const ty = ki >= 0 ? 204 + Math.floor(ki / 3) * 48 : 250 + Math.sin(j * 1.7) * 60;

        const wx = lerp(g.x, 76 + (j / G.length) * 648, sp);
        const env = Math.exp(-Math.pow((wx - 400) / 185, 2));
        const wy = lerp(g.y, 250 - Math.sin(wx * .048 - T * 3.4) * 86 * env + Math.sin(T * 2.5 + j) * 10, sp);

        let x = wx, y = wy, a = fade;
        if(t > 5.05){
          x = lerp(wx, tx, col);
          y = lerp(wy, ty, col);
          if(ki < 0) a *= Math.pow(1 - col, 1.8);
        }
        const w = lerp(40, ki >= 0 ? 44 : 18, Math.max(sp * .5, col));
        const h = lerp(26, ki >= 0 ? 28 : 12, col);
        brick(c, x - w/2, y - h/2, w, h, g.c, {
          a, studs: 1,
          glow: gold.has(g.i) && t > 5.2 ? 22 : (sp > .2 ? 10 : 0)
        });
      });

      const cap = t < 2.0 ? 'Massive model' : t < 5.1 ? 'Guided by natural & mathematical laws' : 'Compact, high-fidelity intelligence';
      pill(c, cap, 400, 452, { a: fade * seg(t, .3, .7), dot: t < 5.1 ? COL.purple : COL.yellow });
      if(t > 6.8){
        const ga = win(t, 6.8, 7.25, 10.3, 10.8) * fade;
        text(c, 'core intelligence preserved in a fraction of the size', 400, 406, { a: ga, fs: 12.5, color: COL.yellow });
      }
    }, ['st-comp', [[0, 2.0], [2.0, 5.1], [5.1, 11.5]]]);
  })();

  /* =========================================================================
     08. FLYMIND: Real Fly Connectome -> Neurons Become Bricks -> Thinking AI
     ========================================================================= */
  (function(){
    const R = (a, b) => a + Math.random() * (b - a);
    const lobes = [[400, 236, 152, 95], [174, 246, 72, 122], [626, 246, 72, 122], [330, 118, 46, 36], [470, 118, 46, 36]];
    const N = [];
    let li = 0;
    while(N.length < 48){
      const [a, b, rx, ry] = lobes[li++ % lobes.length];
      const u = R(0, Math.PI * 2), r = Math.sqrt(Math.random());
      N.push({ x: a + Math.cos(u) * rx * r, y: b + Math.sin(u) * ry * r, act: 0, ph: R(0, 6.28) });
    }
    const hues = ['#b79cff', '#ff8fc2', '#5eead4', '#ffd36e'];
    N.forEach((n, i) => {
      n.h = hues[i % 7 === 0 ? 3 : i % 3];
      n.d = [...Array(5)].map(() => [R(0, Math.PI * 2), R(15, 32), R(-.65, .65)]);
    });
    const E = [];
    N.forEach((a, i) => {
      const near = N.map((b, j) => [Math.hypot(a.x - b.x, a.y - b.y), j]).filter(d => d[1] !== i).sort((p, q) => p[0] - q[0]);
      [near[0][1], near[1][1], ...(i % 3 === 0 ? [near[5][1]] : [])].forEach(j => {
        const b = N[j], dx = b.x - a.x, dy = b.y - a.y, o = R(-.35, .35);
        E.push({
          a, b,
          c1: [a.x + dx * .3 - dy * o, a.y + dy * .3 + dx * o],
          c2: [a.x + dx * .7 - dy * o * .6, a.y + dy * .7 + dx * o * .6],
          o: R(0, 1), s: R(.34, .58), last: 0
        });
      });
    });
    const grid = i => [236 + (i % 8) * 42, 134 + Math.floor(i / 8) * 35];
    const bz = (e, p) => {
      const q = 1 - p;
      return [
        q*q*q*e.a.x + 3*q*q*p*e.c1[0] + 3*q*p*p*e.c2[0] + p*p*p*e.b.x,
        q*q*q*e.a.y + 3*q*q*p*e.c1[1] + 3*q*p*p*e.c2[1] + p*p*p*e.b.y
      ];
    };

    scene('c-fly', 15.5, (c, t, T, dt, fx, ptr) => {
      stageBg(c, COL.purple, ptr, 1);

      const bio = 1 - seg(t, 5.0, 6.0) + seg(t, 14.0, 15.0);
      const toB = io(seg(t, 5.0, 6.3)) * (1 - io(seg(t, 13.8, 15.0)));
      const toG = io(seg(t, 6.6, 8.3)) * (1 - io(seg(t, 12.8, 14.0)));

      fx.once('fly-morph', t > 5.5, () => {
        fx.ring(400, 236, COL.purple, 150, .85);
      });
      fx.once('fly-think', t > 8.65, () => {
        fx.ring(384, 222, COL.cyan, 120, .75);
      });

      // Bioluminescent Drosophila brain silhouette
      if(bio > .02){
        c.save(); c.globalAlpha = .62 * bio;
        lobes.forEach(([a, b, rx, ry], idx) => {
          const g = c.createRadialGradient(a, b, 0, a, b, Math.max(rx, ry) * 1.25);
          g.addColorStop(0, idx === 0 ? 'rgba(155,123,255,.2)' : 'rgba(94,234,212,.14)');
          g.addColorStop(1, 'rgba(155,123,255,0)');
          c.fillStyle = g;
          c.beginPath(); c.ellipse(a, b, rx * 1.25, ry * 1.25, 0, 0, Math.PI * 2); c.fill();
        });
        c.restore();

        // Synaptic axons
        c.save();
        E.forEach(e => {
          c.strokeStyle = e.a.h;
          c.globalAlpha = bio * (.12 + e.a.act * .4);
          c.lineWidth = 1 + e.a.act * .8;
          c.beginPath(); c.moveTo(e.a.x, e.a.y); c.bezierCurveTo(...e.c1, ...e.c2, e.b.x, e.b.y); c.stroke();
        });
        c.restore();

        // Action-potential comet spikes
        E.forEach(e => {
          const p = (T * e.s + e.o) % 1.45;
          if(e.last < 1 && p >= 1) e.b.act = 1;
          e.last = p;
          if(p > 1 || bio < .05) return;
          comet(c, u => bz(e, u), p, 2.7, e.a.h, bio, 5, .1);
        });
      }

      // Assembled AI Model architectural frame + internal bus lines
      if(toG > .02){
        c.save(); c.globalAlpha = toG;
        c.fillStyle = 'rgba(155,123,255,.04)';
        c.strokeStyle = 'rgba(155,123,255,.42)';
        c.lineWidth = 1.4;
        c.setLineDash([5, 6]);
        rr(c, 206, 108, 356, 232, 18); c.fill(); c.stroke();
        c.setLineDash([]);
        c.restore();
        text(c, 'FLYMIND · AI MODEL', 384, 360, { mono: 1, fs: 11.5, a: toG, color: COL.purple });
      }

      // Neurons smoothly morphing into bricks & running a coordinated thinking wave
      const think = win(t, 8.6, 9.1, 12.2, 12.7);
      N.forEach((n, i) => {
        n.act = Math.max(0, n.act - dt * 1.7);
        const [gx, gy] = grid(i);
        const x = lerp(n.x, gx, toG);
        const y = lerp(n.y, gy, toG);

        if(toB < 1){
          const ba = 1 - toB;
          c.save();
          c.strokeStyle = n.h; c.lineCap = 'round';
          const sway = Math.sin(T * 1.5 + n.ph) * 2.0;
          n.d.forEach(([ang, len, bend]) => {
            c.globalAlpha = ba * (.32 + n.act * .45);
            c.lineWidth = 1.3;
            c.beginPath(); c.moveTo(x, y);
            c.quadraticCurveTo(x + Math.cos(ang + bend) * len * .55 + sway, y + Math.sin(ang + bend) * len * .55, x + Math.cos(ang) * len, y + Math.sin(ang) * len + sway);
            c.stroke();
          });
          c.restore();
          glowDot(c, x, y, 3.3 + n.act * 2.4, n.h, ba * (.75 + n.act * .25));
        }

        if(toB > .01){
          const colIdx = i % 8;
          const wave = think > 0 ? cl(1 - Math.abs(((T * 3.4) % 9.5) - colIdx) * .85) : 0;
          const col = wave > .55 ? '#ffffff' : n.h;
          const w = lerp(10, 34, toB), h = lerp(10, 23, toB);
          brick(c, x - w/2, y - h/2, w, h, col, {
            a: toB, studs: 1, glow: wave > .2 ? 12 + wave * 14 : (think > 0 ? 6 : 0)
          });
        }
      });

      // Output telemetry pulses when model thinks
      if(think > .05){
        for(let k = 0; k < 3; k++){
          const p = (T * 1.1 + k * .33) % 1;
          const oy = 186 + k * 36;
          comet(c, u => [lerp(564, 710, u), oy], p, 3.2, hues[k], think * Math.sin(p * Math.PI), 6, .16);
        }
        pill(c, '→ thinking', 654, 222, { a: think, fs: 13.5, dot: COL.cyan });
      }

      const cap = t < 5.0 ? 'Real fly neurons, firing' : t < 6.6 ? 'Each neuron becomes a brick' : t < 8.6 ? 'Bricks assemble into an AI model' : t < 12.8 ? 'The model thinks' : 'Back to the connectome';
      pill(c, cap, 400, 452, { a: seg(t, .3, .7), dot: COL.purple });
    }, ['st-fly', [[0, 5.0], [5.0, 6.6], [6.6, 8.6], [8.6, 15.5]]]);
  })();

  /* =========================================================================
     08. LEGO PHYSICAL AI: Pure Vision & Modular Humanoid Software Mind
         (No cartoon robots — shows all previous LEGO bricks converging into
          one real-time vision-to-action software brain!)
     ========================================================================= */
  (function(){
    const STACK = [
      { l: 'LEGO Security',    c: COL.blue,   tc: '#ffffff', from: [400, -70] },
      { l: 'LEGO Language',    c: COL.red,    tc: '#ffffff', from: [210, -70] },
      { l: 'Task & Knowledge', c: COL.yellow, tc: '#161408', from: [590, -70] },
      { l: 'Fast Inference',   c: COL.cyan,   tc: '#06131c', from: [260, 560] },
      { l: 'LEGO FlyMind',     c: COL.purple, tc: '#ffffff', from: [540, 560] }
    ];
    const OUTS = [
      { l: 'Perceive', c: COL.cyan,  y: 162 },
      { l: 'Converse', c: COL.red,   y: 252 },
      { l: 'Act',      c: COL.green, y: 342 }
    ];
    const BW = 180, BH = 36, GAP = 8;

    scene('c-robo', 15.0, (c, t, T, dt, fx, ptr) => {
      const fade = 1 - seg(t, 14.3, 15.0);
      const px = (ptr.x - 400) * .016, py = (ptr.y - 250) * .016;
      const cx = 400 + px * .45, cy = 252 + py * .45;
      stageBg(c, t > 10.6 ? COL.green : COL.cyan, ptr, fade);

      const visIn = seg(t, .2, 1.0);
      const runOn = seg(t, 5.4, 6.2) * (1 - seg(t, 14.1, 14.8));
      const swapOut = io(seg(t, 9.8, 10.7));
      const swapIn = io(seg(t, 10.6, 11.6));

      // ---- 1. Left Zone: Pure Optical Vision & Spatial Perception Sensor ----
      const vx = 114 + px * .6, vy = cy;
      c.save(); c.globalAlpha = visIn * fade;
      // Sleek dark-glass optical viewfinder
      c.fillStyle = '#0a0f1c';
      c.strokeStyle = rgba(COL.cyan, .48);
      c.lineWidth = 1.5;
      rr(c, vx - 76, vy - 96, 152, 192, 18); c.fill(); c.stroke();

      // Perspective spatial depth grid inside viewfinder (pure vision!)
      c.save();
      rr(c, vx - 72, vy - 92, 144, 184, 14); c.clip();
      c.strokeStyle = 'rgba(61,220,255,.16)'; c.lineWidth = 1;
      for(let g = -2; g <= 2; g++){
        c.beginPath(); c.moveTo(vx + g * 18, vy - 10); c.lineTo(vx + g * 44, vy + 92); c.stroke();
      }
      for(let h = 0; h < 5; h++){
        const hy = vy + 6 + h * h * 5.2;
        c.beginPath(); c.moveTo(vx - 72, hy); c.lineTo(vx + 72, hy); c.stroke();
      }

      // Live semantic depth bounding boxes locking onto scene cues
      const scanY = vy - 78 + ((T * 75) % 156);
      const sg = c.createLinearGradient(0, scanY - 22, 0, scanY + 4);
      sg.addColorStop(0, 'rgba(61,220,255,0)');
      sg.addColorStop(.85, 'rgba(61,220,255,.32)');
      sg.addColorStop(1, 'rgba(61,220,255,0)');
      c.fillStyle = sg; c.fillRect(vx - 72, scanY - 22, 144, 26);
      c.fillStyle = COL.cyan; c.fillRect(vx - 72, scanY, 144, 1.5);

      // Subtle tracked visual targets
      const targets = [
        [vx - 26, vy - 38, 42, 34, COL.cyan],
        [vx + 22, vy + 24, 38, 30, COL.green]
      ];
      targets.forEach(([tx, ty, tw, th, col], idx) => {
        const pulse = .55 + .45 * Math.sin(T * 3 + idx * 2);
        c.strokeStyle = rgba(col, .5 + pulse * .45); c.lineWidth = 1.4;
        rr(c, tx - tw/2, ty - th/2, tw, th, 5); c.stroke();
        c.fillStyle = col; c.beginPath(); c.arc(tx, ty, 2.5, 0, Math.PI * 2); c.fill();
      });
      c.restore();

      // Viewfinder corner accents
      text(c, 'VISION STREAM', vx, vy + 116, { mono: 1, fs: 10.5, color: COL.cyan, a: .9 });
      c.restore();

      // ---- 2. Center Zone: Modular Humanoid Software Mind Chassis ----
      c.save(); c.globalAlpha = visIn * fade;
      const cg = c.createRadialGradient(cx, cy, 20, cx, cy, 165);
      cg.addColorStop(0, rgba(t > 11.2 ? COL.green : COL.cyan, .16));
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = cg; c.beginPath(); c.arc(cx, cy, 165, 0, Math.PI * 2); c.fill();

      c.fillStyle = 'rgba(11,15,27,.86)';
      c.strokeStyle = rgba(runOn > .4 ? COL.cyan : COL.ink3, runOn > .4 ? .55 : .3);
      c.lineWidth = 1.6;
      rr(c, cx - 108, cy - 134, 216, 268, 22); c.fill(); c.stroke();
      text(c, 'LEGO SOFTWARE MIND', cx, cy - 148, { mono: 1, fs: 10.5, color: COL.ink2, a: .88 });
      text(c, 'HUMANOID OS', cx, cy + 150, { mono: 1, fs: 10.5, color: COL.cyan, a: .85 });
      c.restore();

      // Vision -> Mind glowing input bus + live visual tokens
      c.save(); c.globalAlpha = visIn * fade * .38;
      c.strokeStyle = COL.cyan; c.lineWidth = 1.5; c.setLineDash([4, 6]); c.lineDashOffset = -T * 28;
      [-42, 0, 42].forEach(dy => {
        curve(c, vx + 76, vy + dy, cx - 108, cy + dy * 1.4);
        c.stroke();
      });
      c.restore();
      if(t > .9){
        [-42, 0, 42].forEach((dy, k) => {
          const p = (T * .72 + k * .33) % 1;
          comet(c, u => bez(vx + 76, vy + dy, cx - 108, cy + dy * 1.4, u), p, 2.8, COL.cyan, fade * Math.sin(p * Math.PI), 6, .15);
        });
      }

      // ---- 3. Assemble All 5 Previous LEGO Projects into the Software Mind! ----
      const stackTop = cy - ((5 * BH + 4 * GAP) / 2);
      STACK.forEach((b, i) => {
        const start = 2.1 + i * .45;
        const end = start + .95;
        const p = io(seg(t, start, end));
        const ty = stackTop + i * (BH + GAP);
        const path = u => arcPath(b.from[0], b.from[1], cx, ty + BH / 2, 0, u);
        let [bx, by] = path(p);
        let a = seg(t, start, start + .18) * fade;
        let lift = (1 - p) * 32;

        fx.once('robo-b-' + i, t > end - .03, () => {
          fx.burst(cx, ty + BH / 2, b.c, 8, 76);
        });

        // Step 4: Brick #2 (Task & Knowledge) cleanly swaps out for an adaptive domain brick!
        if(i === 2 && swapOut > .01){
          bx += swapOut * 140;
          by -= swapOut * 55;
          a *= (1 - seg(swapOut, .45, 1));
          lift += swapOut * 36;
        }

        const lb = seg(t, end - .05, end + .28);
        const sq = lb > 0 && lb < 1 ? Math.sin(lb * Math.PI) * .12 : 0;
        const pulse = runOn > .3 ? (Math.sin(T * 3.5 - i * .8) * .5 + .5) : 0;

        brick(c, bx - BW / 2, by - BH / 2, BW, BH, b.c, {
          a, label: b.l, tc: b.tc, fs: 13, studs: 3,
          glow: 8 + pulse * 14, lift, sx: 1 + sq, sy: 1 - sq
        });
      });

      // Replacement Adaptive Brick snapping seamlessly from the side into slot #2 during Step 4!
      if(swapIn > .01){
        const ty = stackTop + 2 * (BH + GAP) + BH / 2;
        const path = u => arcPath(cx + 165, ty - 45, cx, ty, 28, u);
        const [bx, by] = path(swapIn);
        fx.once('robo-swap-in', swapIn > .95, () => {
          fx.ring(cx, ty, COL.green, 72, .65);
          fx.burst(cx, ty, COL.green, 14, 110);
        });
        const lb = seg(t, 11.55, 11.9);
        const sq = lb > 0 && lb < 1 ? Math.sin(lb * Math.PI) * .14 : 0;
        brick(c, bx - BW / 2, by - BH / 2, BW, BH, COL.green, {
          a: seg(swapIn, 0, .2) * fade, label: 'Adapted Skill ✓', tc: '#04140c', fs: 13,
          studs: 3, glow: 22, lift: (1 - swapIn) * 40, sx: 1 + sq, sy: 1 - sq
        });
      }

      // ---- 4. Right Zone: Real-Time Embodied Action Control Telemetry ----
      const rx = 684 + px * .6;
      OUTS.forEach((o, i) => {
        const oa = visIn * fade;
        const active = runOn;
        // Output curved bus from LEGO Software Mind -> Control Node
        c.save(); c.globalAlpha = oa * (.18 + active * .34);
        c.strokeStyle = o.c; c.lineWidth = 1.5;
        curve(c, cx + 108, cy + (i - 1) * 58, rx - 58, o.y);
        c.stroke(); c.restore();

        if(active > .2){
          const p = (T * .85 + i * .31) % 1;
          comet(c, u => bez(cx + 108, cy + (i - 1) * 58, rx - 58, o.y, u), p, 3.0, o.c, active * fade * Math.sin(p * Math.PI), 6, .15);
        }

        // Control telemetry pill node with live mini signal waveform
        c.save(); c.globalAlpha = oa;
        c.fillStyle = '#0b101e';
        c.strokeStyle = active > .3 ? rgba(o.c, .65) : COL.line;
        c.lineWidth = 1.4;
        if(active > .5){ c.shadowColor = o.c; c.shadowBlur = 14; }
        rr(c, rx - 58, o.y - 26, 116, 52, 14); c.fill(); c.stroke();
        c.shadowBlur = 0;

        text(c, o.l, rx, o.y - 8, { fs: 12.5, w: 600, color: active > .3 ? COL.ink : COL.ink2 });

        // Live real-time micro-waveform inside node
        c.strokeStyle = active > .3 ? o.c : COL.ink3;
        c.lineWidth = 1.6;
        c.beginPath();
        for(let wx = -36; wx <= 36; wx += 4){
          const amp = active > .2 ? (5.5 * active) : 1;
          const wy = o.y + 11 + Math.sin(wx * .18 - T * (4.5 + i)) * amp;
          wx === -36 ? c.moveTo(rx + wx, wy) : c.lineTo(rx + wx, wy);
        }
        c.stroke();
        c.restore();
      });
      text(c, 'CONTROL OUTPUT', rx, cy + 150, { mono: 1, fs: 10.5, color: COL.ink2, a: visIn * fade * .85 });

      const cap = t < 2.1 ? 'Live visual perception enters the system' : t < 5.4 ? 'Every LEGO module snaps into one software mind' : t < 9.7 ? 'Real-time vision-to-action control' : 'Swap a single brick to adapt to any world';
      pill(c, cap, 400, 42, { a: fade * seg(t, .3, .7), dot: t > 9.7 ? COL.green : COL.cyan });
    }, ['st-robo', [[0, 2.1], [2.1, 5.4], [5.4, 9.7], [9.7, 15.0]]]);
  })();
})();
