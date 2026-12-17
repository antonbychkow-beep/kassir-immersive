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
  lastY = y;
};
addEventListener('scroll', onScroll, { passive: true });

const burger = $<HTMLButtonElement>('#burger');
const mnav = $('#mnav');
const setMenu = (open: boolean) => {
  burger?.setAttribute('aria-expanded', String(open));
  burger?.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  if (mnav) mnav.hidden = !open;
  document.documentElement.classList.toggle('menu-open', open);
  document.body.style.overflow = open ? 'hidden' : '';
  hdr.classList.toggle('is-solid', open || scrollY > 40);
};
burger?.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
mnav?.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
onScroll();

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
const digitsRaw = (v: string) => v.replace(/\D/g, '');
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
let prevD = '';
tel.addEventListener('input', (e) => {
  const ie = e as InputEvent;
  const caret = tel.selectionStart ?? tel.value.length;
  // сколько цифр стоит левее курсора
  let idx = digitsRaw(tel.value.slice(0, caret)).length;
  let d = digits(tel.value);
  // если код страны «7» подставлен автоматически, он добавляет одну цифру слева от курсора
  if (d.length > digitsRaw(tel.value).length) idx++;
  // стёрли только символ оформления (скобку, пробел, дефис): удаляем ближайшую цифру
  if (ie.inputType === 'deleteContentBackward' && d === prevD && idx > 0) { d = d.slice(0, idx - 1) + d.slice(idx); idx--; }
  else if (ie.inputType === 'deleteContentForward' && d === prevD && idx < d.length) { d = d.slice(0, idx) + d.slice(idx + 1); }
  // после автоподставленного «+7 (» первая введённая 8 или 7 считается кодом страны
  if (d.length >= 2 && (d[1] === '8' || d[1] === '7') && (d.length === 2 || d.length === 12)) { d = d[0] + d.slice(2); idx = Math.max(1, idx - 1); }
  d = d.slice(0, 11);
  const out = fmt(d);
  tel.value = out;
  // возвращаем курсор после idx-й цифры
  let pos = 0, seen = 0;
  if (idx > 0) { for (; pos < out.length; pos++) { if (/\d/.test(out[pos])) seen++; if (seen === idx) { pos++; break; } } } else pos = out.length ? Math.min(out.length, 4) : 0;
  tel.setSelectionRange(pos, pos);
  prevD = d;
  validate(tel, false);
});
tel.addEventListener('focus', () => { if (!tel.value) { tel.value = '+7 ('; prevD = '7'; } });
tel.addEventListener('blur', () => { if (digits(tel.value).length <= 1) { tel.value = ''; prevD = ''; } });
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
    if (v.length === 1) msg = 'Имя слишком короткое';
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
const FORM_ENDPOINT: string = import.meta.env.PUBLIC_FORM_ENDPOINT || '';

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
    website: ($<HTMLInputElement>('input[name="website"]', form))?.value || '',
    page: location.href,
  };
  try {
    if (FORM_ENDPOINT) {
      const r = await fetch(FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
      if (!r.ok) throw new Error(String(r.status));
    } else {
      await new Promise((r) => setTimeout(r, 900));
    }
    goal('lead_sent');
    $('[data-name]', form)!.textContent = data.name ? ', ' + data.name : '';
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

/* ---------- immersive: глобус с настоящими контурами (Россия подсвечена, Тольятти -> города) ---------- */
import land from '../data/land.json';

(function globe() {
  const box = $('#globe');
  const cv = box?.querySelector('canvas');
  if (!box || !cv) return;
  const ctx = cv.getContext('2d')!;
  const PI = Math.PI;
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const ss = (a: number, b: number, x: number) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const ll = (la: number, lo: number, r = 1): [number, number, number] => {
    la *= PI / 180; lo *= PI / 180;
    return [r * Math.cos(la) * Math.sin(lo), r * Math.sin(la), r * Math.cos(la) * Math.cos(lo)];
  };
  type P = { b: [number, number, number]; k: 0 | 1 | 2 | 3 | 4 | 5; s: number; d: number; sx: number; sy: number; arc?: number; t?: number; sp?: number };
  const pts: P[] = [];
  const small = innerWidth < 760;
  const thin = small ? 2 : 1; // на телефоне берём каждую вторую точку
  const mk = (b: [number, number, number], k: P['k'], s: number): P => ({ b, k, s, d: rnd(), sx: (rnd() - 0.5) * 2.6, sy: (rnd() - 0.5) * 2.6 });
  // 0 суша мира, 1 СНГ, 2 Россия, 3 города, 4 лучи, 5 Тольятти
  (land.land as number[][]).forEach((p, i) => { if (i % thin === 0) pts.push(mk(ll(p[0] / 10, p[1] / 10, 1), 0, 1)); });
  (land.cis as number[][]).forEach((p, i) => { if (i % thin === 0) pts.push(mk(ll(p[0] / 10, p[1] / 10, 1), 1, 1)); });
  const ruPts = land.ru as number[][];
  ruPts.forEach((p, i) => { if (i % thin === 0) pts.push(mk(ll(p[0] / 10, p[1] / 10, 1), 2, 1)); });
  // «города отгрузки» (условно): случайные точки внутри России и СНГ
  const cityPool = [...ruPts, ...(land.cis as number[][])];
  const cities: [number, number][] = [];
  for (let i = 0; i < 82; i++) { const p = cityPool[Math.floor(rnd() * cityPool.length)]; cities.push([p[0] / 10, p[1] / 10]); }
  cities.forEach((c) => { for (let j = 0; j < 4; j++) pts.push(mk(ll(c[0] + (rnd() - 0.5) * 0.5, c[1] + (rnd() - 0.5) * 0.5, 1.004), 3, 1.4 + rnd())); });
  const home: [number, number] = [53.5, 49.4];
  const arcs = cities.map((c) => {
    const a = ll(home[0], home[1]), b = ll(c[0], c[1]);
    const len = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
    return { a, b, h: 0.05 + len * 0.4 };
  });
  arcs.forEach((_, ai) => {
    const n = small ? 5 : 8;
    for (let j = 0; j < n; j++) { const p = mk([0, 0, 0], 4, 1.2 + rnd() * 0.8); p.arc = ai; p.t = j / n + rnd() * 0.05; p.sp = 0.07 + rnd() * 0.05; pts.push(p); }
  });
  for (let j = 0; j < 40; j++) pts.push(mk(ll(home[0] + (rnd() - 0.5) * 1.4, home[1] + (rnd() - 0.5) * 1.4, 1.01), 5, 2 + rnd()));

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

  const L0 = 72 * PI / 180, LA0 = 50 * PI / 180;
  // цвета: суша мира, СНГ, Россия, города, лучи, Тольятти
  const COL = ['#8d9bc0', '#c7a37a', '#ff8a24', '#ffd9a8', '#ffb25c', '#ffffff'];
  const ORDER = [0, 1, 2, 4, 3, 5];

  function frame(now: number) {
    raf = 0;
    if (!visible) return;
    const t = reduce ? 0 : (now - start) / 1000;
    const intro = reduce ? 1 : t / 2.2;
    sx += (tx - sx) * 0.06; sy += (ty - sy) * 0.06;
    const ry = -L0 + Math.sin(t * 0.22) * 0.42 + sx * 0.6;
    const rx = LA0 + sy * 0.3;
    const cy = Math.cos(ry), sy_ = Math.sin(ry), cx = Math.cos(rx), sxx = Math.sin(rx);
    const R = Math.min(W, H) * 0.4, ox = W / 2, oy = H / 2;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    // сфера-подложка и свечение
    const g = ctx.createRadialGradient(ox, oy, R * 0.3, ox, oy, R * 1.4);
    g.addColorStop(0, 'rgba(255,114,0,0.16)'); g.addColorStop(0.7, 'rgba(255,114,0,0.05)'); g.addColorStop(1, 'rgba(255,114,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const bg = ctx.createRadialGradient(ox - R * 0.3, oy - R * 0.3, R * 0.1, ox, oy, R);
    bg.addColorStop(0, 'rgba(60,70,100,0.55)'); bg.addColorStop(1, 'rgba(14,18,30,0.85)');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(ox, oy, R * 0.995, 0, PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,160,70,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(ox, oy, R, 0, PI * 2); ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    const rr = 72;
    let hx = 0, hy = 0;
    for (const k of ORDER) {
      ctx.fillStyle = COL[k];
      for (const p of pts) {
        if (p.k !== k) continue;
        let v = p.b;
        if (k === 4) { p.t = ((p.t! + (reduce ? 0 : p.sp! * 0.016)) % 1); v = arcPos(p.arc!, p.t); }
        const x1 = v[0] * cy + v[2] * sy_, z1 = -v[0] * sy_ + v[2] * cy;
        const y2 = v[1] * cx - z1 * sxx, z2 = v[1] * sxx + z1 * cx;
        let X = ox + x1 * R, Y = oy - y2 * R;
        const e = ss(0, 1, intro * 1.5 - p.d * 0.5);
        if (e < 1) { X = ox + p.sx * R + (X - ox - p.sx * R) * e; Y = oy + p.sy * R + (Y - oy - p.sy * R) * e; }
        const front = z2 > 0;
        if (!front && k < 3) continue; // обратную сторону суши не рисуем, чтобы карта читалась
        const dx = X - mx, dy = Y - my, dd = Math.hypot(dx, dy);
        let boost = 0;
        if (dd < rr) { const f = (1 - dd / rr) ** 2; X += (dx / (dd + 0.01)) * f * 24; Y += (dy / (dd + 0.01)) * f * 24; boost = f; }
        let a: number, s: number;
        const lim = 0.35 + 0.65 * Math.min(1, z2 * 3 + 0.2); // у края шара точки тусклее
        if (k === 0) { a = 0.75 * lim; s = 2.1; }
        else if (k === 1) { a = 0.85 * lim; s = 2.2; }
        else if (k === 2) { a = 1 * lim; s = 2.6; }
        else if (k === 4) { a = (front ? 0.95 : 0.2) * Math.sin(p.t! * PI) ** 0.6; s = p.s * 2.2; }
        else if (k === 3) { a = front ? 1 : 0.15; s = p.s * 2.4; }
        else { a = front ? 1 : 0.2; s = p.s * 2.6; }
        a = Math.min(1, a + boost * 0.5) * (0.3 + 0.7 * e);
        s *= 1 + boost * 1.2;
        ctx.globalAlpha = a;
        ctx.fillRect(X - s / 2, Y - s / 2, s, s);
        if (k === 5 && front) { hx = X; hy = Y; }
      }
    }
    // два пульса над Тольятти
    if (hx && intro > 0.8) {
      for (const off of [0, 0.5]) {
        const ph = ((t / 2 + off) % 1);
        ctx.globalAlpha = (1 - ph) * 0.9;
        ctx.strokeStyle = '#ff7200'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(hx, hy, 4 + ph * 26, 0, PI * 2); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (!reduce) raf = requestAnimationFrame(frame);
  }
})();

/* ---------- immersive: сканер-пиксели под курсором на плитках проектов ---------- */
if (fine && !reduce) {
  $$('.tile').forEach((tile) => {
    const img = tile.querySelector('img') as HTMLImageElement | null;
    if (!img) return;
    const cv = document.createElement('canvas');
    cv.className = 'scan-cv';
    const scan = document.createElement('i');
    scan.className = 'scan-lines';
    tile.append(cv, scan);
    const draw = () => {
      const W = 34, H = Math.max(8, Math.round((W * tile.clientHeight) / tile.clientWidth));
      cv.width = W; cv.height = H;
      const x = cv.getContext('2d')!;
      const ir = img.naturalWidth / img.naturalHeight, fr = W / H;
      let sw = img.naturalWidth, sh = img.naturalHeight, ox = 0, oy = 0;
      if (ir > fr) { sw = sh * fr; ox = (img.naturalWidth - sw) / 2; } else { sh = sw / fr; oy = (img.naturalHeight - sh) / 2; }
      x.drawImage(img, ox, oy, sw, sh, 0, 0, W, H);
      x.globalCompositeOperation = 'overlay';
      x.fillStyle = 'rgba(255,114,0,.6)';
      x.fillRect(0, 0, W, H);
    };
    const ready = () => { try { draw(); } catch { /* ignore */ } };
    img.complete && img.naturalWidth ? ready() : img.addEventListener('load', ready, { once: true });
    tile.addEventListener('pointermove', (e) => {
      const r = tile.getBoundingClientRect();
      tile.style.setProperty('--x', e.clientX - r.left + 'px');
      tile.style.setProperty('--y', e.clientY - r.top + 'px');
    });
    tile.addEventListener('pointerleave', () => tile.style.setProperty('--x', '-999px'));
  });
}


// Машинка едет по дуге Тольятти → ваш город: появляется слева, исчезает справа, и так по кругу
(() => {
  const arc = document.querySelector<HTMLElement>('.route__arc');
  const car = arc?.querySelector<HTMLElement>('.route__car');
  const path = arc?.querySelector<SVGPathElement>('path');
  if (!arc || !car || !path) return;
  const len = path.getTotalLength(), DUR = 5200, VW = 520, VH = 140;
  let t0 = 0, on = false, raf = 0;
  const place = (k: number) => {
    const w = arc.clientWidth, h = arc.clientHeight, sx = w / VW, sy = h / VH;
    const p = path.getPointAtLength(k * len), q = path.getPointAtLength(Math.min(len, k * len + 1)), r = path.getPointAtLength(Math.max(0, k * len - 1));
    const ang = Math.atan2((q.y - r.y) * sy, (q.x - r.x) * sx) * 180 / Math.PI;
    car.style.transform = `translate(${p.x * sx}px, ${p.y * sy}px) rotate(${ang}deg)`;
    car.style.opacity = String(Math.min(1, k / 0.1, (1 - k) / 0.1));
  };
  const tick = (now: number) => {
    if (!on) return;
    if (!t0) t0 = now;
    place(((now - t0) % DUR) / DUR);
    raf = requestAnimationFrame(tick);
  };
  if (reduce) { place(0.5); car.querySelectorAll('.wheel').forEach((w) => ((w as HTMLElement).style.animation = 'none')); return; }
  new IntersectionObserver((es) => {
    on = es[0].isIntersecting;
    cancelAnimationFrame(raf);
    if (on) raf = requestAnimationFrame(tick);
  }).observe(arc);
})();

/* ---------- неразрывный пробел после коротких предлогов (без висячих предлогов) ---------- */
(() => {
  const re = /(^|[\s(«"—-])(в|во|на|с|со|к|ко|по|от|до|из|за|у|о|об|и|а|но|не|ни|для|при|без|под|над|про|из-за)[ \t\n]+(?=\S)/giu;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest('script,style,textarea,noscript') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  nodes.forEach((n) => {
    const v = n.nodeValue ?? '';
    const r = v.replace(re, (_m, pre, w) => `${pre}${w} `).replace(re, (_m, pre, w) => `${pre}${w} `);
    if (r !== v) n.nodeValue = r;
  });
})();


/* ---------- cookies, «Яндекс Метрика» и цели ---------- */
// ID счётчика задаётся при сборке (PUBLIC_YM_ID). Пока он пуст, счётчик не подключается.
const YM_ID = Number(import.meta.env.PUBLIC_YM_ID || 0);
const CK = 'kassir-cookie-consent';
const w = window as any;

function loadMetrika() {
  if (!YM_ID || w.__ymLoaded) return;
  w.__ymLoaded = true;
  w.ym = w.ym || function () { (w.ym.a = w.ym.a || []).push(arguments); };
  w.ym.l = Date.now();
  const sc = document.createElement('script');
  sc.async = true;
  sc.src = 'https://mc.yandex.ru/metrika/tag.js';
  document.head.appendChild(sc);
  w.ym(YM_ID, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true });
}
function goal(name: string) {
  if (YM_ID && typeof w.ym === 'function' && w.__ymLoaded) w.ym(YM_ID, 'reachGoal', name);
}

const ckBox = $('#cookie');
const consent = (() => { try { return localStorage.getItem(CK); } catch { return null; } })();
if (consent === 'yes') loadMetrika();
else if (!consent && ckBox) setTimeout(() => { ckBox.hidden = false; }, 1200);
ckBox?.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-cookie]');
  if (!b) return;
  const v = b.dataset.cookie!;
  try { localStorage.setItem(CK, v); } catch { /* приватный режим */ }
  ckBox.hidden = true;
  if (v === 'yes') loadMetrika();
});

// цели: звонок, письмо, кнопки «оставить заявку», начало заполнения формы
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a');
  if (!a) return;
  const h = a.getAttribute('href') || '';
  if (h.startsWith('tel:')) goal('phone_click');
  else if (h.startsWith('mailto:')) goal('email_click');
  else if (h === '#request') goal('cta_click');
});
let formStarted = false;
form.addEventListener('focusin', () => { if (!formStarted) { formStarted = true; goal('form_start'); } });
