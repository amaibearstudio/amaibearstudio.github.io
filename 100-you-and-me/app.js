(() => {
  'use strict';
  // Put the public listing here once the app is available.
  const storeURL = '';
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const reader = $('#reader');
  const theme = $('#theme');
  const ids = ['I-04','I-15','I-20','II-01','II-12','II-14'];
  const roman = ['I','II','III','IV','V'];
  const englishLevel = i => roman[i] + ' ' + englishCaptions.levels[i];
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
      const caption = link.querySelector('span');
      caption.innerHTML = label.replace(/(l’)?App Store/,'<b>$&</b>');
      if (!storeURL) addEnglish(caption, englishCaptions.soon);
      link.setAttribute('aria-label', label);
      if (storeURL) link.href = storeURL;
      else {
        link.setAttribute('role','link');
        link.setAttribute('aria-disabled','true');
      }
    });
    all('.decks > *').forEach((deck,i) => {
      const back = deck.firstElementChild;
      if (i >= 2) back.innerHTML = '<span class="round">'+icon('lock')+'</span>'+(i === 4 ? '<em>18+</em>' : '');
      const name = '<strong><b>'+roman[i]+'</b> '+t.levels[i]+'</strong>';
      deck.replaceChildren(back);
      deck.insertAdjacentHTML('beforeend',name+'<small>'+(i < 2 ? t.draw+icon('arrow') : t.unlock)+'</small>');
      addEnglish(deck.querySelector('strong'), englishLevel(i));
    });
    all('[data-pick]').forEach((button,i) => {
      button.textContent = roman[i] + '  ' + t.levels[i];
      addEnglish(button, englishLevel(i));
    });
    updateMusic();
    $('#collection-shot').src = 'assets/screens/' + lang + '-shelf.webp';
    $('#collection-shot').alt = t.collection;
    all('.depth-fan li').forEach((back,i) => {
      back.innerHTML = '<span>' + roman[i] + '</span>';
      back.setAttribute('aria-label',roman[i] + ' ' + t.levels[i]);
    });
    previewLanguage(lang);
    showArtwork(artwork);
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

  // Keep the language demo independent of the visitor’s site preference.
  const languageShot = $('#language-shot');
  const languageChoices = Object.entries(locales).map(([key, strings]) => {
    const button = document.createElement('button');
    button.lang = key;
    button.textContent = shortLanguageName(key);
    button.setAttribute('aria-label', strings.nativeName);
    button.setAttribute('aria-controls', languageShot.id);
    button.onclick = () => previewLanguage(key);
    $('.language-preview').append(button);
    return button;
  });
  function previewLanguage(key) {
    languageShot.src = 'assets/screens/' + key + '-home.webp';
    languageShot.alt = t.preview + ' · ' + locales[key].nativeName;
    languageChoices.forEach(btn => btn.setAttribute('aria-pressed',String(btn.lang === key)));
  }

  const still = $('#art-shot'), reel = $('#art-reel'), playback = $('#playback');
  const choices = ids.map(id => {
    const button = document.createElement('button');
    const image = new Image(342,370);
    image.alt = '';
    image.loading = 'lazy';
    image.src = 'assets/art/' + id + '.webp';
    button.append(image);
    button.setAttribute('aria-controls','art-shot art-reel');
    button.onclick = () => showArtwork(id);
    $('.art-choices').append(button);
    return button;
  });
  let artwork = 'II-01', playing = !motion.matches, visible = false;
  function showArtwork(id) {
    if (artwork !== id) {
      reel.pause();
      reel.hidden = true;
    }
    artwork = id;
    still.src = 'assets/art/' + id + '.webp';
    still.alt = t.illustration + ' · ' + id;
    choices.forEach((btn,i) => {
      btn.setAttribute('aria-pressed',String(ids[i] === id));
      btn.setAttribute('aria-label',t.illustration + ' · ' + ids[i]);
    });
    refresh();
  }

  // Load only the selected clip, and keep its still if autoplay is blocked.
  function refresh() {
    if (visible && playing && !document.hidden && !reader.open) {
      const src = 'assets/art/' + artwork + '.mp4';
      if (reel.getAttribute('src') !== src) reel.src = src;
      reel.play().catch(error => {
        if (error.name !== 'AbortError' && reel.getAttribute('src') === src) {
          playing = false;
          refresh();
        }
      });
    } else reel.pause();
    playback.setAttribute('aria-label', playing ? t.pauseVideo : t.playVideo);
    playback.innerHTML = icon(playing ? 'pause' : 'play');
  }
  reel.onplaying = () => { reel.hidden = false };
  playback.onclick = () => { playing = !playing; refresh() };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  },{threshold:.25}).observe($('.artwork'));
  const nearby = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.classList.add('ready');
      nearby.unobserve(target);
    }
  }, {rootMargin:'160px'});
  all('.rose').forEach(back => nearby.observe(back));
  document.addEventListener('visibilitychange', refresh);
  motion.addEventListener('change',() => {
    playing = !motion.matches;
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
    addEnglish(target, data[id].en);
  }

  function setDrawLabel(key) {
    const caption = draw.querySelector('span');
    caption.textContent = t[key];
    addEnglish(caption, englishCaptions[key]);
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
        if (Object.keys(rows).length !== ids.length ||
            !ids.every(id => typeof rows[id]?.[lang] === 'string' && typeof rows[id]?.en === 'string')) throw Error();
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
      const indexOfLevel = roman.indexOf(level);
      const name = $('.deck-name');
      name.textContent = t.levels[indexOfLevel]+'  '+level;
      addEnglish(name, englishLevel(indexOfLevel));
      showQuestion(id);
      $('#progress').textContent = (index+1)+' / '+hand.order.length;
      setDrawLabel(index === hand.order.length-1 ? 'again' : 'nextCard');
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
      setDrawLabel('retry');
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
    $('.deck-name').textContent = '';
    $('#question').textContent = $('#progress').textContent = draw.querySelector('span').textContent = '';
    refresh();
  };
  draw.onclick = () => deal(level, Boolean(data));
  card.onclick = draw.onclick;
})();
