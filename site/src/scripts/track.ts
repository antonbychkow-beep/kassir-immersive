// Cookie-баннер, «Яндекс Метрика» и цели. Подключается на каждой странице сайта.
// ID счётчика задаётся при сборке (PUBLIC_YM_ID). Пока он пуст, счётчик не подключается.
const YM_ID = Number(import.meta.env.PUBLIC_YM_ID || 0);
const CK = 'kassir-cookie-consent';
const w = window as any;

export function loadMetrika() {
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

/** Достижение цели; cb вызывается после отправки (или сразу, если Метрика не подключена). */
export function goal(name: string, cb?: () => void) {
  if (YM_ID && typeof w.ym === 'function' && w.__ymLoaded) {
    let done = false;
    const fin = () => { if (!done) { done = true; cb?.(); } };
    w.ym(YM_ID, 'reachGoal', name, undefined, fin);
    if (cb) setTimeout(fin, 800);
  } else cb?.();
}

const ckBox = document.getElementById('cookie');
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

// цели по кликам: телефон, почта, мессенджеры, кнопки «оставить заявку»
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a');
  if (!a) return;
  const h = a.getAttribute('href') || '';
  if (h.startsWith('tel:')) goal('phone_click');
  else if (h.startsWith('mailto:')) goal('email_click');
  else if (/(^|\/\/)(wa\.me|api\.whatsapp\.com|t\.me|telegram\.me|max\.ru|viber\.com)|^(tg|viber|whatsapp):/i.test(h)) goal('messenger_click');
  else if (h === '#request') goal('cta_click');
});
