'use strict';
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const storage = {
    read(key) { try { return localStorage.getItem(key) } catch { return null } },
    write(key, value) { try { localStorage.setItem(key, value) } catch {} }
  };
  const onlinePage = /^https?:$/.test(location.protocol) && !['localhost','127.0.0.1','[::1]','0.0.0.0'].includes(location.hostname);
  const telegram = $('.intro a').href;
  const pageURL = onlinePage ? location.origin + location.pathname : telegram;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const toast = $('.toast');
  let toastTimer;
  function notice(message) {
    clearTimeout(toastTimer);
    ($('dialog[open]') || document.body).append(toast);
    toast.textContent = message;
    toast.classList.add('show');
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }
  async function copy(value, message) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const field = document.createElement('textarea');
      field.value = value;
      field.style.cssText = 'position:fixed;inset:0;opacity:0;pointer-events:none';
      const previous = document.activeElement;
      ($('dialog[open]') || document.body).append(field);
      field.focus();
      field.select();
      let copied = false;
      try { copied = document.execCommand('copy') } catch {}
      field.remove();
      previous?.focus({preventScroll:true});
      if (!copied) {
        window.prompt('Скопируй вручную', value);
        return;
      }
    }
    notice(message);
  }
  all('[data-copy]').forEach(button => button.onclick = () => {
    const value = button.dataset.copy;
    copy(value, value.startsWith('https:') ? 'Ссылка скопирована' : 'Ник скопирован · ' + value);
  });
  function select(button) {
    for (const other of button.parentElement.children) {
      other.setAttribute('aria-pressed', String(other === button));
    }
  }
  all('[data-filter]').forEach(button => button.onclick = () => {
    select(button);
    const filter = button.dataset.filter;
    for (const card of all('.card')) {
      card.hidden = filter !== 'all' && card.dataset.group !== filter;
      if (!card.hidden && !reduced.matches)
        card.animate([{opacity:.55, transform:'translateY(5px)'}, {opacity:1,transform:'none'}], {duration:200});
    }
  });
  const light = () => document.documentElement.dataset.theme === 'light';
  function themeLabel() {
    const label = light() ? 'Включить тёмную тему' : 'Включить светлую тему';
    $('#theme').title = label;
    $('#theme').setAttribute('aria-label', label);
    $('meta[name=theme-color]').content = light() ? '#f4f9f6' : '#0a1110';
  }
  function updateWidgetTheme() {
    $('#giscus iframe')?.contentWindow?.postMessage({
      giscus: {setConfig:{theme: light() ? 'light' : 'dark'}}
    }, 'https://giscus.app');
  }
  themeLabel();
  $('#theme').onclick = () => {
    const next = light() ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    storage.write('dasimba-theme',next);
    themeLabel();
    updateWidgetTheme();
  };
  for (const [i,[x,y]] of [[4,28],[39,17],[44,64],[52,38],[58,84],[83,10],[28,92],[34,68],[96,53],[51,72],[16,8],[66,23]].entries()) {
    const dot = document.createElement('i');
    dot.style.cssText = 'left:'+x+'%;top:'+y+'%;animation-delay:-'+i*1.35+'s;animation-duration:'+(5+i%4)+'s';
    $('.lights').append(dot);
  }
  const menu = $('#menu'), nav = $('#nav');
  function toggleMenu(visible) {
    nav.classList.toggle('visible',visible);
    menu.setAttribute('aria-expanded', String(visible));
  }
  menu.onclick = () => toggleMenu(!nav.classList.contains('visible'));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('focusin',event => {
    if (!nav.contains(event.target) && !menu.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('keydown',event => {
    if (event.key === 'Escape' && nav.classList.contains('visible')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  all('[data-open]').forEach(button => button.onclick = () => {
    const dialog = $('#'+button.dataset.open);
    if (dialog.id === 'art') {
      $('#art img').src = $('#art a').href = $('.scene').src;
    }
    if (dialog.id === 'share') prepareShare();
    if (nav.contains(button) && menu.offsetWidth) menu.focus();
    toggleMenu(false);
    toast.classList.remove('show');
    dialog.showModal();
  });
  all('dialog').forEach(dialog => {
    $('.close', dialog).onclick = () => dialog.close();
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      toast.classList.remove('show');
      document.body.append(toast);
    });
  });
  function prepareShare() {
    $('#address').value = pageURL;
    $('#share-info').textContent = onlinePage ? 'Поделись ссылкой на сайт' : 'В локальной версии можно поделиться моим Telegram';
    $('#native').hidden = !navigator.share;
    if (!$('#qr').hasChildNodes() && typeof qrcode === 'function') {
      try {
        const code = qrcode(0,'M');
        code.addData(pageURL);
        code.make();
        $('#qr').innerHTML = code.createSvgTag({cellSize:6, scalable:true, title:'QR-код ссылки'});
      } catch {
        $('#qr').hidden = true;
      }
    }
  }
  $('#address').onclick = event => event.currentTarget.select();
  $('#copy-address').onclick = () => copy(pageURL,'Ссылка скопирована');
  $('#native').onclick = async () => {
    try { await navigator.share({title:'Дасимба', url:pageURL}) }
    catch (error) { if (error.name !== 'AbortError') notice('Можно скопировать ссылку вручную') }
  };

  // У каждого режима свой рекорд. Ключ классики тот же, что на старом сайте.
  const game = $('#game'), field = $('.field'), target = $('#target'), panel = $('.field .cover');
  const records = {
    classic: Math.max(0,parseInt(storage.read('zab_best'),10)||0),
    sprint: Math.max(0,parseInt(storage.read('das_sprint_best'),10)||0)
  };
  let mode = 'classic', state = 'idle', score = 0, lives = 3, combo = 0;
  let timeLeft = 30000, endAt, nextJump, loop, startBest, flash;
  const sprint = () => mode === 'sprint';
  const now = () => performance.now();
  function showStats() {
    $('#score').textContent = score;
    $('#best').textContent = records[mode];
    $('#limit').classList.toggle('hearts', !sprint());
    $('#limit').textContent = sprint() ? Math.ceil(timeLeft/1000) + ' с' : '♥'.repeat(lives) + '♡'.repeat(3-lives);
    $('#limit').setAttribute('aria-label',sprint() ? 'Секунд осталось '+ Math.ceil(timeLeft/1000) : 'Жизней осталось '+lives);
    if (records.classic || records.sprint)
      $('#best-label').textContent = 'Рекорды · ' + records.classic + ' / ' + records.sprint;
  }
  function setState(next) {
    state = next;
    const running = next === 'running', paused = next === 'paused';
    clearInterval(loop);
    panel.hidden = running;
    target.hidden = !running;
    $('#pause').hidden = !running;
    $('#restart').hidden = !paused;
    for (const button of all('[data-mode]')) button.disabled = running || paused;
    if (!running) {
      $('#result').textContent = next === 'over' ? (score > startBest ? 'Новый рекорд!' : 'Игра окончена') : paused ? 'Пауза' : '';
      $('#rules').textContent = next === 'over' ? 'Твой счёт — '+score : paused ? 'Счёт сохранён до продолжения игры.' :
        sprint() ? 'Лови волка 30 секунд. Промах сбивает серию, но игра продолжается.' :
        'Нажимай на волка. После трёх промахов игра закончится.';
      $('#start').textContent = paused ? 'Продолжить' : next === 'over' ? 'Ещё раз' : 'Начать';
    }
    showStats();
  }
  function reset() {
    score = combo = 0;
    lives = 3;
    timeLeft = 30000;
    field.classList.remove('miss');
    all('.points').forEach(node => node.remove());
    setState('idle');
  }
  function moveTarget() {
    const w = field.clientWidth-target.offsetWidth-12, h = field.clientHeight-target.offsetHeight-12;
    const lastX = target.offsetLeft, lastY = target.offsetTop;
    let x,y;
    for (let i=0; i<10; i++) {
      x = 6+Math.random()*w; y = 6+Math.random()*h;
      if (Math.hypot(x-lastX,y-lastY)>Math.min(105,w*.35)) break;
    }
    target.style.left = x+'px';
    target.style.top = y+'px';
    target.classList.toggle('gold',Math.random()<.12);
    nextJump = now() + Math.max(550, 1190-score*12);
    if (!reduced.matches) target.animate([{transform:'scale(.76)'},{transform:'scale(1)'}],{duration:140});
  }
  // Расчёт времени не зависит от скорости обновления экрана.
  function expired() {
    if (!sprint()) return false;
    const previous = Math.ceil(timeLeft/1000);
    timeLeft = Math.max(0,endAt-now());
    if (timeLeft <= 0) { setState('over'); return true }
    if (previous !== Math.ceil(timeLeft/1000)) showStats();
    return false;
  }
  function start() {
    if (state !== 'paused') {
      reset();
      startBest = records[mode];
    }
    endAt = now() + timeLeft;
    setState('running');
    moveTarget();
    loop = setInterval(() => { if (!expired() && now() >= nextJump) moveTarget() }, 40);
  }
  function pause() {
    if (state === 'running' && !expired()) setState('paused');
  }
  field.addEventListener('click',event => {
    if (state !== 'running' || panel.contains(event.target) || expired()) return;
    if (target.contains(event.target)) {
      combo++;
      const gain = (target.classList.contains('gold') ? 3 : 1) + Math.floor(combo/5);
      score += gain;
      if (score > records[mode]) {
        records[mode] = score;
        storage.write(sprint()?'das_sprint_best':'zab_best',String(score));
      }
      const pts = document.createElement('span');
      pts.className = 'points';
      pts.style.left = target.offsetLeft+12+'px';
      pts.style.top = target.offsetTop+8+'px';
      pts.textContent = '+'+gain;
      field.append(pts);
      setTimeout(()=>pts.remove(),660);
    } else {
      combo = 0;
      field.classList.add('miss');
      clearTimeout(flash);
      flash = setTimeout(()=>field.classList.remove('miss'),180);
      if (!sprint() && --lives === 0) { setState('over'); return }
    }
    showStats();
    moveTarget();
  });
  all('[data-mode]').forEach(button => button.onclick = () => {
    select(button);
    mode = button.dataset.mode;
    reset();
  });
  $('#start').onclick = start;
  $('#pause').onclick = pause;
  $('#restart').onclick = () => {reset();start()};
  window.addEventListener('resize',pause);
  game.addEventListener('close',reset);
  reset();

  // Камера включается только по нажатию. При закрытии диалога теряем
  // доступ и к потоку, и к сделанному снимку.
  const mirror = $('#mirror'), video = $('video'), photo = $('#photo');
  const promptText = $('#mirror-status').textContent;
  let requestID = 0, filter = 'none';
  function stopCamera() {
    requestID++;
    video.srcObject?.getTracks().forEach(track => track.stop());
    video.srcObject = null;
    video.hidden = $('#live').hidden = $('#effects').hidden = true;
    $('#enable').disabled = false;
  }
  function idleMirror(message = promptText) {
    stopCamera();
    $('#review').hidden = photo.hidden = true;
    photo.removeAttribute('src');
    $('#save').removeAttribute('href');
    $('.viewer .cover').hidden = false;
    $('#mirror-status').textContent = message;
  }
  async function enable() {
    idleMirror();
    const id = requestID;
    if (!navigator.mediaDevices?.getUserMedia) {
      idleMirror(window.isSecureContext ? 'В этом браузере нет доступа к камере.' : 'Для камеры открой сайт через HTTPS или localhost.');
      return;
    }
    $('#enable').disabled = true;
    $('#mirror-status').textContent = 'Разреши доступ к камере в браузере.';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {facingMode:'user',width:{ideal:1280},height:{ideal:960}},audio:false
      });
      if (id !== requestID || !mirror.open || document.hidden) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      stream.getVideoTracks()[0].addEventListener('ended',() => {
        if (id === requestID) idleMirror('Камера отключена.');
      });
      video.srcObject = stream;
      video.hidden = false;
      await video.play();
      if (id !== requestID) return;
      $('.viewer .cover').hidden = true;
      $('#effects').hidden = $('#live').hidden = false;
    } catch (error) {
      if (id !== requestID) return;
      const errors = {
        NotAllowedError:'Доступ закрыт. Разреши камеру в настройках сайта и попробуй снова.',
        NotFoundError:'Не вижу камеру. Подключи её и попробуй снова.',
        NotReadableError:'Проверь, не занята ли камера другой программой.'
      };
      idleMirror(errors[error.name] || 'Не получилось включить камеру. Попробуй ещё раз.');
    }
  }
  function chooseEffect(button) {
    select(button);
    video.style.filter = filter = button.dataset.effect;
  }
  all('[data-effect]').forEach(button => button.onclick = () => chooseEffect(button));
  $('#shoot').onclick = () => {
    if (!video.videoWidth || !video.videoHeight) { notice('Камера ещё запускается'); return }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.translate(canvas.width,0);
    ctx.scale(-1,1);
    ctx.filter = filter;
    ctx.drawImage(video,0,0);
    photo.src = $('#save').href = canvas.toDataURL('image/jpeg',.94);
    stopCamera();
    $('#review').hidden = photo.hidden = false;
  };
  if (!('filter' in document.createElement('canvas').getContext('2d'))) {
    for (const button of all('[data-effect]')) button.disabled = true;
    $('#effects').hidden = true;
    $('#effects').style.display = 'none';
    $('.selfie small').textContent = 'Сделай селфи';
  }
  $('#enable').onclick = $('#again').onclick = enable;
  $('#stop').onclick = () => idleMirror('Камера выключена.');
  mirror.addEventListener('close',() => {
    idleMirror();
    chooseEffect($('[data-effect=none]'));
  });
  function background() {
    pause();
    if (mirror.open && photo.hidden) idleMirror('Камера выключена.');
  }
  document.addEventListener('visibilitychange',() => {if (document.hidden) background()});
  window.addEventListener('pagehide',background);

  // Прежняя категория и привязка обсуждений по пути страницы.
  const box = $('#giscus'), load = $('#load'), status = $('#status');
  let loading = false, timer;
  function commentsFailed() {
    clearTimeout(timer);
    loading = false;
    box.replaceChildren();
    $('.comment-info').hidden = false;
    status.textContent = 'Комментарии не загрузились. Можно открыть обсуждения на GitHub.';
    load.textContent = 'Повторить';
    load.disabled = false;
  }
  function showComments() {
    if (loading) return;
    loading = true;
    load.disabled = true;
    status.textContent = 'Загружаю комментарии…';
    const script = document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.crossOrigin = 'anonymous';
    script.async = true;
    Object.assign(script.dataset,{
      repo:'usd8261-blip/usd8261-blip.github.io',repoId:'R_kgDOVXC_iw',
      category:'Announcements',categoryId:'DIC_kwDOVXC_i84DJw-t',
      mapping:'pathname',strict:'0',reactionsEnabled:'1',emitMetadata:'1',
      inputPosition:'top',theme:light()?'light':'dark',lang:'ru',loading:'eager'
    });
    script.onerror = commentsFailed;
    timer = setTimeout(commentsFailed,20000);
    box.append(script);
  }
  window.addEventListener('message',event => {
    if (event.origin !== 'https://giscus.app' || event.source !== $('#giscus iframe')?.contentWindow) return;
    const data = event.data?.giscus;
    if (!data) return;
    if (data.resizeHeight || data.discussion) {
      clearTimeout(timer);
      $('.comment-info').hidden = true;
    }
  });
  if (onlinePage) {
    load.onclick = showComments;
    if (location.hash === '#comments' || new URLSearchParams(location.search).has('giscus')) showComments();
    $('a[href="#comments"]').addEventListener('click',showComments);
    fetch('https://tally.yuki.sh/hits/dasimba-site@dasimba/home.json',{referrerPolicy:'no-referrer'})
      .then(response => {if (response.ok) return response.json()})
      .then(data => {
        const value = Number(data?.visit);
        if (!Number.isSafeInteger(value) || value < 0) return;
        $('#views span').textContent = value.toLocaleString('ru-RU');
        $('#views').title = 'Просмотры сайта';
        $('#views').hidden = false;
      }).catch(() => {});
  } else {
    status.textContent = 'В локальной версии комментарии можно посмотреть на GitHub.';
    load.hidden = true;
  }
  $('#year').textContent = new Date().getFullYear();
})();

