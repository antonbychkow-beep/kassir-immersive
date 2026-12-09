const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T | null;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll(s)) as T[];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- header ---------- */
const hdr = $('#hdr')!;
let lastY = scrollY;
const onScroll = () => {
  const y = scrollY;
  hdr.classList.toggle('is-solid', y > 40);
  const menuOpen = burger?.getAttribute('aria-expanded') === 'true';
  hdr.classList.toggle('is-hidden', !menuOpen && y > 600 && y > lastY + 4);
  if (y < lastY - 4) hdr.classList.remove('is-hidden');
  lastY = y;
};
addEventListener('scroll', onScroll, { passive: true });

const burger = $<HTMLButtonElement>('#burger');
const mnav = $('#mnav');
const setMenu = (open: boolean) => {
  burger?.setAttribute('aria-expanded', String(open));
  burger?.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  if (mnav) mnav.hidden = !open;
  document.body.style.overflow = open ? 'hidden' : '';
  hdr.classList.toggle('is-solid', open || scrollY > 40);
};
burger?.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
mnav?.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
onScroll();

/* active nav link */
const links = $$<HTMLAnchorElement>('.nav a');
const secObs = new IntersectionObserver((es) => {
  es.forEach((e) => {
    if (!e.isIntersecting) return;
    links.forEach((a) => a.classList.toggle('is-active', a.hash === '#' + e.target.id));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
['catalog', 'anatomy', 'projects', 'delivery', 'factory', 'request'].forEach((id) => { const el = document.getElementById(id); if (el) secObs.observe(el); });

/* ---------- reveal + counters ---------- */
const rev = new IntersectionObserver((es) => {
  es.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target as HTMLElement;
    const sib = el.parentElement ? Array.from(el.parentElement.children).filter((c) => c.classList.contains('reveal')) : [];
    el.style.transitionDelay = `${Math.min(sib.indexOf(el), 5) * 70}ms`;
    el.classList.add('in');
    setTimeout(() => (el.style.transitionDelay = ''), 1200);
    rev.unobserve(el);
  });
}, { threshold: 0.15 });
$$('.reveal, .route').forEach((el) => rev.observe(el));

const cnt = new IntersectionObserver((es) => {
  es.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target as HTMLElement, to = +el.dataset.count!;
    cnt.unobserve(el);
    if (reduce) return;
    const t0 = performance.now();
    const f = (t: number) => { const k = Math.min(1, (t - t0) / 1400); el.textContent = String(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
}, { threshold: 0.6 });
$$('[data-count]').forEach((el) => cnt.observe(el));

/* ---------- anatomy hotspots <-> list ---------- */
const hots = $$<HTMLButtonElement>('.hot');
const items = $$('.anat__list li');
const mark = (n: string | null) => {
  hots.forEach((h) => h.classList.toggle('is-on', h.dataset.node === n));
  items.forEach((i) => i.classList.toggle('is-on', i.dataset.node === n));
};
[...hots, ...items].forEach((el) => {
  el.addEventListener('pointerenter', () => mark(el.dataset.node!));
  el.addEventListener('pointerleave', () => mark(null));
});
hots.forEach((h) => h.addEventListener('click', () => {
  mark(h.dataset.node!);
  const li = items.find((i) => i.dataset.node === h.dataset.node);
  if (li && innerWidth < 1081) li.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
}));

/* ---------- request section light follows cursor ---------- */
const req = $('.req');
if (req && fine) req.addEventListener('pointermove', (e) => {
  const r = req.getBoundingClientRect();
  req.style.setProperty('--mx', `${e.clientX - r.left}px`);
  req.style.setProperty('--my', `${e.clientY - r.top}px`);
});

/* ---------- form ---------- */
const form = $<HTMLFormElement>('#form')!;
const tel = $<HTMLInputElement>('#f-tel', form)!;
const name = $<HTMLInputElement>('#f-name', form)!;
const agree = $<HTMLInputElement>('#f-agree', form)!;

// "Заявка на расчёт" в карточке отмечает нужный пункт в форме
$$<HTMLAnchorElement>('[data-interest]').forEach((a) => a.addEventListener('click', () => {
  $$<HTMLInputElement>('input[name="interest"]', form).forEach((i) => (i.checked = i.value === a.dataset.interest));
  setTimeout(() => name.focus({ preventScroll: true }), 700);
}));

const digits = (v: string) => {
  let d = v.replace(/\D/g, '');
  if (d.startsWith('8')) d = '7' + d.slice(1);
  if (d && !d.startsWith('7')) d = '7' + d;
  return d.slice(0, 12);
};
const fmt = (d: string) => {
  if (!d) return '';
  const p = d.slice(1);
  let s = '+7';
  if (p.length) s += ' (' + p.slice(0, 3);
  if (p.length >= 3) s += ')';
  if (p.length > 3) s += ' ' + p.slice(3, 6);
  if (p.length > 6) s += '-' + p.slice(6, 8);
  if (p.length > 8) s += '-' + p.slice(8, 10);
  return s;
};
tel.addEventListener('input', () => {
  let d = digits(tel.value);
  // после автоподставленного «+7 (» первая введённая 8 или 7 считается кодом страны
  if (d.length >= 2 && (d[1] === '8' || d[1] === '7') && (d.length === 2 || d.length === 12)) d = d[0] + d.slice(2);
  tel.value = fmt(d.slice(0, 11));
  validate(tel, false);
});
tel.addEventListener('focus', () => { if (!tel.value) tel.value = '+7 ('; });
tel.addEventListener('blur', () => { if (digits(tel.value).length <= 1) tel.value = ''; });
name.addEventListener('input', () => validate(name, false));

function setErr(input: HTMLInputElement, msg: string) {
  const fld = input.closest('.fld')!;
  fld.classList.toggle('is-err', !!msg);
  $('.err', fld)!.textContent = msg;
  input.setAttribute('aria-invalid', String(!!msg));
}
function validate(input: HTMLInputElement, strict = true): boolean {
  let msg = '';
  if (input === name) {
    const v = name.value.trim();
    if (v.length < 2) msg = strict || v.length ? 'Как к вам обращаться?' : '';
  } else if (input === tel) {
    const d = digits(tel.value);
    if (d.length < 11 || d.length > 11) msg = strict ? 'Введите номер полностью: +7 (XXX) XXX-XX-XX' : '';
  }
  if (!strict && !msg) setErr(input, '');
  if (strict) setErr(input, msg);
  return !msg;
}
agree.addEventListener('change', () => { if (agree.checked) $('.err--agree', form)!.textContent = ''; });

// Куда отправлять заявки: укажите URL обработчика (CRM, Formspree, свой бэкенд).
// Пока пусто, форма работает в демо-режиме и показывает экран успеха.
const FORM_ENDPOINT = '';

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const ok = [validate(name), validate(tel)].every(Boolean);
  const agreeOk = agree.checked;
  $('.err--agree', form)!.textContent = agreeOk ? '' : 'Нужно согласие на обработку данных';
  if (!ok || !agreeOk) {
    const main = $('.form__main', form)!;
    main.classList.remove('shake'); void main.offsetWidth; main.classList.add('shake');
    (form.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus();
    return;
  }
  const btn = $('.submit', form)!;
  btn.classList.add('is-loading');
  const data = {
    name: name.value.trim(),
    phone: tel.value,
    interest: $$<HTMLInputElement>('input[name="interest"]:checked', form).map((i) => i.value),
    who: ($<HTMLInputElement>('input[name="who"]:checked', form))?.value,
  };
  try {
    if (FORM_ENDPOINT) {
      const r = await fetch(FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
      if (!r.ok) throw new Error(String(r.status));
    } else {
      await new Promise((r) => setTimeout(r, 900));
    }
    $('[data-name]', form)!.textContent = data.name;
    $('[data-phone]', form)!.textContent = data.phone;
    $('.form__main', form)!.hidden = true;
    $('.form__ok', form)!.hidden = false;
  } catch {
    $('.err--agree', form)!.textContent = 'Не получилось отправить. Позвоните нам: 8 (937) 187-92-27';
  } finally {
    btn.classList.remove('is-loading');
  }
});
$('[data-reset]', form)?.addEventListener('click', () => {
  form.reset();
  $('.form__main', form)!.hidden = false;
  $('.form__ok', form)!.hidden = true;
  name.focus();
});

/* ---------- immersive: particle globe (Тольятти → 80+ городов) ---------- */
(function globe() {
  const box = $('#globe');
  const cv = box?.querySelector('canvas');
  if (!box || !cv) return;
  const ctx = cv.getContext('2d')!;
  const PI = Math.PI;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const ss = (a: number, b: number, x: number) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const ll = (la: number, lo: number, r = 1): [number, number, number] => {
    la *= PI / 180; lo *= PI / 180;
    return [r * Math.cos(la) * Math.sin(lo), r * Math.sin(la), r * Math.cos(la) * Math.cos(lo)];
  };
  type P = { b: [number, number, number]; k: 0 | 1 | 2 | 3; s: number; d: number; sx: number; sy: number; arc?: number; t?: number; sp?: number };
  const pts: P[] = [];
  const small = innerWidth < 760;
  const NS = small ? 1100 : 1700;
  // сфера
  for (let i = 0; i < NS; i++) {
    const y = 1 - (2 * (i + 0.5)) / NS, r = Math.sqrt(1 - y * y), th = i * 2.39996;
    pts.push({ b: [Math.cos(th) * r, y, Math.sin(th) * r], k: 0, s: 0.6 + rnd() * 0.8, d: rnd(), sx: 0, sy: 0 });
  }
  // города (условная раскладка по территории РФ и СНГ, иллюстрация)
  const home: [number, number] = [53.5, 49.4];
  const cities: [number, number][] = [];
  for (let i = 0; i < 82; i++) cities.push([41 + rnd() * 26, 22 + rnd() * (i % 3 === 0 ? 118 : 72)]);
  cities.forEach((c) => {
    for (let j = 0; j < 3; j++) pts.push({ b: ll(c[0] + (rnd() - 0.5) * 0.6, c[1] + (rnd() - 0.5) * 0.6, 1.005), k: 1, s: 1.2 + rnd(), d: rnd(), sx: 0, sy: 0 });
  });
  // дуги: частицы бегут от Тольятти к городам
  const arcs = cities.map((c) => {
    const a = ll(home[0], home[1]), b = ll(c[0], c[1]);
    const len = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
    return { a, b, h: 0.08 + len * 0.55 };
  });
  arcs.forEach((_, ai) => {
    const n = small ? 6 : 9;
    for (let j = 0; j < n; j++) pts.push({ b: [0, 0, 0], k: 2, s: 1 + rnd() * 0.8, d: rnd(), sx: 0, sy: 0, arc: ai, t: j / n + rnd() * 0.05, sp: 0.08 + rnd() * 0.06 });
  });
  for (let j = 0; j < 40; j++) pts.push({ b: ll(home[0] + (rnd() - 0.5) * 1.2, home[1] + (rnd() - 0.5) * 1.2, 1.01), k: 3, s: 1.6 + rnd(), d: rnd(), sx: 0, sy: 0 });
  pts.forEach((p) => { p.sx = (rnd() - 0.5) * 2.6; p.sy = (rnd() - 0.5) * 2.6; });

  const arcPos = (ai: number, t: number): [number, number, number] => {
    const { a, b, h } = arcs[ai];
    const m: [number, number, number] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const L = Math.hypot(m[0], m[1], m[2]) || 1, r = 1 + Math.sin(t * PI) * h;
    return [(m[0] / L) * r, (m[1] / L) * r, (m[2] / L) * r];
  };

  let W = 0, H = 0, dpr = 1;
  const size = () => {
    const r = cv.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  };
  size();
  addEventListener('resize', size);

  let mx = -1e4, my = -1e4, tx = 0, ty = 0, sx = 0, sy = 0, touched = false;
  const move = (x: number, y: number) => {
    const r = cv.getBoundingClientRect();
    mx = x - r.left; my = y - r.top;
    tx = (mx / W) * 2 - 1; ty = (my / H) * 2 - 1;
    if (!touched) { touched = true; box.classList.add('is-touched'); }
  };
  box.addEventListener('pointermove', (e) => move(e.clientX, e.clientY));
  box.addEventListener('pointerleave', () => { mx = my = -1e4; tx = ty = 0; });

  let visible = false, start = 0, raf = 0;
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !start) start = performance.now();
    if (visible && !raf) raf = requestAnimationFrame(frame);
  }, { threshold: 0.05 });
  io.observe(box);

  const L0 = 72 * PI / 180, LA0 = 42 * PI / 180;
  const COL = ['#7f8aa8', '#ff7200', '#ffa04a', '#ffffff'];

  function frame(now: number) {
    raf = 0;
    if (!visible) return;
    const t = reduce ? 0 : (now - start) / 1000;
    const intro = reduce ? 1 : t / 2.2;
    sx += (tx - sx) * 0.06; sy += (ty - sy) * 0.06;
    const ry = -L0 + Math.sin(t * 0.2) * 0.45 + sx * 0.6;
    const rx = LA0 + sy * 0.3;
    const cy = Math.cos(ry), sy_ = Math.sin(ry), cx = Math.cos(rx), sxx = Math.sin(rx);
    const R = Math.min(W, H) * 0.37, ox = W / 2, oy = H / 2;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    // мягкое свечение за глобусом
    const g = ctx.createRadialGradient(ox, oy, R * 0.2, ox, oy, R * 1.35);
    g.addColorStop(0, 'rgba(255,114,0,0.10)'); g.addColorStop(1, 'rgba(255,114,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    const rr = 70;
    let hx = 0, hy = 0;
    for (let k = 0; k < 4; k++) {
      ctx.fillStyle = COL[k];
      for (const p of pts) {
        if (p.k !== k) continue;
        let v = p.b;
        if (k === 2) { p.t = ((p.t! + (reduce ? 0 : p.sp! * 0.016)) % 1); v = arcPos(p.arc!, p.t); }
        // rotate Y then X
        const x1 = v[0] * cy + v[2] * sy_, z1 = -v[0] * sy_ + v[2] * cy;
        const y2 = v[1] * cx - z1 * sxx, z2 = v[1] * sxx + z1 * cx;
        let X = ox + x1 * R, Y = oy - y2 * R;
        const e = ss(0, 1, intro * 1.5 - p.d * 0.5);
        if (e < 1) { X = ox + p.sx * R + (X - ox - p.sx * R) * e; Y = oy + p.sy * R + (Y - oy - p.sy * R) * e; }
        const dx = X - mx, dy = Y - my, dd = Math.hypot(dx, dy);
        let boost = 0;
        if (dd < rr) { const f = (1 - dd / rr) ** 2; X += (dx / (dd + 0.01)) * f * 26; Y += (dy / (dd + 0.01)) * f * 26; boost = f; }
        const front = z2 > 0;
        let a: number;
        if (k === 0) a = front ? 0.4 + z2 * 0.45 : 0.1;
        else if (k === 2) a = (front ? 0.85 : 0.18) * Math.sin(p.t! * PI) ** 0.6;
        else a = front ? 0.95 : 0.15;
        a = Math.min(1, a + boost * 0.6) * (0.3 + 0.7 * e);
        const s = p.s * (k === 0 ? 1.5 : 1.9) * (1 + boost * 1.4) * (front ? 1 : 0.7);
        ctx.globalAlpha = a;
        ctx.fillRect(X - s / 2, Y - s / 2, s, s);
        if (k === 3 && front) { hx = X; hy = Y; }
      }
    }
    // пульс над Тольятти
    if (hx && intro > 0.8) {
      const ph = (t % 2) / 2;
      ctx.globalAlpha = (1 - ph) * 0.8;
      ctx.strokeStyle = '#ff7200'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(hx, hy, 4 + ph * 22, 0, PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (!reduce) raf = requestAnimationFrame(frame);
  }
})();
