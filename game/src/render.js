// Draws the rink: night boards, pebbled ice, the lane with its house and lines, the club crest,
// stones, brush trails, aim guides and the sweep marks. Nothing here changes game state.
import { GEO, PALETTE, PHYS, TEAMS, VIEW } from './config.js';
import { makeRng, hashString } from './random.js';

export class RinkRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = 1;
    this.pebble = this.makePebble();
    this.iceCache = null;
  }

  /** Fit the logical 1280x720 view into the canvas's CSS box, letterboxed. */
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth || VIEW.width;
    const h = this.canvas.clientHeight || VIEW.height;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    const s = Math.min(this.canvas.width / VIEW.width, this.canvas.height / VIEW.height);
    const ox = (this.canvas.width - VIEW.width * s) / 2;
    const oy = (this.canvas.height - VIEW.height * s) / 2;
    this.scale = s;
    this.offset = { x: ox, y: oy };
    this.dpr = dpr;
  }

  /** Logical pointer coordinates from a mouse event. */
  pointerFromEvent(ev) {
    const rect = this.canvas.getBoundingClientRect();
    const px = ((ev.clientX - rect.left) * (this.canvas.width / rect.width) - this.offset.x) / this.scale;
    const py = ((ev.clientY - rect.top) * (this.canvas.height / rect.height) - this.offset.y) / this.scale;
    return { x: px, y: py };
  }

  beginFrame() {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.night;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.scale, 0, 0, this.scale, this.offset.x, this.offset.y);
    return ctx;
  }

  /** A tile of ice pebble speckles, drawn once and repeated across the sheet. */
  makePebble() {
    const tile = document.createElement('canvas');
    tile.width = 256;
    tile.height = 256;
    const t = tile.getContext('2d');
    const rng = makeRng(hashString('frostline-pebble'));
    for (let i = 0; i < 620; i += 1) {
      const x = rng() * 256;
      const y = rng() * 256;
      const r = 0.5 + rng() * 1.4;
      t.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(120,160,200,0.22)';
      t.beginPath();
      t.arc(x, y, r, 0, Math.PI * 2);
      t.fill();
    }
    return tile;
  }

  /** The static rink (boards, ice, lane, house, crest) is painted once to an offscreen canvas. */
  buildIce() {
    const c = document.createElement('canvas');
    c.width = VIEW.width;
    c.height = VIEW.height;
    const ctx = c.getContext('2d');
    const ice = GEO.ice;

    // the stand / night around the rink
    const ring = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    ring.addColorStop(0, '#0b1a2d');
    ring.addColorStop(1, '#07111f');
    ctx.fillStyle = ring;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    // wooden boards with rounded corners
    const boardGrad = ctx.createLinearGradient(0, ice.y0 - 16, 0, ice.y1 + 16);
    boardGrad.addColorStop(0, PALETTE.boardLight);
    boardGrad.addColorStop(0.5, PALETTE.board);
    boardGrad.addColorStop(1, '#4a3320');
    ctx.fillStyle = boardGrad;
    roundRect(ctx, ice.x0 - 18, ice.y0 - 18, ice.x1 - ice.x0 + 36, ice.y1 - ice.y0 + 36, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,180,0.25)';
    ctx.lineWidth = 2;
    roundRect(ctx, ice.x0 - 18, ice.y0 - 18, ice.x1 - ice.x0 + 36, ice.y1 - ice.y0 + 36, 18);
    ctx.stroke();

    // ice sheet
    ctx.save();
    roundRect(ctx, ice.x0, ice.y0, ice.x1 - ice.x0, ice.y1 - ice.y0, 8);
    ctx.clip();
    const iceGrad = ctx.createLinearGradient(0, ice.y0, 0, ice.y1);
    iceGrad.addColorStop(0, PALETTE.iceOuter);
    iceGrad.addColorStop(0.5, PALETTE.iceOuterDark);
    iceGrad.addColorStop(1, PALETTE.iceOuter);
    ctx.fillStyle = iceGrad;
    ctx.fillRect(ice.x0, ice.y0, ice.x1 - ice.x0, ice.y1 - ice.y0);

    // the lane: a brighter 4.75 m strip of pebbled ice through the middle
    const laneTopY = GEO.centerY - GEO.laneHalf;
    const laneH = GEO.laneHalf * 2;
    const laneGrad = ctx.createLinearGradient(0, laneTopY, 0, laneTopY + laneH);
    laneGrad.addColorStop(0, PALETTE.iceLane);
    laneGrad.addColorStop(0.5, '#f4f9fe');
    laneGrad.addColorStop(1, PALETTE.iceLaneShade);
    ctx.fillStyle = laneGrad;
    ctx.fillRect(ice.x0, laneTopY, ice.x1 - ice.x0, laneH);
    const pattern = ctx.createPattern(this.pebble, 'repeat');
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = pattern;
    ctx.fillRect(ice.x0, laneTopY, ice.x1 - ice.x0, laneH);
    ctx.globalAlpha = 1;

    // lane edges (the side lines of the sheet) and the subtle shadow at the edges of the lane
    ctx.strokeStyle = 'rgba(70,110,150,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ice.x0, laneTopY); ctx.lineTo(ice.x1, laneTopY);
    ctx.moveTo(ice.x0, laneTopY + laneH); ctx.lineTo(ice.x1, laneTopY + laneH);
    ctx.stroke();

    this.drawLines(ctx);
    this.drawHouse(ctx);
    this.drawCrest(ctx);
    ctx.restore();

    return c;
  }

  drawLines(ctx) {
    const ice = GEO.ice;
    const laneTopY = GEO.centerY - GEO.laneHalf;
    const laneBotY = GEO.centerY + GEO.laneHalf;
    // centre line
    ctx.strokeStyle = 'rgba(60,100,140,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(GEO.delivery.x - 26, GEO.centerY);
    ctx.lineTo(GEO.backLine, GEO.centerY);
    ctx.stroke();
    // tee line
    ctx.beginPath();
    ctx.moveTo(GEO.teeX, laneTopY);
    ctx.lineTo(GEO.teeX, laneBotY);
    ctx.stroke();
    // hog line: the red line the stone must fully cross
    ctx.strokeStyle = PALETTE.hogRed;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(GEO.hogLine, laneTopY);
    ctx.lineTo(GEO.hogLine, laneBotY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(GEO.hogLine, laneTopY);
    ctx.lineTo(GEO.hogLine, laneBotY);
    ctx.stroke();
    // back line
    ctx.strokeStyle = PALETTE.hogRed;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(GEO.backLine, laneTopY);
    ctx.lineTo(GEO.backLine, laneBotY);
    ctx.stroke();
    // hog line label and back line ticks
    ctx.fillStyle = 'rgba(190,60,60,0.85)';
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOG LINE', GEO.hogLine, laneTopY - 10);
    ctx.fillStyle = 'rgba(60,100,140,0.75)';
    ctx.fillText('BACK LINE', GEO.backLine, laneTopY - 10);

    // the hack at the delivery end
    const hx = GEO.delivery.x - 36;
    ctx.fillStyle = '#5a3d24';
    roundRect(ctx, hx, GEO.centerY - 26, 14, 52, 4);
    ctx.fill();
    ctx.fillStyle = '#8b623a';
    roundRect(ctx, hx + 2, GEO.centerY - 22, 10, 8, 3);
    ctx.fill();
    roundRect(ctx, hx + 2, GEO.centerY + 14, 10, 8, 3);
    ctx.fill();
  }

  drawHouse(ctx) {
    const { teeX, centerY, ring } = GEO;
    const discs = [
      { r: ring.twelve, fill: PALETTE.ringRed },
      { r: ring.eight, fill: PALETTE.ringWhite },
      { r: ring.four, fill: PALETTE.ringBlue },
      { r: ring.button + 6, fill: PALETTE.ringWhite },
      { r: ring.button, fill: PALETTE.ringRed },
    ];
    // soft shadow under the rings
    ctx.save();
    ctx.shadowColor = 'rgba(20,50,80,0.35)';
    ctx.shadowBlur = 10;
    for (const d of discs) {
      ctx.beginPath();
      ctx.arc(teeX, centerY, d.r, 0, Math.PI * 2);
      ctx.fillStyle = d.fill;
      ctx.fill();
    }
    ctx.restore();
    // ring outlines for crispness
    for (const r of [ring.twelve, ring.eight, ring.four]) {
      ctx.beginPath();
      ctx.arc(teeX, centerY, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(30,60,95,0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    // the cross at the button
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(teeX - 5, centerY); ctx.lineTo(teeX + 5, centerY);
    ctx.moveTo(teeX, centerY - 5); ctx.lineTo(teeX, centerY + 5);
    ctx.stroke();
    // small 12-foot label in the ice beside the house
    ctx.fillStyle = 'rgba(70,110,150,0.6)';
    ctx.font = '600 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('12 FT', teeX, centerY + ring.twelve + 16);
  }

  drawCrest(ctx) {
    const ice = GEO.ice;
    const midX = (ice.x0 + ice.x1) / 2;
    // painted crest above the lane
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.textAlign = 'center';
    const topY = (ice.y0 + GEO.centerY - GEO.laneHalf) / 2 + 6;
    ctx.fillStyle = '#9cc6ec';
    ctx.font = '700 34px Georgia, "Times New Roman", serif';
    ctx.fillText('FROSTLINE  CURLING  CLUB', midX - 30, topY + 4);
    ctx.font = '600 15px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#7fb0dc';
    ctx.fillText('SHEET  B   ·   EST. 1962   ·   THIN ICE, GOOD COMPANY', midX - 30, topY + 28);
    // a snowflake crest to the left of the lettering
    this.drawSnowflake(ctx, 150, topY - 2, 30, '#9cc6ec');

    // bottom of the ice: the club's ice-side slogan and a second crest on the right
    const botY = (ice.y1 + GEO.centerY + GEO.laneHalf) / 2;
    const midB = 640;
    ctx.fillStyle = '#9cc6ec';
    ctx.font = '700 26px Georgia, "Times New Roman", serif';
    ctx.fillText('AURORA  vs  BOREALIS', midB, botY + 2);
    ctx.font = '600 14px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#7fb0dc';
    ctx.fillText('TWO CLUBS, ONE SHEET — THE FROSTLINE CUP', midB, botY + 24);
    this.drawSnowflake(ctx, 1150, botY + 12, 30, '#9cc6ec');
    ctx.restore();
  }

  drawSnowflake(ctx, cx, cy, r, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i += 1) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.moveTo(0, -r * 0.62);
      ctx.lineTo(r * 0.24, -r * 0.84);
      ctx.moveTo(0, -r * 0.62);
      ctx.lineTo(-r * 0.24, -r * 0.84);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Full frame: rink, then stones, trails and guides for the given match. */
  drawRink(match, time) {
    const ctx = this.beginFrame();
    if (!this.iceCache) this.iceCache = this.buildIce();
    ctx.drawImage(this.iceCache, 0, 0);
    this.drawAimGuide(ctx, match, time);
    this.drawTrails(ctx, match, time);
    this.drawForecast(ctx, match);
    this.drawStones(ctx, match, time);
    this.drawSlideFx(ctx, match, time);
    return ctx;
  }

  drawStones(ctx, match, time) {
    for (const s of match.stones) {
      if (s.state === 'out') continue;
      drawStone(ctx, s.x, s.y, s.team, { stone: s, time });
      // the delivered stone gets a soft glow while it is still moving
      if (s === match.delivered && s.state === 'moving') {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(s.x, s.y, GEO.stoneR + 3.5 + Math.sin(time * 9) * 0.8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  drawAimGuide(ctx, match, time) {
    if (match.phase !== 'aim' || !match.predicted || match.predicted.length < 2) return;
    const team = TEAMS[match.currentTeam];
    const pts = match.predicted;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.setLineDash([9, 8]);
    ctx.lineDashOffset = -time * 26;
    ctx.strokeStyle = match.currentTeam === 0 ? 'rgba(20,48,111,0.85)' : 'rgba(125,77,5,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    ctx.setLineDash([]);
    const end = pts[pts.length - 1];
    // landing marker: a ring in the team's colour with a white halo so it reads over the rings
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(end.x, end.y, GEO.stoneR + 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = team.color;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(end.x, end.y, GEO.stoneR + 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = team.color;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(end.x, end.y, GEO.stoneR + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // the curl arrow by the hack shows which way this stone bends (spin +1 curls right)
    const bx = GEO.delivery.x + 52;
    const by = GEO.centerY - 58;
    ctx.strokeStyle = team.color;
    ctx.fillStyle = team.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bx, by + 14, 18, -Math.PI / 2, Math.PI / 2, match.spin < 0);
    ctx.stroke();
    const tipY = by + 32;
    ctx.beginPath();
    ctx.moveTo(bx + match.spin * 8, tipY + 2);
    ctx.lineTo(bx - match.spin * 2, tipY - 5);
    ctx.lineTo(bx - match.spin * 2, tipY + 9);
    ctx.closePath();
    ctx.fill();
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(match.spin > 0 ? 'CURL RIGHT' : 'CURL LEFT', bx, by - 8);
    ctx.restore();
  }

  drawTrails(ctx, match, time) {
    // the stone's own run so far: a thin dotted line
    if (match.arc && match.arc.length > 1) {
      const team = TEAMS[match.currentTeam];
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = team.color;
      for (let i = 0; i < match.arc.length; i += 3) {
        ctx.beginPath();
        ctx.arc(match.arc[i].x, match.arc[i].y, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    // brush trail: the two brooms pass either side of the stone and leave light arcs behind
    const trail = match.trail;
    if (!trail || trail.length === 0) return;
    const team = TEAMS[trail[trail.length - 1].team];
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 1; i < trail.length; i += 1) {
      const a = trail[i - 1];
      const b = trail[i];
      const age = (trail.length - i) / trail.length;
      const alpha = 0.85 * (1 - age * 0.85);
      const wig = Math.sin(i * 0.9) * 6;
      ctx.strokeStyle = team.color;
      ctx.globalAlpha = alpha * 0.55;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(a.x - 6, a.y + wig * 0.5);
      ctx.lineTo(b.x - 6, b.y + wig * 0.5);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(a.x + 5 + wig * 0.4, a.y - 2);
      ctx.lineTo(b.x + 5 + wig * 0.4, b.y - 2);
      ctx.stroke();
      ctx.strokeStyle = team.light;
      ctx.globalAlpha = alpha * 0.6;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(a.x - 9, a.y + 6);
      ctx.lineTo(b.x - 9, b.y + 6);
      ctx.stroke();
    }
    ctx.restore();
    // the sweep itself: two little brooms at the head of the stone
    if (match.sweeping && match.delivered && match.delivered.state === 'moving') {
      const s = match.delivered;
      const phase = Math.sin(time * 26);
      for (const side of [-1, 1]) {
        const bx = s.x - 12 + side * 10;
        const by = s.y + side * (GEO.stoneR + 5) + phase * side * 2.5;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(side * 0.5 + phase * 0.12 * side);
        ctx.fillStyle = '#c9a26a';
        roundRect(ctx, -9, -3, 18, 6, 2);
        ctx.fill();
        ctx.fillStyle = team.color;
        roundRect(ctx, -11, -6, 7, 12, 2);
        ctx.fill();
        ctx.restore();
        // ice spray
        for (let k = 0; k < 4; k += 1) {
          const ang = (k / 4) * Math.PI * 2 + time * 12;
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.beginPath();
          ctx.arc(bx + Math.cos(ang) * (8 + k * 2) * side, by + Math.sin(ang) * 6, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  drawForecast(ctx, match) {
    if (match.phase !== 'slide' || !match.forecast || match.forecast.length < 2) return;
    ctx.save();
    ctx.setLineDash([3, 7]);
    ctx.strokeStyle = 'rgba(20,48,111,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(match.forecast[0].x, match.forecast[0].y);
    for (let i = 1; i < match.forecast.length; i += 1) ctx.lineTo(match.forecast[i].x, match.forecast[i].y);
    ctx.stroke();
    ctx.restore();
  }

  /** Impact sparks when stones collide. */
  drawSlideFx(ctx, match, time) {
    const fx = match.impact;
    if (!fx) return;
    const age = (time - fx.at) / 0.35;
    if (age > 1) return;
    ctx.save();
    ctx.globalAlpha = 1 - age;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const r0 = 6 + age * 22;
      const r1 = r0 + 8;
      ctx.beginPath();
      ctx.moveTo(fx.x + Math.cos(a) * r0, fx.y + Math.sin(a) * r0);
      ctx.lineTo(fx.x + Math.cos(a) * r1, fx.y + Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** One curling stone seen from above: shadow, granite, running band and handle. */
export function drawStone(ctx, x, y, teamId, opts = {}) {
  const team = TEAMS[teamId];
  const r = GEO.stoneR;
  // shadow
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x + 2.5, y + 3.5, r * 1.05, r * 0.95, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10, 28, 50, 0.3)';
  ctx.fill();
  ctx.restore();
  // granite body
  const body = ctx.createRadialGradient(x - r * 0.45, y - r * 0.5, r * 0.1, x, y, r * 1.08);
  body.addColorStop(0, '#f4f6f8');
  body.addColorStop(0.3, '#b9c0c8');
  body.addColorStop(0.7, '#7d858e');
  body.addColorStop(1, '#444b54');
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  // the running band in the club colour
  ctx.beginPath();
  ctx.arc(x, y, r - 2.2, 0, Math.PI * 2);
  ctx.strokeStyle = team.color;
  ctx.lineWidth = 4.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r - 0.5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(20,40,60,0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // handle cap
  ctx.beginPath();
  ctx.arc(x, y, r * 0.4, 0, Math.PI * 2);
  ctx.fillStyle = team.handle;
  ctx.fill();
  ctx.strokeStyle = team.color;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // glint
  ctx.beginPath();
  ctx.arc(x - r * 0.42, y - r * 0.45, r * 0.18, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fill();
}

export function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export { PHYS };
