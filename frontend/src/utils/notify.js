/** Aviso breve en pantalla; sustituye a los alert() del navegador. */
let timer;
export default function notify(message, kind = 'ok') {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.setAttribute('role', 'status');
    document.body.append(el);
  }
  el.textContent = message;
  el.dataset.kind = kind;
  requestAnimationFrame(() => el.classList.add('is-open'));
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('is-open'), 3200);
}
