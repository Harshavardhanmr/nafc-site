import React, { useState, useEffect, useMemo } from "react";
import LOGO from "./logo";

const T_RED = "#E8002D";

function getPlayerRole(p) {
  const g = Number(p.goals) || 0;
  const a = Number(p.assists) || 0;
  const def = (Number(p.blocks) || 0) + (Number(p.interceptions) || 0) + (Number(p.clearances) || 0);
  const saves = Number(p.saves) || 0;
  const potm = Number(p.potmCount) || 0;
  if (p.pos === "Goalkeeper") return saves >= 50 ? "First-Choice Keeper" : "Shot-Stopper";
  if (p.pos === "Defender") return def >= 50 ? "Defensive Anchor" : "Center Back";
  if (g >= 40 && a >= 30) return "Complete Attacker";
  if (g >= 40) return "Primary Finisher";
  if (a >= 30) return "Chief Playmaker";
  if (p.pos === "Midfielder") return g >= 15 || a >= 15 ? "Box-to-Box" : "Midfield Regular";
  if (potm >= 2) return "Big-Game Player";
  return p.pos || "Squad Member";
}

function getPlayerPersonalInsights(p, played, club) {
  if (!p) return { best: null, favOpp: null, record: { w: 0, d: 0, l: 0, games: 0, winPct: 0 }, goalShare: 0, assistShare: 0 };
  let best = null;
  let bestScore = -1;
  const pNameLower = (p.name || "").trim().toLowerCase();
  const oppMap = {};
  let w = 0, d = 0, l = 0, games = 0;

  played.forEach(m => {
    let g = 0, a = 0, def = 0, isPotm = false;
    const inAp = (m.ap || m.appearances || []).some(id => String(id) === String(p.id));
    (m.scorers || []).forEach(s => {
      if (typeof s === "object" ? (s.id === p.id || (s.name && s.name.trim().toLowerCase() === pNameLower)) : (String(s).trim().toLowerCase() === pNameLower)) {
        g += (typeof s === "object" && s.goals) ? Number(s.goals) : 1;
      }
    });
    (m.assisters || []).forEach(as => {
      if (typeof as === "object" ? (as.id === p.id || (as.name && as.name.trim().toLowerCase() === pNameLower)) : (String(as).trim().toLowerCase() === pNameLower)) {
        a += (typeof as === "object" && as.assists) ? Number(as.assists) : 1;
      }
    });
    (m.defensiveActions || []).forEach(df => {
      if (typeof df === "object" && (df.id === p.id || (df.name && df.name.trim().toLowerCase() === pNameLower))) {
        def += (Number(df.blocks) || 0) + (Number(df.interceptions) || 0) + (Number(df.clearances) || 0);
      }
    });
    if (m.potm) {
      const potmId = typeof m.potm === "object" ? m.potm.id : null;
      const potmName = typeof m.potm === "object" ? m.potm.name : m.potm;
      if (p.id === potmId || (potmName && String(potmName).trim().toLowerCase() === pNameLower)) isPotm = true;
    }

    const appeared = inAp || g > 0 || a > 0 || def > 0 || isPotm;
    if (appeared) {
      games += 1;
      if (m.result === "W") w += 1;
      else if (m.result === "D") d += 1;
      else if (m.result === "L") l += 1;

      if (m.opponent) {
        const key = m.opponent.trim().toUpperCase();
        if (!oppMap[key]) oppMap[key] = { name: m.opponent.trim(), games: 0, ga: 0, g: 0, a: 0 };
        oppMap[key].games += 1;
        oppMap[key].g += g;
        oppMap[key].a += a;
        oppMap[key].ga += g + a;
      }
    }

    const sc = g * 3 + a * 2 + def * 0.25 + (isPotm ? 5 : 0);
    if (sc > bestScore && sc > 0) {
      bestScore = sc;
      best = { opponent: m.opponent, date: m.date, score: `${m.nafcScore}–${m.opponentScore}`, g, a, def, isPotm };
    }
  });

  const favOpp = Object.values(oppMap).sort((x, y) => y.ga - x.ga || y.games - x.games)[0] || null;
  const winPct = games > 0 ? Math.round((w / games) * 100) : 0;
  const totalClubGoals = Math.max(1, club?.gf || 1);
  const goalShare = Math.round(((Number(p.goals) || 0) / totalClubGoals) * 100);

  return { best, favOpp, record: { w, d, l, games, winPct }, goalShare };
}

function formatMonth(ym) {
  if (!ym) return "—";
  const [y, m] = ym.split("-");
  const d = new Date(Number(y), Number(m) - 1, 1);
  return isNaN(d.getTime()) ? ym : d.toLocaleString("en-US", { month: "long" }).toUpperCase();
}

