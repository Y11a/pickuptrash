(function (root) {
  'use strict';

  const { i18n, rng, data, generator, audio, pixelart, store } = root.TrashApp;

  const $ = (id) => document.getElementById(id);

  // Runtime UI state
  let activeView = 'home'; // 'home' | 'collection' | 'trophies' | 'market'
  let revealQueue = [];
  let revealIndex = 0;
  let inspectingFromCollection = false;
  let currentCard = null;
  let pendingLevelUp = false;
  let isAnimatingOpen = false;
  let toastQueue = [];
  let toastBusy = false;

  // Collection filters
  let colFavOnly = false;
  let colSort = 'newest';
  let colQuery = '';
  let colRarities = new Set();

  // Sample gift code pointer
  let sampleGiftCursor = 0;

  // ---------- Helpers ----------
  function formatCountdown(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function enqueueTrophies(list) {
    if (!list || !list.length) return;
    list.forEach(tr => toastQueue.push(tr));
    pumpToast();
  }

  function pumpToast() {
    if (toastBusy || !toastQueue.length) return;
    toastBusy = true;
    const tr = toastQueue.shift();
    const toast = $('trophyToast');
    $('toastKicker').textContent = i18n.t('unlockedTrophy');
    $('toastTitle').textContent = i18n.pickText({ zh: tr.zh, en: tr.en });
    $('toastExp').textContent = i18n.t('expGain', { n: 2 });
    toast.hidden = false;
    audio.playTrophy();
    setTimeout(() => {
      toast.hidden = true;
      setTimeout(() => {
        toastBusy = false;
        pumpToast();
      }, 240);
    }, 2800);
  }

  // ---------- Topbar, Chrome & Localization ----------
  function applyStaticStrings() {
    const lang = i18n.getLang();
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    document.title = lang === 'en' ? '1 in 100B Trash Can — Offline Scavenger Game' : '百亿垃圾桶 — 离线翻垃圾收集游戏';

    $('brandPre').textContent = i18n.t('appTitlePre');
    $('brandMain').textContent = i18n.t('appTitleMain');
    $('brandTagline').textContent = i18n.t('tagline');
    $('swipeHintText').textContent = i18n.t('swipeHint');
    $('btnBatchOpen').textContent = i18n.t('batchOpenBtn');
    $('emptyBinTitle').textContent = i18n.t('noBagsTitle');
    $('emptyBinDesc').textContent = i18n.t('noBagsDesc');
    $('btnEmergencyRefill').textContent = i18n.t('refillNowBtn');
    $('btnBackToStash').textContent = '← ' + i18n.t('backToCollection');

    $('navHomeLabel').textContent = i18n.t('navHome');
    $('navCollectionLabel').textContent = i18n.t('navCollection');
    $('navTrophiesLabel').textContent = i18n.t('navTrophies');
    $('navMarketLabel').textContent = i18n.t('navMarket');
    $('btnLang').textContent = i18n.t('langBtn');
    $('giftsBtnLabel').textContent = i18n.t('giftsBtn');

    // Collection labels
    $('btnFilterAll').textContent = i18n.t('filterAll');
    $('btnFilterFav').textContent = i18n.t('filterFav');
    $('searchInput').placeholder = i18n.t('searchPlaceholder');
    const sortOpts = $('selectSort').options;
    const sortKeys = ['sortNewest', 'sortScore', 'sortValue', 'sortIntact', 'sortAbsurd', 'sortAroma', 'sortStory', 'sortFate'];
    for (let i = 0; i < sortKeys.length && i < sortOpts.length; i++) {
      sortOpts[i].textContent = i18n.t(sortKeys[i]);
    }

    // Market labels
    $('marketHeading').textContent = i18n.t('marketTitle');
    $('marketSubtitle').textContent = i18n.t('marketSubtitle');
    $('marketLockedText').textContent = i18n.t('marketLocked');
    $('legendBinTitle').textContent = i18n.t('legendBinTitle');
    $('legendBinDesc').textContent = i18n.t('legendBinDesc');
    $('basicSupplyTitle').textContent = i18n.t('basicSupplyTitle');
    $('basicSupplyDesc').textContent = i18n.t('basicSupplyDesc');
    $('rotatingTitle').textContent = i18n.t('rotatingTitle');

    // Modals static strings
    $('levelUpTitle').textContent = i18n.t('levelUpTitle');
    $('levelUpDesc').textContent = i18n.t('levelUpDesc');
    $('levelUpOkBtn').textContent = i18n.t('awesomeBtn');
    $('chestOpenTitle').textContent = i18n.t('chestOpenTitle');
    $('chestOpenDesc').textContent = i18n.t('chestOpenDesc');
    $('chestOkBtn').textContent = i18n.t('awesomeBtn');
    $('shareModalTitle').textContent = i18n.t('shareModalTitle');
    $('shareModalDesc').textContent = i18n.t('shareModalDesc');
    $('btnSaveShareImg').textContent = i18n.t('saveImgBtn');
    $('btnCopyShareCode').textContent = i18n.t('copyCodeBtn');
    $('giftsModalTitle').textContent = i18n.t('giftsModalTitle');
    $('btnClaimGift').textContent = i18n.t('claimGiftBtn');
    $('btnTrySampleGift').textContent = i18n.t('trySampleGift');
    $('aboutModalTitle').textContent = i18n.t('aboutModalTitle');
    $('aboutIntro').textContent = i18n.t('aboutIntro');
    $('aboutOffline').textContent = i18n.t('aboutOffline');
    $('btnExportSave').textContent = i18n.t('backupExport');
    $('btnImportSave').textContent = i18n.t('backupImport');
    $('btnResetSave').textContent = i18n.t('backupReset');
  }

  function renderChrome() {
    const st = store.getState();
    const isFresh = (st.metrics.packsOpened || 0) === 0;
    document.body.classList.toggle('fresh', isFresh);

    $('lvLabel').textContent = `${i18n.t('lvPrefix')} ${st.level}`;

    // XP 10 pips
    const pipsWrap = $('xpPips');
    if (pipsWrap.children.length !== store.EXP_PER_LEVEL) {
      pipsWrap.innerHTML = '';
      for (let i = 0; i < store.EXP_PER_LEVEL; i++) {
        const d = document.createElement('span');
        d.className = 'xp-pip';
        pipsWrap.appendChild(d);
      }
    }
    for (let i = 0; i < store.EXP_PER_LEVEL; i++) {
      pipsWrap.children[i].classList.toggle('filled', i < st.exp);
    }

    // Chest status
    const chestBtn = $('btnChest');
    const chestBadge = $('chestBadge');
    chestBtn.classList.toggle('ready', st.chests > 0);
    chestBtn.title = st.chests > 0 ? i18n.t('chestReady') : i18n.t('chestLocked');
    chestBadge.hidden = st.chests <= 0;
    chestBadge.textContent = String(st.chests);

    // Market tab unlocks at Lv 2 (visible from Lv 2 onward, matching 100bcards)
    const tabMarket = $('tabMarket');
    tabMarket.hidden = st.level < 2;
    const marketInfo = store.getMarketInfo();
    const marketBadge = $('marketBadge');
    marketBadge.hidden = marketInfo.claimableCount <= 0;
    marketBadge.textContent = String(marketInfo.claimableCount);

    // Gifts button unlocks at Lv 3
    $('btnGifts').hidden = st.level < 3;

    // Opened counter & Sound icon
    $('openedCounter').textContent = i18n.t('openedCount', { n: st.metrics.packsOpened || 0 });
    $('btnSound').textContent = audio.isEnabled() ? '🔊' : '🔇';
    $('btnSound').title = audio.isEnabled() ? i18n.t('soundOn') : i18n.t('soundOff');
  }

  // ---------- Home / Pack Stage ----------
  function renderPackStage() {
    const st = store.getState();
    const lang = i18n.getLang();

    // Ensure activeBinId has stock or falls back cleanly
    if (st.activeBinId !== 'basic' && !(st.bags[st.activeBinId] > 0)) {
      store.setActiveBin('basic');
    }
    const activeId = st.activeBinId || 'basic';
    const activeBin = data.BINS.find(b => b.id === activeId) || data.BINS[0];
    const qty = st.bags[activeId] || 0;

    // If basic is empty, check if another special bag has stock
    if (qty <= 0) {
      const altId = Object.keys(st.bags).find(k => st.bags[k] > 0);
      if (altId) {
        store.setActiveBin(altId);
        return renderPackStage();
      }
    }

    const empty = qty <= 0;
    $('emptyBinCard').hidden = !empty;
    $('pouchWrap').hidden = empty;
    $('stageHintRow').hidden = empty;
    $('batchRow').hidden = empty || activeId !== 'basic' || qty < 5;

    if (!empty) {
      pixelart.renderBinPouch($('activePouchCanvas'), activeBin, lang, false);
      $('pouchCountPill').textContent = `×${qty}`;
      const pouch = $('pouchInteractive');
      pouch.classList.remove('opening', 'dragging');
      pouch.style.setProperty('--tear', '0');
    } else {
      $('regenTimerText').textContent = formatCountdown(store.getBasicRegenRemainingMs());
    }

    // Extra bags tray (show whenever player holds >1 bin types or any non-basic bin)
    const ownedIds = Object.keys(st.bags).filter(k => (st.bags[k] || 0) > 0);
    const showTray = ownedIds.some(k => k !== 'basic');
    $('bagTraySection').hidden = !showTray;

    if (showTray) {
      const tray = $('bagTray');
      tray.innerHTML = '';
      // Put basic first if owned, then special bags
      const sortedIds = ownedIds.sort((a, b) => (a === 'basic' ? -1 : b === 'basic' ? 1 : a.localeCompare(b)));
      sortedIds.forEach(bid => {
        const bObj = data.BINS.find(x => x.id === bid);
        if (!bObj) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tray-slot' + (bid === activeId ? ' active' : '');
        btn.title = lang === 'en' ? bObj.en : bObj.zh;
        const cv = document.createElement('canvas');
        pixelart.renderBinPouch(cv, bObj, lang, true);
        const q = document.createElement('span');
        q.className = 'tray-qty';
        q.textContent = `×${st.bags[bid]}`;
        btn.appendChild(cv);
        btn.appendChild(q);
        btn.addEventListener('click', () => {
          audio.playClick();
          store.setActiveBin(bid);
          renderPackStage();
        });
        tray.appendChild(btn);
      });
    }
  }

  // ---------- 6-Axis Interactive SVG Radar ----------
  function buildRadarSvg(card) {
    const cx = 148, cy = 84, R = 52;
    const axes = [
      { key: 'value', label: i18n.t('statValue'), angle: -90 },
      { key: 'intact', label: i18n.t('statIntact'), angle: -30 },
      { key: 'absurd', label: i18n.t('statAbsurd'), angle: 30 },
      { key: 'aroma', label: i18n.t('statAroma'), angle: 90 },
      { key: 'story', label: i18n.t('statStory'), angle: 150 },
      { key: 'fate', label: i18n.t('statFate'), angle: 210 },
    ];

    const pt = (deg, radius) => {
      const rad = (deg * Math.PI) / 180;
      return [cx + Math.cos(rad) * radius, cy + Math.sin(rad) * radius];
    };

    const ringPath = (ratio) => {
      return axes.map(a => pt(a.angle, R * ratio).map(v => v.toFixed(1)).join(',')).join(' ');
    };

    // Data polygon — values > 100 spike past the outer hexagon just like 100bcards!
    const dataPts = axes.map(a => {
      const val = card.stats[a.key] || 0;
      const ratio = Math.max(0.08, Math.min(1.26, val / 100));
      return pt(a.angle, R * ratio);
    });
    const polyStr = dataPts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');

    const fillMap = {
      N: 'rgba(158, 109, 34, 0.22)',
      R: 'rgba(46, 99, 184, 0.24)',
      SR: 'rgba(107, 60, 168, 0.25)',
      SSR: 'rgba(201, 146, 50, 0.30)',
      UR: 'rgba(220, 98, 160, 0.28)',
    };
    const strokeMap = {
      N: '#9e6d22',
      R: '#2e63b8',
      SR: '#6b3ca8',
      SSR: '#b87e16',
      UR: '#b84284',
    };

    const fillCol = fillMap[card.rarity] || fillMap.N;
    const strokeCol = strokeMap[card.rarity] || strokeMap.N;

    let spokes = '';
    axes.forEach(a => {
      const [x, y] = pt(a.angle, R);
      spokes += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(35,31,27,0.11)" stroke-width="1"/>`;
    });

    let dots = '';
    dataPts.forEach(([x, y]) => {
      dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.8" fill="${strokeCol}" stroke="#fff" stroke-width="1"/>`;
    });

    let labels = '';
    axes.forEach(a => {
      const val = card.stats[a.key] || 0;
      const tag = card.statRarities ? card.statRarities[a.key] : null;
      const rad = (a.angle * Math.PI) / 180;
      const lx = cx + Math.cos(rad) * (R + 25);
      const ly = cy + Math.sin(rad) * (R + 20);
      const anchor = Math.cos(rad) > 0.2 ? 'start' : Math.cos(rad) < -0.2 ? 'end' : 'middle';
      const yOff = a.angle === -90 ? -4 : a.angle === 90 ? 11 : 2;
      const tagTxt = tag ? ` ${tag}` : '';
      const tagColor = tag === 'UR' ? '#c23a7e' : tag === 'SSR' ? '#b87e16' : tag === 'SR' ? '#6b3ca8' : '#2e63b8';

      labels += `
        <g class="radar-axis-group" data-stat="${a.key}" role="button" tabindex="0">
          <text x="${lx.toFixed(1)}" y="${(ly + yOff - 5).toFixed(1)}" text-anchor="${anchor}" class="radar-label-name">${escapeHtml(a.label)}</text>
          <text x="${lx.toFixed(1)}" y="${(ly + yOff + 8).toFixed(1)}" text-anchor="${anchor}" class="radar-label-val">${val}${tag ? `<tspan fill="${tagColor}" font-size="9.5" font-weight="900">${tagTxt}</tspan>` : ''}</text>
        </g>
      `;
    });

    return `
      <svg class="radar-svg" viewBox="0 0 296 174" aria-label="${escapeHtml(i18n.t('statsTitle'))}">
        <polygon points="${ringPath(1)}" fill="rgba(35,31,27,0.03)" stroke="rgba(35,31,27,0.14)" stroke-width="1"/>
        <polygon points="${ringPath(0.66)}" fill="none" stroke="rgba(35,31,27,0.09)" stroke-width="1"/>
        <polygon points="${ringPath(0.33)}" fill="none" stroke="rgba(35,31,27,0.07)" stroke-width="1"/>
        ${spokes}
        <polygon points="${polyStr}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="2" stroke-linejoin="round"/>
        ${dots}
        ${labels}
      </svg>
    `;
  }

  // ---------- Card Rendering & 3D Tilt ----------
  function buildCardElement(card) {
    const lang = i18n.getLang();
    const bin = data.BINS[card.binIdx] || data.BINS[0];
    const cat = data.CATEGORIES[card.cat] || data.CATEGORIES.daily;
    const mat = data.MATERIALS[card.mat] || data.MATERIALS.plastic;

    const el = document.createElement('article');
    el.className = `trash-card rarity-${card.rarity}`;

    const title = lang === 'en' ? card.titleEn : card.titleZh;
    const binName = lang === 'en' ? bin.en : bin.zh;
    const catName = lang === 'en' ? cat.en : cat.zh;
    const matName = lang === 'en' ? mat.en : mat.zh;
    const owner = lang === 'en' ? card.ownerEn : card.ownerZh;
    const reason = lang === 'en' ? card.reasonEn : card.reasonZh;
    const whisper = lang === 'en' ? card.whisperEn : card.whisperZh;

    const discardedStr = generator.formatAgo(card.discardedHours, lang);
    const decayLeftStr = generator.formatDuration(card.decayLeftDays, lang);
    const lifespanStr = generator.formatDuration(card.lifespanDays, lang);
    const priceStr = generator.formatPrice(card.price);

    let traitsHtml = '';
    (card.traitIds || []).forEach(tid => {
      const tr = data.TRAIT_MAP[tid];
      if (!tr) return;
      const tName = lang === 'en' ? tr.en : tr.zh;
      traitsHtml += `<button type="button" class="trait-chip t-${tr.r}" data-trait="${tr.id}"><span class="trait-mini-r">${tr.r}</span><span>${escapeHtml(tName)}</span></button>`;
    });

    el.innerHTML = `
      <div class="card-inner">
        <div class="card-portrait-wrap">
          <canvas class="card-portrait-canvas" width="168" height="88"></canvas>
          <span class="card-serial-tag">NO. ${escapeHtml(card.serial)}</span>
          ${card.isLegend ? `<span class="card-legend-stamp">${escapeHtml(i18n.t('legendBadge'))}</span>` : ''}
        </div>

        <div class="card-id-row">
          <span class="rarity-chip r-${card.rarity}">${card.rarity}</span>
          <div class="card-title-block">
            <h2 class="card-name">${escapeHtml(title)}</h2>
          </div>
          <button type="button" class="card-score-btn" data-action="score" title="${escapeHtml(i18n.t('scoreModalTitle'))}">${card.score}</button>
        </div>

        <div class="card-meta-lines">
          <div>${escapeHtml(i18n.t('fromBin', { bin: binName }))} · ${escapeHtml(catName)} · ${escapeHtml(matName)} · <span class="card-meta-price">¥${escapeHtml(priceStr)}</span></div>
          <div>${escapeHtml(i18n.t('prevOwner', { owner }))} · ${escapeHtml(reason)}</div>
        </div>

        <div class="lifecycle-box">
          <div class="lifecycle-cols">
            <div class="lc-col">
              <span class="lc-label">${escapeHtml(i18n.t('discardedLabel'))}</span>
              <span class="lc-val">${escapeHtml(discardedStr)}</span>
            </div>
            <div class="lc-col">
              <span class="lc-label">${escapeHtml(i18n.t('decayLeftLabel'))}</span>
              <span class="lc-val">${escapeHtml(decayLeftStr)}</span>
            </div>
            <div class="lc-col">
              <span class="lc-label">${escapeHtml(i18n.t('lifespanLabel'))}</span>
              <button type="button" class="lc-val clickable" data-action="lifespan">${escapeHtml(lifespanStr)}</button>
            </div>
          </div>
          <div class="lc-bar-track">
            <div class="lc-bar-fill" style="width:${card.progressPct}%"></div>
            <div class="lc-bar-dot" style="left:${card.progressPct}%"></div>
          </div>
        </div>

        <div class="card-whisper">${escapeHtml(whisper)}</div>

        <div class="radar-wrap">${buildRadarSvg(card)}</div>

        <div class="card-traits">${traitsHtml}</div>
      </div>
    `;

    // Render crisp pixel art onto portrait canvas
    const portraitCanvas = el.querySelector('.card-portrait-canvas');
    pixelart.renderItemPortrait(portraitCanvas, card);

    // Interactive click handlers inside card
    el.querySelector('[data-action="score"]').addEventListener('click', () => {
      audio.playClick();
      const rk = generator.computeStatRank(card.score);
      openRankModal(
        i18n.t('scoreModalTitle'),
        String(card.score),
        rk,
        `${i18n.t('rarityNames')[card.rarity]} · ${i18n.t('estPrice', { price: priceStr })}`
      );
    });

    el.querySelector('[data-action="lifespan"]').addEventListener('click', () => {
      audio.playClick();
      const rk = generator.computeLifespanRank(card.lifespanDays);
      openRankModal(
        i18n.t('lifespanModalTitle'),
        lifespanStr,
        rk,
        `${i18n.t('materialLabel', { mat: matName })} — ${i18n.t('lifespanExplain')}`
      );
    });

    el.querySelectorAll('.radar-axis-group').forEach(g => {
      g.addEventListener('click', () => {
        audio.playClick();
        const key = g.getAttribute('data-stat');
        const labelKey = 'stat' + key.charAt(0).toUpperCase() + key.slice(1);
        const val = card.stats[key] || 0;
        const rk = generator.computeStatRank(val);
        const tag = card.statRarities ? card.statRarities[key] : null;
        openRankModal(
          `${i18n.t(labelKey)} · ${i18n.t('statsTitle')}`,
          tag ? `${val} (${tag})` : String(val),
          rk,
          ''
        );
      });
    });

    el.querySelectorAll('.trait-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        audio.playClick();
        const tid = btn.getAttribute('data-trait');
        const tr = data.TRAIT_MAP[tid];
        if (!tr) return;
        const rank = Math.max(1, Math.round((tr.pct / 100) * 100000000000));
        const beats = (100 - tr.pct).toFixed(tr.pct < 0.05 ? 4 : 2);
        openRankModal(
          `${tr.r} · ${lang === 'en' ? tr.en : tr.zh}`,
          `${tr.pct}%`,
          { rank, beats },
          lang === 'en' ? tr.descEn : tr.descZh
        );
      });
    });

    // Subtle 3D tilt following pointer
    el.addEventListener('pointermove', (ev) => {
      if (ev.pointerType === 'touch') return;
      const rect = el.getBoundingClientRect();
      const nx = (ev.clientX - rect.left) / rect.width;
      const ny = (ev.clientY - rect.top) / rect.height;
      const ry = (nx - 0.5) * 11;
      const rx = (0.5 - ny) * 9;
      el.classList.add('tilting');
      el.style.setProperty('--rx', rx.toFixed(2) + 'deg');
      el.style.setProperty('--ry', ry.toFixed(2) + 'deg');
      el.style.setProperty('--mx', (nx * 100).toFixed(1) + '%');
    });

    el.addEventListener('pointerleave', () => {
      el.classList.remove('tilting');
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    });

    return el;
  }

  // ---------- Reveal FX ----------
  function playRarityCeremony(rarityIdx, rarityName) {
    audio.playReveal(rarityIdx);

    const flash = $('fxFlash');
    const ring = $('fxRing');
    const motes = $('fxMotes');

    flash.className = 'fx-flash';
    ring.className = 'fx-ring';
    motes.innerHTML = '';
    void flash.offsetWidth;

    if (rarityIdx >= 1) {
      flash.classList.add('burst-' + rarityName);
    }
    if (rarityIdx >= 3) {
      ring.classList.add('ring-' + rarityName);
      document.body.classList.remove('shake');
      void document.body.offsetWidth;
      document.body.classList.add('shake');
      setTimeout(() => document.body.classList.remove('shake'), 480);

      // Rising celebration motes
      const colors = rarityIdx === 4
        ? ['#ff7eb3', '#ffd166', '#6be3b8', '#6cb3ff', '#fff7d6']
        : ['#ffe082', '#d9a12b', '#fff5cc'];
      const count = rarityIdx === 4 ? 26 : 16;
      for (let i = 0; i < count; i++) {
        const m = document.createElement('span');
        m.className = 'mote';
        m.style.left = (20 + Math.random() * 60) + '%';
        m.style.top = (38 + Math.random() * 24) + '%';
        m.style.background = colors[i % colors.length];
        m.style.setProperty('--dx', ((Math.random() - 0.5) * 180).toFixed(0) + 'px');
        m.style.setProperty('--dy', (-80 - Math.random() * 170).toFixed(0) + 'px');
        motes.appendChild(m);
      }
      setTimeout(() => { motes.innerHTML = ''; }, 1300);
    }
  }

  function showCardOnStage(card, opts) {
    opts = opts || {};
    currentCard = card;
    document.body.classList.add('showing-card');
    $('packStage').hidden = true;
    $('cardStage').hidden = false;

    const mount = $('cardMount');
    mount.innerHTML = '';
    mount.className = 'card-mount';
    void mount.offsetWidth;

    const cardEl = buildCardElement(card);
    mount.appendChild(cardEl);

    if (opts.animate !== false) {
      mount.classList.add('reveal-' + card.rarityIdx);
      playRarityCeremony(card.rarityIdx, card.rarity);
    }

    // Back / progress / exp header pills
    $('btnBackToStash').hidden = !inspectingFromCollection;
    const hasMoreInQueue = !inspectingFromCollection && revealQueue.length > 1;
    $('stackProgressPill').hidden = !hasMoreInQueue;
    $('cardStackBack').hidden = !hasMoreInQueue || revealIndex >= revealQueue.length - 1;
    if (hasMoreInQueue) {
      $('stackProgressPill').textContent = `${revealIndex + 1} / ${revealQueue.length}`;
    }

    const expPill = $('expFloatPill');
    if (opts.expGain) {
      expPill.textContent = i18n.t('expGain', { n: opts.expGain });
      expPill.hidden = false;
    } else {
      expPill.hidden = true;
    }

    // Action bar buttons
    syncFavButton(card);
    $('btnCardShare').hidden = inspectingFromCollection;

    const nextLabel = $('cardNextLabel');
    const dots = $('stepDots');
    if (inspectingFromCollection) {
      nextLabel.textContent = i18n.t('shareBtn');
      dots.hidden = true;
    } else if (revealIndex < revealQueue.length - 1) {
      nextLabel.textContent = i18n.t('nextCard');
      dots.hidden = false;
      dots.innerHTML = '';
      for (let i = 0; i < revealQueue.length; i++) {
        const d = document.createElement('span');
        d.className = 'step-dot' + (i === revealIndex ? ' active' : '');
        dots.appendChild(d);
      }
    } else {
      nextLabel.textContent = i18n.t('nextPack');
      dots.hidden = true;
    }

    // Scroll main stage smoothly to top so full card is framed
    document.querySelector('.stage-main').scrollTop = 0;
  }

  function syncFavButton(card) {
    const btn = $('btnCardFav');
    const ic = $('cardFavIcon');
    const on = !!(card && card.fav);
    btn.classList.toggle('fav-on', on);
    ic.textContent = on ? '♥' : '♡';
    btn.title = on ? i18n.t('favoritedBtn') : i18n.t('favoriteBtn');
  }

  function closeCardStageToPack() {
    inspectingFromCollection = false;
    revealQueue = [];
    revealIndex = 0;
    currentCard = null;
    document.body.classList.remove('showing-card');
    $('cardStage').hidden = true;
    $('packStage').hidden = false;
    renderChrome();
    renderPackStage();

    if (pendingLevelUp) {
      pendingLevelUp = false;
      openLevelUpModal();
    }
  }

  function triggerOpenBag(opts) {
    opts = opts || {};
    if (isAnimatingOpen) return;
    const st = store.getState();
    const binId = st.activeBinId || 'basic';
    if ((st.bags[binId] || 0) <= 0) return;

    isAnimatingOpen = true;
    audio.playRustle();
    const pouch = $('pouchInteractive');
    pouch.classList.remove('dragging');
    pouch.classList.add('opening');

    setTimeout(() => {
      const res = store.openBag(binId, opts);
      isAnimatingOpen = false;
      if (!res || !res.cards.length) {
        renderPackStage();
        return;
      }

      inspectingFromCollection = false;
      revealQueue = res.cards;
      revealIndex = 0;
      if (res.leveled > 0) pendingLevelUp = true;

      renderChrome();
      enqueueTrophies(res.newlyUnlocked);
      showCardOnStage(revealQueue[0], {
        animate: true,
        expGain: revealQueue.length === 1 ? res.expTotal : (revealQueue[0].rarityIdx >= 3 ? 4 : revealQueue[0].rarityIdx === 2 ? 3 : revealQueue[0].rarityIdx === 1 ? 2 : 1),
      });
    }, 340);
  }

  // ---------- Collection / Stash View ----------
  function renderCollectionView() {
    const cards = store.getCards();
    const lang = i18n.getLang();

    let favCount = 0;
    let totalVal = 0;
    cards.forEach(c => {
      if (c.fav) favCount++;
      totalVal += (c.price || 0);
    });

    $('collectionSummary').textContent = i18n.t('collectionSummary', {
      total: cards.length,
      fav: favCount,
      val: generator.formatPrice(totalVal),
    });

    // Filter
    const q = colQuery.trim().toLowerCase();
    let list = cards.filter(c => {
      if (colFavOnly && !c.fav) return false;
      if (colRarities.size > 0 && !colRarities.has(c.rarity)) return false;
      if (q) {
        const bin = data.BINS[c.binIdx] || data.BINS[0];
        const traitText = (c.traitIds || []).map(id => {
          const tr = data.TRAIT_MAP[id];
          return tr ? (tr.zh + ' ' + tr.en) : '';
        }).join(' ');
        const hay = `${c.titleZh} ${c.titleEn} ${c.ownerZh} ${c.ownerEn} ${bin.zh} ${bin.en} ${c.serial} ${traitText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // Sort
    list = list.slice();
    if (colSort === 'newest') list.sort((a, b) => (b.obtainedAt || 0) - (a.obtainedAt || 0));
    else if (colSort === 'score') list.sort((a, b) => b.score - a.score);
    else if (colSort === 'value') list.sort((a, b) => (b.price || 0) - (a.price || 0) || b.stats.value - a.stats.value);
    else list.sort((a, b) => (b.stats[colSort] || 0) - (a.stats[colSort] || 0));

    const grid = $('collectionGrid');
    const emptyEl = $('collectionEmpty');
    grid.innerHTML = '';

    if (!list.length) {
      emptyEl.hidden = false;
      emptyEl.textContent = cards.length ? i18n.t('emptyFilter') : i18n.t('emptyCollection');
      return;
    }
    emptyEl.hidden = true;

    const frag = document.createDocumentFragment();
    // Render up to 160 cards cleanly for snappy offline performance
    const renderCount = Math.min(list.length, 160);
    for (let i = 0; i < renderCount; i++) {
      const c = list[i];
      const bin = data.BINS[c.binIdx] || data.BINS[0];
      const tile = document.createElement('div');
      tile.className = `mini-card r-${c.rarity}`;
      tile.innerHTML = `
        <div class="mini-card-inner">
          <div class="mini-thumb-wrap">
            <canvas width="168" height="88"></canvas>
            <button type="button" class="mini-fav-btn ${c.fav ? 'fav-on' : ''}" aria-label="收藏">${c.fav ? '♥' : '♡'}</button>
          </div>
          <div class="mini-head-row">
            <span class="mini-r-score rarity-chip r-${c.rarity}">${c.rarity} · ${c.score}</span>
            <span class="mini-price">¥${escapeHtml(generator.formatPrice(c.price))}</span>
          </div>
          <div class="mini-title">${escapeHtml(lang === 'en' ? c.titleEn : c.titleZh)}</div>
          <div class="mini-meta">${escapeHtml(lang === 'en' ? bin.shortEn : bin.shortZh)} · #${c.serial.slice(-5)}</div>
        </div>
      `;

      pixelart.renderItemPortrait(tile.querySelector('canvas'), c);

      tile.querySelector('.mini-fav-btn').addEventListener('click', (ev) => {
        ev.stopPropagation();
        audio.playClick();
        const res = store.toggleFavorite(c.uid);
        if (res) {
          enqueueTrophies(res.newlyUnlocked);
          if (res.leveled > 0) renderChrome();
          renderCollectionView();
        }
      });

      tile.addEventListener('click', () => {
        audio.playClick();
        inspectingFromCollection = true;
        switchView('home', true);
        showCardOnStage(c, { animate: false });
      });

      frag.appendChild(tile);
    }
    grid.appendChild(frag);
  }

  // ---------- Trophies View ----------
  function renderTrophiesView() {
    const st = store.getState();
    const lang = i18n.getLang();
    const snap = store.computeMetricsSnapshot();
    const unlockedSet = new Set(st.unlockedTrophies || []);

    $('trophiesSummary').textContent = i18n.t('trophiesSummary', {
      done: unlockedSet.size,
      total: data.TROPHIES.length,
    });

    const list = $('trophiesList');
    list.innerHTML = '';

    // Show unlocked first, then closest to unlocking
    const ordered = data.TROPHIES.slice().sort((a, b) => {
      const ua = unlockedSet.has(a.id) ? 1 : 0;
      const ub = unlockedSet.has(b.id) ? 1 : 0;
      if (ua !== ub) return ub - ua;
      const pa = Math.min(1, (snap[a.metric] || 0) / a.target);
      const pb = Math.min(1, (snap[b.metric] || 0) / b.target);
      return pb - pa;
    });

    const frag = document.createDocumentFragment();
    ordered.forEach(tr => {
      const unlocked = unlockedSet.has(tr.id);
      const cur = Math.min(tr.target, snap[tr.metric] || 0);
      const pct = Math.round((cur / tr.target) * 100);
      let dots = '';
      for (let t = 1; t <= 5; t++) {
        dots += `<span class="tier-dot ${t <= tr.tier ? 'on' : ''}"></span>`;
      }
      const row = document.createElement('div');
      row.className = 'trophy-card' + (unlocked ? ' unlocked' : '');
      row.innerHTML = `
        <div class="trophy-cup" aria-hidden="true">${unlocked ? '🏆' : '🔒'}</div>
        <div class="trophy-main">
          <div class="trophy-top">
            <span class="trophy-name">${escapeHtml(lang === 'en' ? tr.en : tr.zh)}</span>
            <span class="trophy-tier-dots">${dots}</span>
          </div>
          <div class="trophy-desc">${escapeHtml(lang === 'en' ? tr.descEn : tr.descZh)}</div>
          <div class="trophy-bar-row">
            <div class="trophy-bar"><div class="trophy-bar-fill" style="width:${unlocked ? 100 : pct}%"></div></div>
            <span class="trophy-count">${unlocked ? tr.target : cur} / ${tr.target}</span>
          </div>
        </div>
      `;
      frag.appendChild(row);
    });
    list.appendChild(frag);
  }

  // ---------- Spots / Market View ----------
  let renderedMarketSlotKey = -1;
  let renderedBasicWasCooling = false;
  let renderedLegendWasCooling = false;

  function renderMarketView() {
    const st = store.getState();
    const lang = i18n.getLang();
    const locked = st.level < 2;
    $('marketLockedBox').hidden = !locked;
    $('marketContent').hidden = locked;
    if (locked) return;

    const info = store.getMarketInfo();
    renderedMarketSlotKey = info.slotKey;
    renderedBasicWasCooling = info.basicSupplyLeftMs > 0;
    renderedLegendWasCooling = st.level >= 10 && info.legendLeftMs > 0;

    // Legend dumpster
    const legendBin = data.BINS.find(b => b.id === 'legend');
    pixelart.renderBinPouch($('marketLegendCanvas'), legendBin, lang, true);
    const btnLeg = $('btnClaimLegend');
    const cdLeg = $('legendCooldown');
    if (st.level < 10) {
      btnLeg.disabled = true;
      btnLeg.textContent = i18n.t('legendBinLocked');
      cdLeg.textContent = '';
    } else if (info.legendLeftMs > 0) {
      btnLeg.disabled = true;
      btnLeg.textContent = i18n.t('claimed');
      cdLeg.textContent = i18n.t('resetIn', { time: formatCountdown(info.legendLeftMs) });
    } else {
      btnLeg.disabled = false;
      btnLeg.textContent = i18n.t('claimFree');
      cdLeg.textContent = '';
    }

    // Basic supply x5
    const basicBin = data.BINS[0];
    pixelart.renderBinPouch($('marketBasicCanvas'), basicBin, lang, true);
    const btnBasic = $('btnClaimBasic');
    const cdBasic = $('basicCooldown');
    if (info.basicSupplyLeftMs > 0) {
      btnBasic.disabled = true;
      btnBasic.textContent = i18n.t('claimed');
      cdBasic.textContent = i18n.t('resetIn', { time: formatCountdown(info.basicSupplyLeftMs) });
    } else {
      btnBasic.disabled = false;
      btnBasic.textContent = i18n.t('claimFree');
      cdBasic.textContent = '';
    }

    // 15-min rotating shelf
    $('slotTimer').textContent = formatCountdown(info.slotRemainingMs);
    const shelfGrid = $('marketShelfGrid');
    shelfGrid.innerHTML = '';

    info.shelf.forEach(bin => {
      const claimed = info.claimedInSlot.includes(bin.id);
      const cell = document.createElement('div');
      cell.className = 'shelf-item' + (bin.tier === 'rare' ? ' featured' : '');
      const cv = document.createElement('canvas');
      pixelart.renderBinPouch(cv, bin, lang, true);
      const nameEl = document.createElement('div');
      nameEl.className = 'shelf-name';
      nameEl.textContent = lang === 'en' ? bin.shortEn : bin.shortZh;
      const subEl = document.createElement('div');
      subEl.className = 'shelf-sub';
      subEl.textContent = i18n.t('cardCountUnit', { n: bin.cards });
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'claim-btn';
      btn.disabled = claimed;
      btn.textContent = claimed ? i18n.t('claimed') : i18n.t('claimFree');
      btn.addEventListener('click', () => {
        audio.playClick();
        const res = store.claimMarketSpot(bin.id);
        if (res) {
          enqueueTrophies(res.newlyUnlocked);
          renderChrome();
          renderMarketView();
        }
      });

      cell.appendChild(cv);
      cell.appendChild(nameEl);
      cell.appendChild(subEl);
      cell.appendChild(btn);
      shelfGrid.appendChild(cell);
    });
  }

  function updateMarketTimers() {
    const st = store.getState();
    if (st.level < 2) return;
    const info = store.getMarketInfo();
    const basicNowCooling = info.basicSupplyLeftMs > 0;
    const legendNowCooling = st.level >= 10 && info.legendLeftMs > 0;

    if (
      info.slotKey !== renderedMarketSlotKey ||
      basicNowCooling !== renderedBasicWasCooling ||
      legendNowCooling !== renderedLegendWasCooling
    ) {
      renderMarketView();
      return;
    }

    $('slotTimer').textContent = formatCountdown(info.slotRemainingMs);
    if (basicNowCooling) {
      $('basicCooldown').textContent = i18n.t('resetIn', { time: formatCountdown(info.basicSupplyLeftMs) });
    }
    if (legendNowCooling) {
      $('legendCooldown').textContent = i18n.t('resetIn', { time: formatCountdown(info.legendLeftMs) });
    }
  }

  // ---------- View Navigation ----------
  function switchView(viewName, keepCardStage) {
    activeView = viewName;
    const map = {
      home: $('viewHome'),
      collection: $('viewCollection'),
      trophies: $('viewTrophies'),
      market: $('viewMarket'),
    };
    Object.keys(map).forEach(k => {
      const active = k === viewName;
      map[k].hidden = !active;
      map[k].classList.toggle('active', active);
    });
    document.querySelectorAll('.dock-tab').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-view') === viewName);
    });

    if (viewName === 'home') {
      if (!keepCardStage) {
        if (!currentCard) {
          document.body.classList.remove('showing-card');
          $('cardStage').hidden = true;
          $('packStage').hidden = false;
          renderPackStage();
        } else {
          document.body.classList.add('showing-card');
        }
      }
    } else if (viewName === 'collection') {
      document.body.classList.remove('showing-card');
      renderCollectionView();
    } else if (viewName === 'trophies') {
      document.body.classList.remove('showing-card');
      renderTrophiesView();
    } else if (viewName === 'market') {
      document.body.classList.remove('showing-card');
      renderMarketView();
    }
    document.querySelector('.stage-main').scrollTop = 0;
  }

  // ---------- Modals ----------
  function renderOddsTable(container, level, bin) {
    const odds = generator.getOdds(level, bin);
    const names = i18n.t('rarityNames');
    container.innerHTML = '';
    data.RARITIES.forEach(r => {
      const row = document.createElement('div');
      row.className = 'odds-row';
      row.innerHTML = `
        <span><span class="rarity-chip r-${r}">${r}</span> ${escapeHtml(names[r])}</span>
        <span class="odds-pct">${odds[r].toFixed(3)}%</span>
      `;
      container.appendChild(row);
    });
  }

  function openOddsModal() {
    const st = store.getState();
    const activeBin = data.BINS.find(b => b.id === st.activeBinId) || data.BINS[0];
    $('oddsModalTitle').textContent = i18n.t('oddsModalTitle', { lv: st.level }) + ` (${i18n.getLang() === 'en' ? activeBin.shortEn : activeBin.shortZh})`;
    renderOddsTable($('oddsTable'), st.level, activeBin);
    $('oddsNote').textContent = i18n.t('oddsNote');
    $('dlgOdds').showModal();
  }

  function openRankModal(title, hero, rk, extraDesc) {
    $('rankModalTitle').textContent = title;
    $('rankHeroValue').textContent = hero;
    $('rankLineText').textContent = i18n.t('rankOutOf', { rank: rk.rank.toLocaleString() });
    $('rankBeatsText').textContent = i18n.t('beatsPct', { pct: rk.beats });
    $('rankExtraDesc').textContent = extraDesc || '';
    $('dlgRank').showModal();
  }

  function openLevelUpModal() {
    const st = store.getState();
    audio.playReveal(3);
    $('levelUpBadge').textContent = `${i18n.t('lvPrefix')} ${st.level}`;
    renderOddsTable($('levelUpOdds'), st.level, data.BINS[0]);
    $('dlgLevelUp').showModal();
  }

  function openChestModal() {
    const st = store.getState();
    if (st.chests <= 0) {
      openOddsModal();
      return;
    }
    const res = store.openChest();
    if (!res) return;
    audio.playReveal(2);
    const lang = i18n.getLang();
    pixelart.renderBinPouch($('chestRewardCanvas'), res.bin, lang, true);
    $('chestRewardName').textContent = `${lang === 'en' ? res.bin.en : res.bin.zh} · ${i18n.t('cardCountUnit', { n: res.bin.cards })}`;
    renderChrome();
    if (activeView === 'home' && !currentCard) renderPackStage();
    enqueueTrophies(res.newlyUnlocked);
    $('dlgChest').showModal();
  }

  function openShareModal(card) {
    if (!card) return;
    const lang = i18n.getLang();
    pixelart.renderSharePng($('sharePreviewCanvas'), card, lang);
    $('shareCodeText').textContent = card.code;
    $('btnCopyShareCode').textContent = i18n.t('copyCodeBtn');

    const res = store.recordShare();
    enqueueTrophies(res.newlyUnlocked);
    renderChrome();
    $('dlgShare').showModal();
  }

  function openGiftsModal() {
    const left = store.getGiftsRemaining();
    $('giftsModalDesc').textContent = i18n.t('giftsModalDesc', { left });
    $('giftCodeInput').value = '';
    $('giftMsg').hidden = true;
    $('dlgGifts').showModal();
  }

  function openAboutModal() {
    $('backupStatus').hidden = true;
    $('dlgAbout').showModal();
  }

  // ---------- Drag-to-Rip & Tap Gesture on Pouch ----------
  function bindPouchGestures() {
    const pouch = $('pouchInteractive');
    let tracking = false;
    let startX = 0;
    let startY = 0;
    let maxTear = 0;
    let moved = false;

    pouch.addEventListener('pointerdown', (ev) => {
      if (isAnimatingOpen) return;
      tracking = true;
      startX = ev.clientX;
      startY = ev.clientY;
      maxTear = 0;
      moved = false;
      pouch.setPointerCapture(ev.pointerId);
      pouch.classList.add('dragging');
    });

    pouch.addEventListener('pointermove', (ev) => {
      if (!tracking) return;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (Math.hypot(dx, dy) > 8) moved = true;
      const rect = pouch.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, dx / (rect.width * 0.62)));
      maxTear = Math.max(maxTear, progress);
      pouch.style.setProperty('--tear', progress.toFixed(3));
      if (progress >= 0.78) {
        tracking = false;
        triggerOpenBag({ viaDrag: true });
      }
    });

    const finishPointer = () => {
      if (!tracking) return;
      tracking = false;
      pouch.classList.remove('dragging');
      if (!moved || maxTear >= 0.55) {
        triggerOpenBag({ viaDrag: maxTear >= 0.55 });
      } else {
        pouch.style.setProperty('--tear', '0');
      }
    };

    pouch.addEventListener('pointerup', finishPointer);
    pouch.addEventListener('pointercancel', () => {
      tracking = false;
      pouch.classList.remove('dragging');
      pouch.style.setProperty('--tear', '0');
    });

    pouch.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        triggerOpenBag({ viaDrag: false });
      }
    });
  }

  // ---------- Wire Up All Controls ----------
  function bindEvents() {
    bindPouchGestures();

    $('btnBatchOpen').addEventListener('click', () => {
      triggerOpenBag({ batch: true, viaDrag: false });
    });

    $('btnEmergencyRefill').addEventListener('click', () => {
      audio.playClick();
      if (store.emergencyRefillBasic()) {
        renderPackStage();
      }
    });

    // Card Stage controls
    $('btnCardNext').addEventListener('click', () => {
      audio.playClick();
      if (inspectingFromCollection) {
        openShareModal(currentCard);
        return;
      }
      if (revealIndex < revealQueue.length - 1) {
        revealIndex += 1;
        const c = revealQueue[revealIndex];
        const expEach = c.rarityIdx >= 3 ? 4 : c.rarityIdx === 2 ? 3 : c.rarityIdx === 1 ? 2 : 1;
        showCardOnStage(c, { animate: true, expGain: expEach });
      } else {
        closeCardStageToPack();
      }
    });

    $('btnBackToStash').addEventListener('click', () => {
      audio.playClick();
      inspectingFromCollection = false;
      currentCard = null;
      $('cardStage').hidden = true;
      $('packStage').hidden = false;
      switchView('collection');
    });

    $('btnCardFav').addEventListener('click', () => {
      if (!currentCard) return;
      audio.playClick();
      const res = store.toggleFavorite(currentCard.uid);
      if (res) {
        currentCard.fav = res.fav;
        syncFavButton(currentCard);
        enqueueTrophies(res.newlyUnlocked);
        if (res.leveled > 0) renderChrome();
      }
    });

    $('btnCardShare').addEventListener('click', () => {
      audio.playClick();
      openShareModal(currentCard);
    });

    // Dock navigation
    document.querySelectorAll('.dock-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        audio.playClick();
        const target = btn.getAttribute('data-view');
        if (target === 'home' && activeView === 'home' && currentCard) {
          closeCardStageToPack();
        } else {
          switchView(target);
        }
      });
    });

    // Topbar buttons
    $('btnOdds').addEventListener('click', () => { audio.playClick(); openOddsModal(); });
    $('btnChest').addEventListener('click', () => { audio.playClick(); openChestModal(); });

    // Utility footer
    $('btnAbout').addEventListener('click', () => { audio.playClick(); openAboutModal(); });
    $('btnGifts').addEventListener('click', () => { audio.playClick(); openGiftsModal(); });
    $('btnSound').addEventListener('click', () => {
      store.toggleSound();
      audio.playClick();
      renderChrome();
    });
    $('btnLang').addEventListener('click', () => {
      audio.playClick();
      const next = i18n.getLang() === 'zh' ? 'en' : 'zh';
      store.setLang(next);
      applyStaticStrings();
      renderChrome();
      if (activeView === 'home') {
        if (currentCard) showCardOnStage(currentCard, { animate: false });
        else renderPackStage();
      } else if (activeView === 'collection') {
        renderCollectionView();
      } else if (activeView === 'trophies') {
        renderTrophiesView();
      } else if (activeView === 'market') {
        renderMarketView();
      }
    });

    // Collection filters
    $('btnFilterAll').addEventListener('click', () => {
      audio.playClick();
      colFavOnly = false;
      $('btnFilterAll').classList.add('active');
      $('btnFilterFav').classList.remove('active');
      renderCollectionView();
    });
    $('btnFilterFav').addEventListener('click', () => {
      audio.playClick();
      colFavOnly = true;
      $('btnFilterFav').classList.add('active');
      $('btnFilterAll').classList.remove('active');
      renderCollectionView();
    });
    $('selectSort').addEventListener('change', (ev) => {
      colSort = ev.target.value;
      renderCollectionView();
    });
    $('searchInput').addEventListener('input', (ev) => {
      colQuery = ev.target.value;
      renderCollectionView();
    });
    document.querySelectorAll('.r-filter-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        audio.playClick();
        const r = btn.getAttribute('data-r');
        if (colRarities.has(r)) {
          colRarities.delete(r);
          btn.classList.remove('active');
        } else {
          colRarities.add(r);
          btn.classList.add('active');
        }
        renderCollectionView();
      });
    });

    // Market buttons
    $('btnClaimBasic').addEventListener('click', () => {
      audio.playClick();
      const res = store.claimMarketBasic();
      if (res) {
        enqueueTrophies(res.newlyUnlocked);
        renderChrome();
        renderMarketView();
      }
    });
    $('btnClaimLegend').addEventListener('click', () => {
      audio.playClick();
      const res = store.claimMarketLegend();
      if (res) {
        enqueueTrophies(res.newlyUnlocked);
        renderChrome();
        renderMarketView();
      }
    });

    // Share modal actions
    $('btnSaveShareImg').addEventListener('click', () => {
      const cv = $('sharePreviewCanvas');
      const link = document.createElement('a');
      link.download = `trash-card-${currentCard ? currentCard.serial : 'find'}.png`;
      link.href = cv.toDataURL('image/png');
      link.click();
    });
    $('btnCopyShareCode').addEventListener('click', () => {
      const code = $('shareCodeText').textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      $('btnCopyShareCode').textContent = i18n.t('copiedBtn');
      setTimeout(() => { $('btnCopyShareCode').textContent = i18n.t('copyCodeBtn'); }, 1600);
    });

    // Gift redemption modal
    $('btnTrySampleGift').addEventListener('click', () => {
      audio.playClick();
      const sample = data.SAMPLE_GIFT_SEEDS[sampleGiftCursor % data.SAMPLE_GIFT_SEEDS.length];
      sampleGiftCursor++;
      $('giftCodeInput').value = rng.encodeItemCode(sample);
      $('giftMsg').hidden = true;
    });
    $('btnClaimGift').addEventListener('click', () => {
      const raw = $('giftCodeInput').value.trim();
      const res = store.claimGiftCode(raw);
      const msg = $('giftMsg');
      msg.hidden = false;
      if (!res.ok) {
        msg.className = 'gift-msg';
        msg.textContent = res.err === 'limit' ? i18n.t('giftLimitReached')
          : res.err === 'duplicate' ? i18n.t('giftDuplicate')
          : i18n.t('giftInvalid');
        return;
      }
      $('dlgGifts').close();
      enqueueTrophies(res.newlyUnlocked);
      renderChrome();
      inspectingFromCollection = false;
      revealQueue = [res.card];
      revealIndex = 0;
      switchView('home', true);
      showCardOnStage(res.card, { animate: true });
    });

    // About & Backup Save actions
    $('btnExportSave').addEventListener('click', () => {
      const json = store.exportBackupJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pickuptrash-save-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      const stEl = $('backupStatus');
      stEl.textContent = i18n.t('backupCopied');
      stEl.hidden = false;
    });
    $('btnImportSave').addEventListener('click', () => {
      $('importFileInput').click();
    });
    $('importFileInput').addEventListener('change', (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const ok = store.importBackupJson(String(reader.result || ''));
        const stEl = $('backupStatus');
        stEl.hidden = false;
        stEl.textContent = ok ? i18n.t('backupImported') : i18n.t('backupImportErr');
        if (ok) {
          applyStaticStrings();
          renderChrome();
          closeCardStageToPack();
        }
      };
      reader.readAsText(file);
      ev.target.value = '';
    });
    $('btnResetSave').addEventListener('click', () => {
      if (!window.confirm(i18n.t('confirmReset'))) return;
      store.resetSave();
      $('dlgAbout').close();
      applyStaticStrings();
      renderChrome();
      switchView('home');
      closeCardStageToPack();
    });

    // Generic dialog close buttons & backdrop tap-to-close
    document.querySelectorAll('dialog.sheet-dialog').forEach(dlg => {
      dlg.querySelectorAll('[data-close]').forEach(btn => {
        btn.addEventListener('click', () => dlg.close());
      });
      dlg.addEventListener('click', (ev) => {
        if (ev.target === dlg) dlg.close();
      });
    });

    // Keyboard shortcut on card stage
    document.addEventListener('keydown', (ev) => {
      if (document.querySelector('dialog[open]')) return;
      if (activeView === 'home' && !$('cardStage').hidden && (ev.key === 'ArrowRight' || ev.key === 'Enter')) {
        if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
        $('btnCardNext').click();
      }
    });
  }

  // ---------- 1-Second Live Offline Timer Loop ----------
  function startTickLoop() {
    setInterval(() => {
      const gained = store.tickBasicRegen();
      if (gained && activeView === 'home' && !$('packStage').hidden) {
        renderPackStage();
      }
      if (activeView === 'home' && !$('emptyBinCard').hidden) {
        $('regenTimerText').textContent = formatCountdown(store.getBasicRegenRemainingMs());
      }
      if (activeView === 'market') {
        updateMarketTimers();
      }
      renderChrome();
    }, 1000);
  }

  // ---------- Init ----------
  function init() {
    store.load();
    applyStaticStrings();
    bindEvents();
    renderChrome();
    renderPackStage();
    startTickLoop();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
