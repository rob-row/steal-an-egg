// TikTok's creator card sets its iframe height after a successful render.
// Never show the uninitialized 150px frame in a restricted in-app browser.
(() => {
  const widget = document.querySelector('#creator');
  if (!widget || !('ResizeObserver' in window)) return;
  const profile = widget.closest('.tt-profile');
  let frame;
  const show = () => {
    const ready = !!frame && frame.isConnected && frame.clientHeight >= 235;
    widget.toggleAttribute('inert', !ready);
    profile.classList.toggle('has-creator', ready);
  };
  const resize = new ResizeObserver(show);
  const observe = () => {
    const next = widget.querySelector('iframe');
    if (next === frame) return;
    resize.disconnect();
    frame = next;
    if (frame) {
      frame.title = 'ロブ老のTikTokプロフィールと最新動画';
      resize.observe(frame);
    }
    show();
  };
  new MutationObserver(observe).observe(widget, {childList:true, subtree:true});
  observe();
})();
