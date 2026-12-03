(function (root) {
  'use strict';

  const SAVE_KEY = 'pickuptrash_save_v1';
  const EXP_PER_LEVEL = 10;
  const BASIC_REGEN_MS = 20 * 1000;
  const BASIC_REGEN_CAP = 10;
  const BASIC_SUPPLY_CD_MS = 5 * 60 * 1000;
  const LEGEND_CD_MS = 60 * 60 * 1000;
  const ROTATION_MS = 15 * 60 * 1000;

  const { data, rng, generator, i18n, audio } = root.TrashApp;

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function defaultRawState() {
    return {
      v: 1,
      lang: 'zh',
      sound: true,
      level: 1,
      exp: 0,
      chests: 0,
      bags: { basic: 10 },
      activeBinId: 'basic',
      basicRegenAt: Date.now(),
      market: {
        basicSupplyClaimedAt: 0,
        legendClaimedAt: 0,
        slotKey: 0,
        claimedInSlot: [],
      },
      gifts: {
        date: todayStr(),
        count: 0,
        claimedCodes: [],
      },
      metrics: {
        packsOpened: 0,
        chestsOpened: 0,
        marketClaims: 0,
        shares: 0,
        giftsClaimed: 0,
        dragOpens: 0,
        batchOpens: 0,
        binsOpened: {},
      },
      unlockedTrophies: [],
      cards: [], // compact entries: { p: payload, fav: bool, at: ts, gift?: bool }
    };
  }

  let state = defaultRawState();
  let hydratedCards = [];

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) {
      // Fallback if quota hit: trim oldest non-favorite N cards if massive
      if (state.cards.length > 2000) {
        const keep = [];
        for (let i = 0; i < state.cards.length; i++) {
          const c = state.cards[i];
          if (c.fav || c.p.rarityIdx >= 1 || keep.length < 1500) keep.push(c);
        }
        state.cards = keep;
        try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (_) {}
      }
    }
  }

  function hydrateAll() {
    hydratedCards = [];
    for (let i = 0; i < state.cards.length; i++) {
      const entry = state.cards[i];
      if (!entry || !entry.p) continue;
      const card = generator.buildCardFromPayload(entry.p);
      card.fav = !!entry.fav;
      card.obtainedAt = entry.at || 0;
      card.fromGift = !!entry.gift;
      hydratedCards.push(card);
    }
  }

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.v === 1) {
          state = Object.assign(defaultRawState(), parsed);
          state.bags = Object.assign({ basic: 0 }, parsed.bags || {});
          state.market = Object.assign(defaultRawState().market, parsed.market || {});
          state.gifts = Object.assign(defaultRawState().gifts, parsed.gifts || {});
          state.metrics = Object.assign(defaultRawState().metrics, parsed.metrics || {});
          if (!state.metrics.binsOpened) state.metrics.binsOpened = {};
          if (!Array.isArray(state.unlockedTrophies)) state.unlockedTrophies = [];
          if (!Array.isArray(state.cards)) state.cards = [];
        }
      }
    } catch (_) {
      state = defaultRawState();
    }

    i18n.setLang(state.lang || 'zh');
    audio.setEnabled(state.sound !== false);
    hydrateAll();
    tickBasicRegen();
    return state;
  }

  function tickBasicRegen() {
    const cur = state.bags.basic || 0;
    const now = Date.now();
    if (cur >= BASIC_REGEN_CAP) {
      state.basicRegenAt = now;
      return false;
    }
    const elapsed = now - (state.basicRegenAt || now);
    if (elapsed >= BASIC_REGEN_MS) {
      const gained = Math.min(BASIC_REGEN_CAP - cur, Math.floor(elapsed / BASIC_REGEN_MS));
      state.bags.basic = cur + gained;
      state.basicRegenAt = state.bags.basic >= BASIC_REGEN_CAP ? now : (state.basicRegenAt + gained * BASIC_REGEN_MS);
      save();
      return true;
    }
    return false;
  }

  function getBasicRegenRemainingMs() {
    if ((state.bags.basic || 0) >= BASIC_REGEN_CAP) return 0;
    const elapsed = Date.now() - (state.basicRegenAt || Date.now());
    return Math.max(0, BASIC_REGEN_MS - elapsed);
  }

  function addExp(amount) {
    let leveled = 0;
    state.exp += amount;
    while (state.exp >= EXP_PER_LEVEL) {
      state.exp -= EXP_PER_LEVEL;
      state.level += 1;
      state.chests += 1;
      leveled += 1;
    }
    return leveled;
  }

  function computeMetricsSnapshot() {
    const rarityCounts = { N: 0, R: 0, SR: 0, SSR: 0, UR: 0 };
    const cats = new Set();
    const uniqueLegends = new Set();
    let legendsFound = 0;
    let favorites = 0;
    let maxAroma90 = 0;
    let maxAbsurd95 = 0;
    let maxStory95 = 0;
    let price1000 = 0;
    let price100000 = 0;
    let lifespan1000y = 0;

    for (let i = 0; i < hydratedCards.length; i++) {
      const c = hydratedCards[i];
      rarityCounts[c.rarity] = (rarityCounts[c.rarity] || 0) + 1;
      cats.add(c.cat);
      if (c.isLegend) {
        legendsFound++;
        if (c.legendId) uniqueLegends.add(c.legendId);
      }
      if (c.fav) favorites++;
      if (c.stats.aroma >= 90) maxAroma90 = 1;
      if (c.stats.absurd >= 95) maxAbsurd95 = 1;
      if (c.stats.story >= 95) maxStory95 = 1;
      if (c.price >= 1000) price1000 = 1;
      if (c.price >= 100000) price100000 = 1;
      if (c.lifespanDays >= 365 * 1000) lifespan1000y = 1;
    }

    return {
      packsOpened: state.metrics.packsOpened || 0,
      totalCards: hydratedCards.length,
      level: state.level,
      rarity_R: rarityCounts.R,
      rarity_SR: rarityCounts.SR,
      rarity_SSR: rarityCounts.SSR,
      rarity_UR: rarityCounts.UR,
      legendsFound,
      uniqueLegends: uniqueLegends.size,
      uniqueCats: cats.size,
      uniqueBins: Object.keys(state.metrics.binsOpened || {}).length,
      chestsOpened: state.metrics.chestsOpened || 0,
      marketClaims: state.metrics.marketClaims || 0,
      favorites,
      shares: state.metrics.shares || 0,
      giftsClaimed: state.metrics.giftsClaimed || 0,
      dragOpens: state.metrics.dragOpens || 0,
      batchOpens: state.metrics.batchOpens || 0,
      maxAroma90,
      maxAbsurd95,
      maxStory95,
      price1000,
      price100000,
      lifespan1000y,
    };
  }

  function evaluateTrophies() {
    const snap = computeMetricsSnapshot();
    const newlyUnlocked = [];
    const unlockedSet = new Set(state.unlockedTrophies);
    let levelsFromTrophies = 0;

    for (let i = 0; i < data.TROPHIES.length; i++) {
      const tr = data.TROPHIES[i];
      if (unlockedSet.has(tr.id)) continue;
      const cur = snap[tr.metric] || 0;
      if (cur >= tr.target) {
        unlockedSet.add(tr.id);
        state.unlockedTrophies.push(tr.id);
        newlyUnlocked.push(tr);
        levelsFromTrophies += addExp(2);
      }
    }

    if (newlyUnlocked.length) save();
    return { newlyUnlocked, levelsFromTrophies, snap };
  }

  function openBag(binId, opts) {
    opts = opts || {};
    tickBasicRegen();
    const count = state.bags[binId] || 0;
    if (count <= 0) return null;

    const bin = data.BINS.find(b => b.id === binId) || data.BINS[0];
    const batchTimes = opts.batch && binId === 'basic' ? Math.min(5, count) : 1;

    state.bags[binId] = count - batchTimes;
    if (binId === 'basic' && count >= BASIC_REGEN_CAP) {
      state.basicRegenAt = Date.now();
    }
    if (state.bags[binId] <= 0 && binId !== 'basic') {
      delete state.bags[binId];
      state.activeBinId = 'basic';
    }

    const totalItems = bin.cards * batchTimes;
    const rolled = [];
    let expTotal = 0;
    const now = Date.now();

    for (let i = 0; i < totalItems; i++) {
      // Gentle mercy boost on the last card of rare/legend multi-packs!
      const forceMin = (bin.tier === 'legend' && i === totalItems - 1) ? 2
        : (bin.tier === 'rare' && i === totalItems - 1) ? 1
        : undefined;
      const card = generator.rollNewCard(bin.id, state.level, forceMin);
      card.fav = false;
      card.obtainedAt = now + i;
      card.isNew = true;
      rolled.push(card);

      state.cards.unshift({ p: card.payload, fav: false, at: card.obtainedAt });
      hydratedCards.unshift(card);

      expTotal += card.rarityIdx >= 3 ? 4 : card.rarityIdx === 2 ? 3 : card.rarityIdx === 1 ? 2 : 1;
    }

    state.metrics.packsOpened += batchTimes;
    state.metrics.binsOpened[bin.id] = (state.metrics.binsOpened[bin.id] || 0) + batchTimes;
    if (opts.viaDrag) state.metrics.dragOpens += 1;
    if (batchTimes > 1) state.metrics.batchOpens += 1;

    const leveled = addExp(expTotal);
    const trophyRes = evaluateTrophies();
    save();

    return {
      bin,
      cards: rolled,
      expTotal,
      leveled: leveled + trophyRes.levelsFromTrophies,
      newlyUnlocked: trophyRes.newlyUnlocked,
      isBatch: batchTimes > 1,
    };
  }

  function openChest() {
    if (state.chests <= 0) return null;
    state.chests -= 1;
    state.metrics.chestsOpened += 1;

    // Reward pool: all themed spot/rare bins (exclude basic & legend)
    const pool = data.BINS.filter(b => b.id !== 'basic' && b.id !== 'legend');
    const reward = pool[Math.floor(Math.random() * pool.length)];
    state.bags[reward.id] = (state.bags[reward.id] || 0) + 1;

    const trophyRes = evaluateTrophies();
    save();
    return { bin: reward, newlyUnlocked: trophyRes.newlyUnlocked, leveled: trophyRes.levelsFromTrophies };
  }

  // Deterministic 15-minute local rotating market shelf (6 bins)
  function getMarketInfo() {
    const now = Date.now();
    const slotKey = Math.floor(now / ROTATION_MS);
    const slotEnd = (slotKey + 1) * ROTATION_MS;
    const slotRemainingMs = Math.max(0, slotEnd - now);

    if (state.market.slotKey !== slotKey) {
      state.market.slotKey = slotKey;
      state.market.claimedInSlot = [];
      save();
    }

    const r = rng.createRng((slotKey * 2654435761) >>> 0);
    const normalSpots = data.BINS.filter(b => b.tier === 'spot');
    const rareSpots = data.BINS.filter(b => b.tier === 'rare');

    // Pick 1 featured rare spot + 5 shuffled normal spots
    const featuredRare = rareSpots[Math.floor(r() * rareSpots.length)];
    const pool = normalSpots.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    const shelf = [pool[0], featuredRare, pool[1], pool[2], pool[3], pool[4]].filter(Boolean);

    const basicSupplyLeftMs = Math.max(0, BASIC_SUPPLY_CD_MS - (now - (state.market.basicSupplyClaimedAt || 0)));
    const legendLeftMs = Math.max(0, LEGEND_CD_MS - (now - (state.market.legendClaimedAt || 0)));

    let claimableCount = 0;
    if (state.level >= 2) {
      if (basicSupplyLeftMs <= 0) claimableCount++;
      if (state.level >= 10 && legendLeftMs <= 0) claimableCount++;
      shelf.forEach(b => {
        if (!state.market.claimedInSlot.includes(b.id)) claimableCount++;
      });
    }

    return {
      slotKey,
      slotRemainingMs,
      shelf,
      claimedInSlot: state.market.claimedInSlot,
      basicSupplyLeftMs,
      legendLeftMs,
      claimableCount,
    };
  }

  function claimMarketBasic() {
    const info = getMarketInfo();
    if (state.level < 2 || info.basicSupplyLeftMs > 0) return null;
    state.bags.basic = (state.bags.basic || 0) + 5;
    state.market.basicSupplyClaimedAt = Date.now();
    state.metrics.marketClaims += 1;
    const trophyRes = evaluateTrophies();
    save();
    return { newlyUnlocked: trophyRes.newlyUnlocked, leveled: trophyRes.levelsFromTrophies };
  }

  function claimMarketLegend() {
    const info = getMarketInfo();
    if (state.level < 10 || info.legendLeftMs > 0) return null;
    state.bags.legend = (state.bags.legend || 0) + 1;
    state.market.legendClaimedAt = Date.now();
    state.metrics.marketClaims += 1;
    const trophyRes = evaluateTrophies();
    save();
    return { newlyUnlocked: trophyRes.newlyUnlocked, leveled: trophyRes.levelsFromTrophies };
  }

  function claimMarketSpot(binId) {
    const info = getMarketInfo();
    if (state.level < 2) return null;
    if (info.claimedInSlot.includes(binId)) return null;
    if (!info.shelf.some(b => b.id === binId)) return null;

    state.market.claimedInSlot.push(binId);
    state.bags[binId] = (state.bags[binId] || 0) + 1;
    state.metrics.marketClaims += 1;
    const trophyRes = evaluateTrophies();
    save();
    return { newlyUnlocked: trophyRes.newlyUnlocked, leveled: trophyRes.levelsFromTrophies };
  }

  function emergencyRefillBasic() {
    if ((state.bags.basic || 0) > 0) return false;
    state.bags.basic = 3;
    state.basicRegenAt = Date.now();
    save();
    return true;
  }

  function toggleFavorite(uid) {
    const idx = hydratedCards.findIndex(c => c.uid === uid);
    if (idx < 0) return null;
    const next = !hydratedCards[idx].fav;
    hydratedCards[idx].fav = next;
    if (state.cards[idx]) state.cards[idx].fav = next;
    const trophyRes = evaluateTrophies();
    save();
    return { fav: next, newlyUnlocked: trophyRes.newlyUnlocked, leveled: trophyRes.levelsFromTrophies };
  }

  function recordShare() {
    state.metrics.shares += 1;
    const trophyRes = evaluateTrophies();
    save();
    return trophyRes;
  }

  function getGiftsRemaining() {
    const today = todayStr();
    if (state.gifts.date !== today) {
      state.gifts.date = today;
      state.gifts.count = 0;
      save();
    }
    return Math.max(0, 5 - (state.gifts.count || 0));
  }

  function claimGiftCode(rawCode) {
    const left = getGiftsRemaining();
    if (left <= 0) return { ok: false, err: 'limit' };
    const card = generator.reconstructFromCode(rawCode);
    if (!card) return { ok: false, err: 'invalid' };
    if (state.gifts.claimedCodes.includes(card.code)) {
      return { ok: false, err: 'duplicate' };
    }

    card.fav = false;
    card.obtainedAt = Date.now();
    card.fromGift = true;
    card.isNew = true;

    state.gifts.count += 1;
    state.gifts.claimedCodes.push(card.code);
    state.metrics.giftsClaimed += 1;
    state.cards.unshift({ p: card.payload, fav: false, at: card.obtainedAt, gift: true });
    hydratedCards.unshift(card);

    const trophyRes = evaluateTrophies();
    save();
    return { ok: true, card, newlyUnlocked: trophyRes.newlyUnlocked, leveled: trophyRes.levelsFromTrophies };
  }

  function setActiveBin(binId) {
    if (binId === 'basic' || (state.bags[binId] || 0) > 0) {
      state.activeBinId = binId;
      save();
    }
  }

  function setLang(lang) {
    state.lang = lang;
    i18n.setLang(lang);
    save();
  }

  function toggleSound() {
    state.sound = !(state.sound !== false);
    audio.setEnabled(state.sound);
    save();
    return state.sound;
  }

  function exportBackupJson() {
    return JSON.stringify(state, null, 2);
  }

  function importBackupJson(rawText) {
    try {
      const parsed = JSON.parse(rawText);
      if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.cards)) return false;
      state = Object.assign(defaultRawState(), parsed);
      hydrateAll();
      i18n.setLang(state.lang || 'zh');
      audio.setEnabled(state.sound !== false);
      save();
      return true;
    } catch (_) {
      return false;
    }
  }

  function resetSave() {
    state = defaultRawState();
    hydratedCards = [];
    save();
    i18n.setLang(state.lang);
    audio.setEnabled(true);
  }

  root.TrashApp = root.TrashApp || {};
  root.TrashApp.store = {
    EXP_PER_LEVEL,
    load,
    save,
    getState: () => state,
    getCards: () => hydratedCards,
    tickBasicRegen,
    getBasicRegenRemainingMs,
    computeMetricsSnapshot,
    openBag,
    openChest,
    getMarketInfo,
    claimMarketBasic,
    claimMarketLegend,
    claimMarketSpot,
    emergencyRefillBasic,
    toggleFavorite,
    recordShare,
    getGiftsRemaining,
    claimGiftCode,
    setActiveBin,
    setLang,
    toggleSound,
    exportBackupJson,
    importBackupJson,
    resetSave,
  };
})(window);
