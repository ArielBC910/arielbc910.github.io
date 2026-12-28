const el = id => document.getElementById(id);
let giftKey = '', burstTimer, openTimer, statusTimer;

function show(id, focus = true) {
  for (const panel of document.querySelectorAll('main > section')) panel.hidden = panel.id !== id;
  if (focus) el(id).querySelector('h1,h2').focus({preventScroll:true});
  window.scrollTo(0,0);
}

function message(text) {
  clearTimeout(statusTimer);
  el('status').textContent = text;
  statusTimer = setTimeout(() => el('status').textContent = '', 3500);
}

function valid(code) {
  return typeof code === 'string' && /^[a-zA-Z0-9_-]{6,100}$/.test(code) && /[a-zA-Z0-9]/.test(code);
}

// A bearer link. Its fragment stays in the browser. Encoding is not encryption.
function readLink(focus = true) {
  clearTimeout(statusTimer);
  el('status').textContent = '';
  clearTimeout(openTimer);
  clearTimeout(burstTimer);
  el('open').classList.remove('opening');
  el('open').disabled = false;
  el('code').textContent = giftKey = '';
  el('url').value = el('key').value = '';
  el('make').querySelector('form').hidden = false;
  el('ready').hidden = true;
  const hash = location.hash;
  if (hash === '#preparar') return show('make',focus);
  if (hash) {
    try {
      if (!/^#v1=[A-Za-z0-9_-]{1,150}$/.test(hash)) throw Error();
      const value = JSON.parse(atob(hash.slice(4).replaceAll('-','+').replaceAll('_','/')));
      if (!valid(value)) throw Error();
      giftKey = value;
    } catch {
      return show('invalid',focus);
    }
  }
  el('demo').hidden = !!giftKey;
  el('delivery').hidden = !giftKey;
  show('welcome',focus);
}

el('key').oninput = () => el('key').setCustomValidity('');
document.querySelector('form').onsubmit = event => {
  event.preventDefault();
  const input = el('key'), code = input.value.trim();
  if (!valid(code)) {
    input.setCustomValidity('Revisa el código. Usa entre 6 y 100 letras, números o guiones, sin espacios.');
    input.reportValidity();
    return;
  }
  const payload = btoa(JSON.stringify(code)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  el('url').value = location.origin + location.pathname + '#v1=' + payload;
  event.target.hidden = true;
  el('ready').hidden = false;
  el('share').focus();
};
el('edit').onclick = () => {
  el('url').value = '';
  el('ready').hidden = true;
  document.querySelector('form').hidden = false;
  el('key').focus();
};

async function copy(id, success) {
  const target = el(id);
  try {
    await navigator.clipboard.writeText(target.value || target.textContent);
    message(success);
  } catch {
    if (target.select) target.select();
    else {
      const range = document.createRange();
      range.selectNodeContents(target);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
    }
    message('Copia el texto seleccionado manualmente.');
  }
}
el('share').onclick = () => copy('url','¡Enlace copiado!');
el('copy').onclick = () => copy('code','¡Código copiado!');
el('open').onclick = () => {
  el('open').disabled = true;
  el('open').classList.add('opening');
  valley.effect();
  burstTimer = setTimeout(() => {
    valley.burst();
    valley.effect(true);
  }, valley.paused ? 0 : 520);
  openTimer = setTimeout(() => {
    el('code').textContent = giftKey;
    show('gift');
  }, valley.paused ? 0 : 1130);
};
el('again').onclick = () => readLink();
addEventListener('hashchange', () => readLink());
readLink(false);
