import React, { useState, useEffect, useMemo } from "react";
import LOGO from "./logo";

const T_RED = "#E8002D";

function getPlayerRole(p) {
  const g = Number(p.goals) || 0;
  const a = Number(p.assists) || 0;
  const def = (Number(p.blocks) || 0) + (Number(p.interceptions) || 0) + (Number(p.clearances) || 0);
  const saves = Number(p.saves) || 0;
  const potm = Number(p.potmCount) || 0;
  if (p.pos === "Goalkeeper") return saves >= 50 ? "The Wall" : "Shot-Stopper";
  if (p.pos === "Defender") {
    if (def >= 50) return "Defensive Anchor";
    if (g + a >= 10) return "Ball-Playing Defender";
    return "Backline Enforcer";
  }
  if (g >= 40 && a >= 30) return "Complete Forward";
  if (g >= 40) return "Clinical Finisher";
  if (a >= 30) return "Chief Playmaker";
  if (p.pos === "Midfielder") return g >= 15 || a >= 15 ? "Box-to-Box" : "Engine Room";
  if (potm >= 2) return "Big-Game Player";
  return p.pos || "Matchday Regular";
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

function getPosterMilestones(p) {
  if (!p) return [];
  const badges = [];
  const g = Number(p.goals) || 0;
  const a = Number(p.assists) || 0;
  const apps = Number(p.appearances) || 0;
  const def = (Number(p.blocks) || 0) + (Number(p.interceptions) || 0) + (Number(p.clearances) || 0);
  const saves = Number(p.saves) || 0;
  if (g >= 100) badges.push("100+ GOALS");
  else if (g >= 50) badges.push("50+ GOALS");
  if (a >= 50) badges.push("50+ ASSISTS");
  if (apps >= 100) badges.push("100+ APPS");
  else if (apps >= 50) badges.push("50+ APPS");
  if (def >= 100) badges.push("100+ DEF");
  if (saves >= 100) badges.push("100+ SAVES");
  return badges.slice(0, 3);
}

// Generate a Royal Black & Champagne Gold 1080x1920 PNG poster (cohesive Club + Personal series)
async function generateWrappedPoster({ mode, club, player, personalBest, heroURL, playerOvr = 0 }) {
  if (document.fonts && document.fonts.ready) {
    try { await document.fonts.ready; } catch (e) {}
  }

  const GOLD = "#d4af37";
  const GOLD_LIGHT = "#f5df98";
  const VOLT = "#84cc16";
  const isElite = mode === "player" && Number(playerOvr) >= 90;
  const W = 1080, H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // 1. Deep Obsidian Royal Background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, "#0b0a08");
  bgGrad.addColorStop(0.5, "#070709");
  bgGrad.addColorStop(1, "#0d0b06");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle champagne gold diagonal texture
  ctx.save();
  ctx.strokeStyle = isElite ? "rgba(212,175,55,0.055)" : "rgba(212,175,55,0.03)";
  ctx.lineWidth = isElite ? 2 : 1.5;
  for (let x = -H; x < W + H; x += 72) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + H * 0.52, H);
    ctx.stroke();
  }
  ctx.restore();

  // Warm luxury radial spotlight
  const glow = ctx.createRadialGradient(W * 0.5, 920, 40, W * 0.5, 920, 760);
  glow.addColorStop(0, isElite ? "rgba(212,175,55,0.20)" : "rgba(212,175,55,0.12)");
  glow.addColorStop(1, "rgba(212,175,55,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 2. Full-bleed Hero Photo (Player DP in personal mode, Team Huddle in club mode)
  const heroSrc = mode === "player" && player?.photoURL ? player.photoURL : (heroURL || "/huddle.jpg");
  let hasHero = false;
  if (heroSrc) {
    hasHero = await new Promise(resolve => {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = () => {
        try {
          const heroH = mode === "player" ? 860 : 720;
          const boxW = W - 112;
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(56, 72, boxW, heroH, [44, 44, 0, 0]);
          ctx.clip();

          const imgAspect = im.width / im.height;
          let dw = boxW, dh = heroH;
          if (imgAspect > boxW / heroH) dw = dh * imgAspect;
          else dh = dw / imgAspect;
          ctx.drawImage(im, W / 2 - dw / 2, 72 + (heroH - dh) * (mode === "player" ? 0.48 : 0.45), dw, dh);

          // Dramatic luxury dark obsidian vignette fade
          const fade = ctx.createLinearGradient(0, 72, 0, 72 + heroH);
          fade.addColorStop(0, "rgba(7,7,9,0.68)");
          fade.addColorStop(0.28, "rgba(7,7,9,0.18)");
          fade.addColorStop(0.55, "rgba(7,7,9,0.16)");
          fade.addColorStop(0.84, "rgba(7,7,9,0.9)");
          fade.addColorStop(1, "rgba(7,7,9,1)");
          ctx.fillStyle = fade;
          ctx.fillRect(56, 72, boxW, heroH);
          ctx.restore();
          resolve(true);
        } catch (e) {
          resolve(false);
        }
      };
      im.onerror = () => resolve(false);
      im.src = heroSrc;
    });
  }

  // 3. Outer Royal Frame & Top Champagne Gold Accent (+ double collector's hairline for 90+ Club)
  ctx.strokeStyle = isElite ? GOLD : "rgba(212,175,55,0.28)";
  ctx.lineWidth = isElite ? 3.5 : 2.5;
  ctx.beginPath();
  ctx.roundRect(56, 72, W - 112, H - 144, 44);
  ctx.stroke();

  if (isElite) {
    ctx.strokeStyle = "rgba(245,223,152,0.32)";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(70, 86, W - 140, H - 172, 34);
    ctx.stroke();
  }

  const topGrad = ctx.createLinearGradient(160, 0, W - 160, 0);
  topGrad.addColorStop(0, "rgba(212,175,55,0)");
  topGrad.addColorStop(0.5, GOLD_LIGHT);
  topGrad.addColorStop(1, "rgba(212,175,55,0)");
  ctx.fillStyle = topGrad;
  ctx.fillRect(160, 72, W - 320, 4);

  // 4. Vertical Editorial Side-Rail Typography (Left Edge)
  ctx.save();
  ctx.translate(96, 1365);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "rgba(245,223,152,0.58)";
  ctx.font = "700 20px 'DM Sans', sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("NAFC  ·  BENGALURU  ·  2026 EDITION", 0, 0);
  ctx.restore();

  // 5. Circular Crest & Brand Lockup
  await new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const lr = hasHero ? 44 : 60;
      const lx = hasHero ? 148 : W / 2;
      const ly = hasHero ? 160 : 190;
      ctx.save();
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, lx - lr, ly - lr, lr * 2, lr * 2);
      ctx.restore();
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(lx, ly, lr + 3, 0, Math.PI * 2);
      ctx.stroke();
      resolve();
    };
    img.onerror = resolve;
    img.src = LOGO;
  });

  if (hasHero) {
    ctx.save();
    ctx.textAlign = "right";
    ctx.shadowColor = "rgba(0,0,0,0.85)";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 40px 'Bebas Neue', sans-serif";
    ctx.fillText("2026 WRAPPED", W - 108, 158);
    if (isElite) {
      const tagText = `90+ CLUB  ·  ${playerOvr} OVR`;
      ctx.font = "700 20px 'DM Sans', sans-serif";
      const tw = ctx.measureText(tagText).width + 36;
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(7,7,9,0.82)";
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.roundRect(W - 108 - tw, 170, tw, 36, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = GOLD_LIGHT;
      ctx.fillText(tagText, W - 126, 195);
    } else {
      ctx.fillStyle = GOLD_LIGHT;
      ctx.font = "700 21px 'DM Sans', sans-serif";
      ctx.fillText(mode === "player" ? "PLAYER EDITION" : "CLUB EDITION", W - 108, 190);
    }
    ctx.restore();
  }
  ctx.textAlign = "center";

  // Minimal Royal Black + Gold Stat Tile (stark white number, crisp DM Sans label)
  const drawTile = (x, y, w, h, label, value) => {
    ctx.fillStyle = "rgba(255,255,255,0.045)";
    ctx.strokeStyle = "rgba(212,175,55,0.3)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 22);
    ctx.fill();
    ctx.stroke();

    // Subtle top gold accent hairline
    ctx.fillStyle = GOLD;
    ctx.fillRect(x + 48, y, w - 96, 3);

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 106px 'Bebas Neue', Impact, sans-serif";
    ctx.fillText(String(value), x + w / 2, y + h / 2 + 16);

    ctx.fillStyle = GOLD_LIGHT;
    ctx.font = "700 24px 'DM Sans', sans-serif";
    ctx.fillText(label, x + w / 2, y + h - 30);
  };

  if (mode === "player" && player) {
    const def = (Number(player.blocks) || 0) + (Number(player.interceptions) || 0) + (Number(player.clearances) || 0);
    const role = getPlayerRole(player);
    const milestones = getPosterMilestones(player);
    const hasMilestones = milestones.length > 0;

    const nameY = hasHero ? 872 : 440;
    const pillY = hasHero ? 906 : 476;
    const badgeY = hasHero ? 976 : 546;
    const gridY = hasHero ? (hasMilestones ? 1034 : 1004) : (hasMilestones ? 610 : 580);
    const bestY = hasHero ? (hasMilestones ? 1506 : 1484) : (hasMilestones ? 1110 : 1080);

    // Name + clean jersey tag (brushed champagne gold gradient for 90+ Club)
    const displayName = String(player.name || "").toUpperCase();
    if (isElite) {
      const nameGrad = ctx.createLinearGradient(W / 2 - 320, nameY - 110, W / 2 + 320, nameY);
      nameGrad.addColorStop(0, "#fff8e1");
      nameGrad.addColorStop(0.5, GOLD_LIGHT);
      nameGrad.addColorStop(1, GOLD);
      ctx.fillStyle = nameGrad;
    } else {
      ctx.fillStyle = "#ffffff";
    }
    ctx.font = "700 128px 'Bebas Neue', Impact, sans-serif";
    ctx.fillText(player.jersey ? `${displayName}  #${player.jersey}` : displayName, W / 2, nameY);

    // Royal Gold Role Pill (avoid repeating position word like "FORWARD · COMPLETE FORWARD")
    const posUp = String(player.pos || "").toUpperCase();
    const roleUp = role.toUpperCase();
    const roleLabel = (!posUp || roleUp.includes(posUp)) ? roleUp : `${posUp}  ·  ${roleUp}`;
    ctx.font = "700 24px 'DM Sans', sans-serif";
    const pillW = Math.min(820, Math.max(400, ctx.measureText(roleLabel).width + 78));
    ctx.fillStyle = "rgba(7,7,9,0.78)";
    ctx.strokeStyle = isElite ? GOLD : "rgba(212,175,55,0.72)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(W / 2 - pillW / 2, pillY, pillW, 56, 28);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = GOLD_LIGHT;
    ctx.fillText(roleLabel, W / 2, pillY + 37);

    // Minimal Monochrome Gold Major Milestones Row (max 3 pills, only 50/100 club)
    if (hasMilestones) {
      ctx.font = "700 19px 'DM Sans', sans-serif";
      const mGap = 14;
      const mWidths = milestones.map(lbl => ctx.measureText(lbl).width + 40);
      const totalMW = mWidths.reduce((s, w) => s + w, 0) + mGap * (milestones.length - 1);
      let curX = W / 2 - totalMW / 2;
      milestones.forEach((lbl, idx) => {
        const mw = mWidths[idx];
        ctx.fillStyle = "rgba(212,175,55,0.12)";
        ctx.strokeStyle = "rgba(212,175,55,0.55)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(curX, badgeY, mw, 38, 19);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = GOLD_LIGHT;
        ctx.fillText(lbl, curX + mw / 2, badgeY + 26);
        curX += mw + mGap;
      });
    }

    const tileW = 416, tileH = 206, gap = 30;
    const startX = (W - (tileW * 2 + gap)) / 2 + 12;

    if (player.pos === "Goalkeeper") {
      drawTile(startX, gridY, tileW, tileH, "SAVES", player.saves || 0);
      drawTile(startX + tileW + gap, gridY, tileW, tileH, "CLEAN SHEETS", player.cleanSheets || 0);
      drawTile(startX, gridY + tileH + gap, tileW, tileH, "APPEARANCES", player.appearances || 0);
      drawTile(startX + tileW + gap, gridY + tileH + gap, tileW, tileH, "POTM AWARDS", player.potmCount || 0);
    } else {
      drawTile(startX, gridY, tileW, tileH, "GOALS", player.goals || 0);
      drawTile(startX + tileW + gap, gridY, tileW, tileH, "ASSISTS", player.assists || 0);
      drawTile(startX, gridY + tileH + gap, tileW, tileH, "APPEARANCES", player.appearances || 0);
      drawTile(startX + tileW + gap, gridY + tileH + gap, tileW, tileH, def >= 20 ? "DEF ACTIONS" : "POTM AWARDS", def >= 20 ? def : (player.potmCount || 0));
    }

    if (personalBest) {
      ctx.fillStyle = "rgba(212,175,55,0.06)";
      ctx.strokeStyle = "rgba(212,175,55,0.4)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(startX, bestY, tileW * 2 + gap, 180, 22);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = GOLD_LIGHT;
      ctx.font = "700 23px 'DM Sans', sans-serif";
      ctx.fillText("SIGNATURE MATCH  ·  2026", W / 2 + 12, bestY + 50);

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 46px 'DM Sans', sans-serif";
      ctx.fillText(`vs ${personalBest.opponent} (${personalBest.score})`, W / 2 + 12, bestY + 110);

      const parts = [];
      if (personalBest.g > 0) parts.push(`${personalBest.g}G`);
      if (personalBest.a > 0) parts.push(`${personalBest.a}A`);
      if (personalBest.def > 0) parts.push(`${personalBest.def} DEF`);
      if (personalBest.isPotm) parts.push("PLAYER OF THE MATCH");
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.font = "700 26px 'DM Sans', sans-serif";
      ctx.fillText(parts.join("  ·  ") || `${personalBest.date}`, W / 2 + 12, bestY + 154);
    }
  } else {
    // Cohesive Royal Club Poster with Huddle Hero
    const recY = hasHero ? 742 : 420;
    const tileW = 416, tileH = 192, gap = 30;
    const startX = (W - (tileW * 2 + gap)) / 2 + 12;

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 124px 'Bebas Neue', Impact, sans-serif";
    ctx.fillText(`${club.wins}W – ${club.draws}D – ${club.losses}L`, W / 2 + 12, recY);

    ctx.fillStyle = GOLD_LIGHT;
    ctx.font = "600 32px 'Bebas Neue', sans-serif";
    ctx.fillText(`${club.total} MATCHES  ·  ${club.winPct}% WIN RATE`, W / 2 + 12, recY + 52);

    // Subtle Royal Segmented W / D / L Bar
    const barW = tileW * 2 + gap, barH = 10, barY = recY + 80;
    const totalM = Math.max(1, club.wins + club.draws + club.losses);
    const wW = (club.wins / totalM) * barW;
    const dW = (club.draws / totalM) * barW;
    const lW = Math.max(0, barW - wW - dW);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(startX, barY, barW, barH, 5);
    ctx.clip();
    ctx.fillStyle = GOLD; ctx.fillRect(startX, barY, wW, barH);
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(startX + wW, barY, dW, barH);
    ctx.fillStyle = "rgba(255,255,255,0.12)"; ctx.fillRect(startX + wW + dW, barY, lW, barH);
    ctx.restore();

    const gridY = barY + 42;
    drawTile(startX, gridY, tileW, tileH, "GOALS SCORED", club.gf);
    drawTile(startX + tileW + gap, gridY, tileW, tileH, "GOALS CONCEDED", club.ga);
    drawTile(startX, gridY + tileH + gap, tileW, tileH, "WIN STREAK", club.maxWinStreak);
    drawTile(startX + tileW + gap, gridY + tileH + gap, tileW, tileH, "CLEAN SHEETS", club.cleanSheets);

    const rows = [
      club.topScorers[0] && ["TOP SCORER", `${club.topScorers[0].name}  (${club.topScorers[0].goals || 0}G)`],
      club.topAssisters[0] && ["TOP ASSISTS", `${club.topAssisters[0].name}  (${club.topAssisters[0].assists || 0}A)`],
      club.topApps[0] && ["MOST APPS", `${club.topApps[0].name}  (${club.topApps[0].appearances || 0}M)`],
      club.wildest && ["HIGHEST-SCORING", `${club.wildest.nafcScore}–${club.wildest.opponentScore} vs ${club.wildest.opponent}`]
    ].filter(Boolean);

    rows.forEach(([k, v], i) => {
      const y = gridY + tileH * 2 + gap * 2 + 24 + i * 86;
      ctx.fillStyle = "rgba(255,255,255,0.035)";
      ctx.strokeStyle = "rgba(212,175,55,0.2)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(startX, y, barW, 70, 14);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = GOLD_LIGHT;
      ctx.font = "700 21px 'DM Sans', sans-serif";
      ctx.fillText(k, startX + 26, y + 43);

      ctx.textAlign = "right";
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 30px 'DM Sans', sans-serif";
      ctx.fillText(v, startX + barW - 26, y + 45);
    });
    ctx.textAlign = "center";
  }

  // 6. Subtle 2027 Volt Teaser Footer Strip
  const footGrad = ctx.createLinearGradient(160, 0, W - 160, 0);
  footGrad.addColorStop(0, GOLD);
  footGrad.addColorStop(0.5, "rgba(255,255,255,0.25)");
  footGrad.addColorStop(1, VOLT);
  ctx.fillStyle = footGrad;
  ctx.fillRect(180, H - 176, W - 360, 3);

  ctx.font = "700 24px 'DM Sans', sans-serif";
  const footPrefix = "@NAFC.BLR  ·  2026 ARCHIVE  ·  ";
  const footSuffix = "NEXT: 2027";
  const totalFootW = ctx.measureText(footPrefix).width + ctx.measureText(footSuffix).width;
  const footStartX = W / 2 - totalFootW / 2;
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  ctx.fillText(footPrefix, footStartX, H - 128);
  ctx.fillStyle = VOLT;
  ctx.fillText(footSuffix, footStartX + ctx.measureText(footPrefix).width, H - 128);
  ctx.textAlign = "center";

  return new Promise(resolve => canvas.toBlob(blob => resolve(blob), "image/png"));
}