// Generate a pro-grade 1080x1920 PNG poster for Instagram Stories & WhatsApp Status
async function generateWrappedPoster({ mode, club, player, personalBest }) {
  if (document.fonts && document.fonts.ready) {
    try { await document.fonts.ready; } catch (e) {}
  }

  const W = 1080, H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // 1. Rich Obsidian → Crimson → Warm Amber Background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, "#190308");
  bgGrad.addColorStop(0.42, "#09090d");
  bgGrad.addColorStop(1, "#180d03");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Subtle Editorial Diagonal Stripes (Nike / Matchday Poster texture)
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.025)";
  ctx.lineWidth = 2;
  for (let x = -H; x < W + H; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + H * 0.55, H);
    ctx.stroke();
  }
  ctx.restore();

  // 3. Dramatic Ambient Spotlights
  const g1 = ctx.createRadialGradient(W * 0.5, 420, 40, W * 0.5, 420, 620);
  g1.addColorStop(0, "rgba(232,0,45,0.36)");
  g1.addColorStop(0.6, "rgba(232,0,45,0.08)");
  g1.addColorStop(1, "rgba(232,0,45,0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  const g2 = ctx.createRadialGradient(W * 0.85, H * 0.88, 30, W * 0.85, H * 0.88, 560);
  g2.addColorStop(0, "rgba(245,158,11,0.24)");
  g2.addColorStop(1, "rgba(245,158,11,0)");
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);

  // 4. Oversized Ghosted "2026" Watermark
  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.032)";
  ctx.font = "700 420px 'Bebas Neue', Impact, sans-serif";
  ctx.fillText("2026", W / 2, 1080);
  ctx.restore();

  // 5. Outer Frosted Editorial Frame + Top Gradient Bar
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(56, 72, W - 112, H - 144, 48);
  ctx.stroke();

  const topGrad = ctx.createLinearGradient(120, 0, W - 120, 0);
  topGrad.addColorStop(0, "#E8002D");
  topGrad.addColorStop(0.5, "#ff4d6d");
  topGrad.addColorStop(1, "#f59e0b");
  ctx.fillStyle = topGrad;
  ctx.beginPath();
  ctx.roundRect(140, 72, W - 280, 8, 4);
  ctx.fill();

  // 6. Circular-clipped Club Crest (eliminates black square box around logo!)
  await new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const lr = 58, lx = W / 2, ly = 190;
      ctx.save();
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(img, lx - lr, ly - lr, lr * 2, lr * 2);
      ctx.restore();
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(lx, ly, lr + 2, 0, Math.PI * 2);
      ctx.stroke();
      resolve();
    };
    img.onerror = resolve;
    img.src = LOGO;
  });

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.62)";
  ctx.font = "600 24px 'Bebas Neue', sans-serif";
  ctx.fillText("BENGALURU  ·  EST. 2025", W / 2, 286);

  ctx.fillStyle = "#E8002D";
  ctx.font = "700 38px 'Bebas Neue', sans-serif";
  ctx.fillText("NAFC  ·  2026 WRAPPED", W / 2, 336);

  const drawTile = (x, y, w, h, label, value, color = "#ffffff") => {
    const tileGrad = ctx.createLinearGradient(x, y, x, y + h);
    tileGrad.addColorStop(0, "rgba(255,255,255,0.11)");
    tileGrad.addColorStop(1, "rgba(255,255,255,0.03)");
    ctx.fillStyle = tileGrad;
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 26);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x + 36, y, w - 72, 5, 3);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.font = "700 96px 'Bebas Neue', Impact, sans-serif";
    ctx.fillText(String(value), x + w / 2, y + h / 2 + 18);

    ctx.fillStyle = "rgba(255,255,255,0.68)";
    ctx.font = "600 28px 'Bebas Neue', sans-serif";
    ctx.fillText(label, x + w / 2, y + h - 30);
  };

  if (mode === "player" && player) {
    const def = (Number(player.blocks) || 0) + (Number(player.interceptions) || 0) + (Number(player.clearances) || 0);
    const role = getPlayerRole(player);

    // Full-bleed EA FC / Nike MOTM hero photo fading into dark obsidian bottom
    let hasHeroPhoto = false;
    if (player.photoURL) {
      hasHeroPhoto = await new Promise(resolve => {
        const dp = new Image();
        dp.crossOrigin = "anonymous";
        dp.onload = () => {
          try {
            const heroH = 880;
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(56, 72, W - 112, heroH, [48, 48, 0, 0]);
            ctx.clip();

            const imgAspect = dp.width / dp.height;
            const boxW = W - 112;
            let dw = boxW, dh = heroH;
            if (imgAspect > boxW / heroH) dw = dh * imgAspect;
            else dh = dw / imgAspect;
            ctx.drawImage(dp, W / 2 - dw / 2, 72 + (heroH - dh) * 0.28, dw, dh);

            // Dramatic gradient fade into obsidian card bottom + subtle red top rim tint
            const fade = ctx.createLinearGradient(0, 72, 0, 72 + heroH);
            fade.addColorStop(0, "rgba(18,4,8,0.42)");
            fade.addColorStop(0.48, "rgba(9,9,13,0.18)");
            fade.addColorStop(0.84, "rgba(9,9,13,0.88)");
            fade.addColorStop(1, "rgba(9,9,13,1)");
            ctx.fillStyle = fade;
            ctx.fillRect(56, 72, boxW, heroH);
            ctx.restore();

            // Re-draw circular crest neatly on top-left corner of hero photo
            resolve(true);
          } catch (e) {
            resolve(false);
          }
        };
        dp.onerror = () => resolve(false);
        dp.src = player.photoURL;
      });
    }

    // Re-draw clean top bar & brand lockup over hero photo
    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.roundRect(140, 72, W - 280, 8, 4);
    ctx.fill();

    if (hasHeroPhoto) {
      // Top-left crest + brand pill
      await new Promise(resolve => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          const lr = 44, lx = 148, ly = 160;
          ctx.save();
          ctx.beginPath();
          ctx.arc(lx, ly, lr, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(img, lx - lr, ly - lr, lr * 2, lr * 2);
          ctx.restore();
          ctx.strokeStyle = "rgba(255,255,255,0.45)";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(lx, ly, lr + 2, 0, Math.PI * 2);
          ctx.stroke();
          resolve();
        };
        img.onerror = resolve;
        img.src = LOGO;
      });

      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.font = "700 32px 'Bebas Neue', sans-serif";
      ctx.fillText("2026 WRAPPED", W - 110, 158);
      ctx.fillStyle = "#E8002D";
      ctx.font = "700 24px 'Bebas Neue', sans-serif";
      ctx.fillText("NAFC · BENGALURU", W - 110, 188);
      ctx.textAlign = "center";
    }

    // Oversized Ghosted #JERSEY behind player name
    if (player.jersey) {
      ctx.save();
      ctx.fillStyle = "rgba(232,0,45,0.16)";
      ctx.font = "700 220px 'Bebas Neue', Impact, sans-serif";
      ctx.fillText(`#${player.jersey}`, W / 2, hasHeroPhoto ? 860 : 540);
      ctx.restore();
    }

    const nameY = hasHeroPhoto ? 885 : 640;
    const pillY = hasHeroPhoto ? 918 : 676;
    const gridY = hasHeroPhoto ? 1020 : 790;
    const bestY = hasHeroPhoto ? 1500 : 1290;

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 132px 'Bebas Neue', Impact, sans-serif";
    ctx.fillText(String(player.name || "").toUpperCase(), W / 2, nameY);

    // Role Ribbon Pill
    const roleLabel = `${player.pos.toUpperCase()}  ·  ${role.toUpperCase()}`;
    ctx.font = "700 30px 'Bebas Neue', sans-serif";
    const pillW = Math.min(760, Math.max(360, ctx.measureText(roleLabel).width + 72));
    ctx.fillStyle = "rgba(232,0,45,0.22)";
    ctx.strokeStyle = "rgba(232,0,45,0.75)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(W / 2 - pillW / 2, pillY, pillW, 56, 28);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffd6de";
    ctx.fillText(roleLabel, W / 2, pillY + 38);

    const tileW = 428, tileH = 208, gap = 32;
    const startX = (W - (tileW * 2 + gap)) / 2;

    if (player.pos === "Goalkeeper") {
      drawTile(startX, gridY, tileW, tileH, "SAVES", player.saves || 0, "#38bdf8");
      drawTile(startX + tileW + gap, gridY, tileW, tileH, "CLEAN SHEETS", player.cleanSheets || 0, "#4ade80");
      drawTile(startX, gridY + tileH + gap, tileW, tileH, "APPEARANCES", player.appearances || 0, "#ffffff");
      drawTile(startX + tileW + gap, gridY + tileH + gap, tileW, tileH, "POTM AWARDS", player.potmCount || 0, "#fbbf24");
    } else {
      drawTile(startX, gridY, tileW, tileH, "GOALS", player.goals || 0, "#fb7185");
      drawTile(startX + tileW + gap, gridY, tileW, tileH, "ASSISTS", player.assists || 0, "#fbbf24");
      drawTile(startX, gridY + tileH + gap, tileW, tileH, "APPEARANCES", player.appearances || 0, "#38bdf8");
      drawTile(startX + tileW + gap, gridY + tileH + gap, tileW, tileH, def >= 20 ? "DEF ACTIONS" : "POTM AWARDS", def >= 20 ? def : (player.potmCount || 0), "#4ade80");
    }

    if (personalBest) {
      ctx.fillStyle = "rgba(245,158,11,0.10)";
      ctx.strokeStyle = "rgba(245,158,11,0.48)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(startX, bestY, tileW * 2 + gap, 186, 26);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fbbf24";
      ctx.font = "700 28px 'Bebas Neue', sans-serif";
      ctx.fillText("BEST PERFORMANCE", W / 2, bestY + 56);

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 44px 'DM Sans', sans-serif";
      ctx.fillText(`vs ${personalBest.opponent} (${personalBest.score})`, W / 2, bestY + 114);

      const parts = [];
      if (personalBest.g > 0) parts.push(`${personalBest.g}G`);
      if (personalBest.a > 0) parts.push(`${personalBest.a}A`);
      if (personalBest.def > 0) parts.push(`${personalBest.def} Def`);
      if (personalBest.isPotm) parts.push("PLAYER OF THE MATCH");
      ctx.fillStyle = "rgba(255,255,255,0.78)";
      ctx.font = "600 28px 'DM Sans', sans-serif";
      ctx.fillText(parts.join("  ·  ") || `${personalBest.date}`, W / 2, bestY + 158);
    }
  } else {
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 124px 'Bebas Neue', Impact, sans-serif";
    ctx.fillText(`${club.wins}W – ${club.draws}D – ${club.losses}L`, W / 2, 515);

    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.font = "600 38px 'DM Sans', sans-serif";
    ctx.fillText(`${club.total} Matches  ·  ${club.winPct}% Win Rate`, W / 2, 578);

    // Segmented W / D / L Bar (Strava / Spotify style)
    const barW = 888, barH = 22, barX = (W - barW) / 2, barY = 622;
    const totalM = Math.max(1, club.wins + club.draws + club.losses);
    const wW = (club.wins / totalM) * barW;
    const dW = (club.draws / totalM) * barW;
    const lW = Math.max(0, barW - wW - dW);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 11);
    ctx.clip();
    ctx.fillStyle = "#22c55e"; ctx.fillRect(barX, barY, wW, barH);
    ctx.fillStyle = "#f59e0b"; ctx.fillRect(barX + wW, barY, dW, barH);
    ctx.fillStyle = "#E8002D"; ctx.fillRect(barX + wW + dW, barY, lW, barH);
    ctx.restore();

    const tileW = 428, tileH = 205, gap = 32;
    const startX = (W - (tileW * 2 + gap)) / 2;
    drawTile(startX, 696, tileW, tileH, "GOALS SCORED", club.gf, "#4ade80");
    drawTile(startX + tileW + gap, 696, tileW, tileH, "GOALS CONCEDED", club.ga, "#fb7185");
    drawTile(startX, 696 + tileH + gap, tileW, tileH, "WIN STREAK", club.maxWinStreak, "#38bdf8");
    drawTile(startX + tileW + gap, 696 + tileH + gap, tileW, tileH, "CLEAN SHEETS", club.cleanSheets, "#fbbf24");

    const rows = [
      club.topScorers[0] && ["TOP SCORER", `${club.topScorers[0].name} (${club.topScorers[0].goals || 0}G)`],
      club.topAssisters[0] && ["TOP ASSISTS", `${club.topAssisters[0].name} (${club.topAssisters[0].assists || 0}A)`],
      club.topApps[0] && ["MOST APPS", `${club.topApps[0].name} (${club.topApps[0].appearances || 0}M)`],
      club.biggestWin && ["BIGGEST WIN", `${club.biggestWin.nafcScore}–${club.biggestWin.opponentScore} vs ${club.biggestWin.opponent}`]
    ].filter(Boolean);

    rows.forEach(([k, v], i) => {
      const y = 1202 + i * 96;
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(startX, y, tileW * 2 + gap, 78, 18);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.font = "700 28px 'Bebas Neue', sans-serif";
      ctx.fillText(k, startX + 28, y + 49);

      ctx.textAlign = "right";
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 32px 'DM Sans', sans-serif";
      ctx.fillText(v, startX + tileW * 2 + gap - 28, y + 48);
    });
    ctx.textAlign = "center";
  }

  // Footer
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.font = "600 30px 'Bebas Neue', sans-serif";
  ctx.fillText("@NAFC.BLR  ·  BENGALURU  ·  2026", W / 2, H - 150);

  return new Promise(resolve => canvas.toBlob(blob => resolve(blob), "image/png"));
}

