(() => {
  'use strict';
  // Put the public listing here once the app is available.
  const storeURL = '';
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const stages = all('.steps button');
  const reader = $('#reader');
  const theme = $('#theme');
  const ids = ['I-04','I-15','I-20','II-01','II-12','II-14'];
  const roman = ['I','II','III','IV','V'];
  const icon = name => '<svg class="ico" aria-hidden="true"><use href="#' + name + '"/></svg>';
  let lang, t;

  function renderHome(key, strings) {
    lang = key;
    t = strings;
    document.title = t.name + ' | ' + t.subtitle;
    $('meta[name="description"]').content = t.slogan + ' — ' + t.lead;
    const title = $('#title');
    if (lang.startsWith('zh')) {
      title.innerHTML = t.name.slice(0,4) + '<small>的</small><span>' + t.name.slice(5) + '</span>';
    } else {
      const split = lang === 'ja' ? 5 : t.name.indexOf(' ')+1;
      title.innerHTML = t.name.slice(0,split) + '<span>' + t.name.slice(split) + '</span>';
    }
    $('#home-shot').src = 'assets/screens/' + lang + '-home.webp';
    all('.store').forEach(link => {
      const label = storeURL ? 'App Store' : t.soon;
      link.querySelector('span').innerHTML = label.replace('App Store','<b>App Store</b>');
      link.setAttribute('aria-label', label);
      if (storeURL) link.href = storeURL;
      else {
        link.setAttribute('role','link');
        link.setAttribute('aria-disabled','true');
      }
    });
    all('.decks > *').forEach((deck,i) => {
      const back = deck.firstElementChild;
      if (i >= 2) back.innerHTML = '<span class="round">'+icon('lock')+'</span>';
      const name = '<strong><b>'+roman[i]+'</b> '+t.levels[i]+(i === 4 ? '<em>18+</em>' : '')+'</strong>';
      deck.replaceChildren(back);
      deck.insertAdjacentHTML('beforeend',name+'<small>'+(i < 2 ? t.draw+icon('arrow') : t.unlock)+'</small>');
    });
    all('[data-pick]').forEach((button,i) => button.textContent = roman[i] + '  ' + t.levels[i]);
    updateMusic();
    preview(view);
  }

  const menu = $('#menu');
  function showMenu(open) {
    menu.setAttribute('aria-expanded',String(open));
    $('#nav').classList.toggle('open',open);
    if (open) $('#nav a').focus({preventScroll:true});
  }
  menu.onclick = () => showMenu(menu.getAttribute('aria-expanded') !== 'true');
  document.addEventListener('click', e => { if (!menu.contains(e.target)) showMenu(false) });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('#nav').classList.contains('open')) {
      showMenu(false);
      menu.focus();
    }
  });

  function updateMusic() {
    all('.music').forEach(btn => {
      btn.title = theme.paused ? t.turnMusicOn : t.turnMusicOff;
      btn.setAttribute('aria-label',btn.title);
      btn.setAttribute('aria-pressed',String(!theme.paused));
    });
  }
  all('.music').forEach(btn => btn.onclick = () => {
    if (!theme.src) theme.src = 'assets/theme.m4a';
    if (theme.paused) {
      theme.volume = .36;
      theme.play().catch(updateMusic);
    } else theme.pause();
  });
  theme.onplay = theme.onpause = updateMusic;

  // Only request a reel when the preview is visible. Stills remain usable offline or with autoplay blocked.
  const gallery = $('.gallery');
  const nearby = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      if (target === gallery) all('.gallery img[data-src]').forEach(img => img.src = img.dataset.src);
      else target.classList.add('ready');
      nearby.unobserve(target);
    }
  }, {rootMargin:'160px'});
  nearby.observe(gallery);
  nearby.observe($('.rose'));
  const reels = {art:$('#art-reel'), detail:$('#reel')};
  const playback = $('#playback');
  let view = stages[0].dataset.view, playing = !motion.matches, cycling = true, visible = false, timer;
  for (const [key, reel] of Object.entries(reels)) {
    reel.onplaying = () => { reel.hidden = view !== key };
  }
  function preview(next) {
    gallery.dataset.view = view = next;
    const selected = stages.find(btn => btn.dataset.view === view);
    stages.forEach(btn => btn.setAttribute('aria-pressed',String(btn === selected)));
    const image = view === 'art' ? $('#art-shot') : $('#app-shot');
    if (view !== 'art') image.src = 'assets/screens/'+lang+'-'+view+'.webp';
    image.alt = t.preview + ' · ' + selected.querySelector('strong').textContent;
    refresh();
  }
  function refresh() {
    clearTimeout(timer);
    const active = visible && playing && !document.hidden && !reader.open;
    for (const [key, reel] of Object.entries(reels)) {
      if (active && view === key) {
        if (!reel.src) reel.src = reel.dataset.src;
        reel.play().catch(() => {});
      } else {
        reel.pause();
        if (view !== key) reel.hidden = true;
      }
    }
    if (active && cycling) timer = setTimeout(() => {
      const index = stages.findIndex(btn => btn.dataset.view === view);
      preview(stages[(index + 1) % stages.length].dataset.view);
    }, 5500);
    playback.setAttribute('aria-label', playing ? t.pauseVideo : t.playVideo);
    playback.innerHTML = icon(playing ? 'pause' : 'play');
  }
  playback.onclick = () => { cycling = true; playing = !playing; refresh() };
  stages.forEach(btn => btn.onclick = () => {
    // Keep a manually selected illustration on screen while its animation plays.
    cycling = false;
    playing = !motion.matches && Boolean(reels[btn.dataset.view]);
    preview(btn.dataset.view);
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  },{threshold:.25}).observe(gallery);
  document.addEventListener('visibilitychange', refresh);
  motion.addEventListener('change',() => {
    playing = !motion.matches && (cycling || Boolean(reels[view]));
    if (!playing) $('.art video').pause();
    refresh();
  });
  initLanguage(renderHome);

  // Keep one shuffled order per level for this visit. The website knows only the six sample IDs.
  const pack = $('.pack'), card = $('.card'), draw = $('#draw');
  const art = $('.art img'), clip = $('.art video');
  const hands = new Map();
  let data, level, busy = false, session = 0;
  function shuffle(deck,last) {
    const order = ids.filter(id => id.startsWith(deck+'-'));
    for (let i = order.length-1; i > 0; --i) {
      const j = Math.floor(Math.random() * (i+1));
      [order[i],order[j]] = [order[j],order[i]];
    }
    if (order[0] === last) [order[0],order[1]] = [order[1],order[0]];
    return { order, index:-1 };
  }
  const wait = ms => motion.matches ? Promise.resolve() : new Promise(done => setTimeout(done,ms));

  // Match the line breaks in the app without changing the translated question text.
  const breaks = {
    'zh-Hant': { 'I-15':[8], 'I-20':[7], 'II-01':[8,20], 'II-12':[9], 'II-14':[8] },
    'zh-Hans': { 'I-15':[8], 'I-20':[9], 'II-01':[10,18], 'II-12':[9], 'II-14':[6] }
  };
  function showQuestion(id) {
    const text = data[id][lang];
    const target = $('#question');
    target.replaceChildren();
    let start = 0;
    for (const end of [...(breaks[lang]?.[id] || []), text.length]) {
      const line = document.createElement('span');
      line.textContent = text.slice(start,end);
      target.append(line);
      start = end;
    }
  }

  async function deal(deck, advance = false) {
    if (busy) return;
    busy = true;
    draw.disabled = true;
    const token = ++session;
    const current = () => token === session && reader.open;
    level = deck;
    $('.draw-tools').classList.remove('error');
    all('[data-pick]').forEach(btn => btn.setAttribute('aria-pressed',String(btn.dataset.pick === level)));
    clip.pause();
    if (card.classList.contains('shown')) {
      card.classList.remove('shown');
      await wait(335);
      if (!current()) return;
    }
    pack.className = 'pack ' + (level === 'I' ? 'sun' : 'crane');
    try {
      if (!data) {
        const response = await fetch('trial.json?v=10');
        if (!response.ok) throw Error();
        const rows = await response.json();
        if (Object.keys(rows).length !== ids.length || !ids.every(id => typeof rows[id]?.[lang] === 'string')) throw Error();
        data = rows;
      }
      if (!current()) return;
      let hand = hands.get(level) || shuffle(level);
      if (advance && hand.index === hand.order.length-1) hand = shuffle(level,hand.order[hand.index]);
      const index = Math.max(0,hand.index + Number(advance));
      const id = hand.order[index];
      art.src = 'assets/art/'+id+'.webp';
      clip.hidden = true;
      if (!motion.matches) clip.src = 'assets/art/'+id+'.mp4';
      await Promise.all([wait(105),Promise.race([art.decode().catch(()=>{}),wait(400)])]);
      if (!current()) return;
      hand.index = index;
      hands.set(level, hand);
      $('.deck-name').textContent = t.levels[roman.indexOf(level)]+'  '+level;
      showQuestion(id);
      $('#progress').textContent = (index+1)+' / '+hand.order.length;
      draw.querySelector('span').textContent = index === hand.order.length-1 ? t.again : t.nextCard;
      card.classList.add('shown');
      if (!motion.matches) {
        clip.onplaying = () => { if (current()) clip.hidden = false };
        clip.play().catch(()=>{});
      }
      await wait(555);
    } catch {
      if (!current()) return;
      data = null;
      $('.draw-tools').classList.add('error');
      $('#progress').textContent = t.error;
      draw.querySelector('span').textContent = t.retry;
    } finally {
      if (current()) { busy = false; draw.disabled = false }
    }
  }
  all('[data-deck]').forEach(btn => btn.onclick = () => {
    reader.showModal();
    refresh();
    deal(btn.dataset.deck);
  });
  all('[data-pick]').forEach(btn => btn.onclick = () => {
    if (btn.dataset.pick !== level) {
      busy = false;
      deal(btn.dataset.pick);
    }
  });
  $('#close').onclick = () => reader.close();
  reader.onclose = () => {
    ++session;
    busy = false;
    clip.pause();
    card.classList.remove('shown');
    $('#question').textContent = $('#progress').textContent = draw.querySelector('span').textContent = '';
    refresh();
  };
  draw.onclick = () => deal(level, Boolean(data));
  card.onclick = draw.onclick;
})();