// Clean, subtle frosted glass tile
const glassTile = {
  background: "rgba(255,255,255,0.06)",
  border: "1px solid rgba(255,255,255,0.12)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18)",
  borderRadius: 12
};

export default function Wrapped2026({ plrs = [], played = [], heroURL = "/huddle.jpg", getPlayerOvr, onClose }) {
  const [mode, setMode] = useState("club");
  const [selectedPlayerId, setSelectedPlayerId] = useState(plrs[0]?.id || "");
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);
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
      tag: "AVERAGES & DEFENSE", big: `${club.gfPerGame} GOALS / GAME`, sub: "Average goals scored per match in 2026.", accent: "#38bdf8",
      tiles: [["CONCEDED / GAME", club.gaPerGame, "#fff"], ["CLEAN SHEETS", club.cleanSheets, "#4ade80"], ["5+ GOAL WINS", club.highScoringWins, "#fbbf24"]]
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
        club.bestGpm && ["GOALS / GAME", `${club.bestGpm.name} (${((club.bestGpm.goals||0)/club.bestGpm.appearances).toFixed(2)})`],
        club.bestApm && ["ASSISTS / GAME", `${club.bestApm.name} (${((club.bestApm.assists||0)/club.bestApm.appearances).toFixed(2)})`],
        club.bestGapm && ["G+A / GAME", `${club.bestGapm.name} (${(((club.bestGapm.goals||0)+(club.bestGapm.assists||0))/club.bestGapm.appearances).toFixed(2)})`],
        club.bestDefpm && ["DEFENSE / GAME", `${club.bestDefpm.name} (${(((club.bestDefpm.blocks||0)+(club.bestDefpm.interceptions||0)+(club.bestDefpm.clearances||0))/club.bestDefpm.appearances).toFixed(2)})`]
      ].filter(Boolean)
    },
    ...(typeof getPlayerOvr === "function" ? (() => {
      const club90 = plrs
        .map(p => ({ name: p.name, pos: p.pos, ovr: getPlayerOvr(p) }))
        .filter(x => x.ovr >= 90)
        .sort((a, b) => b.ovr - a.ovr);
      if (club90.length === 0) return [];
      return [{
        tag: "90+ CLUB · 2026", big: `${club90.length} PLAYERS`,
        sub: "Squad members rated 90+ overall this season.",
        accent: "#d4af37",
        list: club90.map(x => [x.name, `${x.ovr} OVR`])
      }];
    })() : []),
    {
      tag: "NAFC · 2026 SUMMARY", big: "SHARE 2026",
      sub: `${club.wins}W–${club.draws}D–${club.losses}L · ${club.gf} Goals Scored · ${club.winPct}% Win Rate`,
      accent: "#E8002D", isSummary: true
    }
  ], [club, plrs, getPlayerOvr]);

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
          ? [["SAVES", p.saves || 0, "#38bdf8"], ["CLEAN SHEETS", p.cleanSheets || 0, "#4ade80"], ["POTM", p.potmCount || 0, "#fbbf24"]]
          : [["GOALS", g, "#fb7185"], ["ASSISTS", a, "#fbbf24"], ["MATCHES", p.appearances || 0, "#fff"]]
      },
      {
        tag: "EFFICIENCY RATES", big: p.pos === "Goalkeeper" ? `${((Number(p.saves)||0)/apps).toFixed(1)} SAVES / GAME` : `${((g + a) / apps).toFixed(2)} G+A / GAME`,
        sub: "Average impact per match played.",
        accent: "#4ade80",
        tiles: p.pos === "Goalkeeper"
          ? [["SAVES", p.saves || 0, "#38bdf8"], ["MATCHES", p.appearances || 0, "#fff"]]
          : [["GOALS / GAME", (g / apps).toFixed(2), "#fb7185"], ["ASSISTS / GAME", (a / apps).toFixed(2), "#fbbf24"], ["GOAL SHARE", `${goalShare}%`, "#4ade80"]]
      },
      {
        tag: p.pos === "Goalkeeper" ? "GOALKEEPING WORK" : "DEFENSIVE WORKRATE",
        big: p.pos === "Goalkeeper" ? `${p.cleanSheets || 0} CLEAN SHEETS` : `${def} ACTIONS`,
        sub: p.pos === "Goalkeeper" ? `${p.saves || 0} total saves recorded.` : "Blocks, interceptions & clearances logged.",
        accent: "#60a5fa",
        tiles: p.pos === "Goalkeeper"
          ? [["SAVES", p.saves || 0, "#38bdf8"], ["CLEAN SHEETS", p.cleanSheets || 0, "#4ade80"]]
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

  const SLIDE_DURATION = 5500;
  useEffect(() => {
    if (paused || sharing || !slide || slide.isSummary || safeIdx >= slides.length - 1) return;
    const timer = setTimeout(() => setSlideIdx(i => Math.min(slides.length - 1, i + 1)), SLIDE_DURATION);
    return () => clearTimeout(timer);
  }, [safeIdx, paused, sharing, slide, slides.length]);

  const handleShareImage = async () => {
    setSharing(true);
    setShareMsg("");
    try {
      const playerOvr = mode === "player" && selectedPlayer && typeof getPlayerOvr === "function" ? getPlayerOvr(selectedPlayer) : 0;
      const blob = await generateWrappedPoster({ mode, club, player: selectedPlayer, personalBest, heroURL, playerOvr });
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
      background:"rgba(5,5,8,0.62)",
      backdropFilter:"blur(6px)",
      WebkitBackdropFilter:"blur(6px)",
      display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
      gap:12, padding:"14px 14px 18px", boxSizing:"border-box"
    }}>
      {/* Top Frosted Glass Switcher Row (never overlaps card on any screen!) */}
      <div style={{
        width:"100%", maxWidth:386, display:"flex", alignItems:"center", justifyContent:"space-between",
        gap:10, flexShrink:0, zIndex:10002
      }}>
        <div style={{ width:38, flexShrink:0 }} />
        <div style={{
          display:"flex", gap:4, padding:4, borderRadius:30,
          background:"rgba(18,18,22,0.72)", backdropFilter:"blur(24px) saturate(160%)", WebkitBackdropFilter:"blur(24px) saturate(160%)",
          border:"1px solid rgba(255,255,255,0.18)", boxShadow:"inset 0 1px 0 rgba(255,255,255,0.28)"
        }}>
          <button onClick={() => { setMode("club"); setSlideIdx(0); }} className="bebas" style={{ background: mode==="club" ? T_RED : "transparent", color:"#fff", border:"none", borderRadius:24, padding:"6px 18px", fontSize:13, letterSpacing:2, cursor:"pointer", whiteSpace:"nowrap", flexShrink:0 }}>CLUB</button>
          <button onClick={() => { setMode("player"); setSlideIdx(0); }} className="bebas" style={{ background: mode==="player" ? T_RED : "transparent", color:"#fff", border:"none", borderRadius:24, padding:"6px 18px", fontSize:13, letterSpacing:2, cursor:"pointer", whiteSpace:"nowrap", flexShrink:0 }}>MY WRAPPED</button>
        </div>
        <button onClick={onClose} style={{
          width:38, height:38, borderRadius:"50%", flexShrink:0,
          background:"rgba(18,18,22,0.72)", backdropFilter:"blur(20px) saturate(160%)", WebkitBackdropFilter:"blur(20px) saturate(160%)",
          border:"1px solid rgba(255,255,255,0.2)", boxShadow:"inset 0 1px 0 rgba(255,255,255,0.28)", color:"#fff", fontSize:16, cursor:"pointer",
          display:"flex", alignItems:"center", justifyContent:"center"
        }}>✕</button>
      </div>

      {/* Clean Dark Frosted Glass Story Card (real site/huddle photo shows subtly through!) */}
      <style>{`
        @keyframes wrappedRise {
          0% { opacity: 0; transform: translateY(18px) scale(0.97); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes wrappedFill {
          from { width: 0%; }
          to { width: 100%; }
        }
        .w-anim { opacity: 0; animation: wrappedRise 0.48s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .wrapped-tap-clean, .wrapped-tap-clean * { -webkit-tap-highlight-color: transparent; outline: none; }
      `}</style>
      <div
        className="wrapped-tap-clean"
        onPointerDown={() => setPaused(true)}
        onPointerUp={() => setPaused(false)}
        onPointerLeave={() => setPaused(false)}
        onPointerCancel={() => setPaused(false)}
        onClick={e => {
          const rect = e.currentTarget.getBoundingClientRect();
          if (e.clientX - rect.left < rect.width * 0.3) setSlideIdx(i => Math.max(0, i - 1));
          else setSlideIdx(i => Math.min(slides.length - 1, i + 1));
        }}
        style={{
          width: "100%",
          maxWidth: 386,
          flex: 1,
          minHeight: 0,
          maxHeight: "min(680px, calc(100dvh - 88px))",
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

        {/* Segmented Auto-Advance Progress Bar */}
        <div style={{ display:"flex", gap:3, position:"relative", zIndex:2 }}>
          {slides.map((_, i) => (
            <div key={i} style={{ flex:1, height:2.5, borderRadius:2, background:"rgba(255,255,255,0.18)", overflow:"hidden" }}>
              {i < safeIdx ? (
                <div style={{ width:"100%", height:"100%", background:"#fff" }} />
              ) : i === safeIdx ? (
                <div
                  key={`${mode}-${safeIdx}`}
                  style={{
                    height:"100%",
                    background:"#fff",
                    width: (slide.isSummary || safeIdx >= slides.length - 1) ? "100%" : undefined,
                    animation: (slide.isSummary || safeIdx >= slides.length - 1) ? "none" : `wrappedFill ${SLIDE_DURATION}ms linear forwards`,
                    animationPlayState: (paused || sharing) ? "paused" : "running"
                  }}
                />
              ) : null}
            </div>
          ))}
        </div>

        {/* Center Content */}
        <div key={`${mode}-${safeIdx}`} style={{ textAlign:"center", margin:"auto 0", position:"relative", zIndex:2 }}>
          <img className="w-anim" src={LOGO} alt="NAFC" style={{ width:46, marginBottom:10, borderRadius:"50%", objectFit:"cover", animationDelay:"0ms" }} />
          <div className="bebas w-anim" style={{ fontSize:12, letterSpacing:3.5, color: slide.accent, marginBottom:8, animationDelay:"60ms" }}>{slide.tag}</div>

          {slide.player && slide.player.photoURL && (
            <div className="w-anim" style={{ width:88, height:88, borderRadius:"50%", margin:"0 auto 10px", border:`2px solid ${slide.accent}`, overflow:"hidden", animationDelay:"110ms" }}>
              <img src={slide.player.photoURL} alt={slide.player.name} style={{ width:"100%", height:"100%", objectFit:"cover", objectPosition:"center 30%" }} />
            </div>
          )}

          <div className="bebas w-anim" style={{ fontSize: slide.big.length > 14 ? 34 : 46, color:"#fff", lineHeight:0.95, letterSpacing:2, marginBottom:10, animationDelay:"150ms" }}>
            {slide.big}
          </div>
          {slide.sub && (
            <div className="w-anim" style={{ fontSize:13.5, color:"rgba(255,255,255,0.8)", lineHeight:1.45, maxWidth:300, margin:"0 auto", animationDelay:"210ms" }}>
              {slide.sub}
            </div>
          )}

          {slide.tiles && (
            <div className="w-anim" style={{ display:"grid", gridTemplateColumns:`repeat(${slide.tiles.length}, 1fr)`, gap:8, marginTop:18, animationDelay:"260ms" }}>
              {slide.tiles.map(([lbl, val, col]) => (
                <div key={lbl} style={{ ...glassTile, padding:"10px 6px" }}>
                  <div className="bebas" style={{ fontSize:24, color:col, lineHeight:1 }}>{val}</div>
                  <div style={{ fontSize:9.5, letterSpacing:1.5, color:"rgba(255,255,255,0.6)", fontFamily:"'Bebas Neue',sans-serif", marginTop:3 }}>{lbl}</div>
                </div>
              ))}
            </div>
          )}

          {slide.fmtList && slide.fmtList.length > 0 && (
            <div className="w-anim" style={{ marginTop:14, display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, animationDelay:"260ms" }}>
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
            <div className="w-anim" style={{ display:"flex", flexDirection:"column", gap:7, marginTop:14, textAlign:"left", animationDelay:"260ms" }}>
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
