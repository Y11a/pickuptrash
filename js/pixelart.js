(function (root) {
  'use strict';

  const { rng, data } = root.TrashApp;

  // Helpers for crisp pixel plotting on 84x44 logical grid
  function makePlotter(ctx, scale) {
    return {
      px(x, y, c) {
        ctx.fillStyle = c;
        ctx.fillRect(Math.floor(x) * scale, Math.floor(y) * scale, scale, scale);
      },
      rect(x, y, w, h, c) {
        ctx.fillStyle = c;
        ctx.fillRect(Math.floor(x) * scale, Math.floor(y) * scale, Math.floor(w) * scale, Math.floor(h) * scale);
      },
      hline(x, y, w, c) {
        this.rect(x, y, w, 1, c);
      },
      vline(x, y, h, c) {
        this.rect(x, y, 1, h, c);
      },
    };
  }

  function drawSceneBackdrop(p, scene, r) {
    const W = 84, H = 44;
    if (scene === 'nightmarket') {
      p.rect(0, 0, W, 28, '#1d1c2e');
      p.rect(0, 14, W, 14, '#2c2238');
      p.rect(0, 28, W, 16, '#3b3230');
      // Hanging warm lanterns
      for (let x = 8; x < 80; x += 14) {
        p.hline(x - 6, 4, 14, '#4e3c3c');
        p.rect(x, 5, 5, 6, '#d95232');
        p.rect(x + 1, 6, 3, 4, '#f7b24a');
        p.px(x + 2, 7, '#fff2c2');
      }
      // Distant stalls
      p.rect(4, 17, 18, 12, '#3c2b2c');
      p.rect(4, 15, 18, 3, '#c74c34');
      p.rect(62, 16, 18, 13, '#332934');
      p.rect(62, 14, 18, 3, '#d98c2b');
      // Neon dots
      p.rect(7, 20, 4, 2, '#f5d26b');
      p.rect(66, 19, 6, 2, '#62d1c6');
    } else if (scene === 'office') {
      p.rect(0, 0, W, 28, '#cbd8e2');
      p.rect(0, 28, W, 16, '#9ca6ad');
      // Window blinds
      p.rect(6, 4, 28, 18, '#e6f0f5');
      for (let y = 5; y < 22; y += 3) p.hline(6, y, 28, '#b4c6d4');
      p.rect(50, 4, 28, 18, '#e6f0f5');
      for (let y = 5; y < 22; y += 3) p.hline(50, y, 28, '#b4c6d4');
      // Desk edge & water cooler silhouette
      p.rect(0, 26, W, 3, '#7b8790');
      p.rect(66, 15, 8, 11, '#84b9d6');
      p.rect(65, 22, 10, 8, '#dce2e6');
    } else if (scene === 'dorm') {
      p.rect(0, 0, W, 28, '#d9cfc0');
      p.rect(0, 28, W, 16, '#8e7c6a');
      // Bunk bed & window
      p.rect(6, 5, 22, 24, '#7d6148');
      p.rect(8, 7, 18, 8, '#f0e9dc');
      p.rect(8, 17, 18, 8, '#c2d1de');
      p.rect(58, 6, 18, 14, '#8db4cf');
      p.rect(66, 6, 2, 14, '#e5dccb');
      p.rect(58, 12, 18, 2, '#e5dccb');
      p.hline(0, 28, W, '#6f5e4e');
    } else if (scene === 'alley') {
      p.rect(0, 0, W, 28, '#b8a892');
      p.rect(0, 28, W, 16, '#7a7267');
      // Brick wall pattern
      for (let y = 4; y < 26; y += 4) {
        p.hline(0, y, W, '#9e8f7b');
        for (let x = (y % 8 === 0 ? 4 : 10); x < W; x += 12) {
          p.vline(x, y, 4, '#9e8f7b');
        }
      }
      // Overhead wire & green wall moss
      p.hline(0, 3, W, '#4e4842');
      p.rect(4, 24, 14, 4, '#5e7350');
      p.rect(68, 23, 12, 5, '#5e7350');
    } else if (scene === 'tech') {
      p.rect(0, 0, W, 28, '#16282e');
      p.rect(0, 28, W, 16, '#26383e');
      // Circuit/shelf racks
      for (let x = 5; x < 24; x += 6) {
        p.rect(x, 6, 4, 20, '#22414a');
        p.px(x + 1, 9, '#49d4b4');
        p.px(x + 1, 14, '#f0b84b');
      }
      for (let x = 60; x < 79; x += 6) {
        p.rect(x, 6, 4, 20, '#22414a');
        p.px(x + 2, 11, '#58b8e6');
        p.px(x + 2, 18, '#49d4b4');
      }
      p.hline(0, 28, W, '#3b5c66');
    } else if (scene === 'luxury') {
      p.rect(0, 0, W, 28, '#e6dfd0');
      p.rect(0, 28, W, 16, '#bfb6a4');
      // Marble columns & warm gold sconces
      p.rect(6, 2, 9, 26, '#f4efe6');
      p.rect(14, 2, 2, 26, '#cfc5b2');
      p.rect(68, 2, 9, 26, '#f4efe6');
      p.rect(76, 2, 2, 26, '#cfc5b2');
      p.rect(20, 9, 4, 5, '#d6a446');
      p.rect(21, 10, 2, 3, '#fff2bf');
      p.rect(60, 9, 4, 5, '#d6a446');
      p.rect(61, 10, 2, 3, '#fff2bf');
      p.hline(0, 28, W, '#a49986');
    } else if (scene === 'midnight') {
      p.rect(0, 0, W, 28, '#141a29');
      p.rect(0, 28, W, 16, '#232838');
      // Crescent moon & stars
      p.rect(66, 5, 6, 6, '#f7e7a1');
      p.rect(68, 5, 4, 4, '#141a29');
      for (let i = 0; i < 12; i++) {
        const sx = Math.floor(r() * 80) + 2;
        const sy = Math.floor(r() * 18) + 2;
        p.px(sx, sy, i % 3 === 0 ? '#f7e7a1' : '#8da2c4');
      }
      // Streetlamp glow
      p.vline(14, 6, 23, '#3b4257');
      p.rect(12, 6, 5, 2, '#f2cc6b');
      p.rect(10, 8, 9, 5, 'rgba(242,204,107,0.16)');
    } else if (scene === 'park') {
      p.rect(0, 0, W, 22, '#b9d6e0');
      p.rect(0, 22, W, 8, '#6f9c5d');
      p.rect(0, 30, W, 14, '#aba393');
      // Trees & bench
      p.rect(10, 14, 3, 10, '#6e523a');
      p.rect(5, 6, 13, 9, '#4c7c44');
      p.rect(7, 4, 9, 4, '#629456');
      p.rect(66, 14, 3, 10, '#6e523a');
      p.rect(61, 5, 14, 10, '#45733e');
      p.rect(58, 24, 18, 2, '#8c623d');
      p.rect(60, 26, 2, 4, '#4f3b28');
      p.rect(72, 26, 2, 4, '#4f3b28');
    } else if (scene === 'beach') {
      p.rect(0, 0, W, 17, '#e8c49e');
      p.rect(0, 11, W, 6, '#f0d8b1');
      // Sun on horizon
      p.rect(62, 11, 8, 6, '#f59f56');
      // Sea & sand
      p.rect(0, 17, W, 11, '#3b82a6');
      p.hline(6, 20, 14, '#7dc2db');
      p.hline(52, 23, 20, '#7dc2db');
      p.rect(0, 28, W, 16, '#dec89b');
      p.hline(0, 28, W, '#f5ebd6');
    } else if (scene === 'station') {
      p.rect(0, 0, W, 27, '#c4beb3');
      p.rect(0, 27, W, 17, '#878279');
      // Clock & departure board
      p.rect(8, 5, 22, 11, '#23282b');
      p.hline(10, 8, 12, '#e8b954');
      p.hline(10, 11, 16, '#7bd19b');
      p.rect(64, 6, 10, 10, '#f2ede2');
      p.rect(68, 8, 2, 4, '#2b2b2b');
      p.rect(68, 11, 4, 1, '#2b2b2b');
      p.hline(0, 27, W, '#d4b24c');
    } else if (scene === 'studio') {
      p.rect(0, 0, W, 28, '#e3dad0');
      p.rect(0, 28, W, 16, '#9c8671');
      // Framed canvas & color splashes
      p.rect(7, 5, 16, 14, '#7a593d');
      p.rect(9, 7, 12, 10, '#f7f3ea');
      p.rect(11, 9, 5, 4, '#c75a4c');
      p.rect(14, 12, 5, 3, '#4c7da8');
      p.rect(63, 7, 14, 18, '#b58d5d');
      p.rect(65, 9, 10, 12, '#f7f3ea');
      p.rect(67, 11, 6, 5, '#d9a441');
    } else {
      // Default daytime warm street corner
      p.rect(0, 0, W, 22, '#c8d9df');
      p.rect(0, 14, W, 8, '#dce5e4');
      p.rect(0, 22, W, 6, '#9e978b');
      p.rect(0, 28, W, 16, '#7a756d');
      // Distant buildings
      p.rect(4, 9, 14, 14, '#a69d90');
      p.rect(7, 12, 3, 3, '#e8dfcd');
      p.rect(12, 12, 3, 3, '#e8dfcd');
      p.rect(64, 7, 16, 16, '#989086');
      p.rect(67, 10, 3, 3, '#e8dfcd');
      p.rect(73, 10, 3, 3, '#e8dfcd');
      p.rect(67, 16, 3, 3, '#e8dfcd');
      p.hline(0, 28, W, '#b8b0a2');
    }

    // Subtle open trash bin rim peeking behind the discovered item!
    p.rect(25, 29, 34, 15, '#3b4a42');
    p.rect(24, 27, 36, 3, '#52665b');
    p.rect(26, 29, 32, 3, '#1d2621');
    p.rect(27, 33, 2, 10, '#4f6358');
    p.rect(55, 33, 2, 10, '#2c3832');
  }

  function drawItemSprite(p, sprite, card, r) {
    // Center around (42, 22)
    const cx = 42, cy = 21;
    // Soft shadow inside bin rim
    p.rect(cx - 10, cy + 10, 20, 2, 'rgba(15,15,15,0.28)');

    // Accent palette shifted subtly by visualSeed
    const accents = ['#c9543c', '#3d74a8', '#528c5c', '#d19234', '#7a5896', '#b85c75'];
    const ac = accents[card.visualSeed % accents.length];

    switch (sprite) {
      case 'cup':
        p.rect(cx - 5, cy - 6, 10, 15, '#f2ede2');
        p.rect(cx - 4, cy - 1, 8, 5, ac);
        p.rect(cx - 6, cy - 8, 12, 2, '#ded7c8');
        p.rect(cx + 1, cy - 13, 2, 6, '#3e8c68'); // straw
        p.rect(cx - 4, cy + 5, 8, 3, '#5c3c24'); // coffee / pearls
        p.px(cx - 2, cy + 6, '#26170d');
        p.px(cx + 1, cy + 7, '#26170d');
        break;

      case 'bowl':
        p.rect(cx - 8, cy - 2, 16, 10, '#f2ece1');
        p.rect(cx - 9, cy - 4, 18, 2, '#d65336');
        p.rect(cx - 7, cy + 1, 14, 3, '#d65336');
        p.rect(cx - 6, cy - 2, 12, 2, '#e69b3e'); // broth
        p.rect(cx + 3, cy - 9, 1, 8, '#c7a471'); // chopsticks
        p.rect(cx + 5, cy - 9, 1, 8, '#b5925f');
        break;

      case 'banana':
        p.rect(cx - 3, cy - 7, 6, 4, '#e6c23e');
        p.rect(cx - 8, cy - 3, 6, 4, '#f2d352');
        p.rect(cx + 2, cy - 3, 6, 4, '#f2d352');
        p.rect(cx - 10, cy + 1, 5, 4, '#d9b334');
        p.rect(cx + 5, cy + 1, 5, 4, '#d9b334');
        p.rect(cx - 2, cy - 3, 4, 8, '#f5e7a6');
        p.rect(cx - 1, cy - 9, 2, 2, '#5c4321');
        break;

      case 'apple':
        p.rect(cx - 4, cy - 6, 8, 3, '#c73e34');
        p.rect(cx - 2, cy - 3, 4, 8, '#f0e2b6');
        p.px(cx - 1, cy, '#472c1b');
        p.px(cx + 1, cy + 1, '#472c1b');
        p.rect(cx - 4, cy + 5, 8, 3, '#c73e34');
        p.rect(cx, cy - 9, 1, 3, '#5c3c21');
        break;

      case 'skewer':
        for (let i = -1; i <= 1; i++) {
          const sx = cx + i * 4;
          p.vline(sx, cy - 8, 18, '#cfa972');
          p.rect(sx - 1, cy - 6, 3, 3, '#8f3f26');
          p.rect(sx - 1, cy - 1, 3, 3, '#b55632');
          p.px(sx, cy - 5, '#e8be66');
        }
        break;

      case 'food':
        p.rect(cx - 7, cy - 3, 14, 10, '#f2e6cf');
        p.rect(cx - 5, cy - 6, 10, 4, '#f7f0e1');
        p.rect(cx + 2, cy - 5, 5, 5, '#8c4427'); // bite mark revealing filling
        p.rect(cx - 6, cy + 7, 12, 2, '#d4c3a3');
        break;

      case 'can':
        p.rect(cx - 5, cy - 7, 10, 16, ac);
        p.rect(cx - 5, cy - 8, 10, 2, '#c8ced4');
        p.rect(cx - 5, cy + 8, 10, 2, '#9fa8b0');
        p.rect(cx - 3, cy - 3, 6, 6, '#f2ede2');
        p.rect(cx - 4, cy - 6, 2, 12, 'rgba(255,255,255,0.28)');
        break;

      case 'box':
        p.rect(cx - 9, cy - 5, 18, 13, '#bd9362');
        p.rect(cx - 10, cy - 8, 20, 4, '#d1a877');
        p.hline(cx - 9, cy - 4, 18, '#87633b');
        p.rect(cx - 2, cy - 8, 4, 16, '#e6cfa3'); // tape
        if (card.rarityIdx >= 3) {
          // Gold peek inside!
          p.rect(cx - 6, cy - 6, 12, 2, '#f7cf54');
        }
        break;

      case 'bag':
        p.rect(cx - 7, cy - 4, 14, 13, '#d9dedc');
        p.rect(cx - 5, cy - 9, 2, 5, '#b8c2be');
        p.rect(cx + 3, cy - 9, 2, 5, '#b8c2be');
        p.rect(cx - 4, cy - 1, 8, 6, ac);
        p.rect(cx - 6, cy + 6, 12, 3, '#b8c2be');
        break;

      case 'hdd':
        p.rect(cx - 8, cy - 7, 16, 16, '#394047');
        p.rect(cx - 7, cy - 6, 14, 14, '#c2c8ce');
        p.rect(cx - 4, cy - 3, 8, 8, '#4a545e');
        p.rect(cx - 2, cy - 1, 4, 4, '#d9b14a'); // platter / gold center
        p.px(cx - 6, cy - 5, '#2b3036');
        p.px(cx + 5, cy - 5, '#2b3036');
        p.px(cx - 6, cy + 6, '#2b3036');
        p.px(cx + 5, cy + 6, '#2b3036');
        if (card.isLegend) {
          p.rect(cx - 1, cy - 1, 2, 2, '#ffcf3d');
        }
        break;

      case 'gpu':
        p.rect(cx - 12, cy - 5, 24, 12, '#2d333b');
        p.rect(cx - 11, cy - 4, 22, 10, '#444d59');
        p.rect(cx - 9, cy - 2, 6, 6, '#1f242b');
        p.rect(cx - 1, cy - 2, 6, 6, '#1f242b');
        p.rect(cx + 6, cy - 2, 4, 6, '#647282');
        p.rect(cx - 7, cy, 2, 2, '#d49d3b');
        p.rect(cx + 1, cy, 2, 2, '#d49d3b');
        p.rect(cx - 10, cy + 7, 12, 2, '#d4a644'); // PCIe gold pins
        break;

      case 'phone':
        p.rect(cx - 5, cy - 9, 10, 18, '#2d3138');
        p.rect(cx - 4, cy - 7, 8, 12, '#5a89a8');
        p.rect(cx - 3, cy - 6, 3, 4, '#92c4e3');
        p.px(cx, cy + 7, '#6f7782');
        if (card.stats && card.stats.intact < 45) {
          // Cracked screen
          p.px(cx - 2, cy - 3, '#e8f4fa');
          p.px(cx - 1, cy - 2, '#e8f4fa');
          p.px(cx, cy - 1, '#e8f4fa');
          p.px(cx + 1, cy - 2, '#e8f4fa');
        }
        break;

      case 'keyboard':
        p.rect(cx - 12, cy - 4, 24, 10, '#383d45');
        p.rect(cx - 11, cy - 3, 22, 8, '#d9d4c7');
        for (let kx = cx - 10; kx <= cx + 8; kx += 3) {
          p.rect(kx, cy - 2, 2, 2, '#f5f2ea');
          p.rect(kx, cy + 1, 2, 2, '#f5f2ea');
        }
        p.rect(cx - 10, cy - 2, 2, 2, '#c94c38'); // Missing / red ESC key
        p.rect(cx - 5, cy + 4, 10, 1, '#b8b1a3');
        break;

      case 'mouse':
        p.rect(cx - 5, cy - 6, 10, 14, '#e6e1d5');
        p.rect(cx - 4, cy - 7, 8, 2, '#cfcabf');
        p.vline(cx, cy - 6, 6, '#9c9689');
        p.rect(cx - 1, cy - 4, 2, 3, '#3b424a');
        p.rect(cx, cy - 10, 1, 3, '#4e545c');
        break;

      case 'cable':
        p.rect(cx - 8, cy - 2, 16, 2, '#3d444d');
        p.rect(cx - 8, cy + 4, 16, 2, '#3d444d');
        p.rect(cx - 9, cy, 2, 4, '#3d444d');
        p.rect(cx + 7, cy, 2, 4, '#3d444d');
        p.rect(cx - 4, cy - 5, 3, 3, '#d9d4c7');
        p.rect(cx + 3, cy - 7, 3, 5, '#c2c8ce');
        break;

      case 'earbud':
        p.rect(cx - 6, cy - 4, 12, 11, '#f5f2eb');
        p.rect(cx - 5, cy - 6, 10, 2, '#ded9ce');
        p.hline(cx - 6, cy - 1, 12, '#c4bfb3');
        p.px(cx, cy + 1, '#4dbd74'); // LED light
        break;

      case 'usb':
        p.rect(cx - 4, cy - 3, 8, 11, ac);
        p.rect(cx - 3, cy - 8, 6, 5, '#c8cfd6');
        p.px(cx - 1, cy - 6, '#4c545c');
        p.px(cx + 1, cy - 6, '#4c545c');
        break;

      case 'camera':
        p.rect(cx - 9, cy - 4, 18, 12, '#353a40');
        p.rect(cx - 9, cy - 6, 18, 3, '#cfd4d9');
        p.rect(cx - 3, cy - 2, 7, 7, '#1d2024');
        p.rect(cx - 2, cy - 1, 5, 5, '#47769c');
        p.px(cx - 1, cy, '#9ad0f5');
        p.rect(cx + 5, cy - 5, 3, 1, '#c94c38');
        break;

      case 'cartridge':
        p.rect(cx - 8, cy - 8, 16, 17, card.rarityIdx >= 4 ? '#e0b23d' : '#7a8a9e');
        p.rect(cx - 6, cy - 4, 12, 9, '#f2ede2');
        p.rect(cx - 4, cy - 2, 8, 5, ac);
        p.rect(cx - 6, cy + 7, 12, 2, '#3b424a');
        break;

      case 'paper':
        p.rect(cx - 7, cy - 8, 14, 17, '#f7f3e8');
        p.rect(cx - 6, cy - 7, 12, 15, '#fffcf5');
        for (let ly = cy - 4; ly <= cy + 4; ly += 3) {
          p.hline(cx - 4, ly, 8, '#9e978b');
        }
        p.rect(cx + 2, cy + 2, 3, 3, '#c74c3c');
        break;

      case 'letter':
        p.rect(cx - 9, cy - 5, 18, 12, '#f5ebd6');
        p.hline(cx - 9, cy - 5, 18, '#d4c4a5');
        p.px(cx - 7, cy - 3, '#c7b493');
        p.px(cx + 6, cy - 3, '#c7b493');
        p.rect(cx - 2, cy - 1, 4, 4, '#b8372c'); // crimson wax seal
        p.px(cx - 1, cy, '#e6675c');
        break;

      case 'ticket':
        p.rect(cx - 10, cy - 5, 20, 11, '#f2dfa8');
        p.rect(cx - 8, cy - 3, 10, 7, '#fff7de');
        p.rect(cx + 3, cy - 3, 5, 7, '#d96343');
        p.vline(cx + 2, cy - 5, 11, '#bd9c59');
        p.hline(cx - 6, cy - 1, 6, '#594e3f');
        p.hline(cx - 6, cy + 2, 4, '#8c7e68');
        break;

      case 'book':
        p.rect(cx - 7, cy - 8, 14, 17, ac);
        p.rect(cx - 7, cy - 8, 3, 17, '#292421');
        p.rect(cx - 2, cy - 5, 7, 4, '#f2ead8');
        p.rect(cx - 5, cy + 7, 12, 2, '#f5efe2');
        break;

      case 'bill':
        p.rect(cx - 10, cy - 5, 20, 11, '#689c6f');
        p.rect(cx - 8, cy - 3, 16, 7, '#99c49d');
        p.rect(cx - 2, cy - 2, 4, 5, '#46704c');
        p.px(cx - 6, cy - 1, '#3a5e40');
        p.px(cx + 5, cy + 1, '#3a5e40');
        break;

      case 'ring':
        p.rect(cx - 5, cy - 2, 10, 9, '#e0b038');
        p.rect(cx - 3, cy, 6, 5, '#2b3330');
        p.rect(cx - 2, cy - 6, 4, 4, card.rarityIdx >= 4 ? '#5eb8ff' : '#e6f5ff');
        p.px(cx - 1, cy - 5, '#ffffff');
        break;

      case 'coin':
        p.rect(cx - 5, cy - 5, 10, 10, '#d9a838');
        p.rect(cx - 4, cy - 6, 8, 12, '#e8bc4f');
        p.rect(cx - 6, cy - 4, 12, 8, '#e8bc4f');
        p.rect(cx - 2, cy - 2, 4, 4, '#b88823');
        p.px(cx - 3, cy - 3, '#fff0b3');
        break;

      case 'watch':
        p.rect(cx - 5, cy - 5, 10, 10, '#c79a38');
        p.rect(cx - 4, cy - 4, 8, 8, '#f7f3e6');
        p.rect(cx, cy - 3, 1, 4, '#24211d');
        p.rect(cx, cy, 3, 1, '#c94334');
        p.rect(cx - 2, cy - 9, 4, 4, '#9c7524');
        p.rect(cx - 1, cy - 8, 2, 2, '#d9d4c7');
        break;

      case 'bottle':
        p.rect(cx - 4, cy - 2, 8, 11, '#78b0bd');
        p.rect(cx - 2, cy - 8, 4, 6, '#92c7d4');
        p.rect(cx - 3, cy - 9, 6, 2, '#a36b3b');
        p.rect(cx - 3, cy + 1, 6, 5, '#f2ead8');
        p.vline(cx - 2, cy, 7, 'rgba(255,255,255,0.45)');
        break;

      case 'lighter':
        p.rect(cx - 4, cy - 4, 8, 13, ac);
        p.rect(cx - 4, cy - 7, 8, 3, '#cfd5db');
        p.rect(cx + 2, cy - 8, 2, 2, '#c74c38');
        p.rect(cx - 1, cy - 11, 2, 3, '#f5a536'); // little flame hint
        p.px(cx, cy - 10, '#fff3b8');
        break;

      case 'bear':
        p.rect(cx - 6, cy - 7, 3, 3, '#a8764a');
        p.rect(cx + 3, cy - 7, 3, 3, '#a8764a');
        p.rect(cx - 5, cy - 5, 10, 7, '#bd895b');
        p.rect(cx - 6, cy + 2, 12, 7, '#a8764a');
        p.rect(cx - 2, cy - 2, 4, 3, '#e3c39f');
        p.px(cx - 2, cy - 3, '#211c18'); // one eye intact, one missing!
        p.px(cx + 2, cy - 3, '#6e4c2e');
        break;

      case 'cube':
        p.rect(cx - 6, cy - 6, 12, 12, '#24272b');
        const cols = ['#d9483b', '#e6b83e', '#3d74b8', '#4fa364', '#f2ede2', '#d97e32'];
        for (let gy = 0; gy < 3; gy++) {
          for (let gx = 0; gx < 3; gx++) {
            p.rect(cx - 5 + gx * 4, cy - 5 + gy * 4, 3, 3, cols[(gx * 3 + gy + card.visualSeed) % cols.length]);
          }
        }
        break;

      case 'umbrella':
        p.rect(cx - 9, cy - 5, 18, 4, ac);
        p.rect(cx - 6, cy - 7, 12, 3, ac);
        p.vline(cx, cy - 8, 16, '#4a3d33');
        p.rect(cx, cy + 7, 3, 2, '#7d5b3e');
        break;

      case 'pen':
        for (let i = -6; i <= 6; i++) {
          p.rect(cx + i, cy - i, 2, 2, i < -3 ? '#d9a938' : ac);
        }
        p.px(cx - 7, cy + 7, '#211e1c');
        break;

      case 'key':
        p.rect(cx - 8, cy - 3, 6, 6, '#c79b3c');
        p.rect(cx - 6, cy - 1, 2, 2, '#2b3330');
        p.rect(cx - 2, cy - 1, 10, 2, '#c79b3c');
        p.rect(cx + 4, cy + 1, 2, 3, '#c79b3c');
        p.rect(cx + 7, cy + 1, 2, 2, '#c79b3c');
        break;

      case 'sock':
        p.rect(cx - 4, cy - 8, 6, 11, '#e8e0cf');
        p.rect(cx - 4, cy - 6, 6, 2, ac);
        p.rect(cx - 4, cy + 2, 11, 5, '#e8e0cf');
        p.rect(cx + 5, cy + 3, 2, 3, ac);
        break;

      case 'shoe':
        p.rect(cx - 8, cy - 3, 9, 8, ac);
        p.rect(cx - 9, cy + 4, 18, 4, '#f2ede2');
        p.rect(cx + 1, cy, 7, 4, ac);
        p.rect(cx + 2, cy + 5, 6, 2, '#292421'); // talking sole gap
        break;

      case 'glasses':
        p.rect(cx - 10, cy - 2, 8, 6, '#262b33');
        p.rect(cx + 2, cy - 2, 8, 6, '#262b33');
        p.rect(cx - 2, cy - 1, 4, 2, '#c79b3c');
        p.rect(cx - 8, cy, 4, 2, '#5a8eb8');
        p.rect(cx + 4, cy, 4, 2, '#5a8eb8');
        break;

      case 'shirt':
        p.rect(cx - 6, cy - 6, 12, 14, ac);
        p.rect(cx - 10, cy - 6, 4, 6, ac);
        p.rect(cx + 6, cy - 6, 4, 6, ac);
        p.rect(cx - 2, cy - 6, 4, 2, '#2b3330');
        break;

      case 'hat':
        p.rect(cx - 7, cy - 4, 14, 7, ac);
        p.rect(cx - 5, cy - 6, 10, 3, ac);
        p.rect(cx - 7, cy + 2, 18, 3, '#2d333b');
        break;

      case 'rose':
        p.vline(cx, cy - 1, 10, '#3e7a46');
        p.rect(cx - 3, cy + 3, 3, 2, '#4d9156');
        p.rect(cx + 1, cy + 1, 3, 2, '#4d9156');
        p.rect(cx - 4, cy - 7, 8, 6, '#bd2d38');
        p.rect(cx - 2, cy - 6, 4, 3, '#e85864');
        break;

      case 'shell':
        p.rect(cx - 6, cy - 3, 12, 9, '#ebd7be');
        p.rect(cx - 4, cy - 6, 8, 4, '#f5e7d5');
        p.rect(cx - 2, cy - 1, 4, 4, '#c79e82');
        break;

      case 'cat':
        // Cute fluffy ragdoll/tabby cat peeking out of trash!
        p.rect(cx - 7, cy - 4, 14, 11, card.isLegend ? '#f5efe6' : '#e09b4a');
        p.rect(cx - 7, cy - 8, 3, 4, card.isLegend ? '#7a695c' : '#c97b2c');
        p.rect(cx + 4, cy - 8, 3, 4, card.isLegend ? '#7a695c' : '#c97b2c');
        p.rect(cx - 4, cy - 2, 8, 5, card.isLegend ? '#d9cec3' : '#f2bd77');
        p.px(cx - 3, cy - 1, card.isLegend ? '#47a1eb' : '#24211e');
        p.px(cx + 2, cy - 1, card.isLegend ? '#47a1eb' : '#24211e');
        p.px(cx, cy + 1, '#d97a82');
        break;

      case 'amulet':
        p.rect(cx - 5, cy - 5, 10, 13, '#c73e34');
        p.rect(cx - 3, cy - 2, 6, 7, '#e8b948');
        p.rect(cx - 1, cy - 9, 2, 4, '#e8b948');
        break;

      case 'crane':
        p.rect(cx - 9, cy - 2, 18, 4, '#f2ede2');
        p.rect(cx - 3, cy - 7, 6, 11, '#fffcf5');
        p.rect(cx + 6, cy - 6, 4, 2, '#e6dfd0');
        break;

      case 'art':
        p.rect(cx - 8, cy - 7, 16, 14, '#7d5a3b');
        p.rect(cx - 6, cy - 5, 12, 10, '#f5efe2');
        p.rect(cx - 4, cy - 3, 5, 4, '#d96c4a');
        p.rect(cx, cy, 5, 4, '#457aa3');
        p.rect(cx - 4, cy + 2, 4, 2, '#e3b242');
        break;

      case 'vinyl':
        p.rect(cx - 7, cy - 7, 14, 14, '#1f2226');
        p.rect(cx - 5, cy - 5, 10, 10, '#2e333a');
        p.rect(cx - 3, cy - 3, 6, 6, ac);
        p.rect(cx - 1, cy - 1, 2, 2, '#f2ede2');
        break;

      case 'cassette':
        p.rect(cx - 9, cy - 5, 18, 11, '#333840');
        p.rect(cx - 7, cy - 3, 14, 6, '#f0e6d2');
        p.rect(cx - 5, cy - 1, 3, 3, '#26292e');
        p.rect(cx + 2, cy - 1, 3, 3, '#26292e');
        p.hline(cx - 6, cy - 2, 12, ac);
        break;

      case 'capsule':
        p.rect(cx - 6, cy - 7, 12, 7, '#64c2d9');
        p.rect(cx - 6, cy, 12, 7, '#f2cf5c');
        p.hline(cx - 7, cy, 14, '#f7f5f0');
        p.rect(cx - 3, cy - 5, 3, 2, '#c8f2fc');
        break;

      case 'vase':
        p.rect(cx - 5, cy - 3, 10, 11, '#f2f0eb');
        p.rect(cx - 3, cy - 8, 6, 5, '#f2f0eb');
        p.rect(cx - 4, cy - 9, 8, 2, '#2e5ea8');
        p.rect(cx - 4, cy, 8, 3, '#2e5ea8');
        p.rect(cx - 2, cy + 4, 4, 2, '#2e5ea8');
        break;

      default:
        p.rect(cx - 6, cy - 6, 12, 12, ac);
        p.rect(cx - 4, cy - 4, 8, 8, '#f2ede2');
    }

    // Condition & rarity overlays!
    if (card.stats && card.stats.aroma >= 55) {
      // Stink wisps & buzzing fly
      p.px(cx - 9, cy - 8, '#8fa844');
      p.px(cx - 8, cy - 10, '#8fa844');
      p.px(cx + 9, cy - 7, '#8fa844');
      p.px(cx + 10, cy - 9, '#8fa844');
      p.px(cx + 12, cy - 12, '#1f1c1a');
      p.px(cx + 13, cy - 13, '#d9e3eb');
    }

    if (card.rarityIdx >= 2) {
      // Sparkles for SR / SSR / UR
      const spColor = card.rarityIdx === 4 ? '#fff6cc' : card.rarityIdx === 3 ? '#ffe073' : '#e6d4ff';
      const pts = [
        [cx - 15, cy - 10],
        [cx + 15, cy - 8],
        [cx - 13, cy + 4],
        [cx + 14, cy + 5],
      ];
      const count = card.rarityIdx >= 4 ? 4 : card.rarityIdx === 3 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const [sx, sy] = pts[i];
        p.px(sx, sy, spColor);
        p.px(sx - 1, sy, spColor);
        p.px(sx + 1, sy, spColor);
        p.px(sx, sy - 1, spColor);
        p.px(sx, sy + 1, spColor);
      }
    }
  }

  function renderItemPortrait(canvas, card) {
    const W = 84, H = 44;
    const scale = 2; // 168x88 crisp pixel buffer
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const p = makePlotter(ctx, scale);
    const bin = data.BINS[card.binIdx] || data.BINS[0];
    const r = rng.createRng(card.visualSeed || 1);

    drawSceneBackdrop(p, bin.scene, r);
    drawItemSprite(p, card.sprite, card, r);
  }

  // Draw a tactile 3D foil trash bag / bin pouch matching 100bcards' iconic pack aesthetic
  function renderBinPouch(canvas, bin, lang, mini) {
    const w = mini ? 120 : 300;
    const h = mini ? 168 : 420;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    const toothH = mini ? 5 : 11;
    const padX = mini ? 8 : 18;
    const bw = w - padX * 2;
    const topY = toothH;
    const botY = h - toothH;

    // Crimped foil silhouette path
    ctx.save();
    ctx.beginPath();
    const teeth = mini ? 14 : 26;
    const step = bw / teeth;
    ctx.moveTo(padX, topY);
    for (let i = 0; i < teeth; i++) {
      ctx.lineTo(padX + i * step + step * 0.5, 1);
      ctx.lineTo(padX + (i + 1) * step, topY);
    }
    ctx.lineTo(padX + bw, botY);
    for (let i = teeth - 1; i >= 0; i--) {
      ctx.lineTo(padX + i * step + step * 0.5, h - 1);
      ctx.lineTo(padX + i * step, botY);
    }
    ctx.closePath();

    // Rich vertical + cylindrical horizontal foil shading
    const bgGrad = ctx.createLinearGradient(padX, 0, padX + bw, 0);
    bgGrad.addColorStop(0, bin.bodyDark);
    bgGrad.addColorStop(0.18, bin.bodyLight);
    bgGrad.addColorStop(0.5, bin.accent);
    bgGrad.addColorStop(0.84, bin.bodyLight);
    bgGrad.addColorStop(1, bin.bodyDark);
    ctx.fillStyle = bgGrad;
    ctx.fill();
    ctx.clip();

    // Subtle vertical glossy sheen
    const gloss = ctx.createLinearGradient(0, topY, 0, botY);
    gloss.addColorStop(0, 'rgba(255,255,255,0.22)');
    gloss.addColorStop(0.12, 'rgba(255,255,255,0.04)');
    gloss.addColorStop(0.5, 'rgba(0,0,0,0.02)');
    gloss.addColorStop(0.88, 'rgba(0,0,0,0.16)');
    gloss.addColorStop(1, 'rgba(0,0,0,0.38)');
    ctx.fillStyle = gloss;
    ctx.fillRect(padX, 0, bw, h);

    // Top & bottom crimp ridges
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(padX, topY, bw, mini ? 9 : 22);
    ctx.fillRect(padX, botY - (mini ? 9 : 22), bw, mini ? 9 : 22);
    for (let x = padX + 4; x < padX + bw - 4; x += (mini ? 4 : 7)) {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x, 2, 1, mini ? 10 : 24);
      ctx.fillRect(x, botY - (mini ? 7 : 18), 1, mini ? 10 : 24);
    }

    // Highlight pillow band near top (just like foil pack puff!)
    const puffY = topY + (mini ? 16 : 38);
    const puffGrad = ctx.createLinearGradient(padX + 12, puffY, padX + bw - 12, puffY);
    puffGrad.addColorStop(0, 'rgba(255,255,255,0.04)');
    puffGrad.addColorStop(0.35, 'rgba(255,255,255,0.26)');
    puffGrad.addColorStop(0.65, 'rgba(255,255,255,0.18)');
    puffGrad.addColorStop(1, 'rgba(255,255,255,0.03)');
    ctx.fillStyle = puffGrad;
    roundRect(ctx, padX + (mini ? 8 : 18), puffY, bw - (mini ? 16 : 36), mini ? 7 : 16, mini ? 4 : 8);
    ctx.fill();

    // Central circular emblem medallion with crisp stylized trash can icon
    const cx = w / 2;
    const cy = h * (mini ? 0.46 : 0.45);
    const rad = mini ? 26 : 64;

    const medGrad = ctx.createRadialGradient(cx - rad * 0.3, cy - rad * 0.3, rad * 0.1, cx, cy, rad);
    if (bin.tier === 'legend') {
      medGrad.addColorStop(0, '#fff7d4');
      medGrad.addColorStop(0.55, '#e8b948');
      medGrad.addColorStop(1, '#9c6c18');
    } else {
      medGrad.addColorStop(0, 'rgba(255,251,240,0.96)');
      medGrad.addColorStop(0.75, 'rgba(235,227,210,0.92)');
      medGrad.addColorStop(1, 'rgba(186,174,152,0.9)');
    }
    ctx.fillStyle = medGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = bin.tier === 'legend' ? '#fff3bd' : 'rgba(255,255,255,0.45)';
    ctx.lineWidth = mini ? 1.5 : 3;
    ctx.stroke();

    // Draw crisp trash can silhouette inside medallion
    ctx.save();
    ctx.translate(cx, cy);
    const s = mini ? 0.42 : 1.0;
    ctx.scale(s, s);
    ctx.fillStyle = bin.bodyDark;
    // Tilted lid
    ctx.save();
    ctx.translate(0, -24);
    ctx.rotate(-0.14);
    roundRect(ctx, -26, -6, 52, 10, 4);
    ctx.fill();
    roundRect(ctx, -10, -14, 20, 8, 3);
    ctx.fill();
    ctx.restore();

    // Bin body (trapezoid)
    ctx.beginPath();
    ctx.moveTo(-22, -13);
    ctx.lineTo(22, -13);
    ctx.lineTo(17, 30);
    ctx.lineTo(-17, 30);
    ctx.closePath();
    ctx.fill();

    // Vertical ribs on bin
    ctx.fillStyle = 'rgba(255,251,240,0.55)';
    roundRect(ctx, -11, -6, 4, 29, 2); ctx.fill();
    roundRect(ctx, -2, -6, 4, 29, 2); ctx.fill();
    roundRect(ctx, 7, -6, 4, 29, 2); ctx.fill();

    // Little sparkle star peeking out of lid
    ctx.fillStyle = bin.tier === 'legend' ? '#fff8d4' : '#d99a2e';
    ctx.beginPath();
    ctx.moveTo(15, -33); ctx.lineTo(17, -27); ctx.lineTo(23, -25); ctx.lineTo(17, -23);
    ctx.lineTo(15, -17); ctx.lineTo(13, -23); ctx.lineTo(7, -25); ctx.lineTo(13, -27);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Subtle floating dust motes / stars around medallion
    const sr = rng.createRng(bin.id.length * 1337 + 7);
    ctx.fillStyle = 'rgba(255,248,225,0.55)';
    for (let i = 0; i < (mini ? 6 : 16); i++) {
      const mx = padX + 12 + sr() * (bw - 24);
      const my = topY + 34 + sr() * (botY - topY - 84);
      if (Math.hypot(mx - cx, my - cy) < rad + 10) continue;
      const mr = (mini ? 1 : 2) + sr() * (mini ? 1 : 2);
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Label pill
    const labelY = h * (mini ? 0.72 : 0.72);
    const pillW = bw - (mini ? 16 : 44);
    const pillH = mini ? 22 : 42;
    ctx.fillStyle = 'rgba(18, 22, 20, 0.58)';
    roundRect(ctx, cx - pillW / 2, labelY - pillH / 2, pillW, pillH, pillH / 2);
    ctx.fill();

    ctx.fillStyle = '#f8f5ee';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const labelText = lang === 'en' ? (mini ? bin.shortEn : bin.en) : (mini ? bin.shortZh : bin.zh);
    ctx.font = `700 ${mini ? 10 : 18}px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.fillText(labelText, cx, labelY + 0.5, pillW - 14);

    // Bottom miniature rarity chips (N, R, SR, SSR, UR)
    if (!mini) {
      const chipColors = ['#d9d0be', '#4a85db', '#8c5fe0', '#e8b33c', '#ff70a6'];
      const chipY = h * 0.84;
      const totalW = chipColors.length * 22 - 6;
      const startX = cx - totalW / 2;
      chipColors.forEach((col, i) => {
        ctx.fillStyle = col;
        roundRect(ctx, startX + i * 22, chipY - 6, 16, 12, 3);
        ctx.fill();
      });

      // Card count stamp near top right
      ctx.fillStyle = 'rgba(255,250,238,0.88)';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.textAlign = 'right';
      const cntTxt = lang === 'en' ? `${bin.cards} ${bin.cards > 1 ? 'ITEMS' : 'ITEM'}` : `内含 ${bin.cards} 件`;
      ctx.fillText(cntTxt, padX + bw - 22, topY + 46);
    }

    // Subtle tear-line dashed notch along top
    ctx.strokeStyle = 'rgba(255,244,214,0.35)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = mini ? 1 : 1.5;
    ctx.beginPath();
    ctx.moveTo(padX + 6, topY + (mini ? 12 : 27));
    ctx.lineTo(padX + bw - 6, topY + (mini ? 12 : 27));
    ctx.stroke();

    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Generate downloadable collector PNG share card (offline!)
  function renderSharePng(canvas, card, lang) {
    const W = 540, H = 760;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const stockMap = {
      N: ['#ebe4d6', '#d6ccba', '#302a24'],
      R: ['#3f74c9', '#254a8a', '#ffffff'],
      SR: ['#7d52cc', '#4b2a91', '#ffffff'],
      SSR: ['#e8c05a', '#b57e1a', '#291c05'],
      UR: ['#f0d6f5', '#96c8fa', '#1e1926'],
    };
    const [c1, c2, ink] = stockMap[card.rarity] || stockMap.N;
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    roundRect(ctx, 0, 0, W, H, 28);
    ctx.fill();

    // Inner parchment panel
    ctx.fillStyle = '#faf7f0';
    roundRect(ctx, 18, 18, W - 36, H - 36, 20);
    ctx.fill();

    // Pixel portrait
    const pCanvas = document.createElement('canvas');
    renderItemPortrait(pCanvas, card);
    ctx.save();
    roundRect(ctx, 34, 34, W - 68, 246, 12);
    ctx.clip();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pCanvas, 34, 34, W - 68, 246);
    ctx.restore();

    // Serial overlay
    ctx.fillStyle = 'rgba(0,0,0,0.46)';
    roundRect(ctx, 44, 246, 178, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('NO. ' + card.serial, 54, 263);

    // Rarity chip & score
    ctx.fillStyle = c2;
    roundRect(ctx, 36, 300, 56, 30, 8);
    ctx.fill();
    ctx.fillStyle = card.rarity === 'N' ? '#231f1b' : '#ffffff';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(card.rarity, 64, 321);

    ctx.fillStyle = '#231f1b';
    ctx.textAlign = 'right';
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText(String(card.score), W - 38, 324);

    // Title
    ctx.textAlign = 'left';
    ctx.fillStyle = '#231f1b';
    ctx.font = '700 22px system-ui, "PingFang SC", sans-serif';
    const title = lang === 'en' ? card.titleEn : card.titleZh;
    ctx.fillText(title, 36, 366, W - 72);

    // Sub-meta
    const bin = data.BINS[card.binIdx] || data.BINS[0];
    ctx.fillStyle = '#6b6359';
    ctx.font = '500 14px system-ui, "PingFang SC", sans-serif';
    const meta1 = lang === 'en'
      ? `Found in ${bin.en} · Est. ¥${root.TrashApp.generator.formatPrice(card.price)}`
      : `翻出自 ${bin.zh} · 参考估值 ¥${root.TrashApp.generator.formatPrice(card.price)}`;
    ctx.fillText(meta1, 36, 396, W - 72);

    // Whisper quote
    ctx.fillStyle = '#a7772f';
    ctx.fillRect(36, 418, 4, 44);
    ctx.fillStyle = '#474039';
    ctx.font = '500 14px system-ui, "PingFang SC", sans-serif';
    const whisper = lang === 'en' ? card.whisperEn : card.whisperZh;
    ctx.fillText(whisper, 50, 446, W - 90);

    // Deterministic visual code matrix (15x15)
    const mSize = 15;
    const cell = 10;
    const mx = W / 2 - (mSize * cell) / 2;
    const my = 492;
    const mr = rng.createRng(rng.hash32(card.code));
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, mx - 12, my - 12, mSize * cell + 24, mSize * cell + 24, 10);
    ctx.fill();
    ctx.fillStyle = '#231f1b';
    for (let y = 0; y < mSize; y++) {
      for (let x = 0; x < mSize; x++) {
        const corner = (x < 3 && y < 3) || (x >= mSize - 3 && y < 3) || (x < 3 && y >= mSize - 3);
        if (corner || mr() > 0.48) {
          ctx.fillRect(mx + x * cell, my + y * cell, cell - 1, cell - 1);
        }
      }
    }

    // 25-character code & footer
    ctx.textAlign = 'center';
    ctx.fillStyle = '#231f1b';
    ctx.font = '700 17px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(card.code, W / 2, 684);

    ctx.fillStyle = '#8a8175';
    ctx.font = '600 13px system-ui, "PingFang SC", sans-serif';
    ctx.fillText(
      lang === 'en' ? '1 in 100B Trash Can · Offline Scavenger Card' : '百亿垃圾桶 · 离线拾荒藏品卡',
      W / 2,
      718
    );
  }

  root.TrashApp = root.TrashApp || {};
  root.TrashApp.pixelart = {
    renderItemPortrait,
    renderBinPouch,
    renderSharePng,
  };
})(window);
