/* Qazaq Art & Cinema — логика сайта (Vanilla JS, без библиотек) */
(function () {
  'use strict';

  const { films, filters, directors, musicians, galleries, quiz, links, authors } = window.QAC;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  // Экранирование текста перед вставкой в HTML
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const VIEWS = ['home', 'top10', 'people', 'galleries', 'quiz'];
  const TITLES = {
    home: 'Qazaq Art & Cinema — кино, музыка и искусство Казахстана',
    top10: 'Топ-10 фильмов — Qazaq Art & Cinema',
    people: 'Режиссёры и музыка — Qazaq Art & Cinema',
    galleries: 'Арт-галереи — Qazaq Art & Cinema',
    quiz: 'Кино-тест — Qazaq Art & Cinema',
  };
  const CITY = { almaty: 'Алматы', astana: 'Астана' };

  /* ================= Мой список (Watchlist) ================= */
  const STORE_KEY = 'qac-watchlist';
  let watchlist = [];
  try { watchlist = JSON.parse(localStorage.getItem(STORE_KEY)) || []; } catch (e) { watchlist = []; }

  const saveList = () => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(watchlist)); } catch (e) { /* приватный режим — работаем без сохранения */ }
  };
  const inList = (key) => watchlist.includes(key);

  function toggleList(key) {
    if (inList(key)) watchlist = watchlist.filter((k) => k !== key);
    else watchlist.push(key);
    saveList();
    syncListUI(true);
  }

  function addBtn(key, extraClass = '') {
    const on = inList(key);
    return `<button type="button" class="btn btn-ghost btn-small add-btn ${extraClass}" data-key="${key}" aria-pressed="${on}">${on ? '✓ В списке' : '+ В список просмотра'}</button>`;
  }

  function syncListUI(bump) {
    const count = $('#watchCount');
    count.textContent = watchlist.length;
    $('#watchOpen').setAttribute('aria-label', `Мой список: ${watchlist.length}`);
    if (bump) {
      count.classList.remove('bump');
      void count.offsetWidth; // перезапуск анимации
      count.classList.add('bump');
    }
    $$('.add-btn').forEach((b) => {
      const on = inList(b.dataset.key);
      b.setAttribute('aria-pressed', on);
      b.textContent = on ? '✓ В списке' : '+ В список просмотра';
    });
    if ($('#drawer').open) renderDrawer();
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('.add-btn');
    if (b) toggleList(b.dataset.key);
  });

  /* ================= Роутинг по вкладкам (#hash) ================= */
  function route() {
    const hash = decodeURIComponent(location.hash.slice(1)) || 'home';
    let view = hash;
    let anchor = null;

    if (!VIEWS.includes(hash)) {
      anchor = document.getElementById(hash);
      const parent = anchor && anchor.closest('[data-view]');
      view = parent ? parent.dataset.view : 'home';
    }

    $$('[data-view]').forEach((s) => { s.hidden = s.dataset.view !== view; });
    $$('[data-nav]').forEach((a) => {
      if (a.dataset.nav === view) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    document.title = TITLES[view];

    if (anchor) {
      anchor.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
      // Переносим фокус на заголовок раздела, чтобы скринридер объявил смену вкладки
      if (route.ready) {
        const h = $(`#view-${view} h1`);
        if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
      }
    }
    // Видимая ссылка в мобильной навигации
    const cur = $(`[data-nav="${view}"]`);
    const nav = $('.nav');
    if (cur && nav.scrollWidth > nav.clientWidth) {
      nav.scrollLeft = cur.offsetLeft - (nav.clientWidth - cur.offsetWidth) / 2;
    }
    route.ready = true;
  }
  window.addEventListener('hashchange', route);

  /* ================= Главная ================= */
  function renderHero() {
    const pick = ['tulpan', 'ayka', 'qaitadan'].map((id) => films.find((f) => f.id === id));
    $('#heroPosters').innerHTML = pick.map((f) => `<img src="${f.img}" alt="" width="200" height="300">`).join('');
  }

  /* ================= Топ-10 ================= */
  let filmFilter = 'all';

  function renderFilmFilters() {
    $('#filmFilters').innerHTML = filters.map((f) => {
      const n = f.id === 'all' ? films.length : films.filter((x) => x.cats.includes(f.id)).length;
      return `<button type="button" class="chip" data-filter="${f.id}" aria-pressed="${f.id === filmFilter}">${esc(f.label)}<span class="n">${n}</span></button>`;
    }).join('');
  }

  function renderFilms() {
    const list = films.filter((f) => filmFilter === 'all' || f.cats.includes(filmFilter));
    $('#filmGrid').innerHTML = list.map((f) => `
      <li class="film" data-rank="${f.rank}">
        <div class="film-poster">
          <img src="${f.img}" alt="Постер фильма «${esc(f.title)}»" loading="lazy" width="300" height="450">
          <span class="rank" aria-hidden="true">${f.rank}</span>
          <span class="imdb"><span class="sr-only">Рейтинг </span>IMDb ${f.imdb.toFixed(1)}</span>
        </div>
        <div class="film-body">
          <h3 class="film-title"><span class="sr-only">Место ${f.rank}: </span>${esc(f.title)}</h3>
          <p class="film-meta">${f.year}, реж. ${esc(f.director)}</p>
          <span class="genre">${esc(f.genre)}</span>
          <p class="film-award">${esc(f.award)}</p>
          <div class="film-actions">
            <button type="button" class="btn btn-gold btn-small" data-trailer="${f.id}">Смотреть трейлер</button>
            ${addBtn('film:' + f.id)}
          </div>
        </div>
      </li>`).join('');
    const label = filters.find((x) => x.id === filmFilter).label;
    $('#filmStatus').textContent = `${label}: показано фильмов — ${list.length}`;
  }

  $('#filmFilters').addEventListener('click', (e) => {
    const b = e.target.closest('[data-filter]');
    if (!b) return;
    filmFilter = b.dataset.filter;
    $$('#filmFilters .chip').forEach((c) => c.setAttribute('aria-pressed', c === b));
    renderFilms();
  });

  /* ================= Модальное окно ================= */
  const modal = $('#modal');
  let lastFocus = null;

  function openModal(html) {
    lastFocus = document.activeElement;
    $('#modalBody').innerHTML = html;
    modal.showModal();
  }
  modal.addEventListener('close', () => {
    $('#modalBody').innerHTML = ''; // удаляем iframe — видео останавливается
    if (lastFocus) lastFocus.focus();
  });

  const ytLink = (id) => `https://www.youtube.com/watch?v=${id}`;

  // YouTube требует знать адрес сайта (Referer). У страницы, открытой как файл (file://),
  // адреса нет — плеер показывает «Ошибку 153». Поэтому для file:// выводим подсказку и ссылку.
  const isFile = location.protocol === 'file:';

  function videoBlock(id, title) {
    if (isFile) {
      return `<div class="video video-off">
        <p>Встроенное видео работает, когда сайт открыт по адресу http(s), например после публикации в Azure.
        Сейчас страница открыта как файл с компьютера.</p>
        <a class="btn btn-gold" href="${ytLink(id)}" target="_blank" rel="noopener">Смотреть на YouTube</a>
      </div>`;
    }
    const src = `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&origin=${encodeURIComponent(location.origin)}`;
    return `<div class="video"><iframe src="${src}" title="${esc(title)}" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
  }

  function openTrailer(id) {
    const f = films.find((x) => x.id === id);
    openModal(`
      ${videoBlock(f.youtube, `Трейлер фильма «${f.title}»`)}
      <div class="modal-text">
        <h2 id="modalTitle">#${f.rank} ${esc(f.title)}</h2>
        <p class="modal-meta">${f.year}, ${esc(f.genre.toLowerCase())}, реж. ${esc(f.director)}. IMDb ${f.imdb.toFixed(1)}</p>
        <p>${esc(f.synopsis)}</p>
        <div class="modal-foot">
          ${addBtn('film:' + f.id)}
          <a class="yt" href="${ytLink(f.youtube)}" target="_blank" rel="noopener">Видео не запускается? Открыть на YouTube</a>
        </div>
      </div>`);
  }

  function openClip(i) {
    const m = musicians[i];
    openModal(`
      ${videoBlock(m.youtube, `${m.name} — ${m.track}`)}
      <div class="modal-text">
        <h2 id="modalTitle">${esc(m.name)}</h2>
        <p class="modal-meta">${esc(m.genre)}. Трек: ${esc(m.track)}</p>
        <div class="modal-foot"><a class="yt" href="${ytLink(m.youtube)}" target="_blank" rel="noopener">Видео не запускается? Открыть на YouTube</a></div>
      </div>`);
  }

  function openGallery(id) {
    const g = galleries.find((x) => x.id === id);
    openModal(`
      <img class="modal-img" src="${g.img}" alt="${esc(g.name)}">
      <div class="modal-text">
        <h2 id="modalTitle">${esc(g.name)}</h2>
        <p class="modal-meta">${esc(g.address)}. ${esc(g.hours)}</p>
        <p>${esc(g.about)}</p>
        <p><strong>Художники:</strong> ${g.artists.map(esc).join(', ')}</p>
        <div class="modal-foot">
          ${addBtn('gallery:' + g.id)}
          <a class="yt" href="${g.url}" target="_blank" rel="noopener">Текущие выставки на сайте площадки</a>
        </div>
      </div>`);
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-trailer]');
    if (t) return openTrailer(t.dataset.trailer);
    const c = e.target.closest('[data-clip]');
    if (c) return openClip(+c.dataset.clip);
    const g = e.target.closest('[data-gallery]');
    if (g) return openGallery(g.dataset.gallery);
    const close = e.target.closest('[data-close]');
    if (close) close.closest('dialog').close();
  });

  // Клик по затемнению вокруг окна закрывает его
  $$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));

  /* ================= Режиссёры и музыка ================= */
  function renderPeople() {
    $('#directorGrid').innerHTML = directors.map((d) => `
      <li class="person">
        <img src="${d.img}" alt="${esc(d.name)}" loading="lazy" width="88" height="112">
        <div>
          <h3>${esc(d.name)}</h3>
          <p class="person-style">${esc(d.style)}</p>
          <p class="person-works">Работы: ${d.works.map(esc).join(', ')}</p>
        </div>
      </li>`).join('');

    $('#musicGrid').innerHTML = musicians.map((m, i) => `
      <li>
        <button type="button" class="track" data-clip="${i}" aria-label="Смотреть клип: ${esc(m.name)} — ${esc(m.track)}">
          <span class="track-cover">
            <img src="${m.img}" alt="" loading="lazy" width="300" height="300">
            <span class="play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg></span>
          </span>
          <span class="track-name">${esc(m.name)}</span>
          <span class="track-genre">${esc(m.genre)}</span>
          <span class="track-song">${esc(m.track)}</span>
        </button>
      </li>`).join('');
  }

  /* ================= Галереи ================= */
  let cityFilter = 'all';
  const cityOptions = [{ id: 'all', label: 'Все пространства' }, { id: 'almaty', label: 'Алматы' }, { id: 'astana', label: 'Астана' }];

  function renderCityFilters() {
    $('#cityFilters').innerHTML = cityOptions.map((c) => {
      const n = c.id === 'all' ? galleries.length : galleries.filter((g) => g.city === c.id).length;
      return `<button type="button" class="chip" data-city="${c.id}" aria-pressed="${c.id === cityFilter}">${c.label}<span class="n">${n}</span></button>`;
    }).join('');
  }

  function renderGalleries() {
    const list = galleries.filter((g) => cityFilter === 'all' || g.city === cityFilter);
    $('#galGrid').innerHTML = list.map((g) => `
      <li class="gal">
        <img src="${g.img}" alt="${esc(g.name)}" loading="lazy" width="640" height="400">
        <div class="gal-body">
          <span class="gal-city">${CITY[g.city]}</span>
          <h3>${esc(g.name)}</h3>
          <dl class="gal-info">
            <dt>Адрес</dt><dd>${esc(g.address)}</dd>
            <dt>Часы</dt><dd>${esc(g.hours)}</dd>
          </dl>
          <p class="gal-artists">${g.artists.map(esc).join(', ')}</p>
          <div class="gal-actions">
            <button type="button" class="btn btn-gold btn-small" data-gallery="${g.id}">Подробнее о выставках</button>
            ${addBtn('gallery:' + g.id)}
          </div>
        </div>
      </li>`).join('');
    $('#galStatus').textContent = `Показано пространств: ${list.length}`;
  }

  $('#cityFilters').addEventListener('click', (e) => {
    const b = e.target.closest('[data-city]');
    if (!b) return;
    cityFilter = b.dataset.city;
    $$('#cityFilters .chip').forEach((c) => c.setAttribute('aria-pressed', c === b));
    renderGalleries();
  });

  /* ================= Панель «Мой список» ================= */
  const drawer = $('#drawer');

  function renderDrawer() {
    const fl = watchlist.filter((k) => k.startsWith('film:')).map((k) => films.find((f) => 'film:' + f.id === k)).filter(Boolean);
    const gl = watchlist.filter((k) => k.startsWith('gallery:')).map((k) => galleries.find((g) => 'gallery:' + g.id === k)).filter(Boolean);
    const removeIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

    if (!fl.length && !gl.length) {
      $('#drawerBody').innerHTML = `
        <div class="wl-empty">
          <p>Здесь будут фильмы и выставки, которые вы отложили. Нажмите «+ В список просмотра» на карточке фильма или галереи.</p>
          <a class="btn btn-gold" href="#top10" data-close>Выбрать фильм</a>
        </div>`;
      return;
    }
    const item = (key, img, title, sub) => `
      <li class="wl-item">
        <img src="${img}" alt="">
        <div><div class="wl-title">${esc(title)}</div><div class="wl-sub">${esc(sub)}</div></div>
        <button type="button" class="wl-remove" data-remove="${key}" aria-label="Убрать «${esc(title)}» из списка">${removeIcon}</button>
      </li>`;
    $('#drawerBody').innerHTML =
      (fl.length ? `<h3 class="wl-group">Фильмы (${fl.length})</h3><ul>${fl.map((f) => item('film:' + f.id, f.img, f.title, `${f.year}, ${f.director}`)).join('')}</ul>` : '') +
      (gl.length ? `<h3 class="wl-group">Выставки и галереи (${gl.length})</h3><ul>${gl.map((g) => item('gallery:' + g.id, g.img, g.name, CITY[g.city])).join('')}</ul>` : '');
  }

  $('#watchOpen').addEventListener('click', () => { renderDrawer(); drawer.showModal(); });
  $('#drawerBody').addEventListener('click', (e) => {
    const r = e.target.closest('[data-remove]');
    if (!r) return;
    toggleList(r.dataset.remove);
    const next = $('#drawerBody .wl-remove') || $('#drawer [data-close]');
    if (next) next.focus();
  });

  /* ================= Кино-тест ================= */
  let qi = 0, score = 0;

  function renderQuiz() {
    const box = $('#quiz');
    if (qi >= quiz.length) {
      const verdict = score >= 7 ? 'Вы настоящий знаток. Посмотрите «Уроки гармонии», если ещё не видели.'
        : score >= 4 ? 'Хорошая база. Начните с «Тюльпана» и «Айки» из Топ-10.'
        : 'Отличный повод познакомиться. Откройте Топ-10 и начните с первого места.';
      box.innerHTML = `
        <div class="quiz-result">
          <p class="quiz-score">${score}/${quiz.length}</p>
          <p>${verdict}</p>
          <div class="cta-row">
            <a class="btn btn-gold" href="#top10">Открыть Топ-10 фильмов</a>
            <button type="button" class="btn btn-ghost" id="quizRestart">Пройти ещё раз</button>
          </div>
        </div>`;
      $('#quizRestart').addEventListener('click', () => { qi = 0; score = 0; renderQuiz(); $('#quiz .opt').focus(); });
      return;
    }
    const q = quiz[qi];
    box.innerHTML = `
      <p class="quiz-progress">Вопрос ${qi + 1} из ${quiz.length}</p>
      <div class="quiz-bar" aria-hidden="true"><span style="width:${(qi / quiz.length) * 100}%"></span></div>
      <h2 class="quiz-q" id="quizQ">${esc(q.q)}</h2>
      <div class="quiz-options" role="group" aria-labelledby="quizQ">
        ${q.a.map((a, i) => `<button type="button" class="opt" data-opt="${i}">${esc(a)}</button>`).join('')}
      </div>
      <p class="quiz-feedback" aria-live="polite"></p>`;
  }

  $('#quiz').addEventListener('click', (e) => {
    const b = e.target.closest('[data-opt]');
    if (!b || b.disabled) return;
    const q = quiz[qi];
    const pick = +b.dataset.opt;
    const opts = $$('#quiz .opt');
    opts.forEach((o) => { o.disabled = true; });
    opts[q.ok].classList.add('is-right');
    const fb = $('#quiz .quiz-feedback');
    if (pick === q.ok) { score++; fb.textContent = 'Верно!'; }
    else { b.classList.add('is-wrong'); fb.textContent = `Неверно. Правильный ответ: ${q.a[q.ok]}.`; }
    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'btn btn-gold quiz-next';
    next.textContent = qi + 1 < quiz.length ? 'Следующий вопрос' : 'Узнать результат';
    next.addEventListener('click', () => { qi++; renderQuiz(); const f = $('#quiz .opt') || $('#quiz .btn'); if (f) f.focus(); });
    $('#quiz').appendChild(next);
    next.focus();
  });

  /* ================= Подвал ================= */
  function renderFooter() {
    $('#footerLinks').innerHTML = links.map((l) => `<li><a href="${l.url}" target="_blank" rel="noopener">${esc(l.label)}</a></li>`).join('');
    $('#footerAuthors').innerHTML = authors.names.map((n) => `<li>${esc(n)}</li>`).join('');
    $('#footerMeta').textContent = [authors.group && `Группа ${authors.group}`, `Дисциплина «${authors.discipline}»`, authors.year].filter(Boolean).join(', ');
  }

  /* ================= Старт ================= */
  renderHero();
  renderFilmFilters();
  renderFilms();
  renderPeople();
  renderCityFilters();
  renderGalleries();
  renderQuiz();
  renderFooter();
  syncListUI(false);
  route();
})();
