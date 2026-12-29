(() => {
  'use strict';

  const STORAGE_KEY = 'gubaha_snegohod_cfg_v19';
  const ADMIN_PIN = '5959';

  const DEFAULT_CONFIG = {
    brandName: 'ДОЛИНА ПРОКАТ',
    startAddr: 'Пермский край, г. Губаха, ул. Суворова, 3',
    startAddrShort: 'Пермский край, г. Губаха, ул. Суворова, 3',
    phoneDisplay: '8 952 646-24-24',
    phoneHref: 'tel:+79526462424',
    maxUrl: '',
    vkUrl: 'https://vk.com/gubahaprokatdolina',
    tour1: 3500,
    pass1: 500,
    tour2: 6000,
    pass2: 1000,
    tour3: 8000,
    pass3: 1000,
    routeKirovsky: 6000,
    routeShahta: 6000,
    routePlotina: 8000,
    routeKg: 12000,
    routeArka: 12000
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

  async function openMax(prefill = '') {
    if (prefill) {
      await copyText(prefill);
      if (config.maxUrl) {
        showToast('Заявка скопирована — открываем чат MAX…');
        window.open(config.maxUrl, '_blank', 'noopener,noreferrer');
      } else {
        showToast(`Заявка скопирована! Найдите в MAX по номеру ${config.phoneDisplay}`);
        window.open('https://web.max.ru/', '_blank', 'noopener,noreferrer');
      }
      return;
    }

    if (config.maxUrl) {
      window.open(config.maxUrl, '_blank', 'noopener,noreferrer');
    } else {
      await copyText(config.phoneDisplay);
      showToast(`Номер для MAX скопирован (${config.phoneDisplay}) — открываем MAX`);
      window.open('https://web.max.ru/', '_blank', 'noopener,noreferrer');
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
    document.querySelectorAll('.js-vk-link').forEach((a) => a.setAttribute('href', config.vkUrl));
  }

  document.querySelectorAll('.js-max-link').forEach((btn) => {
    btn.addEventListener('click', () => openMax());
  });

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
        for (let i = 0; i < 46; i++) {
          flakes.push({
            x: Math.random() * w,
            y: Math.random() * h,
            r: 1.2 + Math.random() * 2.3,
            vy: 0.45 + Math.random() * 0.85,
            vx: (Math.random() - 0.5) * 0.4,
            o: 0.25 + Math.random() * 0.48
          });
        }
      }
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      if (!snowEnabled) return;
      for (const f of flakes) {
        f.y += f.vy;
        f.x += f.vx + Math.sin(f.y * 0.012) * 0.25;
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
    if (snowEnabled) draw();
    else snowToggle.setAttribute('aria-pressed', 'false');

    snowToggle.addEventListener('click', () => {
      snowEnabled = !snowEnabled;
      snowToggle.setAttribute('aria-pressed', String(snowEnabled));
      if (snowEnabled) draw();
      else {
        window.cancelAnimationFrame(snowRaf);
        ctx.clearRect(0, 0, w, h);
      }
    });
  }

  /* ---------------- COMPACT LIVE GUBAKHA TEMPERATURE BADGE ---------------- */
  const WMO_RU = {
    0: 'Ясно', 1: 'Малооблачно', 2: 'Облачно', 3: 'Пасмурно',
    45: 'Туман', 48: 'Изморозь', 71: 'Лёгкий снег', 73: 'Снегопад',
    75: 'Сильный снег', 77: 'Снежная крупа', 85: 'Снег', 86: 'Снегопад'
  };

  async function fetchGubakhaWeather() {
    const badgeText = document.getElementById('liveWeatherText');
    try {
      const url = 'https://api.open-meteo.com/v1/forecast?latitude=58.8317&longitude=57.5608&current=temperature_2m,weather_code,snowfall&timezone=Asia%2FYekaterinburg';
      const resp = await fetch(url);
      if (!resp.ok) throw new Error('weather_http');
      const data = await resp.json();
      const cur = data.current;
      if (!cur || typeof cur.temperature_2m !== 'number') throw new Error('weather_empty');
      const temp = Math.round(cur.temperature_2m);
      const desc = WMO_RU[cur.weather_code] || (cur.snowfall > 0 ? 'Снег' : 'Зима');
      const signT = temp > 0 ? `+${temp}` : `${temp}`;
      badgeText.textContent = `Губаха сейчас: ${signT}°C · ${desc}`;
    } catch {
      badgeText.textContent = 'Губаха · выезды каждый день';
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
    mobileMenu.querySelectorAll('a, button').forEach((el) => {
      el.addEventListener('click', () => {
        mobileMenu.setAttribute('hidden', '');
        burgerBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------------- SIMPLE CALCULATOR & BOOKING ---------------- */
  const TOUR_META = {
    tour1: { name: '1 час · Гора Крестовая (до 10 км)', short: '1 час · Гора Крестовая', priceKey: 'tour1', passKey: 'pass1' },
    tour2: { name: '2 часа · Гора Ладейная (до 18 км)', short: '2 часа · Гора Ладейная', priceKey: 'tour2', passKey: 'pass2' },
    tour3: { name: '3 часа · Экспедиция (до 28 км)', short: '3 часа · до 28 км', priceKey: 'tour3', passKey: 'pass3' },
    routeKirovsky: { name: 'Маршрут Кировский · Висячий мост (2 ч · 15 км)', short: 'Кировский · 2ч · 15 км', priceKey: 'routeKirovsky', passKey: 'pass2' },
    routeShahta: { name: 'Маршрут Немецкая шахта (2 ч · 20 км)', short: 'Немецкая шахта · 2ч · 20 км', priceKey: 'routeShahta', passKey: 'pass2' },
    routePlotina: { name: 'Маршрут Плотина (3 ч · 35 км)', short: 'Плотина · 3ч · 35 км', priceKey: 'routePlotina', passKey: 'pass3' },
    routeKg: { name: 'Маршрут Каменный город (до 5 ч · 40 км)', short: 'Каменный город · до 5ч · 40 км', priceKey: 'routeKg', passKey: 'pass3' },
    routeArka: { name: 'Маршрут Талицкая Арка (до 6 ч)', short: 'Талицкая Арка · до 6ч', priceKey: 'routeArka', passKey: 'pass3' }
  };

  const GEAR_ADDONS = {
    mask: { name: 'Маска', price: 300, qty: 0 },
    helmet: { name: 'Шлем', price: 300, qty: 0 },
    gloves: { name: 'Перчатки', price: 300, qty: 0 },
    boots: { name: 'Ботинки бордовые', price: 500, qty: 0 }
  };

  function getGearSummary() {
    let sum = 0;
    const parts = [];
    Object.values(GEAR_ADDONS).forEach((item) => {
      if (item.qty > 0) {
        sum += item.qty * item.price;
        parts.push(`${item.name} ×${item.qty}`);
      }
    });
    return { sum, text: parts.join(', ') };
  }

  let calcState = { tour: 'tour2', sleds: 1, passengers: 0, destination: '' };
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
    const gear = getGearSummary();
    const total = calcState.sleds * basePrice + calcState.passengers * passPrice + gear.sum;

    document.querySelectorAll('#calcTourPills .tour-pill').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-tour') === calcState.tour);
    });

    sledCountEl.textContent = String(calcState.sleds);
    passCountEl.textContent = String(calcState.passengers);
    passRateHintEl.textContent = `Доплата +${rub(passPrice)} за 2-е место`;
    calcTotalEl.textContent = rub(total);

    const sledWord = calcState.sleds === 1 ? 'снегоход' : calcState.sleds < 5 ? 'снегохода' : 'снегоходов';
    const passPart = calcState.passengers > 0 ? ` + ${calcState.passengers} пасс.` : '';
    const gearPart = gear.sum > 0 ? ` + экипировка ${rub(gear.sum)}` : '';
    const destPart = calcState.destination ? ` · ${calcState.destination}` : '';
    calcBreakdownEl.textContent = `${calcState.sleds} ${sledWord}${passPart}${gearPart} · ${meta.name}${destPart}`;

    document.querySelectorAll('#bookingDestPills .dest-chip').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-bdest') === calcState.destination);
    });
  }

  function selectDestination(destName) {
    calcState.destination = destName || '';
    updateCalculator();
  }

  document.querySelectorAll('#bookingDestPills .dest-chip').forEach((btn) => {
    btn.addEventListener('click', () => selectDestination(btn.getAttribute('data-bdest')));
  });

  document.querySelectorAll('.js-pick-dest').forEach((btn) => {
    btn.addEventListener('click', () => {
      const destName = btn.getAttribute('data-dest-name') || '';
      selectDestination(destName);
      document.getElementById('booking').scrollIntoView({ behavior: 'smooth' });
      showToast(`Выбрана локация «${destName}» — укажите дату и отправьте заявку в MAX или ВК`);
    });
  });

  // Card mini-thumbnail & inline video switcher + click main photo to open in lightbox
  document.querySelectorAll('.dest-card, .dest-card-inline').forEach((card) => {
    const mediaBox = card.querySelector('.dest-card__media, .tour-card__media');
    const mainImg = card.querySelector('.dest-main-img');

    function removeInlineVideo() {
      const existing = mediaBox?.querySelector('.card-inline-video');
      if (existing) {
        existing.pause();
        existing.remove();
      }
      if (mainImg) mainImg.hidden = false;
    }

    card.querySelectorAll('.dest-thumb[data-src]').forEach((thumb) => {
      thumb.addEventListener('click', () => {
        removeInlineVideo();
        const src = thumb.getAttribute('data-src');
        if (mainImg && src) mainImg.src = src;
        card.querySelectorAll('.dest-thumb').forEach((t) => t.classList.remove('is-active'));
        thumb.classList.add('is-active');
      });
    });

    card.querySelectorAll('.dest-thumb[data-video]').forEach((vbtn) => {
      vbtn.addEventListener('click', () => {
        if (!mediaBox) return;
        removeInlineVideo();
        const vSrc = vbtn.getAttribute('data-video');
        const vPoster = vbtn.getAttribute('data-poster') || '';
        const vid = document.createElement('video');
        vid.className = 'card-inline-video';
        vid.src = vSrc;
        if (vPoster) vid.poster = vPoster;
        vid.controls = true;
        vid.playsInline = true;
        vid.autoplay = true;
        if (mainImg) mainImg.hidden = true;
        mediaBox.appendChild(vid);
        card.querySelectorAll('.dest-thumb').forEach((t) => t.classList.remove('is-active'));
        vbtn.classList.add('is-active');
      });
    });

    if (mainImg) {
      mainImg.style.cursor = 'pointer';
      mainImg.addEventListener('click', () => {
        const curSrc = mainImg.getAttribute('src');
        const idx = ALL_GALLERY_ITEMS.findIndex((it) => it.src === curSrc);
        if (idx >= 0) {
          activeGalleryList = ALL_GALLERY_ITEMS;
          openLightbox(idx);
        }
      });
    }
  });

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
    if (calcState.sleds > 1) { calcState.sleds -= 1; updateCalculator(); }
  });
  document.getElementById('sledPlus').addEventListener('click', () => {
    if (calcState.sleds < 8) { calcState.sleds += 1; updateCalculator(); }
  });
  document.getElementById('passMinus').addEventListener('click', () => {
    if (calcState.passengers > 0) { calcState.passengers -= 1; updateCalculator(); }
  });
  document.getElementById('passPlus').addEventListener('click', () => {
    if (calcState.passengers < calcState.sleds) {
      calcState.passengers += 1;
      updateCalculator();
    } else {
      showToast('На один 2-местный снегоход можно взять 1 пассажира (добавьте ещё снегоход)');
    }
  });

  // Optional gear add-ons steppers (Маска 300, Шлем 300, Перчатки 300, Ботинки бордовые 500)
  document.querySelectorAll('#gearAddonsGrid .addon-box').forEach((box) => {
    const key = box.getAttribute('data-addon');
    const valEl = box.querySelector('.js-addon-val');
    box.querySelector('.js-addon-minus')?.addEventListener('click', () => {
      if (GEAR_ADDONS[key] && GEAR_ADDONS[key].qty > 0) {
        GEAR_ADDONS[key].qty -= 1;
        valEl.textContent = String(GEAR_ADDONS[key].qty);
        box.classList.toggle('is-active', GEAR_ADDONS[key].qty > 0);
        updateCalculator();
      }
    });
    box.querySelector('.js-addon-plus')?.addEventListener('click', () => {
      if (GEAR_ADDONS[key] && GEAR_ADDONS[key].qty < 16) {
        GEAR_ADDONS[key].qty += 1;
        valEl.textContent = String(GEAR_ADDONS[key].qty);
        box.classList.toggle('is-active', GEAR_ADDONS[key].qty > 0);
        updateCalculator();
      }
    });
  });

  const guestPhoneEl = document.getElementById('guestPhone');
  guestPhoneEl.addEventListener('input', (e) => {
    let d = e.target.value.replace(/\D/g, '');
    if (!d) { e.target.value = ''; return; }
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
    if (!name) { showToast('Укажите ваше имя'); document.getElementById('guestName').focus(); return; }
    if (phone.replace(/\D/g, '').length < 11) { showToast('Введите корректный номер телефона'); guestPhoneEl.focus(); return; }

    const meta = TOUR_META[calcState.tour];
    const gear = getGearSummary();
    const total = calcState.sleds * Number(config[meta.priceKey]) + calcState.passengers * Number(config[meta.passKey]) + gear.sum;
    const dateVal = bookDateEl.value
      ? new Date(bookDateEl.value + 'T00:00:00').toLocaleDateString('ru-RU')
      : 'по согласованию';
    const timeVal = document.getElementById('bookTime').value;

    lastBookingText = [
      'Заявка на снегоходный тур — ДОЛИНА ПРОКАТ (Пермский край, г. Губаха, ул. Суворова, 3):',
      `• Тур: ${meta.name}`,
      calcState.destination ? `• Интересующая локация: ${calcState.destination}` : null,
      `• Снегоходов: ${calcState.sleds}, вторых пассажиров: ${calcState.passengers}`,
      gear.sum > 0 ? `• Доп. экипировка: ${gear.text} (+${rub(gear.sum)})` : null,
      `• Итого: ${rub(total)}`,
      `• Дата и время: ${dateVal}, ${timeVal}`,
      `• Имя: ${name}`,
      `• Телефон: ${phone}`
    ].filter(Boolean).join('\n');

    await copyText(lastBookingText);
    readyPreview.textContent = lastBookingText;
    bookingForm.hidden = true;
    bookingReady.hidden = false;
    showToast('Заявка скопирована — откройте MAX, ВК или позвоните!');
  });

  document.querySelectorAll('.js-max-booking').forEach((btn) => {
    btn.addEventListener('click', () => openMax(lastBookingText));
  });

  document.getElementById('editBookingBtn').addEventListener('click', () => {
    bookingReady.hidden = true;
    bookingForm.hidden = false;
  });

  /* ---------------- SIMPLIFIED GIFT CERTIFICATE + PNG EXPORT ---------------- */
  let giftState = {
    tour: 'tour2',
    withPass: false,
    recipient: 'Для Максима',
    wish: 'С Новым годом! За яркими эмоциями в тайге',
    bg: 'cert-sled.jpg'
  };

  const giftRecipientInput = document.getElementById('giftRecipient');
  const giftWishInput = document.getElementById('giftWish');
  const giftWithPassInput = document.getElementById('giftWithPass');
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
    if (certBgImg && giftState.bg) certBgImg.src = giftState.bg;
    document.getElementById('giftPassPriceLabel').textContent = `+${rub(pass)}`;
    document.getElementById('certRecipientView').textContent = giftState.recipient.trim() || 'Для особенного гостя';
    document.getElementById('certWishView').textContent = giftState.wish.trim() || 'Ярких эмоций на вершинах Губахи';
    document.getElementById('certTourView').textContent = meta.short;
    document.getElementById('certGuestView').textContent = giftState.withPass
      ? '2-местный снегоход · для двоих (до 150 кг)'
      : '2-местный снегоход · 1 человек';
    document.getElementById('certPriceView').textContent = rub(total);
  }

  giftRecipientInput.addEventListener('input', (e) => { giftState.recipient = e.target.value; renderGift(); });
  giftWishInput.addEventListener('input', (e) => {
    giftState.wish = e.target.value;
    document.querySelectorAll('#giftPresets .preset-chip').forEach((c) => c.classList.remove('is-active'));
    renderGift();
  });
  giftWithPassInput.addEventListener('change', (e) => { giftState.withPass = e.target.checked; renderGift(); });

  document.querySelectorAll('#giftTourRow .gift-pill').forEach((btn) => {
    btn.addEventListener('click', () => { giftState.tour = btn.getAttribute('data-gtour'); renderGift(); });
  });

  document.querySelectorAll('#giftPresets .preset-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#giftPresets .preset-chip').forEach((c) => c.classList.remove('is-active'));
      btn.classList.add('is-active');
      giftState.wish = btn.getAttribute('data-wish');
      const bg = btn.getAttribute('data-bg');
      if (bg) giftState.bg = bg;
      giftWishInput.value = giftState.wish;
      renderGift();
    });
  });

  document.getElementById('orderGiftBtn').addEventListener('click', () => {
    const { total, meta } = getGiftPrice();
    const text = [
      'Заказ подарочного сертификата — ДОЛИНА ПРОКАТ (Губаха):',
      `• Кому: ${giftState.recipient.trim() || 'Без имени'}`,
      `• Тур: ${meta.name}`,
      `• Мест: ${giftState.withPass ? 'На двоих (2-местный снегоход)' : 'На 1 человека'}`,
      `• Номинал: ${rub(total)}`,
      `• Поздравление: «${giftState.wish.trim()}»`
    ].join('\n');
    openMax(text);
  });

  document.getElementById('downloadCertBtn').addEventListener('click', () => {
    const { total, meta } = getGiftPrice();
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 680;
    const ctx = canvas.getContext('2d');

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) * 0.3, dw, dh);

      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, 'rgba(13,25,36,0.84)');
      grad.addColorStop(1, 'rgba(13,25,36,0.92)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = 'rgba(223, 177, 104, 0.55)';
      ctx.lineWidth = 3;
      ctx.strokeRect(32, 32, canvas.width - 64, canvas.height - 64);

      ctx.fillStyle = '#DFB168';
      ctx.font = '800 24px Onest, Manrope, sans-serif';
      ctx.fillText('DOLINA ПРОКАТ · ГУБАХА', 72, 98);
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.font = '600 19px Manrope, sans-serif';
      ctx.fillText('ПОДАРОЧНЫЙ СЕРТИФИКАТ · ЗИМНИЙ СЕЗОН', 72, 130);

      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '700 20px Onest, sans-serif';
      ctx.fillText('№ GUB-2026-471', canvas.width - 72, 98);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#FF946B';
      ctx.font = '700 20px Manrope, sans-serif';
      ctx.fillText('2-МЕСТНЫЙ СНЕГОХОД · УРАЛ', 72, 232);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 66px Onest, Manrope, sans-serif';
      ctx.fillText(giftState.recipient.trim() || 'Для особенного гостя', 72, 310);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = '500 28px Manrope, sans-serif';
      ctx.fillText(giftState.wish.trim() || 'Ярких эмоций на вершинах Губахи', 72, 368);

      ctx.setLineDash([10, 10]);
      ctx.strokeStyle = 'rgba(255,255,255,0.32)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(72, 465);
      ctx.lineTo(canvas.width - 72, 465);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      ctx.font = '700 17px Manrope, sans-serif';
      ctx.fillText('МАРШРУТ', 72, 515);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 30px Onest, sans-serif';
      ctx.fillText(meta.short, 72, 556);
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.font = '500 21px Manrope, sans-serif';
      ctx.fillText(
        giftState.withPass ? '2-местный снегоход · для двоих (до 150 кг)' : '2-местный снегоход · 1 человек',
        72,
        594
      );

      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      ctx.font = '700 17px Manrope, sans-serif';
      ctx.fillText('НОМИНАЛ', canvas.width - 72, 515);
      ctx.fillStyle = '#DFB168';
      ctx.font = '800 44px Onest, sans-serif';
      ctx.fillText(rub(total), canvas.width - 72, 562);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.font = '600 18px Manrope, sans-serif';
      ctx.fillText(`Пермский край, г. Губаха, ул. Суворова, 3 · ${config.phoneDisplay}`, canvas.width - 72, 600);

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
    img.src = giftState.bg || 'cert-sled.jpg';
  });

  /* ---------------- 36-PHOTO FILTERED GALLERY + LIGHTBOX ---------------- */
  const ALL_GALLERY_ITEMS = [
    // Каменный город (8)
    { src: 'kg-3-turtle.jpg', cap: 'Каменный город · знаменитая скала «Черепаха»', cat: 'kg', best: true },
    { src: 'kg-4-pano.jpg', cap: 'Каменный город · панорама заснеженных скал и тайги', cat: 'kg', best: true },
    { src: 'kg-2-street.jpg', cap: 'Каменный город · снежные улицы между скал', cat: 'kg', best: true },
    { src: 'kg-6-arch.jpg', cap: 'Каменный город · высокий каменный коридор', cat: 'kg', best: true },
    { src: 'kg-7-giant.jpg', cap: 'Каменный город · масштаб уральских скал', cat: 'kg' },
    { src: 'kg-5-slit.jpg', cap: 'Каменный город · узкая тропа в лабиринте', cat: 'kg' },
    { src: 'kg-1-canyon.jpg', cap: 'Каменный город · проход в каменный лабиринт', cat: 'kg' },
    { src: 'kg-8-ridge.jpg', cap: 'Каменный город · закатный свет на снежных елях', cat: 'kg' },
    // Талицкая Арка (4)
    { src: 'arka-3-sun.jpg', cap: 'Талицкая Арка · солнечные лучи над скальным сводом', cat: 'arka', best: true },
    { src: 'arka-1.jpg', cap: 'Талицкая Арка · команда внутри природного свода', cat: 'arka', best: true },
    { src: 'arka-2.jpg', cap: 'Талицкая Арка · вид сквозь каменную арку на тайгу', cat: 'arka', best: true },
    { src: 'arka-4-wall.jpg', cap: 'Талицкая Арка · мощь древней каменной породы', cat: 'arka' },
    // Sunny snowmobiles & trail (6)
    { src: 'snow-1-view.jpg', cap: 'Панорама бескрайней уральской тайги со смотровой', cat: 'snow', best: true },
    { src: 'snow-4-column.jpg', cap: 'Колонна снегоходов по заснеженному хребту', cat: 'snow', best: true, wide: true },
    { src: 'snow-6-riders.jpg', cap: 'Живые эмоции на снегоходах IRBIS SF-200', cat: 'snow', best: true },
    { src: 'snow-2-trail.jpg', cap: 'Солнечная трасса среди заснеженных берёз', cat: 'snow' },
    { src: 'snow-3-forest.jpg', cap: 'Сказочный зимний лес под голубым небом', cat: 'snow' },
    { src: 'snow-5-group.jpg', cap: 'Групповой выезд по целине', cat: 'snow' },
    // Немецкая шахта (4)
    { src: 'shahta-1-ice.jpg', cap: 'Немецкая шахта · хрустальные ледяные сталагмиты', cat: 'shahta', best: true },
    { src: 'shahta-3-family.jpg', cap: 'Немецкая шахта · семейный выезд в ледяную штольню', cat: 'shahta', best: true },
    { src: 'shahta-4-exit.jpg', cap: 'Немецкая шахта · своды в пушистом инее', cat: 'shahta' },
    { src: 'shahta-2-entry.jpg', cap: 'Немецкая шахта · снегоходная тропа ко входу', cat: 'shahta' },
    // Усьва Столбы (3)
    { src: 'usva-1-pillars.jpg', cap: 'Усьвинские столбы · вид на каньон реки Усьвы', cat: 'usva', best: true },
    { src: 'usva-2-view.jpg', cap: 'Усьва Столбы · бесконечная долина зимней тайги', cat: 'usva' },
    { src: 'usva-3-cliffs.jpg', cap: 'Усьвинские столбы · панорама с высоты 120 метров', cat: 'usva' },
    // Рудянский хребет (4)
    { src: 'rud-2-ridge.jpg', cap: 'Рудянский хребет · золотой свет на снежных скалах', cat: 'rud', best: true },
    { src: 'rud-3-sunset.jpg', cap: 'Рудянский хребет · незабываемый уральский закат', cat: 'rud' },
    { src: 'rud-1-riders.jpg', cap: 'Рудянский хребет · на вершине над тайгой', cat: 'rud' },
    { src: 'ridge-trail.jpg', cap: 'Рудянский хребет · снегоходная трасса вдоль скал', cat: 'rud' },
    // Кировский посёлок · Висячий мост (2)
    { src: 'most-1-bridge.jpg', cap: 'Кировский посёлок · Висячий мост через зимнюю реку', cat: 'most', best: true },
    { src: 'most-2-cliffs.jpg', cap: 'Кировский посёлок · заснеженные скалы у моста', cat: 'most' },
    // Гора Крестовая, Плотина и Косьва (9)
    { src: 'krest-1-cross.jpg', cap: 'Гора Крестовая · вершина с поклонным крестом над Губахой', cat: 'crest', best: true },
    { src: 'krest-2-sunrise.jpg', cap: 'Гора Крестовая · зимний рассвет над скальным хребтом', cat: 'crest' },
    { src: 'kosva-bend.jpg', cap: 'Панорама излучины реки Косьвы · маршрут Плотина', cat: 'crest', wide: true },
    { src: 'pov-trail.jpg', cap: 'Вид с руля в сказочном лесу', cat: 'crest', forest: true },
    { src: 'kosva-panorama.jpg', cap: 'Вид с Ладейной горы на долину Косьвы', cat: 'crest' },
    { src: 'cave-ice.jpg', cap: 'Ледяные сталагмиты в Пещере Ладейной', cat: 'crest' },
    { src: 'karst-crater.jpg', cap: 'Карстовая воронка · 122 м × 38 м', cat: 'crest' },
    { src: 'kosva-river.jpg', cap: 'Зимняя река Косьва со скал', cat: 'crest' },
    { src: 'frost-forest.jpg', cap: 'Снежные арки уральского леса', cat: 'crest' }
  ];

  let activeGalleryCat = 'best';
  let activeGalleryList = ALL_GALLERY_ITEMS.filter((it) => it.best);
  let lbIdx = 0;
  const galleryGrid = document.getElementById('galleryGrid');
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lbImg');
  const lbCap = document.getElementById('lbCap');

  function openLightbox(idx) {
    if (!activeGalleryList.length) return;
    lbIdx = (idx + activeGalleryList.length) % activeGalleryList.length;
    lbImg.src = activeGalleryList[lbIdx].src;
    lbImg.alt = activeGalleryList[lbIdx].cap;
    lbCap.textContent = `${activeGalleryList[lbIdx].cap} (${lbIdx + 1} / ${activeGalleryList.length})`;
    lightbox.hidden = false;
  }

  function renderGallery() {
    if (!galleryGrid) return;
    if (activeGalleryCat === 'all') activeGalleryList = ALL_GALLERY_ITEMS;
    else if (activeGalleryCat === 'best') activeGalleryList = ALL_GALLERY_ITEMS.filter((it) => it.best);
    else activeGalleryList = ALL_GALLERY_ITEMS.filter((it) => it.cat === activeGalleryCat);

    galleryGrid.innerHTML = activeGalleryList
      .map((item, idx) => {
        const cls = [
          'gal-item',
          item.wide && (activeGalleryCat === 'best' || activeGalleryCat === 'all') ? 'gal-item--wide' : '',
          item.forest ? 'gal-item--forest' : ''
        ].filter(Boolean).join(' ');
        return `
          <button type="button" class="${cls}" data-gal="${idx}">
            <img src="${item.src}" alt="${item.cap}" loading="lazy" />
            <span>${item.cap}</span>
          </button>
        `;
      })
      .join('');

    galleryGrid.querySelectorAll('.gal-item').forEach((btn) => {
      btn.addEventListener('click', () => openLightbox(Number(btn.getAttribute('data-gal'))));
    });
  }

  document.querySelectorAll('#galFilters .gal-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#galFilters .gal-pill').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      activeGalleryCat = btn.getAttribute('data-gcat') || 'best';
      renderGallery();
    });
  });

  document.getElementById('lbClose').addEventListener('click', () => (lightbox.hidden = true));
  document.getElementById('lbBackdrop').addEventListener('click', () => (lightbox.hidden = true));
  document.getElementById('lbPrev').addEventListener('click', () => openLightbox(lbIdx - 1));
  document.getElementById('lbNext').addEventListener('click', () => openLightbox(lbIdx + 1));

  document.addEventListener('keydown', (e) => {
    if (lightbox.hidden) return;
    if (e.key === 'Escape') lightbox.hidden = true;
    if (e.key === 'ArrowLeft') openLightbox(lbIdx - 1);
    if (e.key === 'ArrowRight') openLightbox(lbIdx + 1);
  });

  renderGallery();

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
    document.getElementById('cfgRouteKg').value = config.routeKg;
    document.getElementById('cfgRouteArka').value = config.routeArka;
    document.getElementById('cfgRoutePlotina').value = config.routePlotina;
    document.getElementById('cfgRouteKirovsky').value = config.routeKirovsky;
    document.getElementById('cfgPhone').value = config.phoneDisplay;
    document.getElementById('cfgMaxUrl').value = config.maxUrl;
    document.getElementById('cfgVkUrl').value = config.vkUrl;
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
    if (e.key === 'Enter') { e.preventDefault(); tryUnlock(); }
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
      routeKg: Number(document.getElementById('cfgRouteKg').value) || DEFAULT_CONFIG.routeKg,
      routeArka: Number(document.getElementById('cfgRouteArka').value) || DEFAULT_CONFIG.routeArka,
      routePlotina: Number(document.getElementById('cfgRoutePlotina').value) || DEFAULT_CONFIG.routePlotina,
      routeKirovsky: Number(document.getElementById('cfgRouteKirovsky').value) || DEFAULT_CONFIG.routeKirovsky,
      routeShahta: Number(document.getElementById('cfgRouteKirovsky').value) || DEFAULT_CONFIG.routeShahta,
      phoneDisplay: document.getElementById('cfgPhone').value.trim() || DEFAULT_CONFIG.phoneDisplay,
      maxUrl: document.getElementById('cfgMaxUrl').value.trim(),
      vkUrl: document.getElementById('cfgVkUrl').value.trim() || DEFAULT_CONFIG.vkUrl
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
  updateCalculator();
  renderGift();
  fetchGubakhaWeather();
})();
