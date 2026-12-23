(() => {
  'use strict';

  const STORAGE_KEY = 'gubaha_snegohod_cfg_v2';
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
    }, 3600);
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

  /* ---------------- GENTLE HERO SNOWFALL CANVAS ---------------- */
  const snowCanvas = document.getElementById('snowCanvas');
  const snowToggle = document.getElementById('snowToggle');
  let snowEnabled = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let snowRaf = null;

  function initSnow() {
    if (!snowCanvas) return;
    const ctx = snowCanvas.getContext('2d');
    let w = 0;
    let h = 0;
    const flakes = [];

    function resize() {
      w = snowCanvas.width = snowCanvas.offsetWidth || window.innerWidth;
      h = snowCanvas.height = snowCanvas.offsetHeight || 640;
      if (flakes.length === 0) {
        for (let i = 0; i < 48; i++) {
          flakes.push({
            x: Math.random() * w,
            y: Math.random() * h,
            r: 1.2 + Math.random() * 2.4,
            vy: 0.45 + Math.random() * 0.9,
            vx: (Math.random() - 0.5) * 0.45,
            o: 0.25 + Math.random() * 0.5
          });
        }
      }
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      if (!snowEnabled) return;
      for (const f of flakes) {
        f.y += f.vy;
        f.x += f.vx + Math.sin(f.y * 0.012) * 0.28;
        if (f.y > h + 6) {
          f.y = -6;
          f.x = Math.random() * w;
        }
        if (f.x > w + 6) f.x = -6;
        if (f.x < -6) f.x = w + 6;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${f.o})`;
        ctx.fill();
      }
      snowRaf = window.requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });

    if (snowEnabled) {
      draw();
    } else {
      snowToggle.setAttribute('aria-pressed', 'false');
    }

    snowToggle.addEventListener('click', () => {
      snowEnabled = !snowEnabled;
      snowToggle.setAttribute('aria-pressed', String(snowEnabled));
      if (snowEnabled) {
        draw();
      } else {
        window.cancelAnimationFrame(snowRaf);
        ctx.clearRect(0, 0, w, h);
      }
    });
  }

  /* ---------------- LIVE GUBAKHA WEATHER (OPEN-METEO API) ---------------- */
  const WMO_RU = {
    0: 'Ясно',
    1: 'Малооблачно',
    2: 'Переменная облачность',
    3: 'Пасмурно',
    45: 'Туман',
    48: 'Изморозь',
    71: 'Лёгкий снег',
    73: 'Снегопад',
    75: 'Сильный снег',
    77: 'Снежная крупа',
    85: 'Снежный заряд',
    86: 'Снегопад'
  };

  async function fetchGubakhaWeather() {
    const badgeText = document.getElementById('liveWeatherText');
    const autoPill = document.getElementById('gearAutoPill');
    try {
      const url =
        'https://api.open-meteo.com/v1/forecast?latitude=58.8317&longitude=57.5608&current=temperature_2m,apparent_temperature,wind_speed_10m,weather_code,snowfall&wind_speed_unit=ms&timezone=Asia%2FYekaterinburg';
      const resp = await fetch(url);
      if (!resp.ok) throw new Error('weather_http');
      const data = await resp.json();
      const cur = data.current;
      if (!cur || typeof cur.temperature_2m !== 'number') throw new Error('weather_empty');

      const temp = Math.round(cur.temperature_2m);
      const feels = Math.round(cur.apparent_temperature);
      const wind = Math.round(cur.wind_speed_10m);
      const desc = WMO_RU[cur.weather_code] || (cur.snowfall > 0 ? 'Снег' : 'Зимняя погода');
      const signT = temp > 0 ? `+${temp}` : `${temp}`;
      const signF = feels > 0 ? `+${feels}` : `${feels}`;

      badgeText.textContent = `Губаха сейчас: ${signT}°C (ощущается ${signF}°C) · ветер ${wind} м/с · ${desc}`;

      // Auto-sync clothing advice with live Gubakha weather!
      if (wind >= 7 || cur.snowfall > 0.4 || [73, 75, 85, 86].includes(cur.weather_code)) {
        curWeather = 'wind';
      } else if (temp <= -13) {
        curWeather = 'cold';
      } else {
        curWeather = 'mild';
      }
      renderGear();
      if (autoPill) {
        autoPill.textContent = `Подобрано автоматически под погоду в Губахе (${signT}°C, ${desc.toLowerCase()})`;
        autoPill.hidden = false;
      }
    } catch {
      badgeText.textContent = 'Губаха · зимние трассы открыты · выезды каждый день';
    }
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

  /* ---------------- INTERACTIVE 2D ELEVATION PROFILE + ROUTE EXPLORER ---------------- */
  const ALL_WAYPOINTS = {
    start: {
      title: 'Старт: ул. Тюленина, 32',
      short: 'Инструктаж и старт маршрута',
      metric: 'Высота 315 м · 0 км',
      alt: 315,
      altLabel: '315 м',
      km: '0 км',
      slope: 'Старт и инструктаж',
      img: 'pov-trail.jpg',
      desc: 'Встречаемся на базе, проводим понятный инструктаж по управлению, подбираем комфортный темп и выдвигаемся в сторону хребта Рудянский спой.',
      tag: 'Права не требуются · сопровождение гида'
    },
    crest: {
      title: 'Гора Крестовая · Рудянский спой',
      short: 'Главная вершина Губахи (471,3 м)',
      metric: 'Пик маршрута · 471,3 м над уровнем моря',
      alt: 471,
      altLabel: '471,3 м',
      km: '4,5 км',
      slope: 'Вершина хребта · панорама 360°',
      img: 'hero-crest.jpg',
      desc: 'Одна из самых живописных вершин Западного Урала, символ города Губахи и крупнейшего горнолыжного центра. Делаем остановку на гребне для лучших фотографий.',
      tag: 'Входит во все 3 маршрута'
    },
    forest: {
      title: 'Сказочный заснеженный лес',
      short: 'Снегоходный тоннель и спуск в лог',
      metric: 'Уральская тайга · 340 м',
      alt: 340,
      altLabel: '340 м',
      km: '9 км',
      slope: 'Крутой лесной спуск в лог',
      img: 'pov-trail.jpg',
      desc: 'Едем по мягкой лесной дороге среди высоких заснеженных елей. На 2- и 3-часовых маршрутах отсюда начинается захватывающий крутой спуск в Ладейный лог.',
      tag: 'Динамичный участок с красивыми поворотами'
    },
    ladeynaya: {
      title: 'Ладейный лог и Ладейная гора',
      short: 'Скалы 20–40 м над долиной Косьвы',
      metric: 'Места съёмок «Сердца Пармы» · 395 м',
      alt: 395,
      altLabel: '395 м',
      km: '14 км',
      slope: 'Скалы 20–40 м над Косьвой',
      img: 'kosva-panorama.jpg',
      desc: 'Ладейный лог — крупнейший карстовый лог-суходол Пермского края (12 км). Поднимаемся к отвесным скалам Ладейной горы: отсюда открывается киношный вид на реку Косьву и Крестовую.',
      tag: 'Входит в 2- и 3-часовой туры'
    },
    cave: {
      title: 'Пещера Ладейная со сталагмитами',
      short: 'Просторная ледяная пещера',
      metric: 'Ледяные сталагмиты · 360 м',
      alt: 360,
      altLabel: '360 м',
      km: '18 км',
      slope: 'Спуск в просторный грот',
      img: 'cave-ice.jpg',
      desc: 'По желанию группы спускаемся в просторную Пещеру Ладейную, где зимой вырастают кристальные ледяные сталагмиты. Спецснаряжение не требуется — пригодится лишь фонарик.',
      tag: 'Входит в 2- и 3-часовой туры'
    },
    crater: {
      title: 'Российская пещера и Карстовая воронка',
      short: 'Гигантский провал 122 × 38 м',
      metric: 'Диаметр 122 м · Глубина 38 м',
      alt: 322,
      altLabel: '322 м (−38 м)',
      km: '28 км',
      slope: 'Карстовый провал и возврат по хребту',
      img: 'karst-crater.jpg',
      desc: 'Проходим по Ладейному логу мимо Российской пещеры к главной точке 3-часовой экспедиции — огромной Карстовой воронке. Обратно возвращаемся со спусками и подъёмами по Рудянскому хребту.',
      tag: 'Эксклюзив 3-часового тура (до 28 км)'
    }
  };

  const MASTER_ORDER = ['start', 'crest', 'forest', 'ladeynaya', 'cave', 'crater'];
  const TOUR_ROUTES = {
    tour1: ['start', 'crest', 'forest'],
    tour2: ['start', 'crest', 'forest', 'ladeynaya', 'cave'],
    tour3: ['start', 'crest', 'forest', 'ladeynaya', 'cave', 'crater']
  };
  const TOUR_MAX_KM = { tour1: '10 км', tour2: '18 км', tour3: '28 км' };

  let expTour = 'tour2';
  let expNodeIdx = 3;

  const routeTrackEl = document.getElementById('routeTrack');
  const routePreviewEl = document.getElementById('routePreview');
  const elevationSvgWrap = document.getElementById('elevationSvgWrap');
  const routeScrubber = document.getElementById('routeScrubber');
  const scrubberMaxLabel = document.getElementById('scrubberMaxLabel');

  function renderElevationSvg(activeIds) {
    const W = 900;
    const H = 190;
    const padX = 56;
    const topY = 28;
    const botY = 152;
    const minAlt = 290;
    const maxAlt = 490;

    const coords = MASTER_ORDER.map((id, i) => {
      const wp = ALL_WAYPOINTS[id];
      const x = padX + (i * (W - padX * 2)) / (MASTER_ORDER.length - 1);
      const y = botY - ((wp.alt - minAlt) / (maxAlt - minAlt)) * (botY - topY);
      return { id, wp, x, y, i };
    });

    const fullPath = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
    const activeCoords = coords.slice(0, activeIds.length);
    const activePath = activeCoords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
    const activeArea = `${activePath} L ${activeCoords[activeCoords.length - 1].x.toFixed(1)} ${botY} L ${activeCoords[0].x.toFixed(1)} ${botY} Z`;

    const curCoord = coords[expNodeIdx];

    const dotsHtml = coords
      .map((c, i) => {
        const included = i < activeIds.length;
        const isCurrent = i === expNodeIdx;
        const shortLabel = ['Старт', 'Крестовая', 'Лес', 'Ладейная', 'Пещера', 'Воронка'][i];
        return `
          <g class="${included ? 'elev-dot-btn' : ''}" data-svg-idx="${i}" opacity="${included ? '1' : '0.32'}">
            <line x1="${c.x}" y1="${c.y}" x2="${c.x}" y2="${botY}" stroke="rgba(255,255,255,0.12)" stroke-dasharray="3 4"/>
            ${isCurrent ? `<circle cx="${c.x}" cy="${c.y}" r="14" fill="rgba(224,90,43,0.28)"/>` : ''}
            <circle cx="${c.x}" cy="${c.y}" r="${isCurrent ? 7.5 : 5}" fill="${isCurrent ? '#FF875B' : included ? '#FFFFFF' : '#64748B'}" stroke="#13222E" stroke-width="2.2"/>
            <text x="${c.x}" y="${botY + 20}" text-anchor="middle" fill="${isCurrent ? '#FF875B' : 'rgba(255,255,255,0.75)'}" font-size="12" font-weight="700" font-family="Manrope, sans-serif">${shortLabel}</text>
            <text x="${c.x}" y="${c.y - 13}" text-anchor="middle" fill="${isCurrent ? '#FFFFFF' : 'rgba(255,255,255,0.58)'}" font-size="11" font-weight="700" font-family="Onest, sans-serif">${c.wp.alt} м</text>
          </g>
        `;
      })
      .join('');

    elevationSvgWrap.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Профиль высот маршрута по хребту Рудянский спой">
        <defs>
          <linearGradient id="elevFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#E05A2B" stop-opacity="0.42"/>
            <stop offset="100%" stop-color="#E05A2B" stop-opacity="0.02"/>
          </linearGradient>
        </defs>
        <line x1="${padX}" y1="${botY}" x2="${W - padX}" y2="${botY}" stroke="rgba(255,255,255,0.16)" stroke-width="1"/>
        <line x1="${padX}" y1="${topY + 18}" x2="${W - padX}" y2="${topY + 18}" stroke="rgba(255,255,255,0.08)" stroke-dasharray="4 6"/>
        <path d="${fullPath}" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2.5" stroke-dasharray="6 6"/>
        <path d="${activeArea}" fill="url(#elevFill)"/>
        <path d="${activePath}" fill="none" stroke="#FF7A45" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
        ${dotsHtml}
        <circle cx="${curCoord.x}" cy="${curCoord.y}" r="3.5" fill="#FFFFFF"/>
      </svg>
    `;

    elevationSvgWrap.querySelectorAll('.elev-dot-btn').forEach((g) => {
      g.addEventListener('click', () => {
        expNodeIdx = Number(g.getAttribute('data-svg-idx'));
        renderExplorer();
      });
    });
  }

  function renderExplorer() {
    document.querySelectorAll('#explorerTourTabs .exp-tab').forEach((btn) => {
      const active = btn.getAttribute('data-exp-tour') === expTour;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    const ids = TOUR_ROUTES[expTour];
    if (expNodeIdx >= ids.length) expNodeIdx = ids.length - 1;

    routeScrubber.max = String(ids.length - 1);
    routeScrubber.value = String(expNodeIdx);
    scrubberMaxLabel.textContent = TOUR_MAX_KM[expTour];

    const cur = ALL_WAYPOINTS[ids[expNodeIdx]];
    document.getElementById('teleName').textContent = cur.title;
    document.getElementById('teleAlt').textContent = cur.altLabel;
    document.getElementById('teleKm').textContent = cur.km;
    document.getElementById('teleSlope').textContent = cur.slope;

    renderElevationSvg(ids);

    routeTrackEl.innerHTML = ids
      .map((id, i) => {
        const wp = ALL_WAYPOINTS[id];
        return `
          <button type="button" class="route-node ${i === expNodeIdx ? 'is-active' : ''}" data-nidx="${i}">
            <span class="route-node__num">${i + 1}</span>
            <div>
              <strong>${wp.title}</strong>
              <span>${wp.short} · ${wp.altLabel}</span>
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

    routePreviewEl.innerHTML = `
      <div class="route-preview__media">
        <img src="${cur.img}" alt="${cur.title}" style="${cur.img === 'pov-trail.jpg' ? 'object-position: center 26%' : ''}" />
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

  routeScrubber.addEventListener('input', (e) => {
    expNodeIdx = Number(e.target.value);
    renderExplorer();
  });

  /* ---------------- SMART CALCULATOR & BOOKING ---------------- */
  const TOUR_META = {
    tour1: { name: 'Часовой тур (до 10 км)', short: 'Часовой тур · до 10 км', priceKey: 'tour1', passKey: 'pass1' },
    tour2: { name: 'Двухчасовой тур (до 18 км)', short: 'Двухчасовой тур · до 18 км', priceKey: 'tour2', passKey: 'pass2' },
    tour3: { name: 'Трёхчасовой тур (до 28 км)', short: 'Трёхчасовой тур · до 28 км', priceKey: 'tour3', passKey: 'pass3' }
  };

  let calcState = { tour: 'tour2', sleds: 1, passengers: 0 };
  let lastBookingText = '';

  const sledCountEl = document.getElementById('sledCount');
  const passCountEl = document.getElementById('passCount');
  const passRateHintEl = document.getElementById('passRateHint');
  const calcTotalEl = document.getElementById('calcTotal');
  const calcBreakdownEl = document.getElementById('calcBreakdown');
  const bookDateEl = document.getElementById('bookDate');

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  bookDateEl.value = tomorrow.toISOString().split('T')[0];

  function updateCalculator() {
    const meta = TOUR_META[calcState.tour];
    const basePrice = Number(config[meta.priceKey]);
    const passPrice = Number(config[meta.passKey]);

    if (calcState.passengers > calcState.sleds) calcState.passengers = calcState.sleds;
    const total = calcState.sleds * basePrice + calcState.passengers * passPrice;

    document.querySelectorAll('#calcTourPills .tour-pill').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-tour') === calcState.tour);
    });

    sledCountEl.textContent = String(calcState.sleds);
    passCountEl.textContent = String(calcState.passengers);
    passRateHintEl.textContent = `Доплата +${rub(passPrice)} за пассажира (до ${calcState.sleds} чел., общий вес до 150 кг)`;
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

  /* ---------------- UNIQUE LIVE GIFT CERTIFICATE BUILDER + PNG EXPORT ---------------- */
  const GIFT_THEMES = {
    crest: { img: 'hero-crest.jpg', tint1: 'rgba(13,25,36,0.84)', tint2: 'rgba(13,25,36,0.92)' },
    kosva: { img: 'kosva-panorama.jpg', tint1: 'rgba(16,37,56,0.82)', tint2: 'rgba(14,29,44,0.92)' },
    forest: { img: 'pov-trail.jpg', tint1: 'rgba(18,40,34,0.82)', tint2: 'rgba(14,32,28,0.92)' }
  };

  let giftState = {
    tour: 'tour2',
    withPass: false,
    theme: 'crest',
    recipient: 'Для Максима',
    wish: 'С Новым годом! За яркими эмоциями в тайге'
  };

  const giftRecipientInput = document.getElementById('giftRecipient');
  const giftWishInput = document.getElementById('giftWish');
  const giftWithPassInput = document.getElementById('giftWithPass');
  const certCard = document.getElementById('certCard');
  const certBgImg = document.getElementById('certBgImg');

  function getGiftPrice() {
    const meta = TOUR_META[giftState.tour];
    const base = Number(config[meta.priceKey]);
    const pass = Number(config[meta.passKey]);
    return { base, pass, total: base + (giftState.withPass ? pass : 0), meta };
  }

  function renderGift() {
    const { pass, total, meta } = getGiftPrice();
    document.querySelectorAll('#giftTourRow .gift-pill').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-gtour') === giftState.tour);
    });
    document.querySelectorAll('#giftThemes .theme-chip').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-gtheme') === giftState.theme);
    });

    document.getElementById('giftPassPriceLabel').textContent = `+${rub(pass)}`;
    certCard.setAttribute('data-theme', giftState.theme);
    certBgImg.src = GIFT_THEMES[giftState.theme].img;

    document.getElementById('certRecipientView').textContent = giftState.recipient.trim() || 'Для особенного гостя';
    document.getElementById('certWishView').textContent = giftState.wish.trim() || 'Ярких эмоций на вершинах Губахи';
    document.getElementById('certTourView').textContent = meta.short;
    document.getElementById('certGuestView').textContent = giftState.withPass ? '1 снегоход · до 2 человек (до 150 кг)' : '1 снегоход · 1 человек';
    document.getElementById('certPriceView').textContent = rub(total);
  }

  giftRecipientInput.addEventListener('input', (e) => {
    giftState.recipient = e.target.value;
    renderGift();
  });

  giftWishInput.addEventListener('input', (e) => {
    giftState.wish = e.target.value;
    document.querySelectorAll('#giftPresets .preset-chip').forEach((c) => c.classList.remove('is-active'));
    renderGift();
  });

  giftWithPassInput.addEventListener('change', (e) => {
    giftState.withPass = e.target.checked;
    renderGift();
  });

  document.querySelectorAll('#giftTourRow .gift-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      giftState.tour = btn.getAttribute('data-gtour');
      renderGift();
    });
  });

  document.querySelectorAll('#giftThemes .theme-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      giftState.theme = btn.getAttribute('data-gtheme');
      renderGift();
    });
  });

  document.querySelectorAll('#giftPresets .preset-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#giftPresets .preset-chip').forEach((c) => c.classList.remove('is-active'));
      btn.classList.add('is-active');
      giftState.wish = btn.getAttribute('data-wish');
      giftWishInput.value = giftState.wish;
      renderGift();
    });
  });

  document.getElementById('orderGiftBtn').addEventListener('click', async () => {
    const { total, meta } = getGiftPrice();
    const text = [
      'Заказ подарочного сертификата — ЭСКАРП Губаха:',
      `• Кому: ${giftState.recipient.trim() || 'Без имени'}`,
      `• Тур: ${meta.name}`,
      `• Пассажир: ${giftState.withPass ? 'Да (2 человека на 1 снегоходе)' : 'Нет (1 человек)'}`,
      `• Номинал: ${rub(total)}`,
      `• Поздравление: «${giftState.wish.trim()}»`
    ].join('\n');
    await copyText(text);
    showToast('Заявка на сертификат скопирована! Отправьте её в MAX/Telegram или позвоните.');
  });

  // Render crisp 1200x680 downloadable PNG certificate via HTML5 Canvas
  document.getElementById('downloadCertBtn').addEventListener('click', () => {
    const { total, meta } = getGiftPrice();
    const theme = GIFT_THEMES[giftState.theme];
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 680;
    const ctx = canvas.getContext('2d');

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      // Cover-crop background image
      const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) * 0.3, dw, dh);

      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, theme.tint1);
      grad.addColorStop(1, theme.tint2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Frame border
      ctx.strokeStyle = 'rgba(223, 177, 104, 0.55)';
      ctx.lineWidth = 3;
      ctx.strokeRect(32, 32, canvas.width - 64, canvas.height - 64);

      // Brand header
      ctx.fillStyle = '#DFB168';
      ctx.font = '800 24px Onest, Manrope, sans-serif';
      ctx.fillText('ЭСКАРП · ГУБАХА', 72, 98);

      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.font = '600 19px Manrope, sans-serif';
      ctx.fillText('ПОДАРОЧНЫЙ СЕРТИФИКАТ · ЗИМНИЙ СЕЗОН', 72, 130);

      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '700 20px Onest, sans-serif';
      ctx.fillText('№ GUB-2026-471', canvas.width - 72, 98);
      ctx.textAlign = 'left';

      // Main recipient + wish
      ctx.fillStyle = '#FF946B';
      ctx.font = '700 20px Manrope, sans-serif';
      ctx.fillText('СНЕГОХОДНАЯ ЭКСПЕДИЦИЯ ПО УРАЛУ', 72, 232);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 66px Onest, Manrope, sans-serif';
      ctx.fillText(giftState.recipient.trim() || 'Для особенного гостя', 72, 310);

      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = '500 28px Manrope, sans-serif';
      ctx.fillText(giftState.wish.trim() || 'Ярких эмоций на вершинах Губахи', 72, 368);

      // Dashed divider
      ctx.setLineDash([10, 10]);
      ctx.strokeStyle = 'rgba(255,255,255,0.32)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(72, 465);
      ctx.lineTo(canvas.width - 72, 465);
      ctx.stroke();
      ctx.setLineDash([]);

      // Footer
      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      ctx.font = '700 17px Manrope, sans-serif';
      ctx.fillText('МАРШРУТ', 72, 515);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 30px Onest, sans-serif';
      ctx.fillText(meta.short, 72, 556);
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.font = '500 21px Manrope, sans-serif';
      ctx.fillText(giftState.withPass ? '1 снегоход · до 2 человек (до 150 кг)' : '1 снегоход · 1 человек', 72, 594);

      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      ctx.font = '700 17px Manrope, sans-serif';
      ctx.fillText('НОМИНАЛ', canvas.width - 72, 515);
      ctx.fillStyle = '#DFB168';
      ctx.font = '800 44px Onest, sans-serif';
      ctx.fillText(rub(total), canvas.width - 72, 562);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.font = '600 20px Manrope, sans-serif';
      ctx.fillText(`Губаха, ул. Тюленина, 32 · ${config.phoneDisplay}`, canvas.width - 72, 600);

      try {
        const link = document.createElement('a');
        link.download = 'sertifikat-gubaha-snegohod.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
        showToast('Именной сертификат скачан в PNG!');
      } catch {
        showToast('Сохраните скриншот сертификата или нажмите «Оформить»');
      }
    };
    img.src = theme.img;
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
    renderGift();
    adminSavedMsg.hidden = false;
    showToast('Тарифы и контакты обновлены');
  });

  document.getElementById('adminResetBtn').addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEY);
    config = { ...DEFAULT_CONFIG };
    applyConfig();
    updateCalculator();
    renderGift();
    fillAdminForm();
    adminSavedMsg.hidden = true;
    showToast('Настройки сброшены');
  });

  /* ---------------- INIT ---------------- */
  applyConfig();
  initSnow();
  renderExplorer();
  updateCalculator();
  renderGift();
  renderGear();
  fetchGubakhaWeather();
})();
