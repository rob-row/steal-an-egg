// Both the home card and the search page read their explicit Japan-time date.
const gift = document.getElementById('hop-gift');
const template = document.getElementById('hop-open');
const launch = Date.parse(gift.querySelector('time').dateTime);
const timer = gift.querySelector('[role=timer]');
let timeout, opened = false;

async function openGift() {
  if (opened) return;
  opened = true;
  clearTimeout(timeout);
  document.removeEventListener('visibilitychange', resume);
  window.removeEventListener('pageshow', resume);
  const hadFocus = gift.contains(document.activeElement);
  gift.replaceWith(template.content);
  template.remove();
  if (!timer) {
    if (hadFocus) document.querySelector('.hop-promo .update-action').focus({preventScroll:true});
    return;
  }
  try {
    // No app, saved rooms, history or server requests before the launch.
    await import('./app.mjs?v=mobile2');
  } catch {
    const notice = document.createElement('p');
    notice.setAttribute('role','alert');
    notice.textContent = 'Egg Hopを読み込めませんでした。';
    const retry = document.createElement('a');
    retry.href = location.href;
    retry.textContent = 'もう一度読み込む';
    notice.append(retry);
    document.getElementById('main').prepend(notice);
  }
}

function tick() {
  clearTimeout(timeout);
  if (opened || document.hidden) return;
  // No network polling. The worker enforces the same cutoff on its own clock.
  const left = launch - Date.now();
  if (left <= 0) { openGift(); return; }
  if (timer) {
    const seconds = Math.ceil(left/1000);
    const digits = [Math.floor(seconds/3600), Math.floor(seconds/60)%60, seconds%60];
    timer.querySelectorAll('b').forEach((el,i) => {
      const value = String(digits[i]).padStart(2,'0');
      if (el.textContent !== value) el.textContent = value;
    });
    timer.hidden = false;
  }
  timeout = setTimeout(tick, timer ? (left % 1000 || 1000) + 1 : Math.min(left,60000));
}

function resume(event) {
  if (event.type === 'pageshow' && !event.persisted) return;
  tick();
}
document.addEventListener('visibilitychange', resume);
window.addEventListener('pageshow', resume);
tick();
// Illustrations only. No search module, IDs, timers or live data are used
// to paint the example rooms. The same artwork works on the private demo.
if (timer && !opened) {
  import('./space.mjs?v=look2').then(({paintPreview}) => {
    if (!opened) paintPreview();
  }).catch(() => {
    if (opened) return;
    const image = new Image();
    image.src='./egg.svg';
    image.alt='';
    image.id='jewel';
    document.getElementById('jewel').replaceWith(image);
  });
}
