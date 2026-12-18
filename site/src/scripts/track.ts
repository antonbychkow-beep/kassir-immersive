// Cookie-баннер, «Яндекс Метрика» и цели. Подключается на каждой странице сайта.
const YM_ID = 115135744; // счётчик подключён в components/Metrika.astro
const CK = 'kassir-cookie-consent';
const w = window as any;

/** Достижение цели; cb вызывается после отправки (или сразу, если Метрика не подключена). */
export function goal(name: string, cb?: () => void) {
  if (typeof w.ym === 'function') {
    let done = false;
    const fin = () => { if (!done) { done = true; cb?.(); } };
    w.ym(YM_ID, 'reachGoal', name, undefined, fin);
    if (cb) setTimeout(fin, 800);
  } else cb?.();
}

// Баннер носит уведомительный характер: «Принять» и крестик закрывают его, выбор запоминается.
const ckBox = document.getElementById('cookie');
const seen = (() => { try { return localStorage.getItem(CK); } catch { return null; } })();
if (!seen && ckBox) setTimeout(() => { ckBox.hidden = false; }, 1200);
ckBox?.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-cookie]');
  if (!b) return;
  try { localStorage.setItem(CK, b.dataset.cookie!); } catch { /* приватный режим */ }
  ckBox.hidden = true;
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