// Clean, subtle frosted glass tile
const glassTile = {
  background: "rgba(255,255,255,0.06)",
  border: "1px solid rgba(255,255,255,0.12)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18)",
  borderRadius: 12
};

export default function Wrapped2026({ plrs = [], played = [], onClose }) {
  const [mode, setMode] = useState("club");
  const [selectedPlayerId, setSelectedPlayerId] = useState(plrs[0]?.id || "");
  const [slideIdx, setSlideIdx] = useState(0);
  const [sharing, setSharing] = useState(false);
  const [shareMsg, setShareMsg] = useState("");

  const selectedPlayer = useMemo(
    () => plrs.find(p => p.id === selectedPlayerId) || plrs[0] || null,
    [plrs, selectedPlayerId]
  );

  const club = useMemo(() => {
    const pool = played
      .filter(m => !m.date || String(m.date).startsWith("2026"))
      .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));

    const wins = pool.filter(m => m.result === "W").length;
    const draws = pool.filter(m => m.result === "D").length;
    const losses = pool.filter(m => m.result === "L").length;
    const gf = pool.reduce((s, m) => s + (Number(m.nafcScore) || 0), 0);
    const ga = pool.reduce((s, m) => s + (Number(m.opponentScore) || 0), 0);
    const gd = gf - ga;
    const winPct = pool.length ? Math.round((wins / pool.length) * 100) : 0;
    const gfPerGame = pool.length ? (gf / pool.length).toFixed(1) : "0.0";
    const gaPerGame = pool.length ? (ga / pool.length).toFixed(1) : "0.0";
    const cleanSheets = pool.filter(m => (Number(m.opponentScore) || 0) === 0).length;
    const firstMatch = pool[0] || null;
    const latestMatch = pool[pool.length - 1] || null;

    let maxWinStreak = 0, curWin = 0, maxUnbeaten = 0, curUnb = 0;
    pool.forEach(m => {
      if (m.result === "W") { curWin++; maxWinStreak = Math.max(maxWinStreak, curWin); } else { curWin = 0; }
      if (m.result === "W" || m.result === "D") { curUnb++; maxUnbeaten = Math.max(maxUnbeaten, curUnb); } else { curUnb = 0; }
    });

    const monthMap = {};
    pool.forEach(m => {
      if (!m.date || m.date.length < 7) return;
      const ym = m.date.slice(0, 7);
      if (!monthMap[ym]) monthMap[ym] = { ym, games: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0 };
      monthMap[ym].games += 1;
      if (m.result === "W") monthMap[ym].wins += 1;
      else if (m.result === "D") monthMap[ym].draws += 1;
      else monthMap[ym].losses += 1;
      monthMap[ym].gf += Number(m.nafcScore) || 0;
      monthMap[ym].ga += Number(m.opponentScore) || 0;
    });
    const months = Object.values(monthMap);
    const bestWinMonth = [...months].sort((a, b) => b.wins - a.wins || (b.wins / b.games) - (a.wins / a.games))[0];
    const highestScoringMonth = [...months].sort((a, b) => b.gf - a.gf)[0];

    const fmtMap = {};
    pool.forEach(m => {
      const f = (m.fmt || "7s").toUpperCase();
      if (!fmtMap[f]) fmtMap[f] = { fmt: f, w: 0, d: 0, l: 0, games: 0 };
      fmtMap[f].games += 1;
      if (m.result === "W") fmtMap[f].w += 1;
      else if (m.result === "D") fmtMap[f].d += 1;
      else fmtMap[f].l += 1;
    });
    const fmtStats = Object.values(fmtMap).sort((a, b) => b.games - a.games);

    const oppMap = {};
    const venueMap = {};
    pool.forEach(m => {
      if (m.venue) {
        const vk = m.venue.trim().toUpperCase();
        if (!venueMap[vk]) venueMap[vk] = { name: vk, games: 0, w: 0, d: 0, l: 0 };
        venueMap[vk].games += 1;
        if (m.result === "W") venueMap[vk].w += 1;
        else if (m.result === "D") venueMap[vk].d += 1;
        else venueMap[vk].l += 1;
      }
      if (m.opponent) {
        const key = m.opponent.trim().toUpperCase();
        if (!oppMap[key]) oppMap[key] = { name: m.opponent.trim(), games: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 };
        oppMap[key].games += 1;
        oppMap[key].gf += Number(m.nafcScore) || 0;
        oppMap[key].ga += Number(m.opponentScore) || 0;
        if (m.result === "W") oppMap[key].w += 1;
        else if (m.result === "D") oppMap[key].d += 1;
        else oppMap[key].l += 1;
      }
    });
    const topVenue = Object.values(venueMap).sort((a, b) => b.games - a.games)[0];
    const topRivalry = Object.values(oppMap).sort((a, b) => b.games - a.games)[0];
    const totalOpponents = Object.keys(oppMap).length;

    const biggestWin = [...pool]
      .filter(m => m.result === "W")
      .sort((a, b) => ((Number(b.nafcScore) - Number(b.opponentScore)) - (Number(a.nafcScore) - Number(a.opponentScore))))[0];

    const wildest = [...pool]
      .sort((a, b) => ((Number(b.nafcScore) + Number(b.opponentScore)) - (Number(a.nafcScore) + Number(a.opponentScore))))[0];

    const highScoringWins = pool.filter(m => m.result === "W" && (Number(m.nafcScore) || 0) >= 5).length;

    const topScorers = [...plrs].sort((a, b) => (b.goals || 0) - (a.goals || 0)).slice(0, 3);
    const topAssisters = [...plrs].sort((a, b) => (b.assists || 0) - (a.assists || 0)).slice(0, 3);
    const topDefenders = [...plrs]
      .sort((a, b) => ((b.blocks||0)+(b.interceptions||0)+(b.clearances||0)) - ((a.blocks||0)+(a.interceptions||0)+(a.clearances||0)))
      .slice(0, 3);
    const topGks = [...plrs].filter(p => p.pos === "Goalkeeper").sort((a, b) => (b.saves || 0) - (a.saves || 0)).slice(0, 2);
    const topApps = [...plrs].sort((a, b) => (b.appearances || 0) - (a.appearances || 0)).slice(0, 3);
    const topPotms = [...plrs].filter(p => (p.potmCount || 0) > 0).sort((a, b) => (b.potmCount || 0) - (a.potmCount || 0)).slice(0, 3);

    // Highest Win Rate (min 4 tracked matches with lineup/stats)
    const winRateLeaders = plrs.map(p => {
      const pNameLower = (p.name || "").trim().toLowerCase();
      let w = 0, games = 0;
      pool.forEach(m => {
        const inAp = (m.ap || m.appearances || []).some(id => String(id) === String(p.id));
        const inSc = (m.scorers || []).some(s => typeof s === "object" ? (s.id === p.id || (s.name && s.name.trim().toLowerCase() === pNameLower)) : (String(s).trim().toLowerCase() === pNameLower));
        const inAs = (m.assisters || []).some(as => typeof as === "object" ? (as.id === p.id || (as.name && as.name.trim().toLowerCase() === pNameLower)) : (String(as).trim().toLowerCase() === pNameLower));
        const inDf = (m.defensiveActions || []).some(df => typeof df === "object" && (df.id === p.id || (df.name && df.name.trim().toLowerCase() === pNameLower)));
        const isPotm = m.potm && ((typeof m.potm === "object" && (m.potm.id === p.id || (m.potm.name && m.potm.name.trim().toLowerCase() === pNameLower))) || (typeof m.potm === "string" && m.potm.trim().toLowerCase() === pNameLower));
        if (inAp || inSc || inAs || inDf || isPotm) {
          games += 1;
          if (m.result === "W") w += 1;
        }
      });
      return { name: p.name, w, games, winPct: games ? Math.round((w / games) * 100) : 0 };
    }).filter(x => x.games >= 4).sort((a, b) => b.winPct - a.winPct || b.games - a.games).slice(0, 3);

    // Most Efficient (min 10 career appearances)
    const effPool = plrs.filter(p => (Number(p.appearances) || 0) >= 10);
    const bestGpm = [...effPool].sort((a, b) => ((b.goals||0)/b.appearances) - ((a.goals||0)/a.appearances))[0];
    const bestApm = [...effPool].sort((a, b) => ((b.assists||0)/b.appearances) - ((a.assists||0)/a.appearances))[0];
    const bestGapm = [...effPool].sort((a, b) => (((b.goals||0)+(b.assists||0))/b.appearances) - (((a.goals||0)+(a.assists||0))/a.appearances))[0];
    const bestDefpm = [...effPool].sort((a, b) => (((b.blocks||0)+(b.interceptions||0)+(b.clearances||0))/b.appearances) - (((a.blocks||0)+(a.interceptions||0)+(a.clearances||0))/a.appearances))[0];

    return {
      total: pool.length, wins, draws, losses, gf, ga, gd, winPct,
      gfPerGame, gaPerGame, cleanSheets, maxWinStreak, maxUnbeaten,
      firstMatch, latestMatch, bestWinMonth, highestScoringMonth, fmtStats,
      biggestWin, wildest, topVenue, topRivalry, totalOpponents, highScoringWins,
      topScorers, topAssisters, topDefenders, topGks, topApps, topPotms,
      winRateLeaders, bestGpm, bestApm, bestGapm, bestDefpm
    };
  }, [played, plrs]);

  const clubSlides = useMemo(() => [
    { tag: "NAFC · BENGALURU", big: "2026 WRAPPED", sub: `${club.total} matches. ${club.totalOpponents} opponents. One squad.`, accent: "#E8002D" },
    {
      tag: "SEASON RECORD", big: `${club.wins}W – ${club.draws}D – ${club.losses}L`, sub: `${club.winPct}% win rate across 2026.`, accent: "#4ade80",
      tiles: [["SCORED", club.gf, "#4ade80"], ["CONCEDED", club.ga, "#fb7185"], ["GOAL DIFF", `${club.gd >= 0 ? "+" : ""}${club.gd}`, "#38bdf8"]]
    },
    {
      tag: "FIRST TO LATEST", big: `${club.total} FIXTURES`, sub: "How 2026 started vs where we are now.", accent: "#60a5fa",
      list: [
        club.firstMatch && ["OPENED", `${club.firstMatch.date} · ${club.firstMatch.nafcScore}–${club.firstMatch.opponentScore} vs ${club.firstMatch.opponent}`],
        club.latestMatch && ["LATEST", `${club.latestMatch.date} · ${club.latestMatch.nafcScore}–${club.latestMatch.opponentScore} vs ${club.latestMatch.opponent}`]
      ].filter(Boolean)
    },
    {
      tag: "AVERAGES & DEFENSE", big: `${club.gfPerGame} GF / GM`, sub: "Consistent firepower across the calendar.", accent: "#38bdf8",
      tiles: [["GA / GM", club.gaPerGame, "#fff"], ["CLEAN SHT", club.cleanSheets, "#4ade80"], ["5+ WINS", club.highScoringWins, "#fbbf24"]]
    },
    {
      tag: "HOTTEST RUN", big: `${club.maxWinStreak} IN A ROW`, sub: "Longest winning streak of 2026.", accent: "#4ade80",
      tiles: [["WIN STREAK", club.maxWinStreak, "#4ade80"], ["UNBEATEN", club.maxUnbeaten, "#38bdf8"]]
    },
    {
      tag: "BEST MONTH", big: club.bestWinMonth ? formatMonth(club.bestWinMonth.ym) : "—",
      sub: club.bestWinMonth ? `${club.bestWinMonth.wins}W – ${club.bestWinMonth.draws}D – ${club.bestWinMonth.losses}L (${Math.round((club.bestWinMonth.wins / club.bestWinMonth.games) * 100)}% win rate).` : "",
      accent: "#fbbf24"
    },
    {
      tag: "HIGHEST SCORING MONTH", big: club.highestScoringMonth ? `${club.highestScoringMonth.gf} GOALS` : "—",
      sub: club.highestScoringMonth ? `${formatMonth(club.highestScoringMonth.ym)} — ${(club.highestScoringMonth.gf / club.highestScoringMonth.games).toFixed(1)} goals per game.` : "",
      accent: "#fb7185"
    },
    {
      tag: "BIGGEST WIN", big: club.biggestWin ? `${club.biggestWin.nafcScore}–${club.biggestWin.opponentScore}` : "—",
      sub: club.biggestWin ? `vs ${club.biggestWin.opponent} (${club.biggestWin.date})` : "", accent: "#4ade80"
    },
    {
      tag: "WILDEST SHOOTOUT", big: club.wildest ? `${club.wildest.nafcScore}–${club.wildest.opponentScore}` : "—",
      sub: club.wildest ? `${Number(club.wildest.nafcScore) + Number(club.wildest.opponentScore)} total goals vs ${club.wildest.opponent} (${club.wildest.date}).` : "",
      accent: "#fb923c"
    },
    {
      tag: "BIGGEST RIVALRY", big: club.topRivalry ? club.topRivalry.name.toUpperCase() : "—",
      sub: club.topRivalry ? `${club.topRivalry.games} meetings · ${club.topRivalry.gf}–${club.topRivalry.ga} aggregate.` : "",
      accent: "#60a5fa",
      tiles: club.topRivalry ? [["WINS", club.topRivalry.w, "#4ade80"], ["DRAWS", club.topRivalry.d, "#fbbf24"], ["LOSSES", club.topRivalry.l, "#fb7185"]] : null
    },
    {
      tag: "HOME GROUND", big: club.topVenue ? club.topVenue.name : "HOME",
      sub: club.topVenue ? `${club.topVenue.games} games played (${club.topVenue.w}W – ${club.topVenue.d}D – ${club.topVenue.l}L).` : "", accent: "#38bdf8"
    },
    { tag: "BY FORMAT", big: "PITCH BREAKDOWN", accent: "#a78bfa", fmtList: club.fmtStats },
    {
      tag: "GOLDEN BOOT RACE", big: club.topScorers[0] ? `${club.topScorers[0].goals || 0} GOALS` : "—", accent: "#fb7185",
      player: club.topScorers[0], list: club.topScorers.map((p, i) => [`#${i + 1} ${p.name}`, `${p.goals || 0} G`])
    },
    {
      tag: "TOP PLAYMAKERS", big: club.topAssisters[0] ? `${club.topAssisters[0].assists || 0} ASSISTS` : "—", accent: "#fbbf24",
      player: club.topAssisters[0], list: club.topAssisters.map((p, i) => [`#${i + 1} ${p.name}`, `${p.assists || 0} A`])
    },
    {
      tag: "DEFENSIVE & GK WALL", big: "LOCKDOWN UNIT", accent: "#38bdf8",
      list: [
        ...club.topDefenders.map((p, i) => [`DEF #${i + 1} · ${p.name}`, `${(p.blocks||0)+(p.interceptions||0)+(p.clearances||0)} DEF`]),
        ...club.topGks.map(p => [`GK · ${p.name}`, `${p.saves || 0} SVS`])
      ]
    },
    {
      tag: "IRON MAN & POTMS", big: club.topApps[0] ? `${club.topApps[0].appearances || 0} APPS` : "—", accent: "#c084fc",
      list: [
        ...club.topApps.map((p, i) => [`APP #${i + 1} · ${p.name}`, `${p.appearances || 0} M`]),
        ...club.topPotms.slice(0, 2).map(p => [`POTM · ${p.name}`, `${p.potmCount || 0} ★`])
      ]
    },
    {
      tag: "HIGHEST WIN RATE", big: club.winRateLeaders[0] ? `${club.winRateLeaders[0].winPct}%` : "—",
      sub: "Min 4 tracked games (lineup / stats).",
      accent: "#4ade80",
      list: club.winRateLeaders.map((p, i) => [`#${i + 1} ${p.name}`, `${p.winPct}% (${p.w}/${p.games})`])
    },
    {
      tag: "MOST EFFICIENT", big: "PER MATCH",
      sub: "Minimum 10 appearances.",
      accent: "#fbbf24",
      list: [
        club.bestGpm && ["GOALS / GM", `${club.bestGpm.name} (${((club.bestGpm.goals||0)/club.bestGpm.appearances).toFixed(2)})`],
        club.bestApm && ["ASSISTS / GM", `${club.bestApm.name} (${((club.bestApm.assists||0)/club.bestApm.appearances).toFixed(2)})`],
        club.bestGapm && ["G+A / GM", `${club.bestGapm.name} (${(((club.bestGapm.goals||0)+(club.bestGapm.assists||0))/club.bestGapm.appearances).toFixed(2)})`],
        club.bestDefpm && ["DEF / GM", `${club.bestDefpm.name} (${(((club.bestDefpm.blocks||0)+(club.bestDefpm.interceptions||0)+(club.bestDefpm.clearances||0))/club.bestDefpm.appearances).toFixed(2)})`]
      ].filter(Boolean)
    },
    {
      tag: "NAFC · 2026 SUMMARY", big: "SHARE 2026",
      sub: `${club.wins}W–${club.draws}D–${club.losses}L · ${club.gf} Goals Scored · ${club.winPct}% Win Rate`,
      accent: "#E8002D", isSummary: true
    }
  ], [club]);

  const personalInsights = useMemo(
    () => (selectedPlayer ? getPlayerPersonalInsights(selectedPlayer, played, club) : { best: null, favOpp: null, record: { w:0, d:0, l:0, games:0, winPct:0 }, goalShare: 0 }),
    [selectedPlayer, played, club]
  );
  const personalBest = personalInsights.best;

  const playerSlides = useMemo(() => {
    if (!selectedPlayer) return [];
    const p = selectedPlayer;
    const g = Number(p.goals) || 0;
    const a = Number(p.assists) || 0;
    const apps = Math.max(1, Number(p.appearances) || 0);
    const blk = Number(p.blocks) || 0;
    const intc = Number(p.interceptions) || 0;
    const clr = Number(p.clearances) || 0;
    const def = blk + intc + clr;
    const role = getPlayerRole(p);
    const { favOpp, record, goalShare } = personalInsights;

    const milestones = [];
    if (g >= 50) milestones.push(["GOALS", "50+ CLUB"]);
    else if (g >= 25) milestones.push(["GOALS", "25+ CLUB"]);
    if (a >= 50) milestones.push(["ASSISTS", "50+ CLUB"]);
    else if (a >= 25) milestones.push(["ASSISTS", "25+ CLUB"]);
    if ((p.appearances || 0) >= 50) milestones.push(["APPS", "50+ CLUB"]);
    else if ((p.appearances || 0) >= 25) milestones.push(["APPS", "25+ CLUB"]);
    if (def >= 50) milestones.push(["DEFENSE", "50+ DEF CLUB"]);
    if ((p.potmCount || 0) > 0) milestones.push(["POTM", `${p.potmCount} AWARD${p.potmCount > 1 ? "S" : ""}`]);

    return [
      {
        tag: "PLAYER RECAP · 2026", big: p.name,
        sub: `${p.pos.toUpperCase()}${p.jersey ? ` · #${p.jersey}` : ""} · ${p.appearances || 0} Appearances`,
        accent: "#E8002D", player: p, showPicker: true
      },
      {
        tag: "SEASON OUTPUT", big: p.pos === "Goalkeeper" ? `${p.saves || 0} SAVES` : `${g + a} G+A`,
        sub: p.pos === "Goalkeeper" ? "Commanding the box." : "Total direct goal contributions.",
        accent: "#38bdf8",
        tiles: p.pos === "Goalkeeper"
          ? [["SAVES", p.saves || 0, "#38bdf8"], ["CLEAN SHT", p.cleanSheets || 0, "#4ade80"], ["POTM", p.potmCount || 0, "#fbbf24"]]
          : [["GOALS", g, "#fb7185"], ["ASSISTS", a, "#fbbf24"], ["APPS", p.appearances || 0, "#fff"]]
      },
      {
        tag: "EFFICIENCY RATES", big: p.pos === "Goalkeeper" ? `${((Number(p.saves)||0)/apps).toFixed(1)} SVS/M` : `${((g + a) / apps).toFixed(2)} G+A/M`,
        sub: "Average impact per match played.",
        accent: "#4ade80",
        tiles: p.pos === "Goalkeeper"
          ? [["SAVES", p.saves || 0, "#38bdf8"], ["APPS", p.appearances || 0, "#fff"]]
          : [["G / GM", (g / apps).toFixed(2), "#fb7185"], ["A / GM", (a / apps).toFixed(2), "#fbbf24"], ["GOAL %", `${goalShare}%`, "#4ade80"]]
      },
      {
        tag: p.pos === "Goalkeeper" ? "GOALKEEPING WORK" : "DEFENSIVE WORKRATE",
        big: p.pos === "Goalkeeper" ? `${p.cleanSheets || 0} CLEAN SHT` : `${def} ACTIONS`,
        sub: p.pos === "Goalkeeper" ? `${p.saves || 0} total saves recorded.` : "Blocks, interceptions & clearances logged.",
        accent: "#60a5fa",
        tiles: p.pos === "Goalkeeper"
          ? [["SAVES", p.saves || 0, "#38bdf8"], ["CLEAN SHT", p.cleanSheets || 0, "#4ade80"]]
          : [["BLK", blk, "#60a5fa"], ["INT", intc, "#38bdf8"], ["CLR", clr, "#4ade80"]]
      },
      {
        tag: "BEST PERFORMANCE", big: personalBest ? `vs ${personalBest.opponent}` : "SQUAD REGULAR",
        sub: personalBest ? `${personalBest.score} (${personalBest.date}) · ${personalBest.g}G ${personalBest.a}A${personalBest.def > 0 ? ` ${personalBest.def} Def` : ""}${personalBest.isPotm ? " · POTM" : ""}` : `${p.appearances || 0} appearances across the season.`,
        accent: "#fbbf24"
      },
      {
        tag: "FAVOURITE OPPONENT", big: favOpp ? favOpp.name.toUpperCase() : "—",
        sub: favOpp ? `${favOpp.g}G · ${favOpp.a}A across ${favOpp.games} recent game${favOpp.games > 1 ? "s" : ""} logged.` : "Played across multiple fixtures.",
        accent: "#fb923c"
      },
      {
        tag: "TEAM RECORD WITH YOU", big: record.games > 0 ? `${record.winPct}% WIN RATE` : "—",
        sub: record.games > 0 ? `In ${record.games} lineups tracked since Oct 2026.` : "No full lineup data tracked yet.",
        accent: "#4ade80",
        tiles: record.games > 0 ? [["WINS", record.w, "#4ade80"], ["DRAWS", record.d, "#fbbf24"], ["LOSSES", record.l, "#fb7185"]] : null
      },
      {
        tag: "MILESTONES & HONOURS", big: milestones.length > 0 ? `${milestones.length} UNLOCKED` : "BUILDING UP",
        accent: "#c084fc",
        list: milestones.length > 0 ? milestones : [["STATUS", "Chasing first club milestone"]]
      },
      {
        tag: "ROLE · 2026", big: role.toUpperCase(),
        sub: `${p.name} · ${p.appearances || 0} Apps · ${g}G · ${a}A`,
        accent: "#E8002D", player: p, isSummary: true
      }
    ];
  }, [selectedPlayer, personalBest, personalInsights]);

  const slides = mode === "club" ? clubSlides : playerSlides;
  const safeIdx = Math.min(slideIdx, Math.max(0, slides.length - 1));
  const slide = slides[safeIdx];

  useEffect(() => {
    const onKey = e => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") setSlideIdx(i => Math.min(slides.length - 1, i + 1));
      else if (e.key === "ArrowLeft") setSlideIdx(i => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [slides.length, onClose]);

  const handleShareImage = async () => {
    setSharing(true);
    setShareMsg("");
    try {
      const blob = await generateWrappedPoster({ mode, club, player: selectedPlayer, personalBest });
      if (!blob) throw new Error("Failed to generate image");
      const filename = mode === "player" && selectedPlayer
        ? `NAFC-2026-${selectedPlayer.name.replace(/\s+/g, "-")}.png`
        : "NAFC-2026-Wrapped.png";
      const file = new File([blob], filename, { type: "image/png" });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "NAFC 2026 Wrapped" });
        setShareMsg("SHARED");
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        setShareMsg("PNG DOWNLOADED");
      }
    } catch (e) {
      if (e && e.name !== "AbortError") setShareMsg("ERROR — TRY AGAIN");
    }
    setSharing(false);
    setTimeout(() => setShareMsg(""), 2500);
  };

  if (!slide) return null;

  return (
    <div style={{
      position:"fixed", inset:0, zIndex:10000,
      background:"rgba(5,5,8,0.52)",
      backdropFilter:"blur(6px)",
      WebkitBackdropFilter:"blur(6px)",
      display:"flex", alignItems:"center", justifyContent:"center", padding:16
    }}>
      {/* Top Frosted Glass Switcher */}
      <div style={{
        position:"fixed", top:16, left:"50%", transform:"translateX(-50%)", display:"flex", gap:4, zIndex:10002, padding:4, borderRadius:30,
        background:"rgba(18,18,22,0.58)", backdropFilter:"blur(24px) saturate(160%)", WebkitBackdropFilter:"blur(24px) saturate(160%)",
        border:"1px solid rgba(255,255,255,0.18)", boxShadow:"inset 0 1px 0 rgba(255,255,255,0.28)"
      }}>
        <button onClick={() => { setMode("club"); setSlideIdx(0); }} className="bebas" style={{ background: mode==="club" ? T_RED : "transparent", color:"#fff", border:"none", borderRadius:24, padding:"6px 18px", fontSize:13, letterSpacing:2, cursor:"pointer" }}>CLUB</button>
        <button onClick={() => { setMode("player"); setSlideIdx(0); }} className="bebas" style={{ background: mode==="player" ? T_RED : "transparent", color:"#fff", border:"none", borderRadius:24, padding:"6px 18px", fontSize:13, letterSpacing:2, cursor:"pointer" }}>MY WRAPPED</button>
      </div>
      <button onClick={onClose} style={{
        position:"fixed", top:16, right:16, zIndex:10002, width:38, height:38, borderRadius:"50%",
        background:"rgba(18,18,22,0.58)", backdropFilter:"blur(20px) saturate(160%)", WebkitBackdropFilter:"blur(20px) saturate(160%)",
        border:"1px solid rgba(255,255,255,0.2)", boxShadow:"inset 0 1px 0 rgba(255,255,255,0.28)", color:"#fff", fontSize:16, cursor:"pointer"
      }}>✕</button>

      {/* Clean Dark Frosted Glass Story Card (real site/huddle photo shows subtly through!) */}
      <div
        onClick={e => {
          const rect = e.currentTarget.getBoundingClientRect();
          if (e.clientX - rect.left < rect.width * 0.3) setSlideIdx(i => Math.max(0, i - 1));
          else setSlideIdx(i => Math.min(slides.length - 1, i + 1));
        }}
        style={{
          width: "100%",
          maxWidth: 386,
          aspectRatio: "9 / 15.5",
          maxHeight: "82vh",
          borderRadius: 28,
          background: "linear-gradient(155deg, rgba(24,24,28,0.58) 0%, rgba(12,12,16,0.48) 100%)",
          backdropFilter: "blur(26px) saturate(155%)",
          WebkitBackdropFilter: "blur(26px) saturate(155%)",
          border: "1px solid rgba(255,255,255,0.18)",
          boxShadow: "0 30px 80px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.3), inset 0 -1px 0 rgba(255,255,255,0.06)",
          position: "relative",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "20px 22px 22px",
          cursor: "pointer",
          userSelect: "none"
        }}
      >
        {/* Subtle top accent line */}
        <div style={{ position:"absolute", top:0, left:0, right:0, height:3, background:`linear-gradient(90deg, transparent, ${slide.accent}, transparent)`, opacity:0.85, pointerEvents:"none" }} />

        {/* Segmented Progress Bar */}
        <div style={{ display:"flex", gap:3, position:"relative", zIndex:2 }}>
          {slides.map((_, i) => (
            <div key={i} style={{ flex:1, height:2.5, borderRadius:2, background:"rgba(255,255,255,0.18)", overflow:"hidden" }}>
              <div style={{ width: i <= safeIdx ? "100%" : "0%", height:"100%", background: i <= safeIdx ? "#fff" : "transparent", transition:"width 0.25s ease" }} />
            </div>
          ))}
        </div>

        {/* Center Content */}
        <div style={{ textAlign:"center", margin:"auto 0", position:"relative", zIndex:2 }}>
          <img src={LOGO} alt="NAFC" style={{ width:46, marginBottom:10 }} />
          <div className="bebas" style={{ fontSize:12, letterSpacing:3.5, color: slide.accent, marginBottom:8 }}>{slide.tag}</div>

          {slide.player && slide.player.photoURL && (
            <div style={{ width:88, height:88, borderRadius:"50%", margin:"0 auto 10px", border:`2px solid ${slide.accent}`, overflow:"hidden" }}>
              <img src={slide.player.photoURL} alt={slide.player.name} style={{ width:"100%", height:"100%", objectFit:"cover", objectPosition:"center 30%" }} />
            </div>
          )}

          <div className="bebas" style={{ fontSize: slide.big.length > 14 ? 34 : 46, color:"#fff", lineHeight:0.95, letterSpacing:2, marginBottom:10 }}>
            {slide.big}
          </div>
          {slide.sub && (
            <div style={{ fontSize:13.5, color:"rgba(255,255,255,0.8)", lineHeight:1.45, maxWidth:300, margin:"0 auto" }}>
              {slide.sub}
            </div>
          )}

          {slide.tiles && (
            <div style={{ display:"grid", gridTemplateColumns:`repeat(${slide.tiles.length}, 1fr)`, gap:8, marginTop:18 }}>
              {slide.tiles.map(([lbl, val, col]) => (
                <div key={lbl} style={{ ...glassTile, padding:"10px 6px" }}>
                  <div className="bebas" style={{ fontSize:24, color:col, lineHeight:1 }}>{val}</div>
                  <div style={{ fontSize:9.5, letterSpacing:1.5, color:"rgba(255,255,255,0.6)", fontFamily:"'Bebas Neue',sans-serif", marginTop:3 }}>{lbl}</div>
                </div>
              ))}
            </div>
          )}

          {slide.fmtList && slide.fmtList.length > 0 && (
            <div style={{ marginTop:14, display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
              {slide.fmtList.slice(0, 4).map(f => (
                <div key={f.fmt} style={{ ...glassTile, padding:"10px" }}>
                  <div className="bebas" style={{ fontSize:15, color:"#fff", letterSpacing:1.5 }}>{f.fmt}</div>
                  <div style={{ fontSize:12.5, color:"#fff", fontWeight:700 }}>{f.w}W–{f.d}D–{f.l}L</div>
                  <div style={{ fontSize:10.5, color:"rgba(255,255,255,0.6)" }}>{Math.round((f.w / f.games) * 100)}% win</div>
                </div>
              ))}
            </div>
          )}

          {slide.list && (
            <div style={{ display:"flex", flexDirection:"column", gap:7, marginTop:14, textAlign:"left" }}>
              {slide.list.map(([label, val]) => (
                <div key={label} style={{ ...glassTile, display:"flex", justifyContent:"space-between", alignItems:"center", padding:"9px 12px", gap:8 }}>
                  <span className="bebas" style={{ fontSize:11, letterSpacing:1.3, color:"rgba(255,255,255,0.7)", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{label}</span>
                  <span style={{ fontSize:12.5, fontWeight:700, color:"#fff", flexShrink:0 }}>{val}</span>
                </div>
              ))}
            </div>
          )}

          {mode === "player" && slide.showPicker && (
            <div onClick={e => e.stopPropagation()} style={{ marginTop:16 }}>
              <select
                value={selectedPlayerId}
                onChange={e => { setSelectedPlayerId(e.target.value); setSlideIdx(0); }}
                style={{ background:"rgba(18,18,22,0.8)", color:"#fff", border:"1px solid rgba(255,255,255,0.22)", borderRadius:10, padding:"8px 14px", fontSize:14, cursor:"pointer", outline:"none" }}
              >
                {plrs.map(p => <option key={p.id} value={p.id}>{p.name} {p.jersey ? `(#${p.jersey})` : ""}</option>)}
              </select>
            </div>
          )}

          {slide.isSummary && (
            <div onClick={e => e.stopPropagation()} style={{ marginTop:20 }}>
              <button onClick={handleShareImage} disabled={sharing} className="bebas" style={{
                background: T_RED, color:"#fff", border:"1px solid rgba(255,255,255,0.22)",
                borderRadius:12, padding:"12px 24px", fontSize:15, letterSpacing:2.5, cursor:"pointer"
              }}>
                {sharing ? "GENERATING PNG..." : shareMsg ? `✅ ${shareMsg}` : "DOWNLOAD / SHARE POSTER IMAGE"}
              </button>
            </div>
          )}
        </div>

        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", fontSize:11, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:2, color:"rgba(255,255,255,0.5)", position:"relative", zIndex:2 }}>
          <span>← PREV</span>
          <span>@NAFC.BLR · {safeIdx + 1}/{slides.length}</span>
          <span>NEXT →</span>
        </div>
      </div>
    </div>
  );
}
