// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred. All art is drawn with canvas shapes:
// an original Thanksgiving turkey, a chasing farmer, the farmyard, the barn and the
// kitchen in one coherent autumn palette, plus the HUD, banners and panels.
import { FIELD, FONT, GOAL_DISTANCE, LIVES, PALETTE, PX_PER_METRE } from './config.js';
import { KIND_BRANCH, KIND_CORN, KIND_FENCE, KIND_HAYBALE, KIND_HAYSTACK, KIND_KNIFE, KIND_OVEN, KIND_PUMPKIN } from './obstacles.js';
import { MODE_LUNGE, MODE_SEARCH } from './farmer.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

const LIFE_SIZE = 22;
const LIFE_GAP = 8;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const distanceLabel = cachedLabel('');
  const finalLabel = cachedLabel('SCORE ');
  const bestLabel = cachedLabel('BEST ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align = 'left', baseline = 'alphabetic') {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = baseline;
    context.fillText(value, x, y);
  }

  function textPlain(value, x, y, size, color, align = 'left', baseline = 'alphabetic') {
    if (!fonts.has(`p${size}`)) fonts.set(`p${size}`, `${size}px ${FONT}`);
    context.font = fonts.get(`p${size}`);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = baseline;
    context.fillText(value, x, y);
  }

  function ellipse(x, y, rx, ry, color) {
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    context.fill();
  }

  function rect(x, y, w, h, color) {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
  }

  /** Sky, sun, clouds, hills and the stage's own backdrop, with two parallax layers. */
  function drawBackground(state, scroll) {
    const stage = state.stage;
    if (stage === 2) {
      // The kitchen: warm walls, a window, hanging pans, checkered floor.
      const wall = context.createLinearGradient(0, 0, 0, FIELD.height);
      wall.addColorStop(0, PALETTE.kitchenWall);
      wall.addColorStop(1, PALETTE.kitchenWallLow);
      context.fillStyle = wall;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      rect(80, 70, 220, 180, '#7a4a26');
      rect(96, 86, 188, 148, '#ffe9b0');
      ellipse(200, 130, 34, 34, '#fff3c4');
      // Hanging pans, drifting slowly with the scroll.
      for (let i = 0; i < 5; i += 1) {
        const px = ((i * 280 - scroll * 0.3) % (FIELD.width + 120) + FIELD.width + 120) % (FIELD.width + 120) - 60;
        context.fillStyle = '#4a4f5a';
        context.beginPath();
        context.arc(px, 150, 26, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = '#8a8f9a';
        context.lineWidth = 3;
        context.beginPath();
        context.arc(px, 150, 20, Math.PI * 0.9, Math.PI * 1.9);
        context.stroke();
        rect(px - 3, 96, 6, 30, '#4a4f5a');
      }
      // Checkered floor.
      const tile = 80;
      const startX = -((scroll % tile) + tile) % tile;
      for (let row = 0; row < 2; row += 1) {
        for (let col = -1; col < 17; col += 1) {
          const x = startX + col * tile;
          rect(x, FIELD.groundY + row * 40, tile, 40, (col + row) % 2 === 0 ? PALETTE.kitchenFloor : PALETTE.kitchenTile);
        }
      }
      return;
    }
    // Farmyard and barn: golden sky that deepens toward dusk in the barn stage.
    const sky = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    if (stage === 0) {
      sky.addColorStop(0, PALETTE.skyTop);
      sky.addColorStop(0.6, PALETTE.skyMid);
      sky.addColorStop(1, PALETTE.skyLow);
    } else {
      sky.addColorStop(0, '#e8873f');
      sky.addColorStop(0.6, '#d96b35');
      sky.addColorStop(1, '#a8542c');
    }
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    ellipse(1060, 110, 52, 52, PALETTE.sun);
    ellipse(1060, 110, 70, 70, 'rgba(255, 243, 196, 0.35)');
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 420 + 120 - scroll * 0.15) % (FIELD.width + 300) + FIELD.width + 300) % (FIELD.width + 300) - 150;
      ellipse(cx, 90 + (i % 2) * 46, 62, 20, PALETTE.cloud);
      ellipse(cx + 40, 82 + (i % 2) * 46, 44, 16, PALETTE.cloud);
    }
    // Far hills and the barn, then nearer hills.
    context.fillStyle = PALETTE.hillFar;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      context.lineTo(x, FIELD.groundY - 90 - Math.sin((x + scroll * 0.25) * 0.004) * 40);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
    const barnX = ((980 - scroll * 0.35) % (FIELD.width + 500) + FIELD.width + 500) % (FIELD.width + 500) - 250;
    rect(barnX, FIELD.groundY - 190, 220, 190, PALETTE.barn);
    context.fillStyle = PALETTE.barnRoof;
    context.beginPath();
    context.moveTo(barnX - 16, FIELD.groundY - 190);
    context.lineTo(barnX + 110, FIELD.groundY - 258);
    context.lineTo(barnX + 236, FIELD.groundY - 190);
    context.closePath();
    context.fill();
    rect(barnX + 88, FIELD.groundY - 110, 44, 110, PALETTE.barnRoof);
    context.fillStyle = PALETTE.hillNear;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      context.lineTo(x, FIELD.groundY - 34 - Math.sin((x + scroll * 0.5) * 0.006 + 2) * 18);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
    // Fence posts drifting past.
    for (let i = 0; i < 9; i += 1) {
      const fx = ((i * 170 - scroll * 0.6) % (FIELD.width + 170) + FIELD.width + 170) % (FIELD.width + 170) - 85;
      rect(fx, FIELD.groundY - 64, 10, 64, PALETTE.fence);
    }
    rect(0, FIELD.groundY - 44, FIELD.width, 8, PALETTE.fence);
    rect(0, FIELD.groundY - 22, FIELD.width, 6, PALETTE.fence);
    // Ground.
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = PALETTE.groundDark;
    for (let i = 0; i < 14; i += 1) {
      const gx = ((i * 130 - scroll) % (FIELD.width + 130) + FIELD.width + 130) % (FIELD.width + 130) - 65;
      ellipse(gx, FIELD.groundY + 42, 26, 7, PALETTE.groundDark);
    }
  }

  /** The turkey: fanned tail, plump body, head with wattle, running legs, wing flap. */
  function drawTurkey(turkey) {
    const s = turkey.state;
    if (s.hidden > 0) {
      // Hiding in the hay: just a rustling mound where the turkey went in.
      ellipse(s.x + 32, FIELD.groundY - 18, 44, 20, PALETTE.hay);
      ellipse(s.x + 32, FIELD.groundY - 26, 30, 14, PALETTE.hayDark);
      return;
    }
    if (s.invulnerable > 0 && Math.floor(s.invulnerable * 10) % 2 === 0) return; // Blink after a hit.
    const cx = s.x + 32;
    const feet = s.y;
    const bob = s.airborne ? 0 : Math.sin(s.runPhase) * 3;
    const bodyY = feet - 30 + bob * 0.4;
    context.save();
    context.translate(cx, bodyY);
    if (s.sliding) context.scale(1.25, 0.62);
    // Tail fan, swaying with the run.
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + (i - 2) * 0.42 + Math.sin(s.runPhase * 0.7 + i) * 0.05;
      context.fillStyle = PALETTE.tail[i];
      context.beginPath();
      context.moveTo(0, 6);
      context.arc(0, 6, 40, angle - 0.2, angle + 0.2);
      context.closePath();
      context.fill();
    }
    // Body.
    ellipse(0, 0, 30, 24, PALETTE.turkeyBody);
    ellipse(-6, 4, 20, 14, PALETTE.turkeyDark);
    // Wing, flapping harder in the air.
    const flap = s.airborne ? -0.9 + Math.sin(s.runPhase * 1.4) * 0.3 : -0.25 + Math.sin(s.runPhase) * 0.12;
    context.save();
    context.translate(-4, -4);
    context.rotate(flap);
    ellipse(-12, 0, 18, 9, PALETTE.turkeyDark);
    context.restore();
    // Head, beak, wattle, eye.
    ellipse(24, -26, 12, 11, PALETTE.head);
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(34, -28);
    context.lineTo(46, -24);
    context.lineTo(34, -20);
    context.closePath();
    context.fill();
    ellipse(30, -14, 4, 7, PALETTE.wattle);
    ellipse(27, -29, 2.4, 2.4, '#20160e');
    context.restore();
    // Legs: two quick strides, tucked while airborne.
    context.strokeStyle = '#e8a33c';
    context.lineWidth = 4;
    context.lineCap = 'round';
    if (s.airborne) {
      context.beginPath();
      context.moveTo(cx - 8, feet - 8);
      context.lineTo(cx - 14, feet - 2);
      context.moveTo(cx + 8, feet - 8);
      context.lineTo(cx + 16, feet - 2);
      context.stroke();
    } else {
      const stride = Math.sin(s.runPhase) * 12;
      context.beginPath();
      context.moveTo(cx - 8, feet - 10);
      context.lineTo(cx - 8 + stride, feet);
      context.moveTo(cx + 8, feet - 10);
      context.lineTo(cx + 8 - stride, feet);
      context.stroke();
    }
    // Dust puffs at the feet while running on the ground.
    if (!s.airborne && s.runPhase % 1 < 0.5) {
      ellipse(cx - 26, feet - 4, 7, 4, 'rgba(214, 178, 120, 0.5)');
    }
  }

  /** The farmer, at the gap behind the turkey: running, searching, or lunging. */
  function drawFarmer(farmer, turkeyX) {
    const s = farmer.state;
    const x = farmer.screenX(turkeyX);
    if (x < -140) return; // Still off the left edge.
    const feet = FIELD.groundY;
    const bob = Math.abs(Math.sin(s.runPhase)) * 4;
    const searching = s.mode === MODE_SEARCH;
    const lunging = s.mode === MODE_LUNGE;
    context.save();
    context.translate(x + 40, feet - 52 + (searching ? 0 : -bob));
    if (lunging) context.rotate(0.12);
    // Legs.
    context.strokeStyle = PALETTE.farmerOveralls;
    context.lineWidth = 9;
    context.lineCap = 'round';
    const stride = searching ? 0 : Math.sin(s.runPhase) * 16;
    context.beginPath();
    context.moveTo(-6, 40);
    context.lineTo(-6 + stride, 52);
    context.moveTo(8, 40);
    context.lineTo(8 - stride, 52);
    context.stroke();
    // Overalls and plaid shirt.
    rect(-18, -6, 40, 48, PALETTE.farmerOveralls);
    rect(-20, -28, 44, 26, PALETTE.farmerShirt);
    rect(-20, -28, 44, 7, '#8c2b22');
    rect(-20, -14, 44, 6, '#8c2b22');
    // Arms: reaching forward, or a hand to the brow while searching.
    context.strokeStyle = PALETTE.farmerShirt;
    context.lineWidth = 8;
    context.beginPath();
    if (searching) {
      context.moveTo(18, -22);
      context.lineTo(30, -40);
    } else {
      context.moveTo(18, -20);
      context.lineTo(38, -6);
      context.moveTo(18, -12);
      context.lineTo(36, 2);
    }
    context.stroke();
    // Head, beard, nose, straw hat.
    ellipse(4, -40, 13, 13, PALETTE.farmerSkin);
    ellipse(4, -30, 10, 7, '#e8e0d0');
    ellipse(20, -38, 4, 3, PALETTE.farmerSkin);
    ellipse(8, -42, 2.2, 2.2, '#20160e');
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.ellipse(4, -50, 22, 6, 0, 0, Math.PI * 2);
    context.fill();
    rect(-8, -62, 24, 12, PALETTE.farmerHat);
    // Pitchfork in the back hand while chasing.
    if (!searching) {
      context.strokeStyle = '#7a4a26';
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(-24, -30);
      context.lineTo(-34, -74);
      context.stroke();
      context.strokeStyle = '#c9ced6';
      context.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        context.beginPath();
        context.moveTo(-34 + i * 6, -74);
        context.lineTo(-34 + i * 6, -86);
        context.stroke();
      }
    }
    context.restore();
    if (searching) {
      text('?', x + 66, feet - 118, 34, PALETTE.text, 'center');
    } else if (lunging) {
      text('!', x + 66, feet - 118, 34, PALETTE.danger, 'center');
    }
  }

  function drawFence(e) {
    rect(e.x, e.y + 18, e.width, 10, PALETTE.fence);
    rect(e.x, e.y + 44, e.width, 10, PALETTE.fence);
    rect(e.x + 4, e.y, 8, e.height, '#8a5a2b');
    rect(e.x + e.width - 12, e.y, 8, e.height, '#8a5a2b');
  }

  function drawHaybale(e) {
    ellipse(e.x + e.width / 2, e.y + e.height / 2, e.width / 2, e.height / 2, PALETTE.hay);
    ellipse(e.x + e.width / 2, e.y + e.height / 2, e.width / 2 - 10, e.height / 2 - 10, PALETTE.hayDark);
    ellipse(e.x + e.width / 2, e.y + e.height / 2, e.width / 2 - 22, e.height / 2 - 20, PALETTE.hay);
  }

  function drawPumpkin(e) {
    ellipse(e.x + e.width / 2, e.y + e.height / 2, e.width / 2, e.height / 2, '#e8701a');
    ellipse(e.x + e.width / 2, e.y + e.height / 2, e.width / 4, e.height / 2, '#d95f10');
    rect(e.x + e.width / 2 - 3, e.y - 8, 6, 12, '#5d8a3c');
  }

  function drawBranch(e) {
    // A low limb from a tree just off the right: duck under it, don't jump into it.
    rect(e.x + e.width - 8, e.y - 210, 14, 210 + e.height, '#5a3a22');
    rect(e.x - 6, e.y, e.width + 12, e.height, '#6e4520');
    ellipse(e.x + 12, e.y - 6, 26, 12, '#5d8a3c');
    ellipse(e.x + e.width - 16, e.y - 8, 30, 13, '#6e9b3f');
    ellipse(e.x + e.width / 2, e.y + e.height + 2, 20, 8, '#5d8a3c');
  }

  function drawOven(e, time) {
    // A hot oven: steel body, a door glowing with fire, heat shimmer above, smoke.
    rect(e.x, e.y, e.width, e.height, PALETTE.ovenBody);
    rect(e.x + 10, e.y + 12, e.width - 20, e.height - 24, PALETTE.ovenDoor);
    const flicker = 0.75 + Math.sin(time * 9 + e.x) * 0.25;
    context.fillStyle = `rgba(255, 122, 26, ${flicker})`;
    context.beginPath();
    context.moveTo(e.x + 22, e.y + e.height - 16);
    context.lineTo(e.x + e.width / 2 - 12, e.y + 26);
    context.lineTo(e.x + e.width / 2 + 4, e.y + e.height - 34);
    context.lineTo(e.x + e.width - 22, e.y + e.height - 16);
    context.closePath();
    context.fill();
    ellipse(e.x + e.width / 2, e.y + e.height - 18, 26, 8, PALETTE.ovenGlow);
    rect(e.x + e.width / 2 - 30, e.y - 6, 60, 8, '#23262e');
    context.strokeStyle = 'rgba(255, 179, 71, 0.7)';
    context.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const hx = e.x + 24 + i * 40;
      context.beginPath();
      context.moveTo(hx, e.y - 8);
      context.quadraticCurveTo(hx + 8, e.y - 26, hx, e.y - 40 - Math.sin(time * 5 + i * 2) * 6);
      context.stroke();
    }
    text('HOT!', e.x + e.width / 2, e.y - 48, 20, PALETTE.ovenGlow, 'center');
  }

  function drawKnife(e, time) {
    if (e.phase === 'telegraph') {
      // The warning, drawn where the player can see it: a pulsing shadow on the ground
      // where the knife will land, and a marker at the top of the screen above it.
      const pulse = 0.5 + Math.sin(time * 14) * 0.5;
      const cx = e.x + e.width / 2;
      ellipse(cx, FIELD.groundY + 6, 30, 7, `rgba(32, 22, 14, ${0.35 + pulse * 0.3})`);
      context.strokeStyle = `rgba(255, 255, 255, ${0.5 + pulse * 0.5})`;
      context.lineWidth = 3;
      context.setLineDash([8, 8]);
      context.beginPath();
      context.moveTo(cx, 78);
      context.lineTo(cx, FIELD.groundY - 10);
      context.stroke();
      context.setLineDash([]);
      text('!', cx, 66, 30, '#ffffff', 'center');
      return;
    }
    const stuck = e.phase === 'stuck';
    context.save();
    context.translate(e.x + e.width / 2, e.y + e.height / 2);
    context.rotate(stuck ? -0.12 : 0.12);
    rect(-4, -e.height / 2 - 8, 8, 20, PALETTE.knifeHandle);
    context.fillStyle = PALETTE.knifeBlade;
    context.beginPath();
    context.moveTo(-e.width / 2, -e.height / 2 + 12);
    context.lineTo(e.width / 2, -e.height / 2 + 12);
    context.lineTo(0, e.height / 2);
    context.closePath();
    context.fill();
    context.restore();
    if (stuck) ellipse(e.x + e.width / 2, FIELD.groundY + 4, 24, 5, 'rgba(32, 22, 14, 0.4)');
  }

  function drawCorn(e, time) {
    const bobY = Math.sin(e.bob + time) * 3;
    ellipse(e.x + e.width / 2, e.y + e.height / 2 + bobY, e.width / 2, e.height / 2, PALETTE.corn);
    ellipse(e.x + e.width / 2 - 4, e.y + e.height / 2 + bobY, 4, e.height / 2 - 4, '#d9a41f');
    context.fillStyle = PALETTE.cornHusk;
    context.beginPath();
    context.moveTo(e.x + 2, e.y + e.height - 4 + bobY);
    context.lineTo(e.x + 12, e.y + e.height + 10 + bobY);
    context.lineTo(e.x + 16, e.y + e.height - 2 + bobY);
    context.closePath();
    context.fill();
  }

  function drawHaystack(e) {
    ellipse(e.x + e.width / 2, e.y + e.height - 16, e.width / 2, e.height / 2 - 8, PALETTE.hay);
    ellipse(e.x + e.width / 2, e.y + e.height / 2 - 14, e.width / 2 - 14, e.height / 2 - 22, PALETTE.hayDark);
    context.strokeStyle = PALETTE.hayDark;
    context.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      context.beginPath();
      context.moveTo(e.x + e.width / 2 + i * 18, e.y + 18);
      context.lineTo(e.x + e.width / 2 + i * 14, e.y + e.height - 20);
      context.stroke();
    }
    text('HIDE', e.x + e.width / 2, e.y - 12, 16, PALETTE.text, 'center');
  }

  function drawObstacles(obstacles, time) {
    for (const e of obstacles.entities) {
      if (!e.active) continue;
      if (e.kind === KIND_FENCE) drawFence(e);
      else if (e.kind === KIND_HAYBALE) drawHaybale(e);
      else if (e.kind === KIND_PUMPKIN) drawPumpkin(e);
      else if (e.kind === KIND_BRANCH) drawBranch(e);
      else if (e.kind === KIND_OVEN) drawOven(e, time);
      else if (e.kind === KIND_KNIFE) drawKnife(e, time);
      else if (e.kind === KIND_CORN) drawCorn(e, time);
      else if (e.kind === KIND_HAYSTACK) drawHaystack(e);
    }
  }

  function drawHeart(x, y, size, filled) {
    context.fillStyle = filled ? PALETTE.heart : 'rgba(255, 255, 255, 0.25)';
    context.beginPath();
    context.moveTo(x, y + size * 0.35);
    context.bezierCurveTo(x - size * 0.55, y - size * 0.25, x - size * 0.25, y - size * 0.75, x, y - size * 0.2);
    context.bezierCurveTo(x + size * 0.25, y - size * 0.75, x + size * 0.55, y - size * 0.25, x, y + size * 0.35);
    context.closePath();
    context.fill();
  }

  function drawHud(world) {
    const state = world.state;
    text(scoreLabel(Math.floor(state.score)), 24, 52, 30, PALETTE.text, 'left', 'top');
    const metres = Math.floor(state.distance);
    const progress = Math.min(1, state.distance / GOAL_DISTANCE);
    text(distanceLabel(`${metres} m`), FIELD.width / 2, 52, 30, PALETTE.text, 'center', 'top');
    const barX = FIELD.width / 2 - 180;
    const barY = 92;
    rect(barX - 2, barY - 2, 364, 14, 'rgba(32, 22, 14, 0.6)');
    rect(barX, barY, 360 * progress, 10, PALETTE.good);
    ellipse(barX + 360 * progress, barY + 5, 8, 8, PALETTE.turkeyBody);
    // A little pine at the forest end of the bar.
    context.fillStyle = '#2d6a2d';
    context.beginPath();
    context.moveTo(barX + 372, barY - 8);
    context.lineTo(barX + 382, barY + 10);
    context.lineTo(barX + 362, barY + 10);
    context.closePath();
    context.fill();
    rect(barX + 370, barY + 10, 4, 6, '#5a3a22');
    const firstHeart = FIELD.width - 24 - LIVES * (LIFE_SIZE + LIFE_GAP) + LIFE_GAP;
    text('LIVES', firstHeart - 14, 52, 22, PALETTE.text, 'right', 'top');
    for (let life = 0; life < LIVES; life += 1) {
      drawHeart(firstHeart + life * (LIFE_SIZE + LIFE_GAP) + LIFE_SIZE / 2, 66, LIFE_SIZE, life < state.lives);
    }
    textPlain(world.stageName, 24, 88, 19, PALETTE.muted, 'left', 'top');
    // How close the farmer is, as a thin warning bar under the score.
    const gapFrac = Math.max(0, Math.min(1, world.farmer.state.gap / 300));
    rect(24, 120, 150, 8, 'rgba(32, 22, 14, 0.6)');
    rect(24, 120, 150 * gapFrac, 8, gapFrac < 0.35 ? PALETTE.danger : PALETTE.farmerShirt);
    textPlain('FARMER', 182, 130, 15, gapFrac < 0.35 ? PALETTE.danger : PALETTE.muted, 'left', 'middle');
  }

  function drawPopups(state) {
    for (const p of state.popups) {
      context.globalAlpha = Math.max(0, p.life);
      text(p.text, p.x, p.y, 22, p.color, 'center');
    }
    context.globalAlpha = 1;
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 600;
    const lineH = 34;
    const height = 150 + lines.length * lineH + 84;
    // Shifted right so the turkey and the farmer stay visible beside it on the title screen.
    const x = (FIELD.width - width) / 2 + 70;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(32, 22, 14, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, width, height);
    context.strokeStyle = accent || PALETTE.panelEdge;
    context.lineWidth = 4;
    context.strokeRect(x, y, width, height);
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.text, 'center');
    for (let i = 0; i < lines.length; i += 1) {
      textPlain(lines[i], FIELD.width / 2, y + 132 + i * lineH, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 24, PALETTE.corn, 'center');
  }

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(world, screen, best) {
    const state = world.state;
    const scroll = state.distance * PX_PER_METRE;
    const time = state.elapsed;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.shake > 0 ? Math.sin(time * 61) * state.shake * 10 : 0;
    const shakeY = state.shake > 0 ? Math.cos(time * 53) * state.shake * 7 : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    drawBackground(state, scroll);
    drawObstacles(world.obstacles, time);
    drawFarmer(world.farmer, world.turkey.state.x);
    drawTurkey(world.turkey);
    drawPopups(state);
    if (state.stageFlash > 0) {
      context.globalAlpha = Math.min(1, state.stageFlash);
      text(world.stageName.toUpperCase(), FIELD.width / 2, 220, 54, PALETTE.text, 'center');
      textPlain(state.stage === 2 ? 'Ovens and falling knives — almost home free!' : state.stage === 1 ? 'The farmer is getting faster…' : 'Run, turkey, run!', FIELD.width / 2, 258, 22, PALETTE.muted, 'center');
      context.globalAlpha = 1;
    }
    if (screen === SCREEN_TITLE) {
      drawPanel('TURKEY RUN', ['Escape Thanksgiving! Outrun the farmer,', 'dodge the oven and the carving knife.', 'SPACE / ↑ / click — jump (twice for a double jump)', '↓ — slide under branches • Haystacks hide you', 'Farmyard → Barn → Kitchen • Escape 1000 m to win', bestLabel(best)], 'Press SPACE or click to run');
      return;
    }
    drawHud(world);
    if (state.hitFlash > 0) {
      context.fillStyle = `rgba(255, 60, 40, ${state.hitFlash * 0.5})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The farmer waits. The oven stays hot.'], 'Press P to keep running');
    } else if (screen === SCREEN_OVER) {
      drawPanel('CAUGHT FOR DINNER!', [`${finalLabel(Math.floor(state.score))}`, `${bestLabel(best)}`, 'The farmer finally got his turkey.'], 'Press SPACE or click to try again', PALETTE.danger);
    } else if (screen === SCREEN_ESCAPED) {
      drawPanel('YOU ESCAPED!', [`${finalLabel(Math.floor(state.score))}`, `${bestLabel(best)}`, 'Into the forest — no Thanksgiving dinner this year.'], 'Press SPACE or click to run again', PALETTE.good);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
