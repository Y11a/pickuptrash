(function (root) {
  'use strict';

  const { rng, data } = root.TrashApp;

  // Base odds at Lv 1 for Basic Bin (sums to 100%)
  function getOdds(level, bin) {
    const lv = Math.max(1, level || 1);
    const boost = bin ? (bin.rarityBoost || 1.0) : 1.0;
    const lvStep = lv - 1;

    // Smooth monotonic improvement per level + bin tier multiplier
    let r = Math.min(38, (20.5 + lvStep * 0.72) * Math.pow(boost, 0.35));
    let sr = Math.min(26, (2.65 + lvStep * 0.24) * Math.pow(boost, 0.72));
    let ssr = Math.min(10, (0.31 + lvStep * 0.045) * Math.pow(boost, 0.95));
    let ur = Math.min(3.5, (0.04 + lvStep * 0.008) * Math.pow(boost, 1.15));

    // Guarantee Legend Bin is thrilling
    if (bin && bin.tier === 'legend') {
      r = Math.max(r, 34);
      sr = Math.max(sr, 26);
      ssr = Math.max(ssr, 7.5);
      ur = Math.max(ur, 1.8);
    }

    let n = Math.max(5, 100 - r - sr - ssr - ur);
    const sum = n + r + sr + ssr + ur;
    return {
      N: (n / sum) * 100,
      R: (r / sum) * 100,
      SR: (sr / sum) * 100,
      SSR: (ssr / sum) * 100,
      UR: (ur / sum) * 100,
    };
  }

  function rollRarityIdx(rFloat, level, bin) {
    const odds = getOdds(level, bin);
    const p = rFloat * 100;
    if (p < odds.UR) return 4;
    if (p < odds.UR + odds.SSR) return 3;
    if (p < odds.UR + odds.SSR + odds.SR) return 2;
    if (p < odds.UR + odds.SSR + odds.SR + odds.R) return 1;
    return 0;
  }

  function pickWeightedKey(weights, rFloat) {
    let total = 0;
    const keys = Object.keys(weights);
    for (let i = 0; i < keys.length; i++) total += weights[keys[i]];
    let cursor = rFloat * total;
    for (let i = 0; i < keys.length; i++) {
      cursor -= weights[keys[i]];
      if (cursor <= 0) return keys[i];
    }
    return keys[0];
  }

  function statRarityTag(val) {
    if (val >= 132) return 'UR';
    if (val >= 112) return 'SSR';
    if (val >= 94) return 'SR';
    if (val >= 76) return 'R';
    return null;
  }

  function computeStatRank(val) {
    // Map [0..150] smoothly to a percentile in (1%, 99.9999%)
    const clamped = Math.max(1, Math.min(155, val));
    let topPct;
    if (clamped >= 140) {
      topPct = 0.0005 + (155 - clamped) * 0.0006;
    } else if (clamped >= 115) {
      topPct = 0.01 + Math.pow((140 - clamped) / 25, 2.2) * 0.35;
    } else if (clamped >= 85) {
      topPct = 0.36 + Math.pow((115 - clamped) / 30, 1.9) * 8.5;
    } else {
      topPct = 8.86 + Math.pow((85 - clamped) / 85, 1.35) * 90.0;
    }
    topPct = Math.max(0.0001, Math.min(99.5, topPct));
    const rank = Math.max(1, Math.round((topPct / 100) * 100000000000));
    const beats = (100 - topPct).toFixed(topPct < 0.05 ? 4 : 2);
    return { rank, beats, topPct };
  }

  function computeLifespanRank(days) {
    // Log-scaled persistence rank out of 100 billion pieces of trash
    const logD = Math.log10(Math.max(1, days)); // 0 (1d) .. 7.5 (100k years)
    const norm = Math.max(0, Math.min(1, logD / 7.6));
    const topPct = Math.max(0.0002, Math.min(99.5, Math.pow(1 - norm, 2.6) * 98 + 0.0002));
    const rank = Math.max(1, Math.round((topPct / 100) * 100000000000));
    const beats = (100 - topPct).toFixed(topPct < 0.05 ? 4 : 2);
    return { rank, beats, topPct };
  }

  function formatDuration(days, lang) {
    if (days >= 365 * 50000) {
      return lang === 'en' ? '∞ Eternal' : '近乎永恒';
    }
    if (days >= 365 * 1000) {
      const ky = Math.round(days / 365);
      return lang === 'en' ? `${ky.toLocaleString()} yrs` : `${ky.toLocaleString()} 年`;
    }
    if (days >= 365) {
      const y = (days / 365);
      const disp = y >= 10 ? Math.round(y) : y.toFixed(1).replace(/\.0$/, '');
      return lang === 'en' ? `${disp} yrs` : `${disp} 年`;
    }
    if (days >= 30) {
      const m = Math.round(days / 30);
      return lang === 'en' ? `${m} mos` : `${m} 个月`;
    }
    if (days >= 1) {
      const d = Math.max(1, Math.round(days));
      return lang === 'en' ? `${d} days` : `${d} 天`;
    }
    const h = Math.max(1, Math.round(days * 24));
    return lang === 'en' ? `${h} hrs` : `${h} 小时`;
  }

  function formatAgo(hours, lang) {
    if (hours < 1) {
      const mins = Math.max(2, Math.round(hours * 60));
      return lang === 'en' ? `${mins}m ago` : `${mins} 分钟前`;
    }
    if (hours < 48) {
      const h = Math.round(hours);
      return lang === 'en' ? `${h}h ago` : `${h} 小时前`;
    }
    const days = hours / 24;
    if (days < 60) {
      return lang === 'en' ? `${Math.round(days)}d ago` : `${Math.round(days)} 天前`;
    }
    const yrs = days / 365;
    if (yrs < 1) {
      return lang === 'en' ? `${Math.round(days / 30)}mo ago` : `${Math.round(days / 30)} 个月前`;
    }
    const disp = yrs >= 10 ? Math.round(yrs) : yrs.toFixed(1).replace(/\.0$/, '');
    return lang === 'en' ? `${disp}y ago` : `${disp} 年前`;
  }

  function formatPrice(p) {
    if (p >= 100000000) return (p / 100000000).toFixed(2).replace(/\.00$/, '') + '亿';
    if (p >= 100000) return Math.round(p).toLocaleString();
    if (p >= 10) return Math.round(p).toLocaleString();
    if (p >= 1) return Number(p.toFixed(1)).toString();
    return p.toFixed(1);
  }

  function clampStat(v, maxCap) {
    return Math.max(3, Math.min(maxCap || 150, Math.round(v)));
  }

  function pickTraits(r, rarityIdx, stats, itemMat, fixedIds) {
    const out = [];
    const used = new Set();

    if (fixedIds && fixedIds.length) {
      fixedIds.forEach(id => {
        if (data.TRAIT_MAP[id] && !used.has(id)) {
          out.push(data.TRAIT_MAP[id]);
          used.add(id);
        }
      });
    }

    const desiredCount = rarityIdx >= 4 ? 3 : rarityIdx >= 2 ? 3 : (r() > 0.45 ? 2 : 1);
    const byR = { N: [], R: [], SR: [], SSR: [], UR: [] };
    data.TRAITS.forEach(tr => {
      if (!used.has(tr.id)) byR[tr.r].push(tr);
    });

    // Contextually bias a coherent trait if appropriate
    if (stats.aroma >= 72 && !used.has('tr_r_pungent') && out.length < desiredCount) {
      out.push(data.TRAIT_MAP.tr_r_pungent);
      used.add('tr_r_pungent');
    } else if (stats.intact >= 88 && !used.has('tr_r_clean') && out.length < desiredCount && r() < 0.45) {
      out.push(data.TRAIT_MAP.tr_r_clean);
      used.add('tr_r_clean');
    }

    let guard = 0;
    while (out.length < desiredCount && guard++ < 24) {
      let tierName = 'N';
      const roll = r();
      if (rarityIdx === 4) tierName = roll < 0.35 ? 'UR' : roll < 0.75 ? 'SSR' : 'SR';
      else if (rarityIdx === 3) tierName = roll < 0.55 ? 'SSR' : roll < 0.88 ? 'SR' : 'R';
      else if (rarityIdx === 2) tierName = roll < 0.55 ? 'SR' : roll < 0.88 ? 'R' : 'N';
      else if (rarityIdx === 1) tierName = roll < 0.62 ? 'R' : 'N';
      else tierName = roll < 0.14 ? 'R' : 'N';

      const pool = byR[tierName].filter(tr => !used.has(tr.id));
      if (!pool.length) continue;
      const pick = pool[Math.floor(r() * pool.length)];
      out.push(pick);
      used.add(pick.id);
    }

    // Sort highest rarity first
    const order = { UR: 4, SSR: 3, SR: 2, R: 1, N: 0 };
    out.sort((a, b) => order[b.r] - order[a.r]);
    return out.map(tr => tr.id);
  }

  // Deterministic card construction from compact payload
  function buildCardFromPayload(payload) {
    const binIdx = Math.max(0, Math.min(data.BINS.length - 1, payload.binIdx || 0));
    const bin = data.BINS[binIdx];
    const rarityIdx = Math.max(0, Math.min(4, payload.rarityIdx || 0));
    const rarity = data.RARITIES[rarityIdx];
    const r = rng.createRng((payload.seed ^ ((payload.salt || 0) * 1597334677)) >>> 0);
    const serial = rng.serialFromSeed(payload.seed, binIdx, rarityIdx);
    const code = rng.encodeItemCode({
      seed: payload.seed >>> 0,
      binIdx,
      rarityIdx,
      isLegend: !!payload.isLegend,
      itemIdx: payload.itemIdx || 0,
      salt: payload.salt || 0,
    });

    if (payload.isLegend) {
      const leg = data.LEGENDS[payload.itemIdx % data.LEGENDS.length];
      const variance = () => Math.round((r() - 0.5) * 8);
      const stats = {
        value: clampStat(leg.stats[0] + variance(), 150),
        intact: clampStat(leg.stats[1] + variance(), 150),
        absurd: clampStat(leg.stats[2] + variance(), 150),
        aroma: clampStat(leg.stats[3] + Math.round((r() - 0.5) * 4), 150),
        story: clampStat(leg.stats[4] + variance(), 150),
        fate: clampStat(leg.stats[5] + variance(), 150),
      };
      const score = Math.round(
        stats.value * 0.25 +
        stats.intact * 0.16 +
        stats.absurd * 0.16 +
        stats.story * 0.21 +
        stats.fate * 0.22
      );
      const discardedHours = r() < 0.35 ? (0.4 + r() * 14) : (24 + r() * 24 * 60);
      const lifespanDays = leg.lifespanDays;
      const decayLeftDays = Math.max(1, lifespanDays - discardedHours / 24);
      const progressPct = Math.max(2, Math.min(92, Math.round((Math.log10(1 + discardedHours / 24) / Math.log10(1 + lifespanDays)) * 100)));
      const traitIds = pickTraits(r, rarityIdx, stats, leg.mat, leg.fixedTraits);
      const price = Math.max(1, Math.round(leg.price * (0.9 + r() * 0.25)));

      return {
        uid: `${serial}_${payload.seed.toString(36)}`,
        payload: {
          seed: payload.seed >>> 0,
          binIdx,
          rarityIdx,
          isLegend: true,
          itemIdx: payload.itemIdx % data.LEGENDS.length,
          salt: payload.salt || 0,
        },
        serial,
        code,
        rarity,
        rarityIdx,
        isLegend: true,
        legendId: leg.id,
        binId: bin.id,
        binIdx,
        cat: leg.cat,
        mat: leg.mat,
        sprite: leg.sprite,
        titleZh: leg.zh,
        titleEn: leg.en,
        ownerZh: leg.ownerZh,
        ownerEn: leg.ownerEn,
        reasonZh: leg.reasonZh,
        reasonEn: leg.reasonEn,
        whisperZh: leg.whisperZh,
        whisperEn: leg.whisperEn,
        discardedHours,
        lifespanDays,
        decayLeftDays,
        progressPct,
        stats,
        statRarities: {
          value: statRarityTag(stats.value),
          intact: statRarityTag(stats.intact),
          absurd: statRarityTag(stats.absurd),
          aroma: statRarityTag(stats.aroma),
          story: statRarityTag(stats.story),
          fate: statRarityTag(stats.fate),
        },
        score,
        price,
        traitIds,
        visualSeed: (payload.seed ^ 0x9e3779b9) >>> 0,
      };
    }

    // Procedural item generation with coherent logic
    const item = data.ITEMS[payload.itemIdx % data.ITEMS.length];
    const matInfo = data.MATERIALS[item.mat] || data.MATERIALS.plastic;
    const condPool = data.CONDITIONS[item.mat] || data.CONDITIONS.plastic;
    // Higher rarity biases toward better / quirkier conditions (later items in array tend to be cleaner or wilder)
    let condIndex = Math.floor(r() * condPool.length);
    if (rarityIdx >= 2 && r() < 0.65) {
      condIndex = condPool.length - 1 - Math.floor(r() * Math.min(2, condPool.length));
    }
    const cond = condPool[condIndex];

    // Discarded time logically respects material & condition
    let discardedHours;
    if (item.mat === 'organic') {
      discardedHours = cond.intactMod > 10 ? (0.2 + r() * 4) : (6 + r() * 24 * 6);
    } else if (item.mat === 'paper') {
      discardedHours = 1 + r() * 24 * (cond.zh.includes('黄') ? 900 : 14);
    } else {
      discardedHours = r() < 0.5 ? (0.5 + r() * 48) : (48 + r() * 24 * 180);
    }

    // Natural persistence in days
    const lifespanDays = Math.round(matInfo.minDays + r() * (matInfo.maxDays - matInfo.minDays));
    const elapsedDays = discardedHours / 24;
    const decayLeftDays = Math.max(0.25, lifespanDays - elapsedDays);
    const progressPct = Math.max(
      3,
      Math.min(
        96,
        item.mat === 'organic'
          ? Math.round((elapsedDays / Math.max(1, lifespanDays)) * 100)
          : Math.round((Math.log10(1 + elapsedDays) / Math.log10(1 + lifespanDays)) * 100)
      )
    );

    // Rarity baseline boost so R / SR / SSR / UR procedural rolls feel genuinely distinct & exciting
    const rarityBoost = [0, 14, 30, 48, 68][rarityIdx];
    const jitter = () => (r() - 0.5) * 26;
    const maxCap = [96, 108, 124, 138, 150][rarityIdx];

    const stats = {
      value: clampStat(item.v + (cond.valMod || 0) + rarityBoost * 0.85 + jitter(), maxCap),
      intact: clampStat(52 + (cond.intactMod || 0) + rarityBoost * 0.55 + jitter(), maxCap),
      absurd: clampStat(item.ab + (cond.absurdMod || 0) + rarityBoost * 0.6 + jitter(), maxCap),
      aroma: clampStat(item.ar + (cond.aromaMod || 0) + (item.mat === 'organic' ? elapsedDays * 3 : 0) + (r() - 0.5) * 20, 135),
      story: clampStat(item.st + (cond.storyMod || 0) + rarityBoost * 0.65 + jitter(), maxCap),
      fate: clampStat(28 + (cond.fateMod || 0) + rarityBoost * 0.95 + jitter(), maxCap),
    };

    // High-rarity procedural items get at least one signature spike stat (>90 / >110)
    if (rarityIdx >= 2) {
      const spikeKeys = ['value', 'absurd', 'story', 'fate', 'intact'];
      const chosen = spikeKeys[Math.floor(r() * spikeKeys.length)];
      stats[chosen] = Math.max(stats[chosen], [0, 78, 96, 114, 134][rarityIdx] + Math.floor(r() * 14));
    }

    const score = Math.round(
      stats.value * 0.24 +
      stats.intact * 0.16 +
      stats.absurd * 0.16 +
      stats.story * 0.20 +
      stats.fate * 0.24
    );

    // Coherent price scaled by rarity & intactness
    const rarityPriceMult = [1, 2.2, 6.5, 24, 120][rarityIdx];
    const intactFactor = Math.max(0.3, stats.intact / 65);
    const rawPrice = item.p * rarityPriceMult * intactFactor * (0.8 + r() * 0.45);
    const price = rawPrice < 1 ? Math.max(0.5, Number(rawPrice.toFixed(1))) : Math.round(rawPrice);

    const ownerPool = data.OWNERS_BY_SCENE[bin.scene] || data.OWNERS_BY_SCENE.street;
    const owner = ownerPool[Math.floor(r() * ownerPool.length)];
    const reasonPool = data.REASONS_BY_CAT[item.cat] || data.REASONS_BY_CAT.daily;
    const reason = reasonPool[Math.floor(r() * reasonPool.length)];
    const whisper = data.WHISPERS[Math.floor(r() * data.WHISPERS.length)];
    const traitIds = pickTraits(r, rarityIdx, stats, item.mat, null);

    // Compose natural title: condition + item
    const titleZh = cond.zh + item.zh;
    const titleEn = `${cond.en} ${item.en}`;

    return {
      uid: `${serial}_${payload.seed.toString(36)}`,
      payload: {
        seed: payload.seed >>> 0,
        binIdx,
        rarityIdx,
        isLegend: false,
        itemIdx: payload.itemIdx % data.ITEMS.length,
        salt: payload.salt || 0,
      },
      serial,
      code,
      rarity,
      rarityIdx,
      isLegend: false,
      legendId: null,
      binId: bin.id,
      binIdx,
      cat: item.cat,
      mat: item.mat,
      sprite: item.sprite,
      titleZh,
      titleEn,
      ownerZh: owner.zh,
      ownerEn: owner.en,
      reasonZh: reason.zh,
      reasonEn: reason.en,
      whisperZh: whisper.zh,
      whisperEn: whisper.en,
      discardedHours,
      lifespanDays,
      decayLeftDays,
      progressPct,
      stats,
      statRarities: {
        value: statRarityTag(stats.value),
        intact: statRarityTag(stats.intact),
        absurd: statRarityTag(stats.absurd),
        aroma: statRarityTag(stats.aroma),
        story: statRarityTag(stats.story),
        fate: statRarityTag(stats.fate),
      },
      score,
      price,
      traitIds,
      visualSeed: (payload.seed ^ 0x85ebca6b) >>> 0,
    };
  }

  function rollNewCard(binId, level, forceMinRarity) {
    const binIdx = Math.max(0, data.BINS.findIndex(b => b.id === binId));
    const bin = data.BINS[binIdx];
    const seed = rng.randomSeed32();
    const r = rng.createRng(seed);

    let rarityIdx = rollRarityIdx(r(), level, bin);
    if (typeof forceMinRarity === 'number' && rarityIdx < forceMinRarity) {
      rarityIdx = forceMinRarity;
    }
    const rarity = data.RARITIES[rarityIdx];

    // Decide curated Legend vs Procedural item
    // UR: 90% curated legend! SSR: 78% curated legend! SR: 55% curated legend!
    let isLegend = false;
    let itemIdx = 0;

    const legendChance = [0, 0, 0.55, 0.78, 0.92][rarityIdx];
    if (legendChance > 0 && r() < legendChance) {
      // Filter legends matching rarity, prefer bin-matching legends
      const matching = [];
      const fallback = [];
      data.LEGENDS.forEach((leg, idx) => {
        if (leg.rarity === rarity) {
          fallback.push(idx);
          if (!leg.bins || leg.bins.includes(bin.id)) matching.push(idx);
        }
      });
      const pool = matching.length && r() < 0.75 ? matching : fallback;
      if (pool.length) {
        isLegend = true;
        itemIdx = pool[Math.floor(r() * pool.length)];
      }
    }

    if (!isLegend) {
      // Pick category weighted by the specific bin!
      const cat = pickWeightedKey(bin.weights, r());
      const catItems = [];
      data.ITEMS.forEach((it, idx) => {
        if (it.cat === cat) catItems.push(idx);
      });
      itemIdx = catItems.length ? catItems[Math.floor(r() * catItems.length)] : Math.floor(r() * data.ITEMS.length);
    }

    const salt = Math.floor(r() * 32);
    return buildCardFromPayload({ seed, binIdx, rarityIdx, isLegend, itemIdx, salt });
  }

  function reconstructFromCode(codeStr) {
    const payload = rng.decodeItemCode(codeStr);
    if (!payload) return null;
    if (payload.binIdx >= data.BINS.length) return null;
    if (payload.isLegend && payload.itemIdx >= data.LEGENDS.length) return null;
    if (!payload.isLegend && payload.itemIdx >= data.ITEMS.length) return null;
    return buildCardFromPayload(payload);
  }

  root.TrashApp = root.TrashApp || {};
  root.TrashApp.generator = {
    getOdds,
    rollNewCard,
    buildCardFromPayload,
    reconstructFromCode,
    computeStatRank,
    computeLifespanRank,
    formatDuration,
    formatAgo,
    formatPrice,
  };
})(window);
