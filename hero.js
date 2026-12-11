// o2a home hero: endless "night drive" loop (from commercial/drive.html, lights-on scene only).
// Draws into canvas#drive, sized to its box. Pauses when off screen or the tab is hidden; one still frame with reduced motion.
(function () {
  "use strict";
  var cv = document.getElementById("drive");
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext("2d");
  var C = { bg: "#0b0e18", surface: "#161b2b", ink: "#e8ebf3", magenta: "#e040fb", teal: "#26a69a", red: "#ef5350", cyan: "#2fd6f0", gold: "#ffd23f" };
  var W = 0, H = 0, VP, F, RW = 2.4, CAMH = 1, carW, carBottom, sky;
  var clamp = function (v, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return Math.min(b, Math.max(a, v)); };
  var hash = function (a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  function proj(X, Y, Z) { return { x: VP.x + F * X / Z, y: VP.y + F * (CAMH - Y) / Z, s: F / Z }; }
  function rr(x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }

  // sky chart: a slowly scrolling, endless candle series (deterministic)
  function price(i) { return Math.sin(i / 6.5) * 9 + Math.sin(i / 2.2) * 2.5 + Math.sin(i / 17) * 14 + (hash(i, 7) - 0.5) * 4; }

  function resize() {
    var r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = Math.max(320, Math.round(r.width * dpr)); H = Math.max(240, Math.round(r.height * dpr));
    cv.width = W; cv.height = H;
    VP = { x: W / 2, y: H * 0.58 };
    F = (H - VP.y) / CAMH;
    carW = Math.min(W * (W < H ? 0.55 : 0.24), H * 0.42);
    carBottom = H * 0.965;
    sky = { x0: W * 0.04, x1: W * 0.96, y0: H * 0.16, y1: H * 0.5 };
  }

  function drawSky(t) {
    var g = ctx.createLinearGradient(0, 0, 0, VP.y + 40);
    g.addColorStop(0, "#070a13"); g.addColorStop(1, "#24142f");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, VP.y + 40);
    ctx.fillStyle = C.bg; ctx.fillRect(0, VP.y, W, H - VP.y);
    var hg = ctx.createRadialGradient(VP.x, VP.y, 10, VP.x, VP.y, W * 0.6);
    hg.addColorStop(0, "rgba(224,64,251,0.32)"); hg.addColorStop(0.4, "rgba(224,64,251,0.07)"); hg.addColorStop(1, "rgba(224,64,251,0)");
    ctx.fillStyle = hg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = C.ink;
    for (var i = 0; i < 90; i++) {
      ctx.globalAlpha = (0.12 + 0.45 * hash(i, 3)) * (0.6 + 0.4 * Math.sin(t * 1.5 + i));
      ctx.fillRect(hash(i, 1) * W, hash(i, 2) * (VP.y - 40), 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  function drawChart(t) {
    var N = 64, step = (sky.x1 - sky.x0) / N, off = t * 0.9, i0 = Math.floor(off), fr = off - i0, lo = 1e9, hi = -1e9, k, i;
    var cs = [];
    for (k = -1; k <= N + 1; k++) {
      i = i0 + k; var o = price(i - 1), c = price(i), h = Math.max(o, c) + hash(i, 11) * 3, l = Math.min(o, c) - hash(i, 12) * 3;
      cs.push({ x: sky.x0 + step * (k - fr + 0.5), o: o, c: c, h: h, l: l });
    }
    // fixed scale so the chart does not breathe
    lo = -32; hi = 32;
    var y = function (v) { return sky.y1 - (v - lo) / (hi - lo) * (sky.y1 - sky.y0); };
    var edge = function (x) { return clamp((x - sky.x0) / (W * 0.08)) * clamp((sky.x1 - x) / (W * 0.08)); };
    var bw = step * 0.55;
    ctx.lineWidth = Math.max(1, W / 1100);
    cs.forEach(function (q) {
      var up = q.c >= q.o; ctx.globalAlpha = 0.28 * edge(q.x);
      ctx.strokeStyle = ctx.fillStyle = up ? C.teal : C.red;
      ctx.beginPath(); ctx.moveTo(q.x, y(q.h)); ctx.lineTo(q.x, y(q.l)); ctx.stroke();
      ctx.fillRect(q.x - bw / 2, Math.min(y(q.o), y(q.c)), bw, Math.max(1.5, Math.abs(y(q.o) - y(q.c))));
    });
    // two moving averages, glowing like a GPS route
    [[6, C.magenta, 3], [18, C.cyan, 2.2]].forEach(function (m) {
      var a = 2 / (m[0] + 1), e = price(i0 - 40), j, pts = [];
      for (j = i0 - 39; j <= i0 + N + 1; j++) { e = price(j) * a + e * (1 - a); if (j >= i0 - 1) pts.push(e); }
      ctx.save(); ctx.strokeStyle = m[1]; ctx.lineWidth = m[2] * W / 1600; ctx.lineJoin = ctx.lineCap = "round";
      ctx.shadowColor = m[1]; ctx.shadowBlur = 14;
      for (j = 1; j < pts.length; j++) {
        var x0 = cs[j - 1].x, x1 = cs[j].x;
        ctx.globalAlpha = 0.55 * Math.min(edge(x0), edge(x1));
        ctx.beginPath(); ctx.moveTo(x0, y(pts[j - 1])); ctx.lineTo(x1, y(pts[j])); ctx.stroke();
      }
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  function drawRoad(d) {
    var a = proj(-RW, 0, 1), b = proj(RW, 0, 1), i, z;
    ctx.beginPath(); ctx.moveTo(VP.x - 3, VP.y); ctx.lineTo(VP.x + 3, VP.y); ctx.lineTo(b.x, b.y); ctx.lineTo(a.x, a.y); ctx.closePath();
    var rg = ctx.createLinearGradient(0, VP.y, 0, H); rg.addColorStop(0, "#151a2a"); rg.addColorStop(1, "#221a34");
    ctx.fillStyle = rg; ctx.fill();
    // magenta route down the middle + chevrons
    ctx.save();
    var p0 = proj(0, 0, 1.6), p1 = proj(0, 0, 400), lg = ctx.createLinearGradient(0, p0.y, 0, p1.y);
    lg.addColorStop(0, "rgba(224,64,251,0.5)"); lg.addColorStop(1, "rgba(224,64,251,0)");
    ctx.fillStyle = lg; ctx.shadowColor = C.magenta; ctx.shadowBlur = 26;
    var q = [proj(-0.42, 0, 1.6), proj(0.42, 0, 1.6), proj(0.08, 0, 400), proj(-0.08, 0, 400)];
    ctx.beginPath(); q.forEach(function (p, j) { j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    for (i = 0; i < 14; i++) {
      z = ((i * 5 - (d * 0.6) % 5) + 70) % 70 + 3;
      var c0 = proj(0, 0, z), c1 = proj(-0.32, 0, z - 0.9), c2 = proj(0.32, 0, z - 0.9);
      ctx.globalAlpha = clamp(1.4 - z / 50) * 0.85; ctx.strokeStyle = "#f6c6ff"; ctx.lineWidth = Math.max(1, 8 * c0.s / F);
      ctx.beginPath(); ctx.moveTo(c1.x, c1.y); ctx.lineTo(c0.x, c0.y); ctx.lineTo(c2.x, c2.y); ctx.stroke();
    }
    ctx.restore();
    // edges
    ctx.save(); ctx.strokeStyle = C.magenta; ctx.lineWidth = Math.max(2, W / 500); ctx.shadowColor = C.magenta; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.moveTo(VP.x - 3, VP.y); ctx.lineTo(a.x, a.y); ctx.moveTo(VP.x + 3, VP.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.restore();
    // lane dashes
    ctx.fillStyle = C.gold;
    [-RW / 3, RW / 3].forEach(function (X) {
      for (var n = 0; n < 40; n++) {
        var zz = n * 9 - (d % 9) + 0.3; if (zz + 2.6 < 0.8) continue;
        var z0 = Math.max(zz, 0.6), z1 = zz + 2.6, w = 0.045, p = [proj(X - w, 0, z0), proj(X + w, 0, z0), proj(X + w, 0, z1), proj(X - w, 0, z1)];
        ctx.globalAlpha = clamp(1.3 - zz / 220) * (0.35 + 0.65 * clamp(zz / 8)) * 0.85;
        ctx.beginPath(); p.forEach(function (pp, j) { j ? ctx.lineTo(pp.x, pp.y) : ctx.moveTo(pp.x, pp.y); }); ctx.closePath(); ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
  }

  function drawLamps(d) {
    var SP = 22, list = [], i;
    for (i = 0; i < 26; i++) { var z = i * SP - (d % SP) + 2; if (z >= 0.9) list.push(z); }
    list.sort(function (p, q) { return q - p; });
    list.forEach(function (z) {
      [-1, 1].forEach(function (side) {
        var X = side * (RW + 1.2), base = proj(X, 0, z), top = proj(X, 4.2, z), arm = proj(X - side * 0.9, 4.2, z), wpx = Math.max(1, 0.09 * base.s);
        ctx.globalAlpha = clamp(1.25 - z / 300) * clamp((z - 2) / 4);
        ctx.strokeStyle = "#2a3148"; ctx.lineWidth = wpx;
        ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(top.x, top.y); ctx.lineTo(arm.x, arm.y); ctx.stroke();
        var r = 0.9 * arm.s, lg = ctx.createRadialGradient(arm.x, arm.y, 0, arm.x, arm.y, r);
        lg.addColorStop(0, "rgba(255,230,255,0.9)"); lg.addColorStop(0.25, "rgba(224,64,251,0.5)"); lg.addColorStop(1, "rgba(224,64,251,0)");
        ctx.fillStyle = lg; ctx.fillRect(arm.x - r, arm.y - r, 2 * r, 2 * r);
      });
    });
    ctx.globalAlpha = 1;
  }

  function drawStreaks(t) {
    ctx.save(); ctx.lineCap = "round";
    for (var i = 0; i < 30; i++) {
      var ang = hash(i, 9) * Math.PI * 2, ph = (t * (0.7 + hash(i, 4)) * 0.9 + hash(i, 5)) % 1;
      var r0 = H * 0.15 + (Math.max(W, H) * 0.8 - H * 0.15) * ph * ph, r1 = r0 + 40 + 140 * ph;
      ctx.globalAlpha = 0.18 * ph; ctx.strokeStyle = i % 3 ? "#cfd5e6" : C.magenta; ctx.lineWidth = 1 + 1.5 * ph;
      ctx.beginPath(); ctx.moveTo(VP.x + Math.cos(ang) * r0, VP.y + Math.sin(ang) * r0 * 0.7); ctx.lineTo(VP.x + Math.cos(ang) * r1, VP.y + Math.sin(ang) * r1 * 0.7); ctx.stroke();
    }
    ctx.restore();
  }

  function drawCar(t) {
    var cx = W / 2 + Math.sin(t * 0.9) * W * 0.006, bottom = carBottom + Math.sin(t * 7.3) * 1.2 + Math.sin(t * 11.1) * 0.8, w = carW;
    // headlight beam
    var y0 = bottom - w * 0.42, far = proj(0, 0, 26), farW = 1.9 * far.s, g = ctx.createLinearGradient(0, y0, 0, far.y);
    g.addColorStop(0, "rgba(255,244,220,0.2)"); g.addColorStop(0.6, "rgba(255,244,220,0.07)"); g.addColorStop(1, "rgba(255,244,220,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - w * 0.42, y0); ctx.lineTo(cx + w * 0.42, y0); ctx.lineTo(far.x + farW, far.y); ctx.lineTo(far.x - farW, far.y); ctx.closePath(); ctx.fill();
    var bodyH = w * 0.34, cabH = w * 0.27, y = bottom - bodyH;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.beginPath(); ctx.ellipse(cx, bottom + w * 0.015, w * 0.56, w * 0.05, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#06080e"; rr(cx - w * 0.47, bottom - w * 0.06, w * 0.17, w * 0.08, w * 0.02); ctx.fill(); rr(cx + w * 0.30, bottom - w * 0.06, w * 0.17, w * 0.08, w * 0.02); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - w * 0.40, y + 2); ctx.quadraticCurveTo(cx - w * 0.36, y - cabH * 0.9, cx - w * 0.27, y - cabH);
    ctx.lineTo(cx + w * 0.27, y - cabH); ctx.quadraticCurveTo(cx + w * 0.36, y - cabH * 0.9, cx + w * 0.40, y + 2); ctx.closePath();
    var cg = ctx.createLinearGradient(0, y - cabH, 0, y); cg.addColorStop(0, "#252c42"); cg.addColorStop(1, "#1a2033"); ctx.fillStyle = cg; ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - w * 0.33, y - cabH * 0.12); ctx.quadraticCurveTo(cx - w * 0.30, y - cabH * 0.8, cx - w * 0.23, y - cabH * 0.86);
    ctx.lineTo(cx + w * 0.23, y - cabH * 0.86); ctx.quadraticCurveTo(cx + w * 0.30, y - cabH * 0.8, cx + w * 0.33, y - cabH * 0.12); ctx.closePath();
    var wg = ctx.createLinearGradient(cx - w * 0.3, y - cabH, cx + w * 0.3, y); wg.addColorStop(0, "#0a0d16"); wg.addColorStop(0.55, "#4a1f5a"); wg.addColorStop(1, "#0a0d16");
    ctx.fillStyle = wg; ctx.fill();
    rr(cx - w / 2, y, w, bodyH, w * 0.06);
    var bg = ctx.createLinearGradient(0, y, 0, bottom); bg.addColorStop(0, "#2b3350"); bg.addColorStop(0.45, "#1c2236"); bg.addColorStop(1, "#11151f"); ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = "#7a4590"; ctx.lineWidth = Math.max(1, w * 0.006);
    ctx.beginPath(); ctx.moveTo(cx - w * 0.47, y + bodyH * 0.12); ctx.lineTo(cx + w * 0.47, y + bodyH * 0.12); ctx.stroke();
    ctx.shadowColor = C.magenta; ctx.shadowBlur = w * 0.08; ctx.fillStyle = C.magenta;
    rr(cx - w * 0.46, y + bodyH * 0.2, w * 0.92, bodyH * 0.09, bodyH * 0.04); ctx.fill();
    rr(cx - w * 0.46, y + bodyH * 0.16, w * 0.13, bodyH * 0.2, bodyH * 0.05); ctx.fill();
    rr(cx + w * 0.33, y + bodyH * 0.16, w * 0.13, bodyH * 0.2, bodyH * 0.05); ctx.fill();
    ctx.shadowBlur = 0;
    var pw = w * 0.2, ph = bodyH * 0.2, py = y + bodyH * 0.48;
    ctx.fillStyle = C.ink; rr(cx - pw / 2, py, pw, ph, ph * 0.15); ctx.fill();
    if (ph > 6) { ctx.fillStyle = "#141a2e"; ctx.font = "800 " + (ph * 0.72) + 'px "Bricolage Grotesque", sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("o2a", cx, py + ph * 0.55); }
    ctx.fillStyle = "#0c0f18"; rr(cx - w * 0.48, bottom - bodyH * 0.2, w * 0.96, bodyH * 0.13, bodyH * 0.05); ctx.fill();
    ctx.restore();
  }

  function frame(t) {
    var d = t * 18;   // steady cruising speed
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    drawSky(t); drawChart(t); drawRoad(d); drawLamps(d); drawStreaks(t); drawCar(t);
    var v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.45)"); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var visible = true, raf = 0, start = performance.now();
  function loop(now) { raf = 0; frame((now - start) / 1000); if (visible && !document.hidden && !still) raf = requestAnimationFrame(loop); }
  function kick() { if (!raf && visible && !document.hidden && !still) raf = requestAnimationFrame(loop); }
  resize(); frame(3);
  var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { resize(); frame((performance.now() - start) / 1000); }, 100); });
  if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; kick(); }).observe(cv);
  document.addEventListener("visibilitychange", kick);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (still) frame(3); });
  kick();
})();
