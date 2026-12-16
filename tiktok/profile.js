(() => {
  const widget = document.querySelector('#creator');
  const profile = widget.closest('.tt-profile');
  const feed = widget.parentElement;
  if ('ResizeObserver' in window) {
    let frame;
    const layout = () => {
      const scale = feed.clientWidth / (widget.offsetWidth || feed.clientWidth || 1);
      const ready = !!frame && frame.isConnected && frame.clientHeight >= 235;
      feed.style.setProperty('--creator-scale', String(scale));
      if (ready) feed.style.setProperty('--creator-height', Math.ceil(widget.offsetHeight*scale)+'px');
      widget.toggleAttribute('inert', !ready);
      profile.classList.toggle('has-creator',ready);
    };
    const resize = new ResizeObserver(layout);
    resize.observe(profile);
    resize.observe(widget);
    const watch = () => {
      const next = widget.querySelector('iframe');
      if (next!==frame) {
        if (frame) resize.unobserve(frame);
        frame=next;
        if (frame) {
          frame.title='ロブ老のTikTokプロフィールと最新の投稿';
          resize.observe(frame);
        }
      }
      layout();
    };
    new MutationObserver(watch).observe(widget,{childList:true,subtree:true});
    watch();
  }

  // Keep visible, direct post links even if TikTok limits an individual player.
  if (!('IntersectionObserver' in window)) return;
  const origin='https://www.tiktok.com';
  const players=new Map();
  window.addEventListener('message',event=>{
    if (event.origin!==origin || event.data?.['x-tiktok-player']!==true) return;
    const entry=players.get(event.source);
    if (!entry) return;
    const {type}=event.data;
    if (type==='onPlayerReady') {
      // The player can initially report ready, then refuse inline playback.
      clearTimeout(entry.timer);
      entry.timer=setTimeout(()=>entry.box.removeAttribute('inert'),850);
    } else if (type==='onPlayerError' || type==='onError') {
      clearTimeout(entry.timer);
      entry.box.setAttribute('inert','');
      entry.box.replaceChildren();
      players.delete(event.source);
    }
  });
  const near=new IntersectionObserver(entries=>{
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const card=e.target;
      near.unobserve(card);
      const box=card.querySelector('.tt-player');
      const id=box.dataset.videoId;
      if (!/^[0-9]{18,20}$/.test(id)) continue;
      const iframe=document.createElement('iframe');
      iframe.title=card.querySelector('h3').textContent+'（TikTok）';
      iframe.allow='fullscreen; picture-in-picture';
      iframe.allowFullscreen=true;
      iframe.src=origin+'/player/v1/'+id+'?autoplay=0&rel=0&description=0&music_info=0';
      box.append(iframe);
      players.set(iframe.contentWindow,{box,timer:0});
    }
  },{rootMargin:'240px'});
  document.querySelectorAll('.tt-video').forEach(card=>near.observe(card));
})();
