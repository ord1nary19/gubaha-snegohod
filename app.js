(() => {
  'use strict';

  const STORAGE_KEY = 'gubaha_snegohod_cfg_v1';
  const ADMIN_PIN = '5959';

  const DEFAULT_CONFIG = {
    brandName: 'ЭСКАРП · Губаха',
    startAddr: 'Старт: ул. Тюленина, 32',
    startAddrShort: 'ул. Тюленина, 32',
    phoneDisplay: '8 952 646-24-24',
    phoneHref: 'tel:+79526462424',
    tgUrl: 'https://t.me/+79526462424',
    vkUrl: 'https://vk.com/club212830117',
    tour1: 3000,
    pass1: 500,
    tour2: 6000,
    pass2: 1000,
    tour3: 7900,
    pass3: 1000
  };

  function loadConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return { ...DEFAULT_CONFIG, ...saved };
    } catch {
      return { ...DEFAULT_CONFIG };
    }
  }

  let config = loadConfig();

  function rub(n) {
    return `${Number(n).toLocaleString('ru-RU')} ₽`;
  }

  function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.hidden = false;
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => {
      toast.hidden = true;
    }, 3400);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    }
  }

  function applyConfig() {
    document.querySelectorAll('[data-bind]').forEach((el) => {
      const k = el.getAttribute('data-bind');
      if (config[k]) el.textContent = config[k];
    });
    document.querySelectorAll('[data-bind-price]').forEach((el) => {
      const k = el.getAttribute('data-bind-price');
      if (config[k] != null) {
        const prefix = k.startsWith('pass') ? '+' : '';
        el.textContent = `${prefix}${rub(config[k])}`;
      }
    });
    const heroPrice = document.querySelector('[data-price="tour1"]');
    if (heroPrice) heroPrice.textContent = `от ${rub(config.tour1)}`;

    const cleanDigits = config.phoneDisplay.replace(/\D/g, '');
    const telHref = cleanDigits ? `tel:+${cleanDigits.startsWith('8') ? '7' + cleanDigits.slice(1) : cleanDigits}` : config.phoneHref;
    document.querySelectorAll('.js-phone-link').forEach((a) => a.setAttribute('href', telHref));
    document.querySelectorAll('.js-tg-link').forEach((a) => a.setAttribute('href', config.tgUrl));
    document.querySelectorAll('.js-vk-link').forEach((a) => a.setAttribute('href', config.vkUrl));
  }

  /* ---------------- MOBILE MENU ---------------- */
  const burgerBtn = document.getElementById('burgerBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  if (burgerBtn && mobileMenu) {
    burgerBtn.addEventListener('click', () => {
      const hidden = mobileMenu.hasAttribute('hidden');
      if (hidden) {
        mobileMenu.removeAttribute('hidden');
        burgerBtn.setAttribute('aria-expanded', 'true');
      } else {
        mobileMenu.setAttribute('hidden', '');
        burgerBtn.setAttribute('aria-expanded', 'false');
      }
    });
    mobileMenu.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        mobileMenu.setAttribute('hidden', '');
        burgerBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------------- INTERACTIVE ROUTE EXPLORER ---------------- */
  const ALL_WAYPOINTS = {
    start: {
      title: 'Старт: ул. Тюленина, 32',
      short: 'Инструктаж, знакомство с техникой и выезд',
      metric: 'Точка старта и финиша',
      img: 'pov-trail.jpg',
      desc: 'Встречаемся на базе, проводим короткий понятный инструктаж по управлению, подбираем комфортный темп и выдвигаемся в сторону хребта Рудянский спой.',
      tag: 'Права не требуются · сопровождение гида'
    },
    crest: {
      title: 'Гора Крестовая · Хребет Рудянский спой',
      short: 'Главная вершина Губахи (471,3 м)',
      metric: 'Высота 471,3 м над уровнем моря',
      img: 'hero-crest.jpg',
      desc: 'Одна из самых живописных вершин Западного Урала, символ города Губахи и крупнейшего горнолыжного центра. Останавливаемся на панорамной точке для потрясающих фото.',
      tag: 'Входит во все 3 маршрута'
    },
    forest: {
      title: 'Сказочный заснеженный лес',
      short: 'Снегоходная трасса среди елей в снегу',
      metric: 'Уральская тайга · зимний тоннель',
      img: 'pov-trail.jpg',
      desc: 'Едем по мягкой лесной дороге среди высоких заснеженных елей. На 2- и 3-часовых маршрутах отсюда начинается захватывающий крутой спуск в Ладейный лог.',
      tag: 'Динамичный участок с красивыми поворотами'
    },
    ladeynaya: {
      title: 'Ладейный лог и Ладейная гора',
      short: 'Скалы 20–40 м над долиной Косьвы',
      metric: 'Места съёмок «Сердца Пармы»',
      img: 'kosva-panorama.jpg',
      desc: 'Ладейный лог — крупнейший карстовый лог-суходол Пермского края (12 км). Поднимаемся к отвесным скалам Ладейной горы высотой 20–40 метров: отсюда открывается киношный вид на реку Косьву и Крестовую.',
      tag: 'Входит в 2- и 3-часовой туры'
    },
    cave: {
      title: 'Пещера Ладейная со сталагмитами',
      short: 'Просторная ледяная пещера — заходим внутрь',
      metric: 'Природные ледяные сталагмиты',
      img: 'cave-ice.jpg',
      desc: 'По желанию группы спускаемся в просторную Пещеру Ладейную, где зимой вырастают кристальные ледяные сталагмиты. Спецснаряжение не требуется — пригодится лишь фонарик.',
      tag: 'Входит в 2- и 3-часовой туры'
    },
    crater: {
      title: 'Российская пещера и Карстовая воронка',
      short: 'Грандиозный природный провал 122 × 38 м',
      metric: 'Диаметр 122 м · Глубина 38 м',
      img: 'karst-crater.jpg',
      desc: 'Проходим по Ладейному логу мимо Российской пещеры к главной точке 3-часовой экспедиции — огромной Карстовой воронке. Масштаб провала в зимней тайге впечатляет каждого. Обратно возвращаемся со спусками и подъёмами по Рудянскому хребту.',
      tag: 'Эксклюзив 3-часового тура (до 28 км)'
    }
  };

  const TOUR_ROUTES = {
    tour1: ['start', 'crest', 'forest'],
    tour2: ['start', 'crest', 'forest', 'ladeynaya', 'cave'],
    tour3: ['start', 'crest', 'forest', 'ladeynaya', 'cave', 'crater']
  };

  let expTour = 'tour2';
  let expNodeIdx = 3; // start showcasing Ладейная гора / Сердце Пармы

  const routeTrackEl = document.getElementById('routeTrack');
  const routePreviewEl = document.getElementById('routePreview');

  function renderExplorer() {
    document.querySelectorAll('#explorerTourTabs .exp-tab').forEach((btn) => {
      const active = btn.getAttribute('data-exp-tour') === expTour;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    const ids = TOUR_ROUTES[expTour];
    if (expNodeIdx >= ids.length) expNodeIdx = ids.length - 1;

    routeTrackEl.innerHTML = ids
      .map((id, i) => {
        const wp = ALL_WAYPOINTS[id];
        return `
          <button type="button" class="route-node ${i === expNodeIdx ? 'is-active' : ''}" data-nidx="${i}">
            <span class="route-node__num">${i + 1}</span>
            <div>
              <strong>${wp.title}</strong>
              <span>${wp.short}</span>
            </div>
          </button>
        `;
      })
      .join('');

    routeTrackEl.querySelectorAll('.route-node').forEach((btn) => {
      btn.addEventListener('click', () => {
        expNodeIdx = Number(btn.getAttribute('data-nidx'));
        renderExplorer();
      });
    });

    const cur = ALL_WAYPOINTS[ids[expNodeIdx]];
    routePreviewEl.innerHTML = `
      <div class="route-preview__media">
        <img src="${cur.img}" alt="${cur.title}" />
        <span class="route-preview__metric">${cur.metric}</span>
      </div>
      <div class="route-preview__body">
        <h3>${cur.title}</h3>
        <p>${cur.desc}</p>
        <div class="route-preview__foot">
          <span class="route-preview__tag">${cur.tag}</span>
          <a href="#booking" class="btn btn--accent btn--sm js-exp-book">Рассчитать этот тур →</a>
        </div>
      </div>
    `;

    routePreviewEl.querySelector('.js-exp-book').addEventListener('click', () => {
      selectCalcTour(expTour);
    });
  }

  document.querySelectorAll('#explorerTourTabs .exp-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      expTour = btn.getAttribute('data-exp-tour');
      expNodeIdx = expTour === 'tour1' ? 1 : expTour === 'tour2' ? 3 : 5;
      renderExplorer();
    });
  });

  /* ---------------- SMART CALCULATOR & BOOKING ---------------- */
  const TOUR_META = {
    tour1: { name: 'Часовой тур (до 10 км)', priceKey: 'tour1', passKey: 'pass1' },
    tour2: { name: 'Двухчасовой тур (до 18 км)', priceKey: 'tour2', passKey: 'pass2' },
    tour3: { name: 'Трёхчасовой тур (до 28 км)', priceKey: 'tour3', passKey: 'pass3' }
  };

  let calcState = {
    tour: 'tour2',
    sleds: 1,
    passengers: 0
  };

  let lastBookingText = '';

  const sledCountEl = document.getElementById('sledCount');
  const passCountEl = document.getElementById('passCount');
  const passRateHintEl = document.getElementById('passRateHint');
  const calcTotalEl = document.getElementById('calcTotal');
  const calcBreakdownEl = document.getElementById('calcBreakdown');
  const bookDateEl = document.getElementById('bookDate');

  // Default date = tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  bookDateEl.value = tomorrow.toISOString().split('T')[0];

  function updateCalculator() {
    const meta = TOUR_META[calcState.tour];
    const basePrice = Number(config[meta.priceKey]);
    const passPrice = Number(config[meta.passKey]);

    if (calcState.passengers > calcState.sleds) {
      calcState.passengers = calcState.sleds;
    }

    const total = calcState.sleds * basePrice + calcState.passengers * passPrice;

    document.querySelectorAll('#calcTourPills .tour-pill').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-tour') === calcState.tour);
    });

    sledCountEl.textContent = String(calcState.sleds);
    passCountEl.textContent = String(calcState.passengers);
    passRateHintEl.textContent = `Доплата +${rub(passPrice)} за пассажира (до ${calcState.sleds} чел., общий вес на снегоход до 150 кг)`;
    calcTotalEl.textContent = rub(total);

    const sledWord = calcState.sleds === 1 ? 'снегоход' : calcState.sleds < 5 ? 'снегохода' : 'снегоходов';
    const passPart = calcState.passengers > 0 ? ` + ${calcState.passengers} пасс. × ${rub(passPrice)}` : '';
    calcBreakdownEl.textContent = `${calcState.sleds} ${sledWord} × ${rub(basePrice)}${passPart} · ${meta.name}`;
  }

  function selectCalcTour(tourId) {
    calcState.tour = tourId;
    updateCalculator();
  }

  document.querySelectorAll('#calcTourPills .tour-pill').forEach((btn) => {
    btn.addEventListener('click', () => selectCalcTour(btn.getAttribute('data-tour')));
  });

  document.querySelectorAll('.js-pick-tour').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectCalcTour(btn.getAttribute('data-tour'));
      document.getElementById('booking').scrollIntoView({ behavior: 'smooth' });
    });
  });

  document.getElementById('sledMinus').addEventListener('click', () => {
    if (calcState.sleds > 1) {
      calcState.sleds -= 1;
      updateCalculator();
    }
  });
  document.getElementById('sledPlus').addEventListener('click', () => {
    if (calcState.sleds < 8) {
      calcState.sleds += 1;
      updateCalculator();
    }
  });
  document.getElementById('passMinus').addEventListener('click', () => {
    if (calcState.passengers > 0) {
      calcState.passengers -= 1;
      updateCalculator();
    }
  });
  document.getElementById('passPlus').addEventListener('click', () => {
    if (calcState.passengers < calcState.sleds) {
      calcState.passengers += 1;
      updateCalculator();
    } else {
      showToast('На один снегоход можно взять не более 1 пассажира (добавьте ещё снегоход)');
    }
  });

  // Phone mask
  const guestPhoneEl = document.getElementById('guestPhone');
  guestPhoneEl.addEventListener('input', (e) => {
    let d = e.target.value.replace(/\D/g, '');
    if (!d) {
      e.target.value = '';
      return;
    }
    if (d[0] === '8') d = '7' + d.slice(1);
    if (d[0] !== '7') d = '7' + d;
    d = d.slice(0, 11);
    let out = '+7';
    if (d.length > 1) out += ' (' + d.slice(1, 4);
    if (d.length >= 4) out += ') ' + d.slice(4, 7);
    if (d.length >= 7) out += '-' + d.slice(7, 9);
    if (d.length >= 9) out += '-' + d.slice(9, 11);
    e.target.value = out;
  });

  const bookingForm = document.getElementById('bookingForm');
  const bookingReady = document.getElementById('bookingReady');
  const readyPreview = document.getElementById('readyPreview');

  bookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('guestName').value.trim();
    const phone = guestPhoneEl.value.trim();
    if (!name) {
      showToast('Укажите ваше имя');
      document.getElementById('guestName').focus();
      return;
    }
    if (phone.replace(/\D/g, '').length < 11) {
      showToast('Введите корректный номер телефона');
      guestPhoneEl.focus();
      return;
    }

    const meta = TOUR_META[calcState.tour];
    const total = calcState.sleds * Number(config[meta.priceKey]) + calcState.passengers * Number(config[meta.passKey]);
    const dateVal = bookDateEl.value
      ? new Date(bookDateEl.value + 'T00:00:00').toLocaleDateString('ru-RU')
      : 'по согласованию';
    const timeVal = document.getElementById('bookTime').value;
    const notes = [];
    if (document.getElementById('optBeginner').checked) notes.push('едем впервые, спокойный темп');
    if (document.getElementById('optCave').checked && calcState.tour !== 'tour1') notes.push('заходим в Пещеру Ладейную');

    lastBookingText = [
      'Заявка на снегоходный тур в Губахе (старт Тюленина, 32):',
      `• Тур: ${meta.name}`,
      `• Снегоходов: ${calcState.sleds}, пассажиров: ${calcState.passengers}`,
      `• Итого: ${rub(total)}`,
      `• Дата и время: ${dateVal}, ${timeVal}`,
      notes.length ? `• Пожелания: ${notes.join(', ')}` : null,
      `• Имя: ${name}`,
      `• Телефон: ${phone}`
    ]
      .filter(Boolean)
      .join('\n');

    await copyText(lastBookingText);
    readyPreview.textContent = lastBookingText;
    bookingForm.hidden = true;
    bookingReady.hidden = false;
    showToast('Текст брони скопирован — отправьте в MAX, Telegram или позвоните!');
  });

  document.getElementById('copyBookingAgain').addEventListener('click', async () => {
    if (!lastBookingText) return;
    await copyText(lastBookingText);
    showToast('Текст заявки скопирован в буфер');
  });

  document.getElementById('editBookingBtn').addEventListener('click', () => {
    bookingReady.hidden = true;
    bookingForm.hidden = false;
  });

  /* ---------------- GALLERY LIGHTBOX ---------------- */
  const GALLERY_ITEMS = [
    { src: 'kosva-panorama.jpg', cap: 'Панорама долины реки Косьвы с Ладейной горы' },
    { src: 'hero-crest.jpg', cap: 'Вершина горы Крестовой (471,3 м) — хребет Рудянский спой' },
    { src: 'pov-trail.jpg', cap: 'Вид с руля снегохода в сказочном заснеженном лесу' },
    { src: 'cave-ice.jpg', cap: 'Ледяные сталагмиты в Пещере Ладейной' },
    { src: 'karst-crater.jpg', cap: 'Карстовая воронка в Ладейном логу (диаметр 122 м, глубина 38 м)' },
    { src: 'kosva-river.jpg', cap: 'Зимняя Косьва со скал — места съёмок фильма «Сердце Пармы»' }
  ];

  let lbIdx = 0;
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lbImg');
  const lbCap = document.getElementById('lbCap');

  function openLightbox(idx) {
    lbIdx = (idx + GALLERY_ITEMS.length) % GALLERY_ITEMS.length;
    lbImg.src = GALLERY_ITEMS[lbIdx].src;
    lbImg.alt = GALLERY_ITEMS[lbIdx].cap;
    lbCap.textContent = GALLERY_ITEMS[lbIdx].cap;
    lightbox.hidden = false;
  }

  document.querySelectorAll('#galleryGrid .gal-item').forEach((btn) => {
    btn.addEventListener('click', () => openLightbox(Number(btn.getAttribute('data-gal'))));
  });

  document.getElementById('lbClose').addEventListener('click', () => (lightbox.hidden = true));
  document.getElementById('lbBackdrop').addEventListener('click', () => (lightbox.hidden = true));
  document.getElementById('lbPrev').addEventListener('click', () => openLightbox(lbIdx - 1));
  document.getElementById('lbNext').addEventListener('click', () => openLightbox(lbIdx + 1));

  /* ---------------- INTERACTIVE WEATHER GEAR CHECKLIST ---------------- */
  const GEAR_DATA = {
    mild: {
      title: 'При −5° … −12°C — самая комфортная погода',
      items: [
        'Горнолыжный костюм или тёплая непродуваемая куртка + штаны',
        'Тёплые зимние ботинки (не кроссовки) и плотные носки',
        'Перчатки или варежки, желательно непромокаемые',
        'Бафф / балаклава и горнолыжная маска (если есть — защитит от снега)',
        'Заряженный телефон и небольшой фонарик, если идём в Пещеру Ладейную'
      ],
      tip: 'Совет: одевайтесь слоями — в лесу теплее, а на вершине Крестовой (471 м) ветер свежее.'
    },
    cold: {
      title: 'При −13° … −22°C — уральский бодрый мороз',
      items: [
        'Термобельё + флисовая кофта + плотная зимняя куртка с капюшоном',
        'Утеплённые варежки (в варежках пальцам заметно теплее, чем в тонких перчатках)',
        'Балаклава, полностью закрывающая щёки и шею от встречного ветра',
        'Тёплая обувь на толстой подошве + шерстяные носки',
        'Термос с горячим чаем в рюкзак — на смотровой площадке над Косьвой заходит идеально'
      ],
      tip: 'Совет: на морозе смартфон быстро садится — держите его во внутреннем кармане куртки, чтобы успеть снять все панорамы.'
    },
    wind: {
      title: 'Снегопад и ветер на хребте',
      items: [
        'Непродуваемая верхняя одежда с высоким воротником',
        'Горнолыжные очки / маска — спасут глаза от летящего снега',
        'Запасная пара сухих перчаток на случай мокрого снега',
        'Фонарик для Пещеры Ладейной (внутри пещеры ветра нет и всегда тихо)'
      ],
      tip: 'Совет: в снегопад лес выглядит особенно сказочно — наши маршруты проходят так, что большую часть пути вы защищены тайгой.'
    }
  };

  let curWeather = 'mild';
  const gearBoardEl = document.getElementById('gearBoard');

  function renderGear() {
    document.querySelectorAll('#weatherTabs .weather-tab').forEach((btn) => {
      const active = btn.getAttribute('data-weather') === curWeather;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    const d = GEAR_DATA[curWeather];
    gearBoardEl.innerHTML = `
      <h3>${d.title}</h3>
      <ul class="gear-list">${d.items.map((x) => `<li>${x}</li>`).join('')}</ul>
      <p class="gear-tip">${d.tip}</p>
    `;
  }

  document.querySelectorAll('#weatherTabs .weather-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      curWeather = btn.getAttribute('data-weather');
      renderGear();
    });
  });

  /* ---------------- ADMIN MODAL (PIN 5959) ---------------- */
  const adminModal = document.getElementById('adminModal');
  const adminLockView = document.getElementById('adminLockView');
  const adminEditForm = document.getElementById('adminEditForm');
  const adminPinInput = document.getElementById('adminPinInput');
  const adminPinError = document.getElementById('adminPinError');
  const adminSavedMsg = document.getElementById('adminSavedMsg');

  function openAdmin() {
    adminModal.hidden = false;
    adminLockView.hidden = false;
    adminEditForm.hidden = true;
    adminPinError.hidden = true;
    adminSavedMsg.hidden = true;
    adminPinInput.value = '';
    window.setTimeout(() => adminPinInput.focus(), 50);
  }

  function fillAdminForm() {
    document.getElementById('cfgTour1').value = config.tour1;
    document.getElementById('cfgPass1').value = config.pass1;
    document.getElementById('cfgTour2').value = config.tour2;
    document.getElementById('cfgPass2').value = config.pass2;
    document.getElementById('cfgTour3').value = config.tour3;
    document.getElementById('cfgPass3').value = config.pass3;
    document.getElementById('cfgPhone').value = config.phoneDisplay;
    document.getElementById('cfgTgUrl').value = config.tgUrl;
  }

  document.getElementById('openAdminBtn').addEventListener('click', openAdmin);
  document.getElementById('closeAdminBtn').addEventListener('click', () => (adminModal.hidden = true));
  document.getElementById('adminBackdrop').addEventListener('click', () => (adminModal.hidden = true));

  function tryUnlock() {
    if (adminPinInput.value.trim() === ADMIN_PIN) {
      adminLockView.hidden = true;
      adminEditForm.hidden = false;
      adminPinError.hidden = true;
      fillAdminForm();
    } else {
      adminPinError.hidden = false;
    }
  }

  document.getElementById('adminUnlockBtn').addEventListener('click', tryUnlock);
  adminPinInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      tryUnlock();
    }
  });

  adminEditForm.addEventListener('submit', (e) => {
    e.preventDefault();
    config = {
      ...config,
      tour1: Number(document.getElementById('cfgTour1').value) || DEFAULT_CONFIG.tour1,
      pass1: Number(document.getElementById('cfgPass1').value) || DEFAULT_CONFIG.pass1,
      tour2: Number(document.getElementById('cfgTour2').value) || DEFAULT_CONFIG.tour2,
      pass2: Number(document.getElementById('cfgPass2').value) || DEFAULT_CONFIG.pass2,
      tour3: Number(document.getElementById('cfgTour3').value) || DEFAULT_CONFIG.tour3,
      pass3: Number(document.getElementById('cfgPass3').value) || DEFAULT_CONFIG.pass3,
      phoneDisplay: document.getElementById('cfgPhone').value.trim() || DEFAULT_CONFIG.phoneDisplay,
      tgUrl: document.getElementById('cfgTgUrl').value.trim() || DEFAULT_CONFIG.tgUrl
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    applyConfig();
    updateCalculator();
    adminSavedMsg.hidden = false;
    showToast('Тарифы и контакты обновлены');
  });

  document.getElementById('adminResetBtn').addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEY);
    config = { ...DEFAULT_CONFIG };
    applyConfig();
    updateCalculator();
    fillAdminForm();
    adminSavedMsg.hidden = true;
    showToast('Настройки сброшены');
  });

  /* ---------------- INIT ---------------- */
  applyConfig();
  renderExplorer();
  updateCalculator();
  renderGear();
})();
