import React, { useState, useEffect, useRef, useMemo } from "react";
import { db } from "./firebase/config";
import { collection, onSnapshot, query, orderBy, doc } from "firebase/firestore";
import { useAuth, AuthProvider } from "./components/AuthProvider";
import LoginPage from "./components/LoginPage";
import AdminDashboard from "./AdminDashboard";
import Wrapped2026 from "./Wrapped2026";
import { KIT_THEMES } from "./theme";
import LOGO from "./logo";

const HUDDLE_DEFAULT = "/huddle.jpg";

const T_RED    = "#E8002D";
const T_GOLD   = "#d97706";

export const THEMES = {
  light: {
    name: "light",
    bg: "#f0eeec",
    bg2: "#e8e6e3",
    cardBg: "#f7f5f2",
    cardBg2: "#ffffff",
    navBg: "rgba(240,238,236,0.96)",
    text: "#111111",
    textMuted: "rgba(0,0,0,0.60)",
    textDim: "rgba(0,0,0,0.38)",
    border: "rgba(0,0,0,0.10)",
    borderLight: "rgba(0,0,0,0.06)",
    hoverBg: "rgba(0,0,0,0.05)",
    inputBg: "#ffffff",
    subtleBg: "#e8e5e1",
    headerGrad: "linear-gradient(135deg, #f0eeec 0%, #e8e6e3 100%)",
    footerBg: "#111111",
    heroGrad: (isMobile) => isMobile
      ? "linear-gradient(180deg, rgba(240,238,236,0.88) 0%, rgba(240,238,236,0.62) 50%, rgba(240,238,236,0.95) 100%)"
      : "linear-gradient(100deg, rgba(240,238,236,0.97) 0%, rgba(240,238,236,0.76) 30%, rgba(240,238,236,0.18) 55%, rgba(240,238,236,0.0) 68%)",
    heroFade: "linear-gradient(to top, #f0eeec 0%, transparent 100%)"
  },
  dark: {
    name: "dark",
    bg: "#09090b",
    bg2: "#141417",
    cardBg: "#18181b",
    cardBg2: "#222226",
    navBg: "rgba(9,9,11,0.96)",
    text: "#f8fafc",
    textMuted: "rgba(255,255,255,0.68)",
    textDim: "rgba(255,255,255,0.40)",
    border: "rgba(255,255,255,0.12)",
    borderLight: "rgba(255,255,255,0.07)",
    hoverBg: "rgba(255,255,255,0.07)",
    inputBg: "#18181b",
    subtleBg: "#1f1f23",
    headerGrad: "linear-gradient(135deg, #09090b 0%, #141417 100%)",
    footerBg: "#09090b",
    heroGrad: (isMobile) => isMobile
      ? "linear-gradient(180deg, rgba(9,9,11,0.90) 0%, rgba(9,9,11,0.68) 50%, rgba(9,9,11,0.98) 100%)"
      : "linear-gradient(100deg, rgba(9,9,11,0.97) 0%, rgba(9,9,11,0.80) 30%, rgba(9,9,11,0.25) 55%, rgba(9,9,11,0.0) 68%)",
    heroFade: "linear-gradient(to top, #09090b 0%, transparent 100%)"
  }
};

function getPhotoPos(p, defaultPos = "center 25%") {
  if (!p) return defaultPos;
  if (p.photoPosition) return p.photoPosition;
  if (p.jersey === 11 || (p.name && p.name.toUpperCase().includes("SHETTY"))) return "center 60%";
  return defaultPos;
}

const PGS = ["Home", "Players", "Fixtures", "Stats", "Gallery", "News"];

const DEFAULT_ANNOUNCEMENTS = [];

const POS_COLOR = {
  Goalkeeper: "#2563eb",
  Defender:   "#16a34a",
  Midfielder: "#7c3aed",
  Winger:     "#0891b2",
  Forward:    T_RED,
  Striker:    T_RED,
};

function StatNum({ value }) {
  const target = Number(value) || 0;
  const spanRef = useRef(null);
  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;
    if (!target) { el.textContent = "0"; return; }
    let start = null;
    let rafId = null;
    const duration = 600;
    const step = ts => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / duration, 1);
      el.textContent = String(Math.floor(p * target));
      if (p < 1) rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => { if (rafId) cancelAnimationFrame(rafId); };
  }, [target]);
  return <span ref={spanRef}>{target}</span>;
}

// ── Loading Skeleton Shimmer Components ──
function SkeletonPulse({ width = "100%", height = 16, radius = 6, style = {}, T = THEMES.dark }) {
  const isDark = T.name !== "light";
  return (
    <div style={{
      width, height, borderRadius: radius,
      background: isDark
        ? "linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.10) 50%, rgba(255,255,255,0.04) 75%)"
        : "linear-gradient(90deg, rgba(0,0,0,0.05) 25%, rgba(0,0,0,0.11) 50%, rgba(0,0,0,0.05) 75%)",
      backgroundSize: "400% 100%",
      animation: "shimmer 1.5s ease infinite",
      ...style
    }} />
  );
}

function SkeletonCard({ T = THEMES.dark }) {
  return (
    <div style={{ background: T.cardBg, border: `1px solid ${T.border}`, borderRadius: 16, overflow: "hidden" }}>
      <div style={{ height: 3, background: `linear-gradient(90deg, ${T.border}, transparent)` }} />
      <div style={{ height: 220, background: T.subtleBg, position: "relative", overflow: "hidden" }}>
        <SkeletonPulse width="100%" height="100%" radius={0} T={T} />
      </div>
      <div style={{ padding: "14px 16px 18px" }}>
        <SkeletonPulse width="70%" height={22} style={{ marginBottom: 8 }} T={T} />
        <SkeletonPulse width="45%" height={14} style={{ marginBottom: 14 }} T={T} />
        <div style={{ display: "flex", gap: 12, borderTop: `1px solid ${T.borderLight}`, paddingTop: 10 }}>
          <SkeletonPulse width="33%" height={28} T={T} />
          <SkeletonPulse width="33%" height={28} T={T} />
          <SkeletonPulse width="33%" height={28} T={T} />
        </div>
      </div>
    </div>
  );
}

function SkeletonFixture({ T = THEMES.dark }) {
  return (
    <div style={{ background: T.cardBg, border: `1px solid ${T.border}`, borderRadius: 16, overflow: "hidden" }}>
      <div style={{ height: 3, background: T.border }} />
      <div style={{ padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ flex: 1 }}>
          <SkeletonPulse width="40%" height={14} style={{ marginBottom: 8 }} T={T} />
          <SkeletonPulse width="65%" height={22} T={T} />
        </div>
        <SkeletonPulse width={80} height={48} radius={12} T={T} />
      </div>
    </div>
  );
}

// ── Player Milestone Badges Helper ──
function getPlayerMilestones(p) {
  if (!p) return [];
  const badges = [];
  const g = Number(p.goals) || 0;
  const a = Number(p.assists) || 0;
  const apps = Number(p.appearances) || 0;
  const def = (Number(p.blocks) || 0) + (Number(p.interceptions) || 0) + (Number(p.clearances) || 0);
  const saves = Number(p.saves) || 0;
  const cs = Number(p.cleanSheets) || 0;
  const potm = Number(p.potmCount) || 0;

  if (g >= 100) badges.push({ icon: "💯", label: "100 GOALS", color: "#fbbf24", tier: "legend" });
  else if (g >= 50) badges.push({ icon: "🔥", label: "50 GOALS", color: T_RED, tier: "gold" });
  else if (g >= 25) badges.push({ icon: "⚽", label: "25 GOALS", color: "#f97316", tier: "silver" });
  else if (g >= 10) badges.push({ icon: "⚽", label: "10 GOALS", color: "#fb7185", tier: "bronze" });

  if (a >= 50) badges.push({ icon: "🎯", label: "50 ASSISTS", color: "#d97706", tier: "gold" });
  else if (a >= 25) badges.push({ icon: "🅰️", label: "25 ASSISTS", color: "#eab308", tier: "silver" });
  else if (a >= 10) badges.push({ icon: "🅰️", label: "10 ASSISTS", color: "#fbbf24", tier: "bronze" });

  if (apps >= 100) badges.push({ icon: "🏛️", label: "100 APPS", color: "#38bdf8", tier: "legend" });
  else if (apps >= 50) badges.push({ icon: "🎖️", label: "50 APPS", color: "#2563eb", tier: "gold" });
  else if (apps >= 25) badges.push({ icon: "👕", label: "25 APPS", color: "#60a5fa", tier: "silver" });

  if (def >= 100) badges.push({ icon: "🧱", label: "100 DEF", color: "#10b981", tier: "legend" });
  else if (def >= 50) badges.push({ icon: "🛡️", label: "50 DEF", color: "#22c55e", tier: "gold" });
  else if (def >= 25) badges.push({ icon: "🛡️", label: "25 DEF", color: "#4ade80", tier: "silver" });

  if (saves >= 50) badges.push({ icon: "🧤", label: "50 SAVES", color: "#3b82f6", tier: "gold" });
  else if (saves >= 25) badges.push({ icon: "🧤", label: "25 SAVES", color: "#60a5fa", tier: "silver" });

  if (cs >= 10) badges.push({ icon: "🔒", label: "10 CLEAN SHEETS", color: "#16a34a", tier: "gold" });
  else if (cs >= 5) badges.push({ icon: "🔒", label: "5 CLEAN SHEETS", color: "#4ade80", tier: "silver" });

  if (potm >= 5) badges.push({ icon: "⭐", label: "5+ POTM", color: "#fbbf24", tier: "gold" });
  else if (potm >= 3) badges.push({ icon: "⭐", label: "3+ POTM", color: "#f59e0b", tier: "silver" });

  return badges;
}

function useWindowWidth() {
  const [w, setW] = useState(window.innerWidth);
  useEffect(() => {
    const h = () => setW(window.innerWidth);
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, []);
  return w;
}

// ── Per-Match Squad & Lineup Pitch Helper ──
function getMatchParticipants(match, plrs) {
  if (!match) return { starters: [], bench: [], all: [] };
  const apIds = match.ap || match.appearances || [];
  const pMap = new Map();

  // 1. Add all players from ap
  apIds.forEach(id => {
    const found = (plrs || []).find(p => String(p.id) === String(id));
    if (found) {
      pMap.set(String(found.id), { ...found });
    } else {
      const rawId = String(id);
      const cleanName = rawId.startsWith("guest_") ? rawId.slice(6).split("_")[0].toUpperCase() : rawId;
      pMap.set(rawId, { id: rawId, name: cleanName, pos: "Midfielder", jersey: "G", isGuest: true });
    }
  });

  // 2. If ap was empty, fallback to scorers, assisters, defActions, potm
  if (pMap.size === 0) {
    (match.scorers || []).forEach(s => {
      const sId = typeof s === "object" && s.id ? String(s.id) : null;
      const sName = typeof s === "object" ? s.name : s;
      const found = (plrs || []).find(p => (sId && String(p.id) === sId) || p.name === sName);
      if (found) pMap.set(String(found.id), { ...found });
    });
    (match.assisters || []).forEach(a => {
      const aId = typeof a === "object" && a.id ? String(a.id) : null;
      const aName = typeof a === "object" ? a.name : a;
      const found = (plrs || []).find(p => (aId && String(p.id) === aId) || p.name === aName);
      if (found) pMap.set(String(found.id), { ...found });
    });
    (match.defensiveActions || match.defenders || []).forEach(d => {
      const dId = typeof d === "object" && d.id ? String(d.id) : null;
      const dName = typeof d === "object" ? d.name : d;
      const found = (plrs || []).find(p => (dId && String(p.id) === dId) || p.name === dName);
      if (found) pMap.set(String(found.id), { ...found });
    });
    if (match.potm) {
      const potmId = typeof match.potm === "object" && match.potm.id ? String(match.potm.id) : null;
      const potmName = typeof match.potm === "object" ? match.potm.name : match.potm;
      const found = (plrs || []).find(p => (potmId && String(p.id) === potmId) || p.name === potmName);
      if (found) pMap.set(String(found.id), { ...found });
    }
  }

  const matchPlayers = Array.from(pMap.values()).map(p => {
    const pId = String(p.id);
    const pName = p.name ? p.name.trim().toLowerCase() : "";

    let matchGoals = 0;
    (match.scorers || []).forEach(s => {
      const matches = typeof s === "object" && s
        ? (String(s.id) === pId || (s.name && s.name.trim().toLowerCase() === pName))
        : (typeof s === "string" && s.trim().toLowerCase() === pName);
      if (matches) matchGoals += typeof s === "object" && s.goals ? Number(s.goals) : 1;
    });

    let matchAssists = 0;
    (match.assisters || []).forEach(a => {
      const matches = typeof a === "object" && a
        ? (String(a.id) === pId || (a.name && a.name.trim().toLowerCase() === pName))
        : (typeof a === "string" && a.trim().toLowerCase() === pName);
      if (matches) matchAssists += typeof a === "object" && a.assists ? Number(a.assists) : 1;
    });

    let matchDef = 0;
    (match.defensiveActions || match.defenders || []).forEach(d => {
      const matches = typeof d === "object" && d
        ? (String(d.id) === pId || (d.name && d.name.trim().toLowerCase() === pName))
        : (typeof d === "string" && d.trim().toLowerCase() === pName);
      if (matches && typeof d === "object") {
        matchDef += (Number(d.blocks) || 0) + (Number(d.interceptions) || 0) + (Number(d.clearances) || 0);
      }
    });

    const isPotm = typeof match.potm === "object" && match.potm
      ? (String(match.potm.id) === pId || (match.potm.name && match.potm.name.trim().toLowerCase() === pName))
      : (typeof match.potm === "string" && match.potm.trim().toLowerCase() === pName);

    return {
      ...p,
      matchGoals,
      matchAssists,
      matchDef,
      isPotm
    };
  });

  const gks = matchPlayers.filter(p => p.pos === "Goalkeeper");
  const defs = matchPlayers.filter(p => p.pos === "Defender");
  const mids = matchPlayers.filter(p => p.pos === "Midfielder");
  const atts = matchPlayers.filter(p => p.pos === "Winger" || p.pos === "Forward" || p.pos === "Striker");

  const usedIds = new Set();
  const pick = (...lists) => {
    for (const list of lists) {
      for (const candidate of list) {
        if (candidate && !usedIds.has(String(candidate.id))) {
          usedIds.add(String(candidate.id));
          return candidate;
        }
      }
    }
    return null;
  };

  const fmt = (match.fmt || "7s").toLowerCase();
  let starters = [];

  if (fmt.includes("5")) {
    starters = [
      { role: "GK",  p: pick(gks, matchPlayers), x: 50, y: 88 },
      { role: "DEF", p: pick(defs, mids, atts, matchPlayers), x: 50, y: 68 },
      { role: "LM",  p: pick(mids, atts, defs, matchPlayers), x: 28, y: 44 },
      { role: "RM",  p: pick(mids, atts, defs, matchPlayers), x: 72, y: 44 },
      { role: "ST",  p: pick(atts, mids, defs, matchPlayers), x: 50, y: 18 }
    ];
  } else if (fmt.includes("9")) {
    starters = [
      { role: "GK", p: pick(gks, matchPlayers), x: 50, y: 88 },
      { role: "LB", p: pick(defs, mids, atts, matchPlayers), x: 20, y: 70 },
      { role: "CB", p: pick(defs, mids, atts, matchPlayers), x: 50, y: 72 },
      { role: "RB", p: pick(defs, mids, atts, matchPlayers), x: 80, y: 70 },
      { role: "LM", p: pick(mids, atts, defs, matchPlayers), x: 22, y: 46 },
      { role: "CM", p: pick(mids, atts, defs, matchPlayers), x: 50, y: 43 },
      { role: "RM", p: pick(mids, atts, defs, matchPlayers), x: 78, y: 46 },
      { role: "LS", p: pick(atts, mids, defs, matchPlayers), x: 36, y: 18 },
      { role: "RS", p: pick(atts, mids, defs, matchPlayers), x: 64, y: 18 }
    ];
  } else {
    // 7v7 format (also handles 0-defender or 10s squads cleanly without duplicates)
    if (defs.length >= 3 && mids.length < 3) {
      starters = [
        { role: "GK",  p: pick(gks, matchPlayers), x: 50, y: 88 },
        { role: "LB",  p: pick(defs, mids, atts, matchPlayers), x: 20, y: 68 },
        { role: "CB",  p: pick(defs, mids, atts, matchPlayers), x: 50, y: 70 },
        { role: "RB",  p: pick(defs, mids, atts, matchPlayers), x: 80, y: 68 },
        { role: "LCM", p: pick(mids, atts, defs, matchPlayers), x: 35, y: 42 },
        { role: "RCM", p: pick(mids, atts, defs, matchPlayers), x: 65, y: 42 },
        { role: "ST",  p: pick(atts, mids, defs, matchPlayers), x: 50, y: 16 }
      ];
    } else {
      starters = [
        { role: "GK",  p: pick(gks, matchPlayers), x: 50, y: 88 },
        { role: "LCB", p: pick(defs, mids, atts, matchPlayers), x: 28, y: 68 },
        { role: "RCB", p: pick(defs, mids, atts, matchPlayers), x: 72, y: 68 },
        { role: "LM",  p: pick(mids, atts, defs, matchPlayers), x: 20, y: 44 },
        { role: "CM",  p: pick(mids, atts, defs, matchPlayers), x: 50, y: 40 },
        { role: "RM",  p: pick(mids, atts, defs, matchPlayers), x: 80, y: 44 },
        { role: "ST",  p: pick(atts, mids, defs, matchPlayers), x: 50, y: 16 }
      ];
    }
  }

  const validStarters = starters.filter(s => s.p);
  const starterIds = new Set(validStarters.map(s => String(s.p.id)));
  const bench = matchPlayers.filter(p => !starterIds.has(String(p.id)));

  return { starters: validStarters, bench, all: matchPlayers };
}

function MatchPitchLineup({ match, plrs, T = THEMES.dark }) {
  const { starters, bench, all } = useMemo(() => getMatchParticipants(match, plrs), [match, plrs]);

  if (all.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "36px 16px", color: T.textDim, background: T.bg2, borderRadius: 12, border: `1px solid ${T.borderLight}` }}>
        <div style={{ fontSize: 28, marginBottom: 8 }}>📋</div>
        <div className="bebas" style={{ fontSize: 16, color: T.text, letterSpacing: 1.5 }}>MATCH SQUAD NOT LOGGED</div>
        <div style={{ fontSize: 12.5, color: T.textDim, marginTop: 4 }}>Lineup was not recorded for this fixture.</div>
      </div>
    );
  }

  const fmtLabel = match.fmt ? match.fmt.toUpperCase() : "7s";

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 6 }}>
        <span style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 12, letterSpacing: 2, color: T.textDim }}>
          MATCHDAY STARTING LINEUP · {fmtLabel}
        </span>
        <span style={{ fontSize: 11, color: T.textDim, fontFamily: "'Bebas Neue',sans-serif", letterSpacing: 1 }}>
          {all.length} PLAYERS IN SQUAD
        </span>
      </div>

      <div
        style={{
          position: "relative",
          width: "100%",
          paddingTop: "90%",
          borderRadius: 14,
          overflow: "hidden",
          border: `1px solid ${T.borderLight}`,
          boxShadow: "0 10px 30px rgba(0,0,0,0.45)",
          background: "linear-gradient(180deg, #0e1e14 0%, #08140c 100%)"
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,0.015) 0px, rgba(255,255,255,0.015) 40px, transparent 40px, transparent 80px)",
            pointerEvents: "none"
          }}
        />

        <svg
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <rect x="5" y="4" width="90" height="92" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" rx="2" />
          <line x1="5" y1="50" x2="95" y2="50" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />
          <circle cx="50" cy="50" r="12" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />
          <circle cx="50" cy="50" r="0.8" fill="rgba(255,255,255,0.3)" />

          <rect x="25" y="4" width="50" height="15" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />
          <rect x="37" y="4" width="26" height="6" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />
          <path d="M 40 19 A 10 10 0 0 0 60 19" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />

          <rect x="25" y="81" width="50" height="15" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />
          <rect x="37" y="90" width="26" height="6" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />
          <path d="M 40 81 A 10 10 0 0 1 60 81" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />
        </svg>

        {starters.map((s, idx) => {
          const p = s.p;
          const pc = POS_COLOR[p.pos] || T_RED;

          return (
            <div
              key={p.id || idx}
              style={{
                position: "absolute",
                left: `${s.x}%`,
                top: `${s.y}%`,
                transform: "translate(-50%, -50%)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                zIndex: 3
              }}
            >
              <div
                style={{
                  position: "relative",
                  width: 34,
                  height: 34,
                  borderRadius: "50%",
                  background: "#13141a",
                  border: `2px solid ${pc}`,
                  boxShadow: "0 3px 10px rgba(0,0,0,0.7)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden"
                }}
              >
                {p.photoURL ? (
                  <img
                    src={p.photoURL}
                    alt={p.name}
                    style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: getPhotoPos(p, "center 25%") }}
                  />
                ) : (
                  <span className="bebas" style={{ fontSize: 13, color: "#fff" }}>{p.jersey ? `#${p.jersey}` : "—"}</span>
                )}
                <span
                  style={{
                    position: "absolute",
                    bottom: 0,
                    right: 0,
                    background: pc,
                    color: "#fff",
                    fontSize: 7.5,
                    fontFamily: "'Bebas Neue',sans-serif",
                    padding: "0 2px",
                    borderRadius: 2
                  }}
                >
                  {s.role}
                </span>
              </div>

              <div
                style={{
                  background: "rgba(10,12,18,0.88)",
                  backdropFilter: "blur(6px)",
                  border: "1px solid rgba(255,255,255,0.15)",
                  borderRadius: 10,
                  padding: "1px 5px",
                  marginTop: 3,
                  display: "flex",
                  alignItems: "center",
                  gap: 3,
                  boxShadow: "0 2px 6px rgba(0,0,0,0.6)"
                }}
              >
                <span className="bebas" style={{ fontSize: 11, color: "#fff", letterSpacing: 0.5, whiteSpace: "nowrap" }}>
                  {p.name.split(" ")[0]}
                </span>
                {p.matchGoals > 0 && (
                  <span style={{ fontSize: 9.5, color: T_RED, fontFamily: "'Bebas Neue',sans-serif", background: "rgba(232,0,45,0.2)", padding: "0 2px", borderRadius: 2 }}>
                    ⚽{p.matchGoals}
                  </span>
                )}
                {p.matchAssists > 0 && (
                  <span style={{ fontSize: 9.5, color: T_GOLD, fontFamily: "'Bebas Neue',sans-serif", background: "rgba(217,119,6,0.2)", padding: "0 2px", borderRadius: 2 }}>
                    🅰️{p.matchAssists}
                  </span>
                )}
                {p.isPotm && (
                  <span style={{ fontSize: 9.5, color: "#fbbf24" }}>⭐</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {bench.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 11, fontFamily: "'Bebas Neue',sans-serif", letterSpacing: 1.5, color: T.textDim, marginBottom: 6 }}>
            MATCHDAY SUBSTITUTES & SQUAD ({bench.length})
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {bench.map(p => {
              const pc = POS_COLOR[p.pos] || T_RED;
              return (
                <div
                  key={p.id}
                  style={{
                    background: T.bg2,
                    border: `1px solid ${T.borderLight}`,
                    borderRadius: 6,
                    padding: "4px 8px",
                    display: "flex",
                    alignItems: "center",
                    gap: 5
                  }}
                >
                  <span style={{ fontSize: 11, fontFamily: "'Bebas Neue',sans-serif", color: pc }}>{p.jersey ? `#${p.jersey}` : "—"}</span>
                  <span style={{ fontSize: 11.5, fontWeight: 600, color: T.text }}>{p.name}</span>
                  <span style={{ fontSize: 9.5, color: T.textDim, fontFamily: "'Bebas Neue',sans-serif" }}>
                    {p.pos.slice(0, 3).toUpperCase()}
                  </span>
                  {p.matchGoals > 0 && <span style={{ fontSize: 9.5, color: T_RED, fontFamily: "'Bebas Neue',sans-serif" }}>⚽{p.matchGoals}</span>}
                  {p.matchAssists > 0 && <span style={{ fontSize: 9.5, color: T_GOLD, fontFamily: "'Bebas Neue',sans-serif" }}>🅰️{p.matchAssists}</span>}
                  {p.isPotm && <span style={{ fontSize: 10, color: "#fbbf24" }}>⭐</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function MatchModal({ match, onClose, T = THEMES.dark, plrs = [] }) {
  const [matchTab, setMatchTab] = useState("events");
  const isW = match.result === "W", isD = match.result === "D", isUpc = match.result === "upcoming";
  const ac = isUpc ? "#2563eb" : isW ? "#16a34a" : isD ? T_GOLD : T_RED;
  const label = isUpc ? "UPCOMING" : isW ? "WIN" : isD ? "DRAW" : "LOSS";
  const scorers = match.scorers || [];
  const assists = match.assisters || [];
  const defActions = match.defensiveActions || [];
  const summary = match.summary || "";
  const totalGoals = scorers.reduce((sum, s) => sum + (typeof s === "object" && s.goals ? Number(s.goals) : 1), 0);
  const totalAssists = assists.reduce((sum, a) => sum + (typeof a === "object" && a.assists ? Number(a.assists) : 1), 0);

  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.80)", zIndex:9999, display:"flex", alignItems:"center", justifyContent:"center", padding:16, backdropFilter:"blur(12px)" }}>
      <div onClick={e=>e.stopPropagation()} style={{ background:T.cardBg, border:`1px solid ${T.border}`, borderTop:`4px solid ${ac}`, borderRadius:20, width:"100%", maxWidth:560, maxHeight:"90vh", overflowY:"auto", animation:"fadeUp 0.25s ease", boxShadow:"0 32px 80px rgba(0,0,0,0.5)" }}>
        <div style={{ padding:"18px 20px", display:"flex", justifyContent:"space-between", alignItems:"center", borderBottom:`1px solid ${T.borderLight}`, background:T.bg2 }}>
          {/* ── Modal header: result + competition + fmt badge ── */}
          <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
            <span style={{ background:`${ac}15`, border:`1px solid ${ac}40`, borderRadius:6, padding:"5px 14px", fontFamily:"'Bebas Neue',sans-serif", color:ac, fontSize:14, letterSpacing:2.5 }}>{label}</span>
            {match.competition && <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:12, color:T.textDim, letterSpacing:2 }}>{match.competition.toUpperCase()}</span>}
            {match.fmt && (
              <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:12, color:"white", background:"#0033a0", padding:"4px 12px", borderRadius:12, letterSpacing:2 }}>{match.fmt}</span>
            )}
          </div>
          <button onClick={onClose} style={{ background:T.hoverBg, border:`1px solid ${T.border}`, color:T.text, width:36, height:36, borderRadius:6, cursor:"pointer", fontSize:17, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>✕</button>
        </div>
        <div style={{ padding:"24px 20px", textAlign:"center", borderBottom:`1px solid ${T.borderLight}` }}>
          <div style={{ fontSize:13, color:T.textDim, letterSpacing:2, fontFamily:"'Bebas Neue',sans-serif", marginBottom:14 }}>{match.date}{match.venue ? ` · ${match.venue}` : ""}</div>
          {match.summary && (
            <div style={{ fontSize:14, color:T.textMuted, lineHeight:1.7, marginBottom:16, background:T.bg2, padding:"12px 16px", borderRadius:8, border:`1px solid ${T.borderLight}` }}>
              {match.summary}
            </div>
          )}
          {(() => {
            const teamName = match.team || "NAFC";
            const isTeamEFC = teamName.includes("EFC") || teamName.includes("ENNE");
            const isOppEFC = (match.opponent || "").includes("EFC") || (match.opponent || "").includes("ENNE");
            return (
              <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:14 }}>
                <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:6, flex:1 }}>
                  <div style={{ width:52, height:52, borderRadius:12, background: isTeamEFC ? "rgba(37,99,235,0.14)" : T.hoverBg, border:`1px solid ${isTeamEFC ? "rgba(37,99,235,0.35)" : T.borderLight}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                    {isTeamEFC ? <span style={{ fontFamily:"'Bebas Neue',sans-serif", color:"#2563eb", fontSize:20, fontWeight:700 }}>EFC</span> : <img src={LOGO} alt="NAFC" style={{ width:38 }} />}
                  </div>
                  <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:18, color: isTeamEFC ? "#3b82f6" : T.text, letterSpacing:2 }}>{teamName}</div>
                </div>
                {isUpc
                  ? <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:18, color:"#2563eb", letterSpacing:4, padding:"8px 20px", background:"rgba(37,99,235,0.08)", border:"1px solid rgba(37,99,235,0.2)", borderRadius:10 }}>VS</div>
                  : <div style={{ display:"flex", alignItems:"center", gap:10, background:`${ac}10`, border:`1px solid ${ac}30`, borderRadius:12, padding:"10px 22px" }}>
                      <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:58, color:T.text, lineHeight:1 }}>{match.nafcScore}</span>
                      <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:26, color:T.textDim, lineHeight:1 }}>—</span>
                      <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:58, color:T.textMuted, lineHeight:1 }}>{match.opponentScore}</span>
                    </div>
                }
                <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:6, flex:1 }}>
                  <div style={{ width:52, height:52, borderRadius:12, background: isOppEFC ? "rgba(37,99,235,0.14)" : T.hoverBg, border:`1px solid ${isOppEFC ? "rgba(37,99,235,0.35)" : T.borderLight}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize: isOppEFC ? 20 : 26 }}>
                    {isOppEFC ? <span style={{ fontFamily:"'Bebas Neue',sans-serif", color:"#2563eb", fontSize:20, fontWeight:700 }}>EFC</span> : "🛡️"}
                  </div>
                  <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:17, color: isOppEFC ? "#3b82f6" : T.textMuted, letterSpacing:1 }}>{match.opponent}</div>
                </div>
              </div>
            );
          })()}
        </div>
        {/* Match View Switcher */}
        <div style={{ display:"flex", borderBottom:`1px solid ${T.borderLight}`, background:T.bg2 }}>
          <button onClick={() => setMatchTab("events")} className="bebas" style={{ flex:1, background:matchTab==="events"?T.cardBg:"transparent", color:matchTab==="events"?T.text:T.textDim, border:"none", borderBottom:matchTab==="events"?`2px solid ${ac}`:"2px solid transparent", padding:"11px 10px", fontSize:13.5, letterSpacing:1.5, cursor:"pointer", transition:"all 0.2s" }}>
            📋 MATCH EVENTS
          </button>
          <button onClick={() => setMatchTab("lineup")} className="bebas" style={{ flex:1, background:matchTab==="lineup"?T.cardBg:"transparent", color:matchTab==="lineup"?T.text:T.textDim, border:"none", borderBottom:matchTab==="lineup"?`2px solid ${ac}`:"2px solid transparent", padding:"11px 10px", fontSize:13.5, letterSpacing:1.5, cursor:"pointer", transition:"all 0.2s" }}>
            ⚽ MATCHDAY SQUAD & PITCH {(match.ap||[]).length > 0 ? `(${(match.ap||[]).length})` : ""}
          </button>
        </div>
        <div style={{ padding:"20px" }}>
          {matchTab === "lineup" ? (
            <MatchPitchLineup match={match} plrs={plrs} T={T} />
          ) : (
            <>
          {match.potm && (() => {
            const potmName = typeof match.potm === "object" ? match.potm.name : match.potm;
            const isGuest = typeof match.potm === "object" ? (match.potm.isGuest || (match.potm.id && String(match.potm.id).startsWith("guest_"))) : false;
            return (
              <div style={{ background:"linear-gradient(135deg, rgba(217,119,6,0.14) 0%, rgba(217,119,6,0.04) 100%)", border:"1px solid rgba(217,119,6,0.35)", borderRadius:12, padding:"12px 16px", marginBottom:16, display:"flex", alignItems:"center", justifyContent:"space-between", gap:12, flexWrap:"wrap" }}>
                <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                  <div style={{ width:38, height:38, borderRadius:"50%", background:"#d97706", display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, color:"#fff", flexShrink:0, boxShadow:"0 2px 8px rgba(217,119,6,0.35)" }}>
                    ⭐
                  </div>
                  <div>
                    <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:11, letterSpacing:2.5, color:T_GOLD }}>PLAYER OF THE MATCH</div>
                    <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:20, color:T.text, letterSpacing:1, lineHeight:1.1 }}>{potmName}</div>
                  </div>
                </div>
                {typeof match.potm === "object" && match.potm.jersey && (
                  <span style={{ fontSize:12, color:T.textDim, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5 }}>
                    #{match.potm.jersey}{match.potm.pos ? ` · ${match.potm.pos.toUpperCase()}` : ""}
                  </span>
                )}
                {isGuest && (
                  <span style={{ background:T.hoverBg, color:T.textMuted, border:`1px solid ${T.border}`, fontSize:11, fontWeight:700, padding:"2px 8px", borderRadius:4 }}>GUEST</span>
                )}
              </div>
            );
          })()}
          {scorers.length > 0 && (
            <div style={{ marginBottom:16 }}>
              <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:13, letterSpacing:3, color:T_RED, marginBottom:10 }}>⚽ GOALS ({totalGoals})</div>
              {scorers.map((s,i) => {
                const sName = typeof s==="string"?s:s.name;
                const sGoals = typeof s==="object"&&s.goals?s.goals:1;
                const isGuest = typeof s==="object"?(s.isGuest||(s.id&&String(s.id).startsWith("guest_"))||sName.toLowerCase().includes("guest")):sName.toLowerCase().includes("guest");
                return (
                  <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"10px 14px", background:T.bg2, borderRadius:8, border:`1px solid ${T.borderLight}`, marginBottom:6 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                      <div style={{ width:28, height:28, borderRadius:"50%", background:"rgba(232,0,45,0.12)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:14 }}>⚽</div>
                      <span style={{ fontWeight:600, color:T.text, fontSize:15 }}>{sName}</span>
                      {isGuest && <span style={{ background:T.hoverBg, color:T.textMuted, border:`1px solid ${T.border}`, fontSize:11, fontWeight:700, padding:"2px 8px", borderRadius:4, letterSpacing:1 }}>GUEST</span>}
                    </div>
                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                      {sGoals > 1 && (
                        <span style={{ fontFamily:"'Bebas Neue',sans-serif", color:T_RED, background:"rgba(232,0,45,0.1)", border:"1px solid rgba(232,0,45,0.2)", padding:"3px 10px", borderRadius:6, fontSize:13, letterSpacing:1 }}>
                          {sGoals} GOALS
                        </span>
                      )}
                      {typeof s==="object"&&s.minute&&<span style={{ fontFamily:"'Bebas Neue',sans-serif", color:T.textDim, fontSize:14 }}>{s.minute}'</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {assists.length > 0 && (
            <div style={{ marginBottom:16 }}>
              <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:13, letterSpacing:3, color:T_GOLD, marginBottom:10 }}>🅰️ ASSISTS ({totalAssists})</div>
              {assists.map((a,i) => {
                const aName = typeof a==="string"?a:a.name;
                const aCount = typeof a==="object"&&a.assists?a.assists:1;
                const isGuest = typeof a==="object"?(a.isGuest||(a.id&&String(a.id).startsWith("guest_"))||aName.toLowerCase().includes("guest")):aName.toLowerCase().includes("guest");
                return (
                  <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"10px 14px", background:T.bg2, borderRadius:8, border:`1px solid ${T.borderLight}`, marginBottom:6 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                      <div style={{ width:28, height:28, borderRadius:"50%", background:"rgba(217,119,6,0.12)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:14 }}>🅰️</div>
                      <span style={{ fontWeight:600, color:T.text, fontSize:15 }}>{aName}</span>
                      {isGuest && <span style={{ background:T.hoverBg, color:T.textMuted, border:`1px solid ${T.border}`, fontSize:11, fontWeight:700, padding:"2px 8px", borderRadius:4, letterSpacing:1 }}>GUEST</span>}
                    </div>
                    {aCount > 1 && (
                      <span style={{ fontFamily:"'Bebas Neue',sans-serif", color:T_GOLD, background:"rgba(217,119,6,0.1)", border:"1px solid rgba(217,119,6,0.2)", padding:"3px 10px", borderRadius:6, fontSize:13, letterSpacing:1 }}>
                        {aCount} ASSISTS
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {defActions.length > 0 && (
            <div style={{ marginBottom:16 }}>
              <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:13, letterSpacing:3, color:"#2563eb", marginBottom:10 }}>🛡️ DEFENSIVE ACTIONS ({defActions.length})</div>
              {defActions.map((d,i) => {
                const dName = typeof d==="string"?d:d.name;
                const isGuest = typeof d==="object"?(d.isGuest||(d.id&&String(d.id).startsWith("guest_"))||dName.toLowerCase().includes("guest")):dName.toLowerCase().includes("guest");
                const statsArr = [];
                if (d.blocks > 0) statsArr.push(`${d.blocks} BLK`);
                if (d.interceptions > 0) statsArr.push(`${d.interceptions} INT`);
                if (d.clearances > 0) statsArr.push(`${d.clearances} CLR`);
                const statStr = statsArr.join(" · ") || "Defensive Contributor";
                return (
                  <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"10px 14px", background:T.bg2, borderRadius:8, border:`1px solid ${T.borderLight}`, marginBottom:6 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                      <div style={{ width:28, height:28, borderRadius:"50%", background:"rgba(37,99,235,0.12)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:14 }}>🛡️</div>
                      <span style={{ fontWeight:600, color:T.text, fontSize:15 }}>{dName}</span>
                      {isGuest && <span style={{ background:T.hoverBg, color:T.textMuted, border:`1px solid ${T.border}`, fontSize:11, fontWeight:700, padding:"2px 8px", borderRadius:4, letterSpacing:1 }}>GUEST</span>}
                    </div>
                    <span style={{ fontFamily:"'Bebas Neue',sans-serif", color:"#2563eb", background:"rgba(37,99,235,0.1)", border:"1px solid rgba(37,99,235,0.2)", padding:"3px 10px", borderRadius:6, fontSize:13, letterSpacing:1 }}>
                      {statStr}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          {match.ap && match.ap.length > 0 && (
            <div style={{ marginBottom:16 }}>
              <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:13, letterSpacing:3, color:T.textDim, marginBottom:8 }}>MATCHDAY SQUAD ({match.ap.length} PLAYERS)</div>
              <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                {match.ap.map((pId, pi) => {
                  const found = (plrs||[]).find(p => String(p.id) === String(pId));
                  const name = found ? found.name : String(pId);
                  const j = found && found.jersey ? `#${found.jersey}` : "";
                  const pos = found && found.pos ? found.pos.slice(0,3).toUpperCase() : "";
                  const pc = found ? (POS_COLOR[found.pos]||T_RED) : T_RED;
                  return (
                    <span key={pi} style={{ background:T.bg2, border:`1px solid ${T.borderLight}`, padding:"5px 10px", borderRadius:6, fontSize:12, color:T.text, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1, display:"inline-flex", alignItems:"center", gap:5 }}>
                      {j && <span style={{ color:pc }}>{j}</span>}
                      <span>{name}</span>
                      {pos && <span style={{ color:T.textDim, fontSize:10 }}>{pos}</span>}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
          {summary
            ? <div>
                <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:12, letterSpacing:3, color:T.textDim, marginBottom:8 }}>MATCH SUMMARY</div>
                <p style={{ fontSize:15, color:T.textMuted, lineHeight:1.8, background:T.bg2, borderRadius:8, padding:"14px 16px", border:`1px solid ${T.borderLight}` }}>{summary}</p>
              </div>
            : (!isUpc && scorers.length===0 && assists.length===0 && defActions.length===0 &&
                <div style={{ textAlign:"center", padding:"16px 0", color:T.textDim, fontSize:14 }}>No match details yet.</div>)
          }
          {isUpc && <div style={{ textAlign:"center", padding:"14px 0", color:T.textMuted, fontSize:14 }}>This match hasn't been played yet!</div>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}



// ── FIFA / EA FC Realistic Sunday League OVR & Archetype Calculator ──
function calcPlayerOvr(p, potMonthCount = 0, totalSeasonMatches = 47) {
  if (!p) return { ovr: 73, goalsPerMatch: 0, assistsPerMatch: 0, impactDensity: 0, availability: 50, archetype: "Squad Regular" };
  const g = Number(p.goals) || 0;
  const a = Number(p.assists) || 0;
  const apps = Number(p.appearances) || 0;
  const def = (Number(p.blocks) || 0) + (Number(p.interceptions) || 0) + (Number(p.clearances) || 0);
  const saves = Number(p.saves) || 0;
  const cs = Number(p.cleanSheets) || 0;
  const potm = (Number(p.potmCount) || 0) + potMonthCount;
  const isGK = p.pos === "Goalkeeper";
  const isDef = p.pos === "Defender";
  const isMid = p.pos === "Midfielder";
  const isGopal = p.name && p.name.toUpperCase().includes("GOPAL");

  const safeApps = Math.max(1, apps);
  const totalM = Math.max(1, totalSeasonMatches || 47);

  // 1. Availability: 0 to 6 pts
  const availScore = (apps / totalM) * 6.0;

  // 2. Position-Weighted Performance: 0 to 12 pts
  let perfScore = 0;
  const goalsPerMatch = g / safeApps;
  const assistsPerMatch = a / safeApps;
  const impactDensity = (g + a) / safeApps;
  const defPerMatch = def / safeApps;

  if (isGK) {
    perfScore = Math.min(6.5, (saves / safeApps / 2.5) * 6.5) + Math.min(4.5, (cs / 4.0) * 4.5);
  } else if (isDef) {
    // Gopal is the defensive gold standard benchmark for NAFC
    const defRateScore = isGopal ? 5.5 : Math.min(4.2, (defPerMatch / 1.0) * 4.0);
    const attackContr = isGopal ? 2.2 : Math.min(1.6, (impactDensity / 0.4) * 1.6);
    const expBonus = Math.min(1.2, (apps / 30) * 1.2);
    perfScore = defRateScore + attackContr + expBonus;
  } else if (isMid) {
    const rateScore = Math.min(6.0, (impactDensity / 1.0) * 6.0);
    const assistScore = Math.min(3.0, (assistsPerMatch / 0.5) * 3.0);
    const volumeScore = Math.min(3.0, ((g + a) / 70) * 3.0);
    perfScore = rateScore + assistScore + volumeScore;
  } else {
    const rateScore = Math.min(6.0, (impactDensity / 2.0) * 6.0);
    const goalScore = Math.min(4.5, (g / 60) * 4.5);
    const assistScore = Math.min(1.5, (a / 30) * 1.5);
    perfScore = rateScore + goalScore + assistScore;
  }

  // 3. Clutch Bonus: 0 to 3 pts
  const clutchScore = Math.min(3.0, (potm * 1.0) + (impactDensity >= 2.0 ? 1.0 : impactDensity >= 1.0 ? 0.5 : 0));

  // Base tier: 73
  const base = 73;
  const ovr = Math.min(93, Math.max(73, Math.round(base + availScore + perfScore + clutchScore)));

  // Authentic Football Archetypes
  let archetype = "Squad Regular";
  if (isGK) {
    archetype = "Shot-Stopper";
  } else if (isDef) {
    if (isGopal) archetype = "Defensive Commander & Benchmark";
    else if (a >= 5 || g >= 5) archetype = "Ball-Playing Defender";
    else if (apps >= 30) archetype = "Central Defensive Anchor";
    else archetype = "Central Defender";
  } else if (isMid) {
    if (g >= 25 && a >= 25) archetype = "Complete Box-to-Box Midfielder";
    else if (a >= 20) archetype = "Attacking Playmaker";
    else if (impactDensity >= 1.0) archetype = "Creative Midfielder";
    else if (apps >= 30) archetype = "Central Midfielder";
    else archetype = "Midfield Rotation";
  } else {
    if (g >= 35 && a >= 25) archetype = "Complete Forward";
    else if (g >= 35) archetype = "Clinical Finisher";
    else if (impactDensity >= 1.2) archetype = "Direct Inside Forward";
    else archetype = p.pos === "Winger" ? "Wide Forward" : "Centre Forward";
  }

  const availability = Math.min(99, Math.round((apps / totalM) * 96));

  return { ovr, goalsPerMatch, assistsPerMatch, impactDensity, availability, archetype };
}

function PlayerDnaRadar({ player, potMonthAwards = [], pc = "#E8002D", isMobile = false, totalSeasonMatches = 46 }) {
  const p = player;
  const isGK = p.pos === "Goalkeeper";

  const g = Number(p.goals) || 0;
  const a = Number(p.assists) || 0;
  const apps = Number(p.appearances) || 0;
  const def = (Number(p.blocks) || 0) + (Number(p.interceptions) || 0) + (Number(p.clearances) || 0) + ((Number(p.saves) || 0) * 2);
  const potm = Number(p.potmCount) || 0;
  const potMonth = potMonthAwards.length;

  const { ovr, goalsPerMatch, assistsPerMatch, impactDensity, availability, archetype } = calcPlayerOvr(p, potMonth, totalSeasonMatches);

  // Radar Axes (Scaled 40-99 for realistic visual polygon spread)
  const finishing = isGK 
    ? Math.min(99, Math.max(45, Math.round((((p.saves||0)/40)*0.5 + ((p.saves||0)/Math.max(1,apps)/4)*0.5)*95)))
    : Math.min(99, Math.max(45, Math.round(((g / 42)*0.5 + (goalsPerMatch / 1.5)*0.5)*95)));

  const playmaking = isGK
    ? Math.min(99, Math.max(45, Math.round(((p.cleanSheets||0)/4)*95)))
    : Math.min(99, Math.max(45, Math.round(((a / 30)*0.5 + (assistsPerMatch / 0.9)*0.5)*95)));

  const defensive = Math.min(99, Math.max(40, Math.round((def / 35) * 95)));
  const availStat = Math.min(99, Math.max(40, Math.round((apps / Math.max(1, totalSeasonMatches)) * 98)));
  const clutch = Math.min(99, Math.max(45, Math.round((potm * 18) + (potMonth * 22) + (Math.min(2.5, impactDensity) * 16) + 32)));

  const cx = isMobile ? 120 : 135;
  const cy = isMobile ? 115 : 125;
  const maxR = isMobile ? 65 : 78;
  const angles = [-Math.PI / 2, -Math.PI / 2 + (2 * Math.PI) / 5, -Math.PI / 2 + (4 * Math.PI) / 5, -Math.PI / 2 + (6 * Math.PI) / 5, -Math.PI / 2 + (8 * Math.PI) / 5];

  const labels = [
    { name: isGK ? "SAVES" : "LETHALITY", val: finishing, sub: isGK ? (p.saves||0)+" Saves" : goalsPerMatch.toFixed(2)+"/GM" },
    { name: isGK ? "CLEAN SHT" : "CREATIVITY", val: playmaking, sub: isGK ? (p.cleanSheets||0)+" CS" : assistsPerMatch.toFixed(2)+"/GM" },
    { name: "AVAILABILITY", val: availStat, sub: apps+" Apps" },
    { name: "DEFENSE", val: defensive, sub: def+" Def" },
    { name: "CLUTCH", val: clutch, sub: impactDensity.toFixed(2)+" Ratio" }
  ];

  const dataPoints = labels.map((l, i) => {
    const r = (l.val / 100) * maxR;
    return {
      x: cx + r * Math.cos(angles[i]),
      y: cy + r * Math.sin(angles[i]),
      ...l
    };
  });

  const polygonPath = dataPoints.map(pt => pt.x + ',' + pt.y).join(' ');
  const rings = [0.35, 0.65, 1.0];

  return (
    <div style={{ background: "linear-gradient(145deg, rgba(255,255,255,0.035) 0%, rgba(20,20,24,0.92) 100%)", border: "1px solid rgba(255,255,255,0.12)", borderTop: "3px solid " + pc, borderRadius: 20, padding: isMobile ? "20px 16px" : "28px 32px", marginBottom: 32, boxShadow: "0 24px 60px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.12)", backdropFilter: "blur(24px)" }}>
      {/* Header bar with OVR and Archetype */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 22 }}>🧬</span>
            <span className="bebas" style={{ fontSize: isMobile ? 22 : 26, letterSpacing: 2, color: "#fff" }}>PLAYER DNA & ATTRIBUTE MATRIX</span>
          </div>
          <div style={{ fontSize: 12.5, color: "rgba(255,255,255,0.5)", fontFamily: "'Bebas Neue',sans-serif", letterSpacing: 2, marginTop: 3 }}>
            ARCHETYPE: <span style={{ color: pc, background: pc+"18", padding: "2px 8px", borderRadius: 4, border: "1px solid "+pc+"40" }}>{archetype.toUpperCase()}</span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.14)", padding: "8px 18px", borderRadius: 14, boxShadow: "0 4px 20px rgba(0,0,0,0.25)" }}>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 10, color: "rgba(255,255,255,0.45)", letterSpacing: 2, fontFamily: "'Bebas Neue',sans-serif" }}>NAFC OVR</div>
            <div style={{ fontSize: 12, color: pc, fontWeight: 700, letterSpacing: 1.5 }}>{p.pos.toUpperCase()}</div>
          </div>
          <div className="bebas" style={{ fontSize: 44, color: ovr >= 90 ? "#fbbf24" : "#fff", lineHeight: 1, textShadow: ovr >= 90 ? "0 0 25px rgba(251,191,36,0.6)" : "0 0 25px " + pc + "aa" }}>{ovr}</div>
        </div>
      </div>

      {/* Bento Grid: Radar Graphic + Metric chips */}
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "290px 1fr", gap: isMobile ? 20 : 32, alignItems: "center" }}>
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center" }}>
          <svg width={cx * 2} height={cy * 2} style={{ overflow: "visible" }}>
            <defs>
              <linearGradient id={"radarGrad_" + p.id} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={pc} stopOpacity="0.7" />
                <stop offset="100%" stopColor="#fbbf24" stopOpacity="0.25" />
              </linearGradient>
              <filter id={"glow_" + p.id} x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor={pc} floodOpacity="0.65" />
              </filter>
            </defs>

            {/* Concentric rings */}
            {rings.map((ringFrac, rIdx) => {
              const ringPts = angles.map(a => {
                const rx = cx + maxR * ringFrac * Math.cos(a);
                const ry = cy + maxR * ringFrac * Math.sin(a);
                return rx + ',' + ry;
              }).join(' ');
              return (
                <polygon key={rIdx} points={ringPts} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray={rIdx < 2 ? "3,3" : "none"} />
              );
            })}

            {/* Radial Spokes */}
            {angles.map((a, aIdx) => (
              <line key={aIdx} x1={cx} y1={cy} x2={cx + maxR * Math.cos(a)} y2={cy + maxR * Math.sin(a)} stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
            ))}

            {/* Filled Polygon */}
            <polygon points={polygonPath} fill={"url(#radarGrad_" + p.id + ")"} stroke={pc} strokeWidth="2.5" filter={"url(#glow_" + p.id + ")"} />

            {/* Glowing Vertices */}
            {dataPoints.map((pt, ptIdx) => (
              <circle key={ptIdx} cx={pt.x} cy={pt.y} r="4.5" fill="#fff" stroke={pc} strokeWidth="2" />
            ))}

            {/* Axis Labels */}
            {dataPoints.map((pt, ptIdx) => {
              const labelDist = maxR + (isMobile ? 18 : 24);
              const lx = cx + labelDist * Math.cos(angles[ptIdx]);
              const ly = cy + labelDist * Math.sin(angles[ptIdx]);
              return (
                <text key={ptIdx} x={lx} y={ly + 4} textAnchor="middle" fill="rgba(255,255,255,0.88)" fontFamily="'Bebas Neue',sans-serif" fontSize={isMobile ? "10.5px" : "12px"} letterSpacing="1.5">
                  {pt.name} {pt.val}
                </text>
              );
            })}
          </svg>
        </div>

        {/* Attribute Breakdown Bars with Uber-Style Rate Tags */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {labels.map(l => (
            <div key={l.name} style={{ background: "rgba(0,0,0,0.32)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 10, padding: "8px 14px", display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 92, fontFamily: "'Bebas Neue',sans-serif", fontSize: 13, letterSpacing: 1.5, color: "rgba(255,255,255,0.8)" }}>{l.name}</div>
              <div style={{ flex: 1, height: 6, background: "rgba(255,255,255,0.08)", borderRadius: 3, overflow: "hidden" }}>
                <div style={{ width: l.val + "%", height: "100%", background: "linear-gradient(90deg, " + pc + ", #fbbf24)", borderRadius: 3, transition: "width 0.8s ease" }} />
              </div>
              <div style={{ fontSize: 11, fontFamily: "'Bebas Neue',sans-serif", letterSpacing: 1, color: "rgba(255,255,255,0.45)", width: 55, textAlign: "right" }}>{l.sub}</div>
              <div className="bebas" style={{ fontSize: 18, color: "#fff", width: 28, textAlign: "right" }}>{l.val}</div>
            </div>
          ))}

          {/* Uber-style High-Contrast Dual KPI Pills */}
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 8, marginTop: 4 }}>
            <div style={{ padding: "9px 14px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11.5, fontFamily: "'Bebas Neue',sans-serif", letterSpacing: 1.5 }}>
              <span style={{ color: "rgba(255,255,255,0.55)" }}>AVAILABILITY INDEX</span>
              <span style={{ color: "#38bdf8", fontSize: 14 }}>{apps} APPS ({availability}%)</span>
            </div>
            <div style={{ padding: "9px 14px", background: pc+"12", border: "1px solid " + pc + "35", borderRadius: 8, display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11.5, fontFamily: "'Bebas Neue',sans-serif", letterSpacing: 1.5 }}>
              <span style={{ color: "rgba(255,255,255,0.7)" }}>IMPACT DENSITY</span>
              <span style={{ color: pc, fontSize: 14 }}>{impactDensity.toFixed(2)} / MATCH</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Player Form Extraction Helper ──
function getPlayerForm(p, playedMatches) {
  if (!p || !playedMatches || !Array.isArray(playedMatches)) return [];
  const pId = String(p.id || "");
  const pName = (p.name || "").trim().toLowerCase();

  return playedMatches
    .filter(m => {
      const inAp = (m.ap || m.appearances || []).some(id => String(id) === pId);
      const inSc = (m.scorers || []).some(s => {
        if (typeof s === "object" && s) {
          return String(s.id) === pId || (s.name && s.name.trim().toLowerCase() === pName);
        }
        return typeof s === "string" && s.trim().toLowerCase() === pName;
      });
      const inAs = (m.assisters || []).some(a => {
        if (typeof a === "object" && a) {
          return String(a.id) === pId || (a.name && a.name.trim().toLowerCase() === pName);
        }
        return typeof a === "string" && a.trim().toLowerCase() === pName;
      });
      const inDf = (m.defenders || m.defensiveActions || []).some(d => {
        if (typeof d === "object" && d) {
          return String(d.id) === pId || (d.name && d.name.trim().toLowerCase() === pName);
        }
        return typeof d === "string" && d.trim().toLowerCase() === pName;
      });
      const isPotm = typeof m.potm === "object" && m.potm
        ? (String(m.potm.id) === pId || (m.potm.name && m.potm.name.trim().toLowerCase() === pName))
        : (typeof m.potm === "string" && m.potm.trim().toLowerCase() === pName);

      return inAp || inSc || inAs || inDf || isPotm;
    })
    .slice(0, 5)
    .map(m => {
      let goals = 0;
      (m.scorers || []).forEach(s => {
        const matches = typeof s === "object" && s
          ? (String(s.id) === pId || (s.name && s.name.trim().toLowerCase() === pName))
          : (typeof s === "string" && s.trim().toLowerCase() === pName);
        if (matches) goals += typeof s === "object" && s.goals ? Number(s.goals) : 1;
      });

      let assists = 0;
      (m.assisters || []).forEach(a => {
        const matches = typeof a === "object" && a
          ? (String(a.id) === pId || (a.name && a.name.trim().toLowerCase() === pName))
          : (typeof a === "string" && a.trim().toLowerCase() === pName);
        if (matches) assists += typeof a === "object" && a.assists ? Number(a.assists) : 1;
      });

      let defActions = 0;
      (m.defenders || m.defensiveActions || []).forEach(d => {
        const matches = typeof d === "object" && d
          ? (String(d.id) === pId || (d.name && d.name.trim().toLowerCase() === pName))
          : (typeof d === "string" && d.trim().toLowerCase() === pName);
        if (matches && typeof d === "object") {
          defActions += (Number(d.blocks) || 0) + (Number(d.interceptions) || 0) + (Number(d.clearances) || 0);
        }
      });

      const isPotm = typeof m.potm === "object" && m.potm
        ? (String(m.potm.id) === pId || (m.potm.name && m.potm.name.trim().toLowerCase() === pName))
        : (typeof m.potm === "string" && m.potm.trim().toLowerCase() === pName);

      const nScore = m.nafcScore ?? m.goalsFor ?? 0;
      const oScore = m.opponentScore ?? m.goalsAgainst ?? 0;
      const res = m.result || (nScore > oScore ? "W" : nScore < oScore ? "L" : "D");

      return {
        id: m.id,
        date: m.date,
        opponent: m.opponent || "Opponent",
        result: res,
        score: `${nScore}–${oScore}`,
        goals,
        assists,
        defActions,
        isPotm
      };
    });
}

function PlayerFormGuide({ player, played, T = THEMES.dark, isMobile = false }) {
  const formMatches = useMemo(() => getPlayerForm(player, played), [player, played]);

  if (!formMatches || formMatches.length === 0) {
    return (
      <div style={{ background: T.bg2, border: `1px solid ${T.borderLight}`, borderRadius: 10, padding: "12px 14px", marginBottom: 12 }}>
        <div style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 11, letterSpacing: 2, color: T.textDim, marginBottom: 3 }}>RECENT MATCH FORM</div>
        <div style={{ fontSize: 13, color: T.textDim }}>No match appearances recorded recently.</div>
      </div>
    );
  }

  const winsCount = formMatches.filter(m => m.result === "W").length;
  const drawsCount = formMatches.filter(m => m.result === "D").length;
  const lossCount = formMatches.filter(m => m.result === "L").length;
  const totalG = formMatches.reduce((s, m) => s + m.goals, 0);
  const totalA = formMatches.reduce((s, m) => s + m.assists, 0);

  return (
    <div style={{ background: T.bg2, border: `1px solid ${T.borderLight}`, borderRadius: 10, padding: "12px 14px", marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, flexWrap: "wrap", gap: 6 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 13 }}>📈</span>
          <span style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 12, letterSpacing: 2, color: T.textDim }}>RECENT FORM (LAST {formMatches.length})</span>
        </div>
        <div style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 12, letterSpacing: 1.5, color: winsCount >= 3 ? "#16a34a" : T.textDim }}>
          {winsCount}W {drawsCount}D {lossCount}L{totalG + totalA > 0 ? ` · ${totalG}G ${totalA}A` : ""}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: `repeat(${formMatches.length}, 1fr)`, gap: 6 }}>
        {formMatches.map((m, idx) => {
          const resColor = m.result === "W" ? "#16a34a" : m.result === "D" ? T_GOLD : T_RED;
          const bgAlpha = m.result === "W" ? "rgba(22,163,74,0.12)" : m.result === "D" ? "rgba(217,119,6,0.12)" : "rgba(232,0,45,0.12)";
          const borderAlpha = m.result === "W" ? "rgba(22,163,74,0.3)" : m.result === "D" ? "rgba(217,119,6,0.3)" : "rgba(232,0,45,0.3)";

          return (
            <div key={m.id || idx} style={{ background: bgAlpha, border: `1px solid ${borderAlpha}`, borderRadius: 6, padding: "6px 4px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", minHeight: 56 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
                <span className="bebas" style={{ fontSize: 14, color: resColor, lineHeight: 1 }}>{m.result}</span>
                <span style={{ fontSize: 9.5, color: T.textDim, fontFamily: "'Bebas Neue',sans-serif" }}>{m.score}</span>
              </div>
              <div style={{ fontSize: 9.5, color: T.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%", marginTop: 2 }}>
                {m.opponent.replace(/^Team\s+/i, "")}
              </div>
              <div style={{ marginTop: 3, display: "flex", gap: 3, alignItems: "center", justifyContent: "center", flexWrap: "wrap" }}>
                {m.goals > 0 && (
                  <span style={{ fontSize: 9.5, fontFamily: "'Bebas Neue',sans-serif", color: T_RED, background: "rgba(232,0,45,0.15)", padding: "1px 3px", borderRadius: 3 }}>
                    ⚽{m.goals}
                  </span>
                )}
                {m.assists > 0 && (
                  <span style={{ fontSize: 9.5, fontFamily: "'Bebas Neue',sans-serif", color: T_GOLD, background: "rgba(217,119,6,0.15)", padding: "1px 3px", borderRadius: 3 }}>
                    🅰️{m.assists}
                  </span>
                )}
                {m.isPotm && (
                  <span style={{ fontSize: 9.5, fontFamily: "'Bebas Neue',sans-serif", color: "#fbbf24" }}>⭐</span>
                )}
                {m.goals === 0 && m.assists === 0 && !m.isPotm && (
                  <span style={{ fontSize: 9, color: T.textDim, fontFamily: "'Bebas Neue',sans-serif" }}>
                    {m.defActions > 0 ? `🛡️${m.defActions}` : "APP"}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PlayerModal({ player, onClose, T = THEMES.dark, potMonthAwards = [], played = [], onCompare }) {
  const p = player;
  const pc = POS_COLOR[p.pos] || T_RED;
  const isGK = p.pos === "Goalkeeper";
  const isDef = p.pos === "Defender";
  const totalDef = (p.blocks || 0) + (p.interceptions || 0) + (p.clearances || 0);
  const hasDefStats = totalDef > 0;

  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.80)", zIndex:9999, display:"flex", alignItems:"center", justifyContent:"center", padding:16, backdropFilter:"blur(12px)" }}>
      <div onClick={e=>e.stopPropagation()} style={{ background:T.cardBg, borderRadius:20, width:"100%", maxWidth:420, overflow:"hidden", animation:"fadeUp 0.25s ease", boxShadow:"0 30px 80px rgba(0,0,0,0.5)", border:`1px solid ${T.border}` }}>
        <div style={{ position:"relative", height:260, background:T.bg2, overflow:"hidden" }}>
          <div style={{ position:"absolute", top:0, left:0, right:0, height:3, background:`linear-gradient(90deg,${pc},transparent)` }} />
          {p.photoURL
            ? <img src={p.photoURL} alt={p.name} style={{ width:"100%", height:"100%", objectFit:"cover", objectPosition: getPhotoPos(p, "center 25%") }} />
            : <div style={{ width:"100%", height:"100%", display:"flex", alignItems:"center", justifyContent:"center", opacity:0.12 }}>
                <svg width="100" height="100" viewBox="0 0 80 80" fill="none"><circle cx="40" cy="28" r="18" fill={T.text}/><path d="M6 76c0-18.778 15.222-34 34-34s34 15.222 34 34" fill={T.text}/></svg>
              </div>
          }
          <div style={{ position:"absolute", inset:0, background:`linear-gradient(to top, ${T.cardBg} 0%, rgba(0,0,0,0.2) 60%, transparent 100%)` }} />
          <button onClick={onClose} style={{ position:"absolute", top:12, right:12, background:T.hoverBg, border:`1px solid ${T.border}`, color:T.text, width:36, height:36, borderRadius:"50%", cursor:"pointer", fontSize:17, display:"flex", alignItems:"center", justifyContent:"center" }}>✕</button>
          <div style={{ position:"absolute", top:12, left:12, background:pc, borderRadius:5, padding:"5px 14px" }}>
            <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:12, color:"white", letterSpacing:2.5 }}>{p.pos.toUpperCase()}</span>
          </div>
          <div style={{ position:"absolute", bottom:14, left:16 }}>
            <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:14, color:T.textDim, letterSpacing:3, marginBottom:2 }}>{p.jersey ? `#${p.jersey}` : "—"}</div>
            <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:44, color:T.text, lineHeight:0.9 }}>{p.name}</div>
          </div>
        </div>
        <div style={{ padding:"18px 18px 22px" }}>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8, marginBottom:12 }}>
            {(isGK
              ? [["SAVES",p.saves,"#60a5fa"],["CLEAN SHT",p.cleanSheets,"#4ade80"],["APPS",p.appearances,T.textMuted]]
              : (isDef && hasDefStats)
              ? [["BLOCKS",p.blocks||0,"#60a5fa"],["INTERCEPT",p.interceptions||0,"#38bdf8"],["CLEARANCES",p.clearances||0,"#4ade80"]]
              : [["GOALS",p.goals,T_RED],["ASSISTS",p.assists,"#fbbf24"],["APPS",p.appearances,T.textMuted]]
            ).map(([l,v,c]) => (
              <div key={l} style={{ background:T.bg2, border:`1px solid ${T.borderLight}`, borderRadius:10, padding:"14px 8px", textAlign:"center", borderTop:`2px solid ${c}` }}>
                <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:34, color:c, lineHeight:1 }}>{v||0}</div>
                <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:11, letterSpacing:2, color:T.textDim, marginTop:4 }}>{l}</div>
              </div>
            ))}
          </div>
          {isDef && hasDefStats && ((p.goals||0) > 0 || (p.assists||0) > 0) && (
            <div style={{ background:T.bg2, border:`1px solid ${T.borderLight}`, borderRadius:8, padding:"9px 14px", marginBottom:12, display:"flex", justifyContent:"space-around", alignItems:"center", fontSize:13, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5 }}>
              <span style={{ color:T_RED }}>⚽ {p.goals||0} GOALS</span>
              <span style={{ color:T.borderLight }}>|</span>
              <span style={{ color:T_GOLD }}>🅰️ {p.assists||0} ASSISTS</span>
            </div>
          )}
          {!isDef && !isGK && hasDefStats && (
            <div style={{ background:T.bg2, border:`1px solid ${T.borderLight}`, borderRadius:8, padding:"9px 14px", marginBottom:12, display:"flex", justifyContent:"space-around", alignItems:"center", fontSize:13, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5 }}>
              <span style={{ color:"#60a5fa" }}>🛡️ {p.blocks||0} BLK</span>
              <span style={{ color:T.borderLight }}>|</span>
              <span style={{ color:"#38bdf8" }}>⚡ {p.interceptions||0} INT</span>
              <span style={{ color:T.borderLight }}>|</span>
              <span style={{ color:"#4ade80" }}>🧹 {p.clearances||0} CLR</span>
            </div>
          )}
          {potMonthAwards.length > 0 && (
            <div style={{ background:"rgba(217,119,6,0.12)", border:"1px solid rgba(217,119,6,0.35)", borderRadius:8, padding:"9px 14px", marginBottom:8, display:"flex", alignItems:"center", justifyContent:"center", gap:8, fontSize:12.5, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5, color:T_GOLD, textAlign:"center" }}>
              <span>🏆</span>
              <span>{potMonthAwards.length} × PLAYER OF THE MONTH ({potMonthAwards.map(a => a.monthLabel.split(" ")[0]).join(", ")})</span>
            </div>
          )}
          {((p.potmCount||0) > 0) && (
            <div style={{ background:"rgba(234,179,8,0.08)", border:"1px solid rgba(234,179,8,0.25)", borderRadius:8, padding:"9px 14px", marginBottom:12, display:"flex", alignItems:"center", justifyContent:"center", gap:8, fontSize:12.5, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5, color:T_GOLD }}>
              <span>⭐</span>
              <span>{p.potmCount} × PLAYER OF THE MATCH AWARD{p.potmCount > 1 ? "S" : ""}</span>
            </div>
          )}
          {(() => {
            const ms = getPlayerMilestones(p);
            if (!ms.length) return null;
            return (
              <div style={{ marginBottom:12 }}>
                <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:11, letterSpacing:2, color:T.textDim, marginBottom:6 }}>CLUB MILESTONES</div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                  {ms.map(b => (
                    <span key={b.label} style={{ display:"inline-flex", alignItems:"center", gap:5, background:`${b.color}16`, border:`1px solid ${b.color}45`, color:b.color, padding:"4px 10px", borderRadius:20, fontSize:11.5, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5 }}>
                      <span>{b.icon}</span>
                      <span>{b.label}</span>
                    </span>
                  ))}
                </div>
              </div>
            );
          })()}
          <PlayerFormGuide player={p} played={played} T={T} isMobile={false} />
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
            {[["POSITION",p.pos],["JERSEY",p.jersey ? `#${p.jersey}` : "TBD"],["CLUB","NAFC"],["APPEARANCES",`${p.appearances||0} APPS`]].map(([l,v]) => (
              <div key={l} style={{ background:T.bg2, borderRadius:8, padding:"12px 14px", border:`1px solid ${T.borderLight}` }}>
                <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:11, letterSpacing:2.5, color:T.textDim, marginBottom:3 }}>{l}</div>
                <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:15, color:T.textMuted, letterSpacing:1 }}>{v}</div>
              </div>
            ))}
          </div>
          {onCompare && (
            <button onClick={() => { onClose(); onCompare(p); }} className="bebas" style={{ width:"100%", marginTop:10, background:T.hoverBg, border:`1px solid ${T.border}`, color:T.text, padding:"10px", borderRadius:8, fontSize:13, letterSpacing:2, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:6, transition:"all 0.2s" }} onMouseEnter={e=>{e.currentTarget.style.borderColor=T_RED;e.currentTarget.style.color=T_RED;}} onMouseLeave={e=>{e.currentTarget.style.borderColor=T.border;e.currentTarget.style.color=T.text;}}>
              ⚖️ COMPARE WITH SQUAD MEMBER
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Custom Player Selector Dropdown (Dark-Mode Native & Windows Safe) ──
function PlayerSelectDropdown({ currentId, onSelect, players, accentColor, T, isOpen, onToggle, onClose }) {
  const [query, setQuery] = useState("");
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  const selectedPlayer = players.find(p => p.id === currentId) || players[0];

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        onClose();
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen, onClose]);

  const filtered = useMemo(() => {
    const list = [...players].sort((a, b) => (Number(a.jersey) || 99) - (Number(b.jersey) || 99));
    if (!query.trim()) return list;
    const q = query.toLowerCase().trim();
    return list.filter(p =>
      p.name?.toLowerCase().includes(q) ||
      String(p.jersey).includes(q) ||
      p.pos?.toLowerCase().includes(q)
    );
  }, [players, query]);

  return (
    <div ref={dropdownRef} style={{ position: "relative", width: "100%", marginBottom: 12, textAlign: "left" }}>
      <button
        type="button"
        onClick={onToggle}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 6,
          background: "#18181b",
          border: `1px solid ${isOpen ? accentColor : T.borderLight}`,
          borderRadius: 8,
          padding: "8px 10px",
          color: "#ffffff",
          fontSize: 12.5,
          cursor: "pointer",
          outline: "none",
          transition: "all 0.15s ease",
          boxShadow: isOpen ? `0 0 0 2px ${accentColor}40` : "none"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6, overflow: "hidden" }}>
          <span style={{ fontWeight: 700, color: "#ffffff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {selectedPlayer ? selectedPlayer.name : "Select"}
          </span>
          <span style={{ fontSize: 11, color: T.textDim, flexShrink: 0 }}>
            (#{selectedPlayer?.jersey})
          </span>
        </div>
        <span style={{ fontSize: 9, color: T.textDim, transform: isOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.15s ease", flexShrink: 0 }}>▼</span>
      </button>

      {isOpen && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            background: "#18181b",
            border: "1px solid #3f3f46",
            borderRadius: 10,
            boxShadow: "0 20px 45px rgba(0,0,0,0.9)",
            zIndex: 100,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            maxHeight: 250
          }}
        >
          {/* Search box */}
          <div style={{ padding: "8px", borderBottom: "1px solid #27272a", background: "#121214" }}>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search player or #"
              style={{
                width: "100%",
                background: "#27272a",
                border: "1px solid #3f3f46",
                borderRadius: 6,
                padding: "6px 8px",
                color: "#ffffff",
                fontSize: 12,
                outline: "none",
                boxSizing: "border-box"
              }}
            />
          </div>

          {/* Player list */}
          <div style={{ overflowY: "auto", flex: 1, padding: "4px", scrollbarWidth: "thin", scrollbarColor: "#52525b transparent" }}>
            {filtered.length === 0 ? (
              <div style={{ padding: "12px", textAlign: "center", fontSize: 12, color: T.textDim }}>No players found</div>
            ) : (
              filtered.map(p => {
                const isSelected = p.id === currentId;
                const posCol = POS_COLOR[p.pos] || "#3b82f6";
                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      onSelect(p.id);
                      onClose();
                    }}
                    style={{
                      padding: "8px 10px",
                      borderRadius: 6,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      background: isSelected ? `${accentColor}25` : "transparent",
                      borderLeft: isSelected ? `3px solid ${accentColor}` : "3px solid transparent",
                      color: isSelected ? "#ffffff" : "#e4e4e7",
                      fontSize: 12,
                      marginBottom: 2,
                      transition: "background 0.1s ease"
                    }}
                    onMouseEnter={e => {
                      if (!isSelected) e.currentTarget.style.background = "#27272a";
                    }}
                    onMouseLeave={e => {
                      if (!isSelected) e.currentTarget.style.background = "transparent";
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8, overflow: "hidden" }}>
                      <span style={{ fontSize: 11, color: T.textDim, width: 22, textAlign: "right", fontFamily: "'Bebas Neue',sans-serif" }}>
                        {p.jersey ? `#${p.jersey}` : "—"}
                      </span>
                      <span style={{ fontWeight: isSelected ? 700 : 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {p.name}
                      </span>
                    </div>
                    <span style={{ fontSize: 10, color: posCol, fontFamily: "'Bebas Neue',sans-serif", letterSpacing: 1, padding: "2px 6px", borderRadius: 4, background: `${posCol}18`, flexShrink: 0 }}>
                      {p.pos.slice(0, 3).toUpperCase()}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Head-to-Head Player Comparison Modal ──
function PlayerComparisonModal({ playerA: initA, playerB: initB, players, played, onClose, T = THEMES.dark, isMobile = false }) {
  const [pAId, setPAId] = useState(initA?.id || players[0]?.id);
  const [pBId, setPBId] = useState(initB?.id || players[1]?.id || players[0]?.id);
  const [openSelect, setOpenSelect] = useState(null); // 'A' | 'B' | null

  const pA = useMemo(() => players.find(p => p.id === pAId) || players[0], [players, pAId]);
  const pB = useMemo(() => players.find(p => p.id === pBId) || players[1] || players[0], [players, pBId]);

  const ovrA = useMemo(() => calcPlayerOvr(pA), [pA]);
  const ovrB = useMemo(() => calcPlayerOvr(pB), [pB]);

  const defA = (Number(pA?.blocks) || 0) + (Number(pA?.interceptions) || 0) + (Number(pA?.clearances) || 0) + ((Number(pA?.saves) || 0) * 2);
  const defB = (Number(pB?.blocks) || 0) + (Number(pB?.interceptions) || 0) + (Number(pB?.clearances) || 0) + ((Number(pB?.saves) || 0) * 2);

  const pcA = POS_COLOR[pA?.pos] || T_RED;
  const pcB = POS_COLOR[pB?.pos] || "#3b82f6";

  const metrics = [
    { label: "NAFC OVR", valA: ovrA.ovr, valB: ovrB.ovr, isRate: false },
    { label: "APPEARANCES", valA: pA?.appearances || 0, valB: pB?.appearances || 0, isRate: false },
    { label: "GOALS", valA: pA?.goals || 0, valB: pB?.goals || 0, isRate: false },
    { label: "ASSISTS", valA: pA?.assists || 0, valB: pB?.assists || 0, isRate: false },
    { label: "GOAL INVOLVEMENTS (G+A)", valA: (pA?.goals || 0) + (pA?.assists || 0), valB: (pB?.goals || 0) + (pB?.assists || 0), isRate: false },
    { label: "GOALS / MATCH", valA: ovrA.goalsPerMatch.toFixed(2), valB: ovrB.goalsPerMatch.toFixed(2), numA: ovrA.goalsPerMatch, numB: ovrB.goalsPerMatch, isRate: true },
    { label: "ASSISTS / MATCH", valA: ovrA.assistsPerMatch.toFixed(2), valB: ovrB.assistsPerMatch.toFixed(2), numA: ovrA.assistsPerMatch, numB: ovrB.assistsPerMatch, isRate: true },
    { label: "IMPACT DENSITY", valA: ovrA.impactDensity.toFixed(2), valB: ovrB.impactDensity.toFixed(2), numA: ovrA.impactDensity, numB: ovrB.impactDensity, isRate: true },
    { label: "DEFENSIVE ACTIONS", valA: defA, valB: defB, isRate: false },
    { label: "POTM MATCH AWARDS", valA: pA?.potmCount || 0, valB: pB?.potmCount || 0, isRate: false }
  ];

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: isMobile ? 8 : 16, backdropFilter: "blur(14px)" }}>
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: T.cardBg,
          border: `1px solid ${T.border}`,
          borderRadius: 20,
          width: "100%",
          maxWidth: 680,
          maxHeight: "88vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 30px 80px rgba(0,0,0,0.7)",
          overflow: "hidden"
        }}
      >
        {/* Modal Header */}
        <div style={{ padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: `1px solid ${T.borderLight}`, background: T.bg2, flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 18 }}>⚖️</span>
            <span className="bebas" style={{ fontSize: 20, color: T.text, letterSpacing: 2 }}>HEAD-TO-HEAD PLAYER COMPARISON</span>
          </div>
          <button onClick={onClose} style={{ background: T.hoverBg, border: `1px solid ${T.border}`, color: T.text, width: 34, height: 34, borderRadius: 6, cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
        </div>

        {/* Players Selector & Headers (Pinned) */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, padding: "16px 20px 14px", borderBottom: `1px solid ${T.borderLight}`, background: T.cardBg, flexShrink: 0, zIndex: 30 }}>
          {/* Player A Header */}
          <div style={{ textAlign: "center", background: T.bg2, borderRadius: 12, padding: "14px 10px", border: `1px solid ${pcA}40`, borderTop: `3px solid ${pcA}` }}>
            <PlayerSelectDropdown
              currentId={pAId}
              onSelect={id => setPAId(id)}
              players={players}
              accentColor={pcA}
              T={T}
              isOpen={openSelect === "A"}
              onToggle={() => setOpenSelect(openSelect === "A" ? null : "A")}
              onClose={() => setOpenSelect(null)}
            />
            <div style={{ width: 54, height: 54, borderRadius: "50%", margin: "0 auto 8px", overflow: "hidden", border: `2px solid ${pcA}`, background: `${pcA}15`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {pA?.photoURL ? <img src={pA.photoURL} alt={pA.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span className="bebas" style={{ fontSize: 16, color: T.textDim }}>#{pA?.jersey}</span>}
            </div>
            <div className="bebas" style={{ fontSize: isMobile ? 18 : 22, color: T.text, lineHeight: 1 }}>{pA?.name}</div>
            <div style={{ fontSize: 11, color: pcA, fontFamily: "'Bebas Neue',sans-serif", letterSpacing: 1.5, marginTop: 2 }}>
              {pA?.pos.toUpperCase()} · #{pA?.jersey}
            </div>
            <div className="bebas" style={{ fontSize: 32, color: ovrA.ovr >= 90 ? "#fbbf24" : pcA, marginTop: 4 }}>
              {ovrA.ovr} <span style={{ fontSize: 12, color: T.textDim }}>OVR</span>
            </div>
          </div>

          {/* Player B Header */}
          <div style={{ textAlign: "center", background: T.bg2, borderRadius: 12, padding: "14px 10px", border: `1px solid ${pcB}40`, borderTop: `3px solid ${pcB}` }}>
            <PlayerSelectDropdown
              currentId={pBId}
              onSelect={id => setPBId(id)}
              players={players}
              accentColor={pcB}
              T={T}
              isOpen={openSelect === "B"}
              onToggle={() => setOpenSelect(openSelect === "B" ? null : "B")}
              onClose={() => setOpenSelect(null)}
            />
            <div style={{ width: 54, height: 54, borderRadius: "50%", margin: "0 auto 8px", overflow: "hidden", border: `2px solid ${pcB}`, background: `${pcB}15`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {pB?.photoURL ? <img src={pB.photoURL} alt={pB.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span className="bebas" style={{ fontSize: 16, color: T.textDim }}>#{pB?.jersey}</span>}
            </div>
            <div className="bebas" style={{ fontSize: isMobile ? 18 : 22, color: T.text, lineHeight: 1 }}>{pB?.name}</div>
            <div style={{ fontSize: 11, color: pcB, fontFamily: "'Bebas Neue',sans-serif", letterSpacing: 1.5, marginTop: 2 }}>
              {pB?.pos.toUpperCase()} · #{pB?.jersey}
            </div>
            <div className="bebas" style={{ fontSize: 32, color: ovrB.ovr >= 90 ? "#fbbf24" : pcB, marginTop: 4 }}>
              {ovrB.ovr} <span style={{ fontSize: 12, color: T.textDim }}>OVR</span>
            </div>
          </div>
        </div>

        {/* Scrollable Stats & Form Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px 32px", scrollbarWidth: "thin", scrollbarColor: "#52525b transparent" }}>
          {/* Comparison Rows */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {metrics.map(m => {
              const valA = m.isRate ? m.numA : Number(m.valA);
              const valB = m.isRate ? m.numB : Number(m.valB);
              const isWinnerA = valA > valB;
              const isWinnerB = valB > valA;
              const isTie = valA === valB;

              return (
                <div key={m.label} style={{ background: T.bg2, borderRadius: 8, padding: "10px 14px", border: `1px solid ${T.borderLight}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <span className="bebas" style={{ fontSize: 18, color: isWinnerA ? "#22c55e" : isTie ? T.text : T.textDim }}>
                      {m.valA} {isWinnerA ? "★" : ""}
                    </span>
                    <span style={{ fontSize: 11, fontFamily: "'Bebas Neue',sans-serif", letterSpacing: 1.5, color: T.textDim, textAlign: "center" }}>
                      {m.label}
                    </span>
                    <span className="bebas" style={{ fontSize: 18, color: isWinnerB ? "#22c55e" : isTie ? T.text : T.textDim }}>
                      {isWinnerB ? "★" : ""} {m.valB}
                    </span>
                  </div>

                  <div style={{ display: "flex", height: 6, borderRadius: 3, overflow: "hidden", background: "rgba(255,255,255,0.06)", gap: 2 }}>
                    <div style={{ flex: Math.max(0.01, valA), background: isWinnerA ? pcA : "rgba(255,255,255,0.2)", borderRadius: "3px 0 0 3px", transition: "all 0.3s" }} />
                    <div style={{ flex: Math.max(0.01, valB), background: isWinnerB ? pcB : "rgba(255,255,255,0.2)", borderRadius: "0 3px 3px 0", transition: "all 0.3s" }} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Form Guide Comparison */}
          <div style={{ marginTop: 24, paddingBottom: 12 }}>
            <div style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 13, letterSpacing: 2, color: T.textDim, marginBottom: 12 }}>
              RECENT FORM COMPARISON (LAST 5 MATCHES)
            </div>
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 12 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: T.text, marginBottom: 6 }}>{pA?.name}</div>
                <PlayerFormGuide player={pA} played={played} T={T} isMobile={isMobile} />
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: T.text, marginBottom: 6 }}>{pB?.name}</div>
                <PlayerFormGuide player={pB} played={played} T={T} isMobile={isMobile} />
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

// ── Player of the Month Scoring Rules Modal ──
function PotmRulesModal({ onClose, T = THEMES.dark, isMobile = false }) {
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: isMobile ? 10 : 16, backdropFilter: "blur(14px)" }}>
      <div onClick={e => e.stopPropagation()} style={{ background: T.cardBg, border: `1px solid ${T.border}`, borderRadius: 20, width: "100%", maxWidth: 560, maxHeight: "90vh", display: "flex", flexDirection: "column", boxShadow: "0 30px 80px rgba(0,0,0,0.7)", overflow: "hidden" }}>
        
        {/* Header */}
        <div style={{ padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: `1px solid ${T.borderLight}`, background: T.bg2, flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 20 }}>⚖️</span>
            <div>
              <div className="bebas" style={{ fontSize: 19, color: T.text, letterSpacing: 1.5, lineHeight: 1 }}>PLAYER OF THE MONTH FORMULA</div>
              <div style={{ fontSize: 11, color: T.textDim, fontFamily: "'Bebas Neue',sans-serif", letterSpacing: 1, marginTop: 2 }}>OPTA & FPL CALIBRATED CLUB SCORING</div>
            </div>
          </div>
          <button onClick={onClose} style={{ background: T.hoverBg, border: `1px solid ${T.border}`, color: T.text, width: 34, height: 34, borderRadius: 6, cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: "auto", padding: "18px 20px 24px", scrollbarWidth: "thin", scrollbarColor: "#52525b transparent" }}>
          
          <div style={{ background: "rgba(217,119,6,0.08)", border: "1px solid rgba(217,119,6,0.3)", borderRadius: 10, padding: "12px 14px", marginBottom: 16, fontSize: 13, lineHeight: 1.45, color: T.text }}>
            <strong style={{ color: T_GOLD }}>Why This System Exists:</strong> To ensure complete dressing-room fairness. High-scoring forwards, playmaking midfielders, and clean-sheet defenders all have a legitimate, earned pathway to Player of the Month.
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
            {[
              {
                icon: "⭐",
                title: "MATCHDAY POTM",
                pts: "+5.0 PTS",
                col: "#fbbf24",
                desc: "Voted by the team majority in the post-match huddle. Honors game-winning clutch performances for any position (DEF, MID, FWD, GK)."
              },
              {
                icon: "⚽",
                title: "GOAL",
                pts: "+2.5 PTS",
                col: T_RED,
                desc: "Clinical finishing and decisive scoring output on the scoresheet."
              },
              {
                icon: "🅰️",
                title: "ASSIST",
                pts: "+2.0 PTS",
                col: "#38bdf8",
                desc: "Vision, key passing, and direct goal creation."
              },
              {
                icon: "🛡️",
                title: "DEFENSIVE ACTION",
                pts: "+0.20 PTS",
                col: "#22c55e",
                desc: "Blocks, interceptions, and clearances. All positions earn baseline credit for pressing & tracking, while defenders & DMs earn higher volume."
              },
              {
                icon: "🏟️",
                title: "MATCH APPEARANCE",
                pts: "+0.3 PTS",
                col: "#a1a1aa",
                desc: "Team commitment, consistency, and reliability."
              }
            ].map(r => (
              <div key={r.title} style={{ background: T.bg2, border: `1px solid ${T.borderLight}`, borderRadius: 10, padding: "11px 14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 16 }}>{r.icon}</span>
                    <span className="bebas" style={{ fontSize: 16, color: T.text, letterSpacing: 1 }}>{r.title}</span>
                  </div>
                  <span className="bebas" style={{ fontSize: 16, color: r.col, letterSpacing: 1 }}>{r.pts}</span>
                </div>
                <div style={{ fontSize: 12, color: T.textDim, lineHeight: 1.4, paddingLeft: 24 }}>{r.desc}</div>
              </div>
            ))}
          </div>

          {/* Tie Breaker & Principle */}
          <div style={{ background: T.bg2, border: `1px solid ${T.borderLight}`, borderRadius: 10, padding: "12px 14px", borderLeft: `3px solid #3b82f6` }}>
            <div className="bebas" style={{ fontSize: 14, color: "#3b82f6", letterSpacing: 1.5, marginBottom: 4 }}>⚖️ OFFICIAL TIE-BREAKER RULE</div>
            <div style={{ fontSize: 12.5, color: T.textDim, lineHeight: 1.45 }}>
              If two players finish the month with tied points, the award goes to the player with the <strong>most Matchday POTM awards</strong> (rewarding peak match-winning quality), followed by total Goal Involvements (G+A).
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}

// ── Out-of-the-Box Clean Leaderboard Showcase (Podium + Category Switcher) ──
function LeaderboardShowcase({ boards, T, isMobile, onSelectPlayer }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [expanded, setExpanded] = useState(false);

  const safeIdx = activeIdx < boards.length ? activeIdx : 0;
  const board = boards[safeIdx] || boards[0];
  if (!board) return null;

  const list = board.sorted || [];
  const podium = list.slice(0, 3);
  const rest = list.slice(3);
  const visibleRest = expanded ? rest : rest.slice(0, 7);

  const rankMeta = [
    { label: "1ST", accent: board.color, badgeBg: board.color, bg: `${board.color}12`, border: `${board.color}45`, topBorder: board.color },
    { label: "2ND", accent: "#71717a", badgeBg: "#52525b", bg: T.cardBg, border: T.border, topBorder: T.border },
    { label: "3RD", accent: "#71717a", badgeBg: "#3f3f46", bg: T.cardBg, border: T.border, topBorder: T.border }
  ];

  return (
    <div>
      {/* Clean Category Pill Switcher */}
      <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:20 }}>
        {boards.map((b, idx) => {
          const isAct = idx === safeIdx;
          return (
            <button
              key={b.key || b.title}
              onClick={() => { setActiveIdx(idx); setExpanded(false); }}
              className="bebas"
              style={{
                display:"inline-flex", alignItems:"center", gap:7,
                background: isAct ? b.color : T.cardBg,
                color: isAct ? "#fff" : T.textMuted,
                border: `1px solid ${isAct ? b.color : T.border}`,
                borderRadius: 30,
                padding: isMobile ? "8px 14px" : "9px 18px",
                fontSize: isMobile ? 13 : 14,
                letterSpacing: 1.5,
                cursor: "pointer",
                outline: "none",
                transition: "all 0.2s ease"
              }}
            >
              <span>{b.icon}</span>
              <span>{b.shortTitle || b.title}</span>
              <span style={{ opacity: isAct ? 0.85 : 0.45, fontSize: 11 }}>({b.sorted.length})</span>
            </button>
          );
        })}
      </div>

      {list.length === 0 ? (
        <div style={{ background:T.cardBg, border:`1px solid ${T.border}`, borderRadius:16, padding:"48px 20px", textAlign:"center", color:T.textDim, fontSize:15 }}>
          {board.emptyMsg}
        </div>
      ) : (
        <>
          {/* Top 3 Podium Cards */}
          <div style={{ display:"grid", gridTemplateColumns: isMobile ? "1fr" : `repeat(${Math.min(3, podium.length)}, 1fr)`, gap: isMobile ? 10 : 14, marginBottom: rest.length > 0 ? 16 : 0 }}>
            {podium.map((p, idx) => {
              const rm = rankMeta[idx];
              const val = board.renderValue(p);
              const sub = board.subValue ? board.subValue(p) : null;
              return (
                <div
                  key={p.id}
                  onClick={() => onSelectPlayer(p)}
                  style={{
                    background: rm.bg,
                    border: `1px solid ${rm.border}`,
                    borderTop: `3px solid ${rm.topBorder}`,
                    borderRadius: 16,
                    padding: isMobile ? "16px" : "20px 22px",
                    cursor: "pointer",
                    transition: "transform 0.2s ease, border-color 0.2s ease",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 14
                  }}
                  onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-3px)"; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = "none"; }}
                >
                  <div style={{ display:"flex", alignItems:"center", gap:14, minWidth:0 }}>
                    <div style={{ position:"relative", flexShrink:0 }}>
                      <div style={{ width: isMobile ? 48 : 56, height: isMobile ? 48 : 56, borderRadius:"50%", background:T.bg2, border:`2px solid ${rm.accent}`, overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"center" }}>
                        {p.photoURL ? (
                          <img src={p.photoURL} alt={p.name} loading="lazy" decoding="async" style={{ width:"100%", height:"100%", objectFit:"cover", objectPosition: getPhotoPos(p, "center 35%") }} />
                        ) : (
                          <span className="bebas" style={{ fontSize:16, color:T.textDim }}>{p.jersey ? `#${p.jersey}` : "—"}</span>
                        )}
                      </div>
                      <span className="bebas" style={{ position:"absolute", bottom:-4, right:-4, background:rm.badgeBg, color:"#fff", fontSize:10, letterSpacing:1, padding:"1px 6px", borderRadius:10, border:`2px solid ${T.cardBg}` }}>
                        {rm.label}
                      </span>
                    </div>
                    <div style={{ minWidth:0 }}>
                      <div style={{ fontWeight:700, fontSize: isMobile ? 16 : 18, color:T.text, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                        {p.name}
                      </div>
                      <div style={{ fontSize:11, color:T.textDim, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5, marginTop:2, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                        {p.pos.toUpperCase()}{p.jersey ? ` · #${p.jersey}` : ""}
                      </div>
                      {sub && (
                        <div style={{ fontSize:11, color:T.textMuted, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1, marginTop:4, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                          {sub}
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ textAlign:"right", flexShrink:0 }}>
                    <div className="bebas" style={{ fontSize: isMobile ? 38 : 44, color: idx === 0 ? board.color : T.text, lineHeight:0.95 }}>
                      {val}
                    </div>
                    <div style={{ fontSize:10, color:T.textDim, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5, marginTop:2 }}>
                      {board.unitLabel || "TOTAL"}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Remaining Ranks: Clean Apple-Style Hairline List */}
          {rest.length > 0 && (
            <div style={{ background:T.cardBg, border:`1px solid ${T.border}`, borderRadius:16, padding:"4px 18px" }}>
              {visibleRest.map((p, i) => {
                const rank = i + 4;
                const val = board.renderValue(p);
                const sub = board.subValue ? board.subValue(p) : null;
                return (
                  <div
                    key={p.id}
                    onClick={() => onSelectPlayer(p)}
                    style={{
                      display:"flex",
                      alignItems:"center",
                      justifyContent:"space-between",
                      gap:12,
                      padding:"12px 4px",
                      borderBottom: i < visibleRest.length - 1 ? `1px solid ${T.borderLight}` : "none",
                      cursor:"pointer",
                      transition:"opacity 0.15s ease"
                    }}
                    onMouseEnter={e => { e.currentTarget.style.opacity = "0.75"; }}
                    onMouseLeave={e => { e.currentTarget.style.opacity = "1"; }}
                  >
                    <div style={{ display:"flex", alignItems:"center", gap:12, minWidth:0 }}>
                      <span className="bebas" style={{ width:24, textAlign:"center", fontSize:16, color:T.textDim, flexShrink:0 }}>{rank}</span>
                      <div style={{ width:34, height:34, borderRadius:"50%", background:T.bg2, overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                        {p.photoURL ? (
                          <img src={p.photoURL} alt={p.name} loading="lazy" decoding="async" style={{ width:"100%", height:"100%", objectFit:"cover", objectPosition: getPhotoPos(p, "center 35%") }} />
                        ) : (
                          <span className="bebas" style={{ fontSize:11, color:T.textDim }}>{p.jersey ? `#${p.jersey}` : "—"}</span>
                        )}
                      </div>
                      <div style={{ minWidth:0 }}>
                        <div style={{ fontWeight:600, fontSize:15, color:T.text, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{p.name}</div>
                        <div style={{ fontSize:11, color:T.textDim, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                          {p.pos.slice(0,3).toUpperCase()}{sub ? ` · ${sub}` : ""}
                        </div>
                      </div>
                    </div>
                    <div className="bebas" style={{ fontSize:26, color:T.textMuted, lineHeight:1, flexShrink:0 }}>
                      {val}
                    </div>
                  </div>
                );
              })}

              {rest.length > 7 && (
                <button
                  onClick={() => setExpanded(e => !e)}
                  className="bebas"
                  style={{
                    width:"100%",
                    background:"transparent",
                    border:"none",
                    borderTop:`1px solid ${T.borderLight}`,
                    color:T.textDim,
                    padding:"12px 0",
                    fontSize:13,
                    letterSpacing:2,
                    cursor:"pointer"
                  }}
                >
                  {expanded ? "SHOW LESS ↑" : `VIEW ALL ${list.length} PLAYERS ↓`}
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function AppShell() {
  const { user, loading, logout } = useAuth();
  const [pg, setPg] = useState("Home");
  const [compareModal, setCompareModal] = useState(null);
  const [showPotmRules, setShowPotmRules] = useState(false);
  const [showWrapped, setShowWrapped] = useState(false);
  const [season, setSeason] = useState(() => (new Date().getFullYear() >= 2027 ? "2027" : "2026"));
  const kitId = season === "2027" ? "volt" : season === "ALL" ? "alltime" : "red2026";
  const kit = KIT_THEMES[kitId] || KIT_THEMES.red2026;
  // Dynamically retheme all AppShell accents with the active season (2026 Red ↔ 2027 Volt)
  const T_RED = kit.primary; // eslint-disable-line no-shadow
  const [sLgn, setSLgn] = useState(false);
  const [aVw, setAVw] = useState(false);
  const [sel, setSel] = useState(null);
  const [selMatch, setSelMatch] = useState(null);
  const [selStatPlayer, setSelStatPlayer] = useState(null);
  const [pFltr, setPFltr] = useState("All");
  const [statTab, setStatTab] = useState("season");
  const [selMonth, setSelMonth] = useState("");
  const [srch, setSrch] = useState("");
  const [lightbox, setLightbox] = useState(null);
  const [plrs, setPlrs] = useState([]);
  const [mtchs, setMtchs] = useState([]);
  const [plrsLoaded, setPlrsLoaded] = useState(false);
  const [mtchsLoaded, setMtchsLoaded] = useState(false);
  const [flippedCards, setFlippedCards] = useState({});
  const [gal, setGal] = useState([]);
  const [newsList, setNewsList] = useState(DEFAULT_ANNOUNCEMENTS);
  const [newsFltr, setNewsFltr] = useState("All");
  const [heroURL, setHeroURL] = useState(HUDDLE_DEFAULT);
  const [mobileNav, setMobileNav] = useState(false);
  
  const [themeMode, setThemeMode] = useState(() => {
    try {
      return localStorage.getItem("nafc_theme") || "dark";
    } catch (e) {
      return "dark";
    }
  });

  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", themeMode === "dark" ? "#060606" : "#f5f5f5");
  }, [themeMode, kitId]);

  const toggleTheme = () => {
    setThemeMode((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      try {
        localStorage.setItem("nafc_theme", next);
      } catch (e) {}
      return next;
    });
  };

  const T = THEMES[themeMode] || THEMES.dark;

  const heroRef = useRef(null);
  const w = useWindowWidth();
  const isMobile = w < 768;
  const isTablet = w >= 768 && w < 1024;

  useEffect(() => {
    const uP = onSnapshot(collection(db,"players"), s => {
      setPlrs(s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(Number(a.jersey)||99)-(Number(b.jersey)||99)));
      setPlrsLoaded(true);
    });
    const uM = onSnapshot(query(collection(db,"matches"),orderBy("date","desc")), s => {
      setMtchs(s.docs.map(d=>({id:d.id,...d.data()})));
      setMtchsLoaded(true);
    });
    const uG = onSnapshot(query(collection(db,"gallery"),orderBy("createdAt","desc")), s => setGal(s.docs.map(d=>({id:d.id,...d.data()}))));
    const uS = onSnapshot(doc(db,"siteSettings","heroImage"), snap => {
      if (snap.exists() && snap.data().url) setHeroURL(snap.data().url);
      else setHeroURL(HUDDLE_DEFAULT);
    });
    const uA = onSnapshot(query(collection(db,"announcements"),orderBy("date","desc")), s => {
      setNewsList(s.docs.map(d=>({id:d.id,...d.data()})));
    });
    return () => { uP(); uM(); uG(); uS(); uA(); };
  }, []);

  useEffect(() => {
    if (sel) window.scrollTo(0, 0);
  }, [sel]);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || pg !== "Home" || isMobile) return;
    const onScroll = () => { hero.style.transform = `translateY(${window.scrollY * 0.25}px)`; };
    window.addEventListener("scroll", onScroll, { passive:true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pg, isMobile]);

  const { upc, played, wins, losses, draws } = useMemo(() => {
    const td = new Date(); td.setHours(0,0,0,0);
    const _upc = mtchs.filter(m=>m.result==="upcoming"&&new Date(m.date)>=td).sort((a,b)=>a.date>b.date?1:-1);
    const _played = mtchs.filter(m=>m.result!=="upcoming");
    return {
      upc: _upc,
      played: _played,
      lastM: _played[0],
      wins: _played.filter(m=>m.result==="W").length,
      losses: _played.filter(m=>m.result==="L").length,
      draws: _played.filter(m=>m.result==="D").length
    };
  }, [mtchs]);

  const fPlrs = useMemo(() => plrs.filter(p=>(pFltr==="All"||p.pos===pFltr)&&p.name.toLowerCase().includes(srch.toLowerCase())), [plrs, pFltr, srch]);

  // ── Monthly Stats Aggregation (Memoized) ──
  const availableMonths = useMemo(() => Array.from(
    new Set(
      played
        .map(m => (m.date ? String(m.date).slice(0, 7) : null))
        .filter(Boolean)
    )
  ).sort((a, b) => b.localeCompare(a)), [played]);

  const activeMonth = selMonth || (availableMonths[0] || new Date().toISOString().slice(0, 7));

  const getMonthLabel = (ym) => {
    if (!ym) return "";
    const parts = ym.split("-");
    if (parts.length < 2) return ym;
    const year = Number(parts[0]);
    const month = Number(parts[1]) - 1;
    const d = new Date(year, month, 1);
    return isNaN(d.getTime()) ? ym : d.toLocaleString("en-US", { month: "long", year: "numeric" }).toUpperCase();
  };

  const { monthWins, monthLosses, monthDraws, monthGoalsCount, playerMonthlyStats, topScorerMonth, topAssistMonth } = useMemo(() => {
    const monthMatches = played.filter(m => m.date && String(m.date).startsWith(activeMonth));
    const mWins = monthMatches.filter(m => m.result === "W").length;
    const mLosses = monthMatches.filter(m => m.result === "L").length;
    const mDraws = monthMatches.filter(m => m.result === "D").length;
    const mGoals = monthMatches.reduce((a, m) => a + (Number(m.nafcScore) || 0), 0);

    const pStats = plrs.map(p => {
      let goals = 0, assists = 0, appearances = 0, blocks = 0, interceptions = 0, clearances = 0, potmCount = 0;
      const pNameLower = p.name ? p.name.toLowerCase() : "";

      monthMatches.forEach(m => {
        const playedMatch =
          (m.ap && m.ap.includes(p.id)) ||
          (m.appearances && m.appearances.includes(p.id)) ||
          (m.scorers && m.scorers.some(s => (typeof s === "object" ? s.id === p.id || s.name === p.name : s === p.name))) ||
          (m.assisters && m.assisters.some(a => (typeof a === "object" ? a.id === p.id || a.name === p.name : a === p.name))) ||
          (m.defensiveActions && m.defensiveActions.some(d => (typeof d === "object" ? d.id === p.id || d.name === p.name : d === p.name))) ||
          (m.potm && (typeof m.potm === "object" ? m.potm.id === p.id || m.potm.name === p.name : m.potm === p.name));

        if (playedMatch) appearances += 1;

        if (m.scorers) {
          m.scorers.forEach(s => {
            if (typeof s === "object") {
              if (s.id === p.id || s.name === p.name) goals += Number(s.goals) || 1;
            } else if (s === p.name) goals += 1;
          });
        }

        if (m.assisters) {
          m.assisters.forEach(a => {
            if (typeof a === "object") {
              if (a.id === p.id || a.name === p.name) assists += Number(a.assists) || 1;
            } else if (a === p.name) assists += 1;
          });
        }

        if (m.defensiveActions) {
          m.defensiveActions.forEach(d => {
            if (typeof d === "object" && (d.id === p.id || d.name === p.name)) {
              blocks += Number(d.blocks) || 0;
              interceptions += Number(d.interceptions) || 0;
              clearances += Number(d.clearances) || 0;
            }
          });
        }

        if (m.potm) {
          const potmId = typeof m.potm === "object" ? m.potm.id : null;
          const potmName = typeof m.potm === "object" ? m.potm.name : m.potm;
          if (p.id === potmId || (potmName && pNameLower && pNameLower === String(potmName).toLowerCase())) {
            potmCount += 1;
          }
        }
      });

      const monthDefActions = blocks + interceptions + clearances;
      return {
        ...p,
        monthGoals: goals,
        monthAssists: assists,
        monthBlocks: blocks,
        monthInterceptions: interceptions,
        monthClearances: clearances,
        monthDefActions,
        monthAppearances: appearances,
        monthContributions: goals + assists,
        monthPotmCount: potmCount,
        monthScore: (potmCount * 5.0) + (goals * 2.5) + (assists * 2.0) + (monthDefActions * 0.2) + (appearances * 0.3)
      };
    });

    const _topScorerMonth = [...pStats].sort((a,b) => (b.monthGoals||0) - (a.monthGoals||0) || (b.monthAssists||0) - (a.monthAssists||0))[0];
    const _topAssistMonth = [...pStats].sort((a,b) => (b.monthAssists||0) - (a.monthAssists||0) || (b.monthGoals||0) - (a.monthGoals||0))[0];

    return {
      monthWins: mWins,
      monthLosses: mLosses,
      monthDraws: mDraws,
      monthGoalsCount: mGoals,
      playerMonthlyStats: pStats,
      topScorerMonth: _topScorerMonth,
      topAssistMonth: _topAssistMonth
    };
  }, [played, plrs, activeMonth]);

  // ── Auto-Calculate Player of the Month (POTMonth) Winners across all months (Memoized) ──
  const monthlyWinners = useMemo(() => {
    const allHistoricalMonths = Array.from(new Set(played.filter(m => m.date && m.date.length >= 7).map(m => m.date.slice(0, 7)))).sort().reverse();
    return allHistoricalMonths.map(ym => {
      const mMatches = played.filter(m => m.date && String(m.date).startsWith(ym));
      if (mMatches.length === 0) return null;

      const stats = plrs.map(p => {
        let g = 0, a = 0, apps = 0, def = 0, potm = 0;
        const pNameLower = p.name ? p.name.toLowerCase() : "";

        mMatches.forEach(m => {
          const playedMatch =
            (m.ap && m.ap.includes(p.id)) ||
            (m.appearances && m.appearances.includes(p.id)) ||
            (m.scorers && m.scorers.some(s => (typeof s === "object" ? s.id === p.id || s.name === p.name : s === p.name))) ||
            (m.assisters && m.assisters.some(as => (typeof as === "object" ? as.id === p.id || as.name === p.name : as === p.name))) ||
            (m.defensiveActions && m.defensiveActions.some(d => (typeof d === "object" ? d.id === p.id || d.name === p.name : d === p.name))) ||
            (m.potm && (typeof m.potm === "object" ? m.potm.id === p.id || m.potm.name === p.name : m.potm === p.name));

          if (playedMatch) apps++;

          if (m.scorers) {
            m.scorers.forEach(s => {
              if (typeof s === "object") {
                if (s.id === p.id || s.name === p.name) g += Number(s.goals) || 1;
              } else if (s === p.name) g++;
            });
          }
          if (m.assisters) {
            m.assisters.forEach(as => {
              if (typeof as === "object") {
                if (as.id === p.id || as.name === p.name) a += Number(as.assists) || 1;
              } else if (as === p.name) a++;
            });
          }
          if (m.defensiveActions) {
            m.defensiveActions.forEach(d => {
              if (typeof d === "object" && (d.id === p.id || d.name === p.name)) {
                def += (Number(d.blocks)||0) + (Number(d.interceptions)||0) + (Number(d.clearances)||0);
              }
            });
          }
          if (m.potm) {
            const potmId = typeof m.potm === "object" ? m.potm.id : null;
            const potmName = typeof m.potm === "object" ? m.potm.name : m.potm;
            if (p.id === potmId || (potmName && pNameLower && pNameLower === String(potmName).toLowerCase())) {
              potm++;
            }
          }
        });

        return {
          id: p.id, name: p.name, jersey: p.jersey, pos: p.pos,
          photoURL: p.photoURL, photoPosition: p.photoPosition,
          goals: g, assists: a, contributions: g + a, defActions: def,
          potmCount: potm, appearances: apps,
          score: (potm * 5.0) + (g * 2.5) + (a * 2.0) + (def * 0.2) + (apps * 0.3)
        };
      });

      const activePlayers = stats.filter(s => s.contributions > 0 || s.potmCount > 0 || s.defActions > 0 || s.appearances > 0);
      activePlayers.sort((x, y) => y.score - x.score || y.potmCount - x.potmCount || y.contributions - x.contributions || y.goals - x.goals);

      const winner = activePlayers[0];
      if (winner && (winner.contributions > 0 || winner.potmCount > 0 || winner.appearances > 0)) {
        return {
          ym,
          monthLabel: getMonthLabel(ym),
          winnerId: winner.id,
          winnerName: winner.name,
          jersey: winner.jersey,
          pos: winner.pos,
          photoURL: winner.photoURL,
          photoPosition: winner.photoPosition,
          goals: winner.goals,
          assists: winner.assists,
          defActions: winner.defActions,
          potmCount: winner.potmCount,
          appearances: winner.appearances
        };
      }
      return null;
    }).filter(Boolean);
  }, [played, plrs]);

  const topPerformerMonth = useMemo(() => {
    const activeMonthWinner = monthlyWinners.find(w => w.ym === activeMonth);
    return activeMonthWinner
      ? (playerMonthlyStats.find(p => p.id === activeMonthWinner.winnerId) || activeMonthWinner)
      : [...playerMonthlyStats].filter(p => (p.monthScore || 0) > 0 || (p.monthAppearances || 0) > 0)
          .sort((a, b) => (b.monthScore || 0) - (a.monthScore || 0))[0];
  }, [monthlyWinners, activeMonth, playerMonthlyStats]);

  const getPlayerPotMonthAwards = (playerId, playerName) => {
    return monthlyWinners.filter(w => w.winnerId === playerId || (playerName && w.winnerName && w.winnerName.toLowerCase() === playerName.toLowerCase()));
  };

  const plrsWithPotMonth = useMemo(() => plrs.map(p => {
    const awards = monthlyWinners.filter(w => w.winnerId === p.id || (p.name && w.winnerName && w.winnerName.toLowerCase() === p.name.toLowerCase()));
    return {
      ...p,
      potMonthCount: awards.length,
      potMonthAwards: awards
    };
  }), [plrs, monthlyWinners]);

  const go = p => { setPg(p); setSel(null); setSrch(""); setMobileNav(false); window.scrollTo(0,0); };

  // Responsive padding
  const px = isMobile ? "16px" : isTablet ? "28px" : "56px";

  if (loading) return (
    <div style={{ height:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:T.bg }}>
      <div style={{ textAlign:"center" }}>
        <img src={LOGO} alt="" style={{ width:60, animation:"spin 1.2s linear infinite" }} />
        <div style={{ color:T_RED, fontFamily:"'Bebas Neue',sans-serif", fontSize:13, letterSpacing:5, marginTop:16 }}>LOADING</div>
      </div>
    </div>
  );
  if (aVw) return <AdminDashboard onBack={() => setAVw(false)} />;

  return (
    <div style={{ fontFamily:"'DM Sans',sans-serif", background:T.bg, minHeight:"100vh", color:T.text, fontSize:"15px", overflowX:"hidden", transition:"background 0.25s ease, color 0.25s ease" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@300;400;500;600;700&display=swap');
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
        html{-webkit-text-size-adjust:100%;}
        ::-webkit-scrollbar{width:4px;}
        ::-webkit-scrollbar-track{background:${T.bg2};}
        ::-webkit-scrollbar-thumb{background:${kit.primary};border-radius:2px;}
        .bebas{font-family:'Bebas Neue',sans-serif;letter-spacing:2px;}
        button,a,.pcard-wrap,.fx-timeline-card,.gal-item,.nav-link,.lb-row{-webkit-tap-highlight-color:transparent;}
        @keyframes spin{to{transform:rotate(360deg);}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(24px);}to{opacity:1;transform:translateY(0);}}
        @keyframes slideIn{from{opacity:0;transform:translateX(-24px);}to{opacity:1;transform:translateX(0);}}
        @keyframes slideInRight{from{transform:translateX(100%);}to{transform:translateX(0);}}
        @keyframes shimmer{0%{background-position:200% 0;}100%{background-position:-200% 0;}}
        @keyframes pageEnter{from{opacity:0;transform:translateY(16px);}to{opacity:1;transform:translateY(0);}}
        .page-transition{animation:pageEnter 0.4s ease-out both;}
        .nav-link{position:relative;cursor:pointer;font-family:'Bebas Neue',sans-serif;letter-spacing:2.5px;font-size:16px;color:${T.textMuted};transition:color 0.3s;padding:4px 0;}
        .nav-link::after{content:'';position:absolute;bottom:-2px;left:0;width:0;height:2px;background:${kit.primary};transition:width 0.3s ease;}
        .nav-link:hover{color:${T.text};}
        .nav-link:hover::after,.nav-link.active::after{width:100%;}
        .nav-link.active{color:${T.text};}
        .pcard-wrap{perspective:1000px;cursor:pointer;}
        .pcard-inner{position:relative;width:100%;height:100%;transform-style:preserve-3d;transition:transform 0.6s cubic-bezier(0.16,1,0.3,1);}
        .pcard-wrap.flipped .pcard-inner{transform:rotateY(180deg);}
        @media(hover:hover){.pcard-wrap:hover .pcard-inner{transform:rotateY(180deg);}}
        .pcard-front,.pcard-back{backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:16px;overflow:hidden;}
        .pcard-back{position:absolute;inset:0;transform:rotateY(180deg);display:flex;flex-direction:column;justify-content:space-between;}
        .pcard{position:relative;cursor:pointer;overflow:hidden;border-radius:16px;background:${T.cardBg};border:1px solid ${T.border};box-shadow:0 4px 20px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.08);transition:transform 0.4s cubic-bezier(0.16,1,0.3,1),border-color 0.3s,box-shadow 0.4s;}
        .pcard::before{content:'';position:absolute;top:0;left:-100%;width:60%;height:100%;background:linear-gradient(90deg,transparent,rgba(255,255,255,0.09),transparent);transform:skewX(-20deg);transition:left 0.75s ease;pointer-events:none;z-index:5;}
        .pcard-wrap:hover .pcard::before{left:160%;}
        .pcard:hover .pcard-glow{opacity:1;}
        .pcard-glow{position:absolute;bottom:0;left:0;right:0;height:3px;background:linear-gradient(to right,${kit.primary},${kit.accent},${kit.primary});opacity:0;transition:opacity 0.3s;}
        .stat-card{background:${kitId==="volt"?(themeMode==="dark"?"linear-gradient(155deg, rgba(22,30,16,0.92) 0%, rgba(12,16,10,0.95) 100%)":"linear-gradient(155deg, #f4fce3 0%, #ffffff 100%)"):T.cardBg};border:1px solid ${kitId==="volt"?(themeMode==="dark"?"rgba(132,204,22,0.22)":"rgba(101,163,13,0.32)"):T.border};border-radius:${kitId==="volt"?"20px":"16px"};overflow:hidden;transition:border-color 0.25s,transform 0.25s,box-shadow 0.25s;box-shadow:${kitId==="volt"?(themeMode==="dark"?"0 10px 28px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.09)":"0 8px 28px rgba(101,163,13,0.12), inset 0 1px 0 rgba(255,255,255,0.8)"):"0 2px 12px rgba(0,0,0,0.2)"};}
        .stat-card:hover{border-color:${kit.primary}66;transform:translateY(-3px);box-shadow:0 12px 40px ${kit.glow};}
        .gal-item{break-inside:avoid;margin-bottom:6px;cursor:zoom-in;position:relative;border-radius:6px;overflow:hidden;background:${T.subtleBg};min-height:120px;content-visibility:auto;contain-intrinsic-size:0 220px;}
        .gal-item img{width:100%;display:block;transition:transform 0.4s cubic-bezier(0.23,1,0.32,1);}
        .gal-item:hover img{transform:scale(1.05);}
        .gal-item .ov{position:absolute;inset:0;background:linear-gradient(to top,${kit.primary}b3 0%,transparent 55%);opacity:0;transition:opacity 0.3s;display:flex;align-items:flex-end;padding:12px;}
        .gal-item:hover .ov{opacity:1;}
        .btn-red{background:${kit.primary};color:${kitId==="red2026"?"white":"#0a0a0a"};border:none;cursor:pointer;font-family:'Bebas Neue',sans-serif;letter-spacing:2.5px;font-size:14px;transition:all 0.2s;}
        .btn-red:hover{background:${kit.primaryDark};box-shadow:0 6px 24px ${kit.glow};transform:translateY(-1px);}
        .btn-outline{background:transparent;color:${T.text};cursor:pointer;font-family:'Bebas Neue',sans-serif;letter-spacing:2.5px;font-size:14px;border:2px solid ${T.border};transition:all 0.2s;}
        .btn-outline:hover{border-color:${T.text};background:${T.hoverBg};}
        .section-label{font-family:'Bebas Neue',sans-serif;letter-spacing:3.5px;font-size:13px;color:${kit.primary};}
        .lb-row{display:flex;justify-content:space-between;align-items:center;padding:10px 8px;border-bottom:1px solid ${T.borderLight};cursor:pointer;transition:all 0.2s;border-radius:8px;}
        .lb-row:hover{background:${T.hoverBg};}
        .lb-row:last-child{border-bottom:none;}
        .profile-stat-box{background:${T.cardBg};border:1px solid ${T.border};border-radius:14px;padding:20px 14px;text-align:center;transition:all 0.25s;box-shadow:0 2px 8px rgba(0,0,0,0.15);}
        .profile-stat-box:hover{background:${T.bg2};border-color:rgba(232,0,45,0.45);transform:translateY(-2px);}
        .fx-timeline-card{background:${kitId==="volt"?(themeMode==="dark"?"linear-gradient(155deg, rgba(22,30,16,0.92) 0%, rgba(12,16,10,0.95) 100%)":"linear-gradient(155deg, #f4fce3 0%, #ffffff 100%)"):T.cardBg};border-radius:${kitId==="volt"?"18px":"16px"};overflow:hidden;cursor:pointer;transition:transform 0.25s cubic-bezier(0.23,1,0.32,1),box-shadow 0.25s,border-color 0.25s;box-shadow:${kitId==="volt"?(themeMode==="dark"?"0 8px 24px rgba(0,0,0,0.38), inset 0 1px 0 rgba(255,255,255,0.08)":"0 6px 20px rgba(101,163,13,0.10), inset 0 1px 0 rgba(255,255,255,0.8)"):"0 2px 12px rgba(0,0,0,0.15)"};border:1px solid ${kitId==="volt"?(themeMode==="dark"?"rgba(132,204,22,0.2)":"rgba(101,163,13,0.28)"):T.border};content-visibility:auto;contain-intrinsic-size:0 120px;}
        .fx-timeline-card:hover{transform:translateY(-4px);box-shadow:0 20px 60px ${kit.glow};border-color:${kit.primary}80;}
        .mobile-nav-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.65);z-index:190;backdrop-filter:blur(4px);}
        .mobile-nav-drawer{position:fixed;top:0;right:0;bottom:0;width:280px;background:${T.cardBg};border-left:1px solid ${T.border};z-index:191;padding:24px;display:flex;flex-direction:column;gap:8px;box-shadow:-8px 0 40px rgba(0,0,0,0.5);animation:slideInRight 0.3s ease;}
        .player-profile-grid{display:grid;grid-template-columns:42% 58%;min-height:80vh;}
        @media(max-width:1023px){.player-profile-grid{grid-template-columns:1fr;min-height:auto;}}

        /* ── MOBILE ── */
        @media(max-width:767px){
          .hide-mobile{display:none!important;}
          .stat-grid-4{grid-template-columns:repeat(2,1fr)!important;}
          .stat-grid-3{grid-template-columns:1fr!important;}
          .leaderboard-grid-4{display:grid;grid-template-columns:1fr!important;gap:12px;}
          .squad-grid{grid-template-columns:repeat(2,1fr)!important;}
          .home-stats-bar{grid-template-columns:1fr!important;}
          .footer-grid{grid-template-columns:1fr!important;}
          .fx-score-font{font-size:38px!important;}
          .pos-filter-bar{flex-wrap:nowrap!important;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;max-width:100%;width:100%;justify-content:space-between;}
          .pos-filter-bar::-webkit-scrollbar{display:none;}
        }

        /* ── TABLET (iPad) ── */
        @media(min-width:768px) and (max-width:1023px){
          .stat-grid-4{grid-template-columns:repeat(2,1fr)!important;}
          .stat-grid-3{grid-template-columns:repeat(3,1fr)!important;}
          .leaderboard-grid-4{display:grid;grid-template-columns:repeat(2,1fr)!important;gap:14px;}
          .squad-grid{grid-template-columns:repeat(3,1fr)!important;}
          .home-stats-bar{grid-template-columns:1fr 1fr 1fr!important;}
          .footer-grid{grid-template-columns:1fr 1fr!important;}
          .fx-score-font{font-size:44px!important;}
        }

        /* ── DESKTOP ── */
        @media(min-width:1024px){
          .stat-grid-4{grid-template-columns:repeat(4,1fr)!important;}
          .stat-grid-3{grid-template-columns:repeat(3,1fr)!important;}
          .leaderboard-grid-4{display:grid;grid-template-columns:repeat(4,1fr)!important;gap:14px;}
          .squad-grid{grid-template-columns:repeat(auto-fill,minmax(210px,1fr))!important;}
          .home-stats-bar{grid-template-columns:1fr 1fr 1fr!important;}
          .footer-grid{grid-template-columns:1fr 1fr 1fr!important;}
        }
      `}</style>

      {sLgn && <LoginPage onClose={() => setSLgn(false)} />}
      {selMatch && <MatchModal match={selMatch} onClose={() => setSelMatch(null)} T={T} plrs={plrs} />}
      {selStatPlayer && <PlayerModal player={selStatPlayer} onClose={() => setSelStatPlayer(null)} T={T} potMonthAwards={getPlayerPotMonthAwards(selStatPlayer.id, selStatPlayer.name)} played={played} onCompare={p => setCompareModal({ a: p, b: plrs.find(x => x.id !== p.id) || p })} />}
      {compareModal && <PlayerComparisonModal playerA={compareModal.a} playerB={compareModal.b} players={plrs} played={played} onClose={() => setCompareModal(null)} T={T} isMobile={isMobile} />}
      {showPotmRules && <PotmRulesModal onClose={() => setShowPotmRules(false)} T={T} isMobile={isMobile} />}
      {showWrapped && <Wrapped2026 plrs={plrs} played={played} heroURL={heroURL} getPlayerOvr={p => calcPlayerOvr(p, getPlayerPotMonthAwards(p.id, p.name).length, played.length).ovr} onClose={() => setShowWrapped(false)} />}

      {/* Mobile Nav Drawer */}
      {mobileNav && (
        <>
          <div className="mobile-nav-overlay" onClick={() => setMobileNav(false)} />
          <div className="mobile-nav-drawer">
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20, paddingBottom:16, borderBottom:`2px solid ${T_RED}` }}>
              <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                <img src={LOGO} alt="NAFC" style={{ width:36 }} />
                <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:20, color:T.text }}>NAFC</span>
              </div>
              <button onClick={() => setMobileNav(false)} style={{ background:"none", border:"none", fontSize:22, cursor:"pointer", color:T.text }}>✕</button>
            </div>
            
            {/* Dark/Light toggle in mobile drawer */}
            <button onClick={toggleTheme} style={{ background:T.bg2, color:T.text, border:`1px solid ${T.border}`, borderRadius:8, padding:"10px 16px", fontFamily:"'Bebas Neue',sans-serif", fontSize:14, letterSpacing:2, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:8 }}>
              <span>APPEARANCE</span>
              <span>{themeMode === "dark" ? "🌙 DARK MODE" : "☀️ LIGHT MODE"}</span>
            </button>

            {PGS.map(p => (
              <button key={p} onClick={() => go(p)} style={{ background:pg===p?T_RED:"transparent", color:pg===p?"#fff":T.text, border:`1px solid ${pg===p?T_RED:T.border}`, borderRadius:8, padding:"12px 18px", fontFamily:"'Bebas Neue',sans-serif", fontSize:16, letterSpacing:3, cursor:"pointer", textAlign:"left", transition:"all 0.2s" }}>{p}</button>
            ))}
            <div style={{ marginTop:"auto", paddingTop:16, borderTop:`1px solid ${T.borderLight}` }}>
              {user ? (
                <>
                  <button onClick={() => { setAVw(true); setMobileNav(false); }} style={{ background:T_GOLD, color:"#fff", border:"none", borderRadius:8, padding:"10px 18px", fontFamily:"'Bebas Neue',sans-serif", fontSize:13, letterSpacing:3, cursor:"pointer", width:"100%", marginBottom:8 }}>DASHBOARD</button>
                  <button onClick={logout} style={{ background:T.hoverBg, color:T.text, border:`1px solid ${T.border}`, borderRadius:8, padding:"10px 18px", fontFamily:"'Bebas Neue',sans-serif", fontSize:13, letterSpacing:3, cursor:"pointer", width:"100%" }}>LOGOUT</button>
                </>
              ) : (
                <button onClick={() => { setSLgn(true); setMobileNav(false); }} style={{ background:T_RED, color:"#fff", border:"none", borderRadius:8, padding:"10px 18px", fontFamily:"'Bebas Neue',sans-serif", fontSize:13, letterSpacing:3, cursor:"pointer", width:"100%" }}>TEAM LOGIN</button>
              )}
            </div>
          </div>
        </>
      )}

      {/* ── NAV ── */}
      <nav style={{ position:"fixed", top:0, left:0, right:0, zIndex:200, backdropFilter:"blur(24px)", background:T.navBg, borderBottom:`1px solid ${T.border}`, boxShadow:"0 2px 16px rgba(0,0,0,0.15)" }}>
        <div style={{ background:`linear-gradient(90deg,${kit.primary} 0%,${kit.primaryDark} 100%)`, display:"flex", justifyContent:"space-between", alignItems:"center", padding:`6px ${px}`, fontSize: isMobile?"12px":"13px", letterSpacing:"2.5px", fontFamily:"'Bebas Neue',sans-serif" }}>
          <span style={{ opacity:0.95, color:"white" }}>NAFC · BENGALURU · EST. 2025</span>
          <div style={{ display:"flex", gap:isMobile?12:20, alignItems:"center" }}>
            <a href="https://www.instagram.com/nafc.blr?igsh=MTJvNzV1cXFyNzRxMA==" target="_blank" rel="noreferrer" style={{ color:"white", textDecoration:"none", display:"flex", alignItems:"center", gap:6, opacity:0.95, fontSize: isMobile?"12px":"13px" }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="white"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
              {!isMobile && "@NAFC.BLR"}
            </a>
            {!isMobile && (user ? (
              <>
                <span onClick={() => setAVw(true)} style={{ cursor:"pointer", color:T_GOLD, fontWeight:600, fontSize:"13px" }}>DASHBOARD</span>
                <span onClick={logout} style={{ cursor:"pointer", color:"white", opacity:0.85, fontSize:"13px" }}>LOGOUT</span>
              </>
            ) : (
              <span onClick={() => setSLgn(true)} style={{ cursor:"pointer", color:"white", fontSize: isMobile?"12px":"13px" }}>TEAM LOGIN</span>
            ))}
          </div>
        </div>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:`0 ${px}`, height:isMobile?58:isTablet?66:72 }}>
          <div onClick={() => go("Home")} style={{ cursor:"pointer", display:"flex", alignItems:"center", gap:12 }}>
            <img src={LOGO} alt="NAFC" style={{ width:isMobile?38:isTablet?44:48, height:isMobile?38:isTablet?44:48, objectFit:"cover", borderRadius:"50%" }} />
            <div>
              <div className="bebas" style={{ fontSize:isMobile?20:isTablet?23:26, lineHeight:1, color:T.text }}>NAFC</div>
              <div style={{ fontSize:isMobile?10:11, letterSpacing:3, color:T.textDim, fontWeight:600 }}>FOOTBALL CLUB</div>
            </div>
          </div>
          {/* Desktop & Tablet links */}
          {!isMobile && (
            <div style={{ display:"flex", gap:isTablet?22:36, alignItems:"center" }}>
              {PGS.map(p => (
                <span key={p} className={`nav-link ${pg===p?"active":""}`} onClick={() => go(p)} style={{ fontSize:isTablet?15:17 }}>{p}</span>
              ))}
            </div>
          )}
          
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            {/* Theme Toggle Button */}
            <button onClick={toggleTheme} title={`Switch to ${themeMode === "dark" ? "Light" : "Dark"} Mode`} style={{ background:T.hoverBg, border:`1px solid ${T.border}`, color:T.text, borderRadius:20, padding: isMobile?"6px 12px":"7px 16px", fontFamily:"'Bebas Neue',sans-serif", fontSize:isMobile?12:13, letterSpacing:1.5, cursor:"pointer", display:"flex", alignItems:"center", gap:6, transition:"all 0.2s" }}>
              <span>{themeMode === "dark" ? "☀️" : "🌙"}</span>
              <span className="hide-mobile">{themeMode === "dark" ? "LIGHT" : "DARK"}</span>
            </button>

            {isMobile ? (
              <button onClick={() => setMobileNav(true)} style={{ background:"none", border:`1.5px solid ${T.border}`, borderRadius:8, padding:"6px 10px", cursor:"pointer", display:"flex", flexDirection:"column", gap:4 }}>
                {[0,1,2].map(i => <div key={i} style={{ width:20, height:2, background:T.text, borderRadius:1 }} />)}
              </button>
            ) : (
              <button onClick={() => go("Players")} className="btn-red bebas" style={{ padding:isTablet?"9px 20px":"10px 26px", fontSize:isTablet?14:15, borderRadius:6 }}>THE SQUAD</button>
            )}
          </div>
        </div>
    </nav>

      <div style={{ paddingTop: pg==="Home" ? 0 : (isMobile ? 80 : isTablet ? 88 : 96) }}>

        {/* ══════════════ HOME ══════════════ */}
        {pg === "Home" && (
          <div className="page-transition" key="page-Home">
            {/* Hero */}
            <div style={{ position:"relative", height:"100vh", minHeight:500, overflow:"hidden" }}>
              <div ref={heroRef} style={{ position:"absolute", inset:0, willChange:"transform", backgroundImage:`url(${heroURL})`, backgroundSize:"cover", backgroundPosition:"center 60%", backgroundRepeat:"no-repeat" }} />
              <div style={{ position:"absolute", inset:0, background: T.heroGrad(isMobile) }} />
              <div style={{ position:"absolute", bottom:0, left:0, right:0, height:"28%", background: T.heroFade }} />
              <div style={{ position:"absolute", top:0, left:0, right:0, height:3, background:`linear-gradient(90deg,${kit.primary},${kit.accent},transparent)` }} />
              <div style={{ position:"absolute", bottom: isMobile?"18%":"14%", left:px, right: isMobile ? px : "auto", zIndex:4, animation:"fadeUp 0.9s ease forwards" }}>
                {/* Apple TV-style Matchday Banner */}
                {(() => {
                  const sPlayedHero = played.filter(m => season === "ALL" || (m.date && String(m.date).startsWith(season)));
                  const latestMatch = [...sPlayedHero].sort((a,b)=>new Date(b.date)-new Date(a.date))[0];
                  if (!latestMatch) return null;
                  const nScore = latestMatch.nafcScore ?? latestMatch.goalsFor ?? 0;
                  const oScore = latestMatch.opponentScore ?? latestMatch.goalsAgainst ?? 0;
                  const isWin = latestMatch.result === "W" || nScore > oScore;
                  const potmStr = typeof latestMatch.potm === "object" && latestMatch.potm ? latestMatch.potm.name : (latestMatch.potm || "");
                  return (
                    <div onClick={() => { setSelMatch(latestMatch); setPg("Matches"); }} style={{ display:"inline-flex", alignItems:"center", gap:10, background:"rgba(0,0,0,0.68)", backdropFilter:"blur(16px)", border:"1px solid rgba(255,255,255,0.18)", borderRadius:30, padding:"6px 16px", marginBottom:18, cursor:"pointer", transition:"all 0.25s ease", boxShadow:"0 8px 24px rgba(0,0,0,0.4)" }} onMouseEnter={e=>e.currentTarget.style.borderColor=T_RED} onMouseLeave={e=>e.currentTarget.style.borderColor="rgba(255,255,255,0.18)"}>
                      <span style={{ width:8, height:8, borderRadius:"50%", background: isWin ? "#22c55e" : "#eab308", boxShadow: isWin ? "0 0 10px #22c55e" : "0 0 10px #eab308", display:"inline-block" }} />
                      <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:13.5, letterSpacing:1.5, color:"rgba(255,255,255,0.95)" }}>
                        LATEST MATCH: NAFC {nScore}–{oScore} {latestMatch.opponent.toUpperCase()}
                      </span>
                      {potmStr && (
                        <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:11.5, letterSpacing:1, color:T_GOLD, background:"rgba(217,119,6,0.18)", padding:"2px 8px", borderRadius:20 }}>
                          ⭐ {potmStr.trim().toUpperCase()}
                        </span>
                      )}
                      <span style={{ color:"rgba(255,255,255,0.45)", fontSize:12 }}>→</span>
                    </div>
                  );
                })()}
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
                  <div style={{ width:28, height:2, background:kit.primary }} />
                  <div className="section-label" style={{ fontSize:14 }}>BENGALURU · {season === "ALL" ? "ALL-TIME CLUB" : `${season} SEASON`}</div>
                </div>
                <div className="bebas" style={{ fontSize: isMobile?"clamp(52px,13vw,72px)":isTablet?"clamp(56px,9vw,84px)":"clamp(68px,8vw,104px)", lineHeight:0.85, color:T.text }}>WE ARE<br /><span style={{ color:kit.primary, fontSize:"1.08em" }}>NAFC</span></div>
                <div style={{ width:64, height:3, background:`linear-gradient(90deg,${kit.primary},transparent)`, margin:"18px 0" }} />
                <p style={{ color:T.textMuted, fontSize: isMobile?14:16, maxWidth:420, lineHeight:1.8, fontWeight:400 }}>Passion. Brotherhood. The Beautiful Game.<br />{season === "ALL" ? "Every season. Every match. One club." : `Follow our journey through the ${season} season.`}</p>
                <div style={{ display:"flex", gap:12, marginTop:28, flexWrap:"wrap" }}>
                  <button onClick={() => go("Players")} className="btn-red bebas" style={{ padding: isMobile?"12px 28px":"14px 38px", fontSize:14, borderRadius:6 }}>MEET THE SQUAD</button>
                  <button onClick={() => go("Fixtures")} className="btn-outline bebas" style={{ padding: isMobile?"12px 28px":"14px 38px", fontSize:14, borderRadius:6 }}>FIXTURES</button>
                  {season !== "2027" && (
                    <button onClick={() => setShowWrapped(true)} className="bebas" style={{ padding: isMobile?"12px 24px":"14px 32px", fontSize:14, borderRadius:6, background:"linear-gradient(135deg, #d97706 0%, #E8002D 100%)", color:"#fff", border:"none", cursor:"pointer", letterSpacing:2.5, boxShadow:"0 8px 24px rgba(232,0,45,0.35)" }}>✨ 2026 WRAPPED</button>
                  )}
                </div>
              </div>
            </div>

            {/* ── Stats bar — always 3 columns ── */}
            <div style={{ background:T.cardBg, borderTop:`3px solid ${T_RED}`, borderBottom:`1px solid ${T.border}` }}>
              {(() => {
                const sPlayed = played.filter(m => season === "ALL" || (m.date && String(m.date).startsWith(season)));
                const sUpc = upc.filter(m => season === "ALL" || (m.date && String(m.date).startsWith(season)));
                const sLastM = sPlayed[0] || null;
                const sGoals = sPlayed.reduce((a, m) => a + (Number(m.nafcScore) || 0), 0);
                return (
              <div className="home-stats-bar" style={{ maxWidth:1200, margin:"0 auto", display:"grid", gridTemplateColumns:"1fr 1fr 1fr" }}>
                {/* Latest Result */}
                <div style={{ padding: isMobile?"18px 16px":isTablet?"22px 24px":"28px 36px", borderRight:`1px solid ${T.borderLight}` }}>
                  <div className="section-label" style={{ marginBottom:10, fontSize:13 }}>LATEST RESULT{season !== "ALL" ? ` · ${season}` : ""}</div>
                  {sLastM ? (
                    <div>
                      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:8 }}>
                        <img src={LOGO} alt="NAFC" style={{ width:isMobile?26:32, borderRadius:"50%" }} />
                        <div style={{ display:"flex", alignItems:"baseline", gap:4 }}>
                          <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:isMobile?42:isTablet?48:58, color:T.text, lineHeight:1 }}>{sLastM.nafcScore}</span>
                          <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:isMobile?18:22, color:T.textDim, margin:"0 4px" }}>—</span>
                          <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:isMobile?42:isTablet?48:58, color:T.textMuted, lineHeight:1 }}>{sLastM.opponentScore}</span>
                        </div>
                      </div>
                      <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
                        <span style={{ background:sLastM.result==="W"?"rgba(22,163,74,0.12)":sLastM.result==="L"?"rgba(232,0,45,0.10)":"rgba(217,119,6,0.10)", color:sLastM.result==="W"?"#16a34a":sLastM.result==="L"?"#e8002d":T_GOLD, fontSize:11, letterSpacing:2.5, padding:"4px 12px", fontFamily:"'Bebas Neue',sans-serif", borderRadius:4 }}>{sLastM.result==="W"?"WIN":sLastM.result==="L"?"LOSS":"DRAW"}</span>
                        <span style={{ fontSize:13, color:T.textDim }}>{sLastM.opponent} · {sLastM.date}</span>
                      </div>
                    </div>
                  ) : <div style={{ color:T.textDim, fontSize:14 }}>{season === "2027" ? "No 2027 results yet." : "No matches yet."}</div>}
                </div>

                {/* Next Match */}
                <div style={{ padding: isMobile?"18px 16px":isTablet?"22px 24px":"28px 36px", borderRight:`1px solid ${T.borderLight}` }}>
                  <div className="section-label" style={{ marginBottom:10, fontSize:13 }}>NEXT MATCH</div>
                  {sUpc[0] ? (
                    <div>
                      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8, flexWrap:"wrap" }}>
                        <img src={LOGO} alt="NAFC" style={{ width:isMobile?22:26, borderRadius:"50%" }} />
                        <div className="bebas" style={{ fontSize:14, color:T.textDim }}>VS</div>
                        <div style={{ fontSize:18 }}>🛡️</div>
                        <div className="bebas" style={{ fontSize:isMobile?17:20, color:T.text }}>{sUpc[0].opponent}</div>
                      </div>
                      <div style={{ fontSize:13, color:T.textMuted, lineHeight:1.8 }}>
                        <span style={{ color:T_GOLD, fontWeight:600 }}>{sUpc[0].date}</span> · {sUpc[0].competition}
                        {sUpc[0].venue&&<><br />{sUpc[0].venue}</>}
                      </div>
                    </div>
                  ) : <div style={{ color:T.textDim, fontSize:14 }}>No upcoming fixtures.</div>}
                </div>

                {/* Squad Stats */}
                <div style={{ padding: isMobile?"18px 16px":isTablet?"22px 24px":"28px 36px" }}>
                  <div className="section-label" style={{ marginBottom:10, fontSize:13 }}>SQUAD STATS{season !== "ALL" ? ` · ${season}` : ""}</div>
                  <div style={{ display:"flex", gap:isMobile?16:isTablet?22:28 }}>
                    {[["PLAYERS",plrs.length],["GOALS",sGoals],["GAMES",sPlayed.length]].map(([l,v]) => (
                      <div key={l}>
                        <div className="bebas" style={{ fontSize:isMobile?32:isTablet?38:46, color:T.text, lineHeight:1 }}>{v}</div>
                        <div style={{ fontSize:11, letterSpacing:2.5, color:T.textDim, marginTop:4, fontFamily:"'Bebas Neue',sans-serif" }}>{l}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
                );
              })()}
            </div>

            {/* ── Breaking / Tournament Double Cup Banner (2026 & All-Time) ── */}
            {season !== "2027" && (
            <div style={{ maxWidth:1200, margin:"24px auto 0", padding:`0 ${px}` }}>
              <div onClick={() => go("News")} style={{ background: themeMode==="dark"?"linear-gradient(135deg, rgba(232,0,45,0.16) 0%, rgba(37,99,235,0.16) 100%)":"linear-gradient(135deg, rgba(232,0,45,0.08) 0%, rgba(37,99,235,0.08) 100%)", border:`1px solid ${themeMode==="dark"?"rgba(232,0,45,0.4)":"rgba(232,0,45,0.25)"}`, borderRadius:14, padding: isMobile?"14px 16px":"16px 22px", display:"flex", alignItems:"center", justifyContent:"space-between", cursor:"pointer", flexWrap:"wrap", gap:12, transition:"all 0.2s" }} onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-2px)";e.currentTarget.style.borderColor=T_RED;}} onMouseLeave={e=>{e.currentTarget.style.transform="none";e.currentTarget.style.borderColor=themeMode==="dark"?"rgba(232,0,45,0.4)":"rgba(232,0,45,0.25)";}}>
                <div style={{ display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" }}>
                  <span style={{ background:T_RED, color:kitId==="red2026"?"#fff":"#0a0a0a", fontFamily:"'Bebas Neue',sans-serif", fontSize:13, letterSpacing:2, padding:"4px 12px", borderRadius:5 }}>🏆 KFA TCT 2.0 DOUBLE TRIUMPH</span>
                  <span style={{ color:T.text, fontWeight:600, fontSize:isMobile?14:16 }}>🥈 <strong>Silver Cup Winners</strong> (ENNE FC) · 🥉 <strong>Bronze Cup Winners</strong> (NAFC)</span>
                </div>
                <div style={{ fontFamily:"'Bebas Neue',sans-serif", color:T_RED, fontSize:14, letterSpacing:2, display:"flex", alignItems:"center", gap:4 }}>
                  VIEW FULL CAMPAIGN & SQUADS →
                </div>
              </div>
            </div>
            )}

            

            {/* ── Challenge NAFC / Contact Us Banner ── */}
            <div style={{ maxWidth:1200, margin:"0 auto", padding:`32px ${px} 48px` }}>
              <div style={{ background:T.cardBg, border:`1px solid ${T.border}`, borderTop:`4px solid ${T_RED}`, borderRadius:16, padding: isMobile?"24px 18px":"32px 36px", display:"flex", flexDirection: isMobile?"column":"row", alignItems: isMobile?"flex-start":"center", justifyContent:"space-between", gap:20, boxShadow:"0 8px 30px rgba(0,0,0,0.08)" }}>
                <div>
                  <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
                    <span style={{ background:"rgba(22,163,74,0.12)", color:"#16a34a", border:"1px solid rgba(22,163,74,0.25)", borderRadius:4, padding:"3px 10px", fontFamily:"'Bebas Neue',sans-serif", fontSize:12, letterSpacing:2 }}>OPEN FOR FIXTURES & TRIALS</span>
                    <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:12, color:T.textDim, letterSpacing:2 }}>BENGALURU</span>
                  </div>
                  <div className="bebas" style={{ fontSize: isMobile?30:40, color:T.text, lineHeight:1, marginBottom:8 }}>WANT TO CHALLENGE <span style={{ color:T_RED }}>NAFC?</span></div>
                  <p style={{ color:T.textMuted, fontSize:15, margin:0, maxWidth:620, lineHeight:1.7 }}>
                    Looking to book a 5v5, 7v7, 9v9, or 11v11 friendly match against NAFC in Bengaluru? Or interested in joining the squad for upcoming trials? Drop us a text on our official Instagram page.
                  </p>
                </div>
                <a href="https://www.instagram.com/nafc.blr?igsh=MTJvNzV1cXFyNzRxMA==" target="_blank" rel="noreferrer" style={{ textDecoration:"none", flexShrink:0, width: isMobile?"100%":"auto" }}>
                  <button className="bebas btn-red" style={{ padding: isMobile?"12px 20px":"15px 32px", fontSize:15, borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", gap:8, cursor:"pointer", width: isMobile?"100%":"auto" }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
                    <span>DROP US A DM (@NAFC.BLR)</span>
                  </button>
                </a>
              </div>
            </div>
            {/* ── KTM-Style Asymmetric Editorial Lookbook Strip (2027 Preview) ── */}
            <div style={{ maxWidth:1200, margin:"0 auto", padding:`${isMobile?"28px":"48px"} ${px} ${isMobile?"36px":"56px"}` }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", marginBottom:18, flexWrap:"wrap", gap:8 }}>
                <div>
                  <div className="section-label" style={{ marginBottom:4 }}>2027 LOOKBOOK PREVIEW</div>
                  <div className="bebas" style={{ fontSize: isMobile?32:44, color:T.text, lineHeight:0.95 }}>BUILT FOR <span style={{ color:kit.primary }}>MATCHDAY</span></div>
                </div>
                <span className="bebas" style={{ fontSize:11.5, letterSpacing:2, color:T.textDim, border:`1px solid ${T.border}`, borderRadius:20, padding:"4px 12px" }}>CONCEPT · HOVER TO ZOOM</span>
              </div>
              <div style={{ display:"grid", gridTemplateColumns: isMobile ? "1fr" : "1.55fr 1fr 1fr", gap: isMobile ? 10 : 14 }}>
                {[
                  { img: heroURL, tag: "2027 SEASON", title: "ONE CLUB. NEW ERA.", action: () => { setSeason("2027"); go("Fixtures"); }, tall: !isMobile },
                  { img: (plrs.find(p => p.photoURL && p.pos === "Winger") || plrs.find(p => p.photoURL) || {}).photoURL || heroURL, tag: "ATTACK", title: "GOLDEN BOOT", action: () => go("Stats") },
                  { img: (plrs.find(p => p.photoURL && p.pos === "Defender") || plrs.find(p => p.photoURL) || {}).photoURL || heroURL, tag: "SQUAD", title: "THE ROSTER", action: () => go("Players") }
                ].map((item, idx) => (
                  <div
                    key={item.title}
                    onClick={item.action}
                    style={{
                      position:"relative",
                      height: isMobile ? (idx === 0 ? 220 : 180) : 340,
                      borderRadius:20,
                      overflow:"hidden",
                      cursor:"pointer",
                      border:`1px solid ${kit.primary}30`
                    }}
                    onMouseEnter={e => { const im = e.currentTarget.querySelector("img"); if (im) im.style.transform = "scale(1.08)"; }}
                    onMouseLeave={e => { const im = e.currentTarget.querySelector("img"); if (im) im.style.transform = "scale(1)"; }}
                  >
                    <img src={item.img} alt={item.title} style={{ width:"100%", height:"100%", objectFit:"cover", objectPosition:"center 28%", transition:"transform 0.6s cubic-bezier(0.16,1,0.3,1)" }} />
                    <div style={{ position:"absolute", inset:0, background:"linear-gradient(to top, rgba(0,0,0,0.86) 0%, rgba(0,0,0,0.12) 55%, transparent 100%)" }} />
                    <div style={{ position:"absolute", bottom:18, left:20, right:20 }}>
                      <div className="bebas" style={{ fontSize:11, letterSpacing:2.5, color:kit.primary, marginBottom:3 }}>{item.tag}</div>
                      <div className="bebas" style={{ fontSize: isMobile?24:30, color:"#fff", lineHeight:1, letterSpacing:1.5 }}>{item.title}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ══════════════ PLAYERS LIST ══════════════ */}
        {pg === "Players" && !sel && (
          <div className="page-transition" key="page-Players" style={{ background:T.bg, minHeight:"100vh", paddingBottom:60 }}>
            {/* Header */}
            <div style={{ background:T.headerGrad, borderBottom:`1px solid ${T.border}`, padding:`${isMobile?"28px":isTablet?"36px":"50px"} ${px} ${isMobile?"20px":"32px"}`, position:"relative", overflow:"hidden" }}>
              <div style={{ position:"absolute", inset:0, backgroundImage:`repeating-linear-gradient(0deg,transparent,transparent 59px,${T.borderLight} 59px,${T.borderLight} 60px),repeating-linear-gradient(90deg,transparent,transparent 59px,${T.borderLight} 59px,${T.borderLight} 60px)` }} />
              <div style={{ maxWidth:1200, margin:"0 auto", position:"relative", zIndex:1 }}>
                <div className="section-label" style={{ marginBottom:8 }}>{season === "2027" && !played.some(m => String(m.date || "").startsWith("2027")) ? "NAFC · 2027 · CLEAN SLATE" : season === "ALL" ? "NAFC · ALL-TIME SQUAD" : `NAFC · ${season} SQUAD`}</div>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems: isMobile?"flex-start":"flex-end", flexWrap:"wrap", gap:12 }}>
                  <div>
                    <div className="bebas" style={{ fontSize: isMobile?44:isTablet?56:68, color:T.text, lineHeight:0.88 }}>THE <span style={{ color:T_RED }}>SQUAD</span></div>
                    <div style={{ marginTop:10 }}>
                      <button onClick={() => setCompareModal({ a: plrs[0], b: plrs[1] || plrs[0] })} className="bebas" style={{ background:T.subtleBg, border:`1px solid ${T.border}`, color:T.text, padding:isMobile?"7px 14px":"9px 20px", fontSize:isMobile?12:13, cursor:"pointer", letterSpacing:1.5, borderRadius:8, transition:"all 0.2s", display:"inline-flex", alignItems:"center", gap:6 }} onMouseEnter={e=>{e.currentTarget.style.borderColor=T_RED;e.currentTarget.style.color=T_RED;}} onMouseLeave={e=>{e.currentTarget.style.borderColor=T.border;e.currentTarget.style.color=T.text;}}>
                        ⚖️ COMPARE PLAYERS
                      </button>
                    </div>
                  </div>
                  {/* Position filter */}
                  <div className="pos-filter-bar" style={{ display:"flex", gap:isMobile?2:4, background:T.subtleBg, border:`1px solid ${T.border}`, padding:isMobile?3:4, borderRadius:8, flexWrap:isMobile?"nowrap":"wrap", width:isMobile?"100%":"auto", overflowX:isMobile?"auto":"visible" }}>
                    {["All","Goalkeeper","Defender","Midfielder","Winger","Forward","Striker"].map(pos => (
                      <button key={pos} onClick={() => setPFltr(pos)} className="bebas" style={{ background:pFltr===pos?T_RED:"transparent", color:pFltr===pos?"#fff":T.textMuted, border:"none", padding: isMobile?"6px 9px":isTablet?"8px 14px":"9px 18px", fontSize:isMobile?11:13, cursor:"pointer", letterSpacing:isMobile?1.2:2, borderRadius:5, transition:"all 0.2s", flexShrink:0, whiteSpace:"nowrap" }}>
                        {pos==="All"?"ALL":pos==="Goalkeeper"?"GK":pos.slice(0,3).toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ maxWidth:1200, margin:"0 auto", padding:`24px ${px} 0` }}>
              {!plrsLoaded
                ? <div className="squad-grid" style={{ display:"grid", gap:isMobile?10:14 }}>
                    {[0,1,2,3,4,5,6,7].map(i => <SkeletonCard key={i} T={T} />)}
                  </div>
                : fPlrs.length === 0
                ? <div style={{ textAlign:"center", padding:60, color:T.textDim, fontSize:15 }}>No players found.</div>
                : <div className="squad-grid" style={{ display:"grid", gap:isMobile?10:14 }}>
                    {fPlrs.map((p,i) => {
                      const isClean2027 = season === "2027" && !played.some(m => String(m.date || "").startsWith("2027"));
                      const potCount = isClean2027 ? 0 : getPlayerPotMonthAwards(p.id, p.name).length;
                      const pOvr = isClean2027 ? null : calcPlayerOvr(p, potCount, played.length).ovr;
                      const isElite = !isClean2027 && pOvr >= 90;
                      const isGopal = p.name && p.name.toUpperCase().includes("GOPAL");
                      const isFlipped = !!flippedCards[p.id];
                      const milestones = isClean2027 ? [] : getPlayerMilestones(p);
                      const cardBorder = isElite 
                        ? "1.5px solid rgba(251,191,36,0.5)" 
                        : isGopal
                        ? "1.5px solid rgba(37,99,235,0.5)"
                        : `1px solid ${POS_COLOR[p.pos]||T_RED}25`;
                      const cardShadow = isElite
                        ? "0 10px 32px rgba(251,191,36,0.16)"
                        : isGopal
                        ? "0 10px 30px rgba(37,99,235,0.15)"
                        : "none";
                      const topStrip = isElite
                        ? "linear-gradient(90deg, #d97706, #fbbf24, #f59e0b)"
                        : isGopal
                        ? "linear-gradient(90deg, #2563eb, #60a5fa, #3b82f6)"
                        : `linear-gradient(90deg,${POS_COLOR[p.pos]||T_RED},transparent)`;
                      const cardBg = themeMode==="dark" 
                        ? isElite
                          ? "linear-gradient(150deg, rgba(251,191,36,0.09) 0%, rgba(24,24,27,0.96) 60%, rgba(20,20,22,1) 100%)"
                          : isGopal
                          ? "linear-gradient(150deg, rgba(37,99,235,0.10) 0%, rgba(24,24,27,0.96) 60%, rgba(20,20,22,1) 100%)"
                          : `linear-gradient(145deg, ${POS_COLOR[p.pos]||T_RED}0a 0%, ${T.cardBg} 100%)` 
                        : T.cardBg;
                      const dGoals = isClean2027 ? 0 : (Number(p.goals) || 0);
                      const dAssists = isClean2027 ? 0 : (Number(p.assists) || 0);
                      const dApps = isClean2027 ? 0 : (Number(p.appearances) || 0);
                      const dSaves = isClean2027 ? 0 : (Number(p.saves) || 0);
                      const dCS = isClean2027 ? 0 : (Number(p.cleanSheets) || 0);
                      const dPotm = isClean2027 ? 0 : (Number(p.potmCount) || 0);
                      const apps = Math.max(1, dApps);
                      const gaPerMatch = isClean2027 ? "0.00" : ((dGoals + dAssists) / apps).toFixed(2);
                      const totalDef = isClean2027 ? 0 : ((Number(p.blocks)||0) + (Number(p.interceptions)||0) + (Number(p.clearances)||0));
                      return (
                        <div key={p.id} className={`pcard-wrap ${isFlipped ? "flipped" : ""}`} onClick={() => setSel(p)} style={{ animation:`fadeUp 0.4s ${i*0.04}s ease both` }}>
                          <div className="pcard-inner">
                            {/* FRONT FACE */}
                            <div className="pcard pcard-front" style={{ background: cardBg, border: cardBorder, boxShadow: cardShadow }}>
                              <div style={{ height:3, background:topStrip }} />
                              <div style={{ height: isMobile?168:isTablet?240:270, background:T.subtleBg, position:"relative", overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"center" }}>
                                <div className="bebas" style={{ position:"absolute", bottom:-8, right:-4, fontSize:isMobile?68:90, color:T.textDim, opacity:0.18, lineHeight:1, userSelect:"none" }}>{p.jersey}</div>
                                {p.photoURL
                                  ? <img src={p.photoURL} alt={p.name} loading="lazy" decoding="async" style={{ width:"100%", height:"100%", objectFit:"cover", objectPosition: getPhotoPos(p, "center 25%") }} />
                                  : <svg width="70" height="70" viewBox="0 0 80 80" fill="none"><circle cx="40" cy="28" r="18" fill={T.text} opacity="0.15" /><path d="M6 76c0-18.778 15.222-34 34-34s34 15.222 34 34" fill={T.text} opacity="0.10" /></svg>
                                }
                                <div style={{ position:"absolute", inset:0, background:`linear-gradient(to top, ${T.cardBg} 0%, transparent 50%)` }} />
                                <div style={{ position:"absolute", top:isMobile?8:10, left:isMobile?8:12, background:POS_COLOR[p.pos]||T_RED, borderRadius:4, padding:isMobile?"3px 8px":"4px 12px", zIndex:2 }}>
                                  <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:isMobile?10:12, color:"white", letterSpacing:isMobile?1.2:2 }}>{p.pos==="Goalkeeper"?"GK":p.pos.slice(0,3).toUpperCase()}</span>
                                </div>
                                {/* OVR Badge */}
                                {!isClean2027 && (
                                <div style={{ position:"absolute", top:isMobile?8:10, right:isMobile?8:12, background: isElite ? "rgba(20,16,5,0.9)" : "rgba(10,10,14,0.85)", border: isElite ? "1.5px solid #fbbf24" : isGopal ? "1.5px solid #60a5fa" : "1px solid rgba(255,255,255,0.2)", borderRadius:isMobile?6:8, padding:isMobile?"2px 6px":"3px 8px", display:"flex", alignItems:"center", gap:isMobile?3:5, boxShadow: isElite ? "0 4px 18px rgba(251,191,36,0.45)" : "0 4px 14px rgba(0,0,0,0.6)", zIndex:2 }}>
                                  <span className="bebas" style={{ fontSize:isMobile?15:18, color: isElite ? "#fbbf24" : isGopal ? "#60a5fa" : "#fff", lineHeight:1 }}>{pOvr}</span>
                                  <span style={{ fontSize:isMobile?8.5:10, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1, color: isElite ? "#fbbf24" : isGopal ? "#60a5fa" : "rgba(255,255,255,0.55)" }}>OVR</span>
                                </div>
                                )}
                                {/* Mobile Flip Trigger */}
                                {isMobile && (
                                  <button type="button" onClick={e => { e.stopPropagation(); setFlippedCards(prev => ({ ...prev, [p.id]: !prev[p.id] })); }} style={{ position:"absolute", bottom:6, right:6, zIndex:4, background:"rgba(0,0,0,0.65)", border:"1px solid rgba(255,255,255,0.22)", color:"#fff", borderRadius:20, padding:"2px 7px", fontSize:9.5, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1, cursor:"pointer" }}>
                                    ↻ STATS
                                  </button>
                                )}
                              </div>
                              <div style={{ padding:isMobile?"10px 10px 12px":"14px 16px 18px", background:T.cardBg }}>
                                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:isMobile?8:10, gap:4 }}>
                                  <div style={{ minWidth:0 }}>
                                    <div className="bebas" style={{ fontSize:isMobile?17:isTablet?22:25, color:T.text, letterSpacing:isMobile?0.8:1, lineHeight:1.1, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{p.name}</div>
                                    <div style={{ fontSize:isMobile?9.5:11, color:T.textDim, letterSpacing:isMobile?1.2:2, marginTop:2, fontFamily:"'Bebas Neue',sans-serif" }}>{p.pos.toUpperCase()}</div>
                                  </div>
                                  <div className="bebas" style={{ fontSize:isMobile?18:24, color:T.textDim, flexShrink:0 }}>{p.jersey ? `#${p.jersey}` : "—"}</div>
                                </div>
                                <div style={{ display:"flex", gap:0, borderTop:`1px solid ${T.borderLight}`, paddingTop:isMobile?8:10 }}>
                                  {(p.pos==="Goalkeeper"
                                    ? [["SVS",dSaves,"#2563eb"],["CS",dCS,"#16a34a"],["APP",dApps,T.textMuted]]
                                    : (p.pos==="Defender" && (isClean2027 || totalDef > 0))
                                    ? [["DEF",totalDef,"#2563eb"],["G/A",dGoals+dAssists,"#e8002d"],["APP",dApps,T.textMuted]]
                                    : [["G",dGoals,"#e8002d"],["A",dAssists,T_GOLD],["APP",dApps,T.textMuted]]
                                  ).map(([l,v,c],idx,arr) => (
                                    <div key={l} style={{ flex:1, textAlign:"center", borderRight:idx<arr.length-1?`1px solid ${T.borderLight}`:"none" }}>
                                      <div className="bebas" style={{ fontSize:isMobile?17:20, color:c||T.text, lineHeight:1.05 }}>{v||0}</div>
                                      <div style={{ fontSize:isMobile?9.5:11, letterSpacing:isMobile?1:2, color:T.textDim, fontFamily:"'Bebas Neue',sans-serif", marginTop:2 }}>{l}</div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                              <div className="pcard-glow" />
                            </div>

                            {/* BACK FACE */}
                            <div className="pcard-back" style={{ background: themeMode==="dark" ? "linear-gradient(155deg, #1a1a1f 0%, #0d0d10 100%)" : "linear-gradient(155deg, #ffffff 0%, #f1efec 100%)", border: cardBorder, boxShadow: "0 18px 46px rgba(232,0,45,0.2)" }}>
                              <div style={{ height:3, background:topStrip }} />
                              <div style={{ padding: isMobile ? "12px" : "16px", flex:1, display:"flex", flexDirection:"column", justifyContent:"space-between" }}>
                                <div>
                                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8, paddingBottom:8, borderBottom:`1px solid ${T.borderLight}` }}>
                                    <div style={{ minWidth:0 }}>
                                      <div className="bebas" style={{ fontSize: isMobile?17:20, color:T.text, lineHeight:1, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{p.name}</div>
                                      <div style={{ fontSize:10, color:POS_COLOR[p.pos]||T_RED, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5, marginTop:2 }}>{p.pos.toUpperCase()} · {p.jersey ? `#${p.jersey}` : "TBD"}</div>
                                    </div>
                                    {isMobile ? (
                                      <button type="button" onClick={e => { e.stopPropagation(); setFlippedCards(prev => ({ ...prev, [p.id]: false })); }} style={{ background:T.hoverBg, border:`1px solid ${T.border}`, color:T.text, borderRadius:20, padding:"3px 8px", fontSize:10, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1, cursor:"pointer" }}>↻ FRONT</button>
                                    ) : (
                                      <span className="bebas" style={{ fontSize:18, color: isElite ? "#fbbf24" : T.textDim }}>{isClean2027 ? "2027" : `${pOvr} OVR`}</span>
                                    )}
                                  </div>

                                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:6, marginBottom:10 }}>
                                    {(p.pos==="Goalkeeper" ? [
                                      ["SAVES", dSaves, "#60a5fa"],
                                      ["CLEAN SHT", dCS, "#4ade80"],
                                      ["APPS", dApps, T.text],
                                      ["POTM", dPotm, T_GOLD]
                                    ] : [
                                      ["GOALS", dGoals, "#e8002d"],
                                      ["ASSISTS", dAssists, T_GOLD],
                                      ["DEF ACT", totalDef, "#22c55e"],
                                      ["G+A / M", gaPerMatch, "#38bdf8"]
                                    ]).map(([lbl, val, col]) => (
                                      <div key={lbl} style={{ background:T.bg2, border:`1px solid ${T.borderLight}`, borderRadius:8, padding:"6px 8px", textAlign:"center" }}>
                                        <div className="bebas" style={{ fontSize: isMobile?17:20, color:col, lineHeight:1 }}>{val}</div>
                                        <div style={{ fontSize:9.5, color:T.textDim, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5, marginTop:2 }}>{lbl}</div>
                                      </div>
                                    ))}
                                  </div>

                                  {milestones.length > 0 && (
                                    <div>
                                      <div style={{ fontSize:9.5, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5, color:T.textDim, marginBottom:4 }}>MILESTONES</div>
                                      <div style={{ display:"flex", flexWrap:"wrap", gap:4 }}>
                                        {milestones.slice(0, 4).map(b => (
                                          <span key={b.label} style={{ display:"inline-flex", alignItems:"center", gap:3, background:`${b.color}18`, border:`1px solid ${b.color}45`, color:b.color, padding:"2px 6px", borderRadius:12, fontSize:9.5, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1 }}>
                                            <span>{b.icon}</span>
                                            <span>{b.label}</span>
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>

                                <div className="bebas" style={{ textAlign:"center", padding:"7px 0", background:T_RED, color:"#fff", borderRadius:8, fontSize:12, letterSpacing:2, marginTop:8 }}>
                                  VIEW FULL PROFILE →
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
              }
            </div>
          </div>
        )}

        {/* ══════════════ PLAYER PROFILE ══════════════ */}
        {pg === "Players" && sel && (() => {
          const pc  = POS_COLOR[sel.pos] || T_RED;
          const isGK= sel.pos === "Goalkeeper";
          const isDef = sel.pos === "Defender";
          const totalDef = (sel.blocks||0) + (sel.interceptions||0) + (sel.clearances||0);
          const hasDefStats = totalDef > 0;
          return (
            <div className="page-transition" key={`profile-${sel.id}`} style={{ background:T.bg, minHeight:"100vh" }}>
              <div className="player-profile-grid" style={{ position:"relative", overflow: isMobile?"visible":"hidden" }}>
                {/* Left: Info card */}
                <div style={{ position:"relative", zIndex:3, display:"flex", flexDirection:"column", justifyContent:"center", padding: isMobile?`76px 18px 36px`:isTablet?`80px 28px 100px`:`96px 48px 120px 56px`, background:"linear-gradient(135deg,#18181b 0%,#202024 60%,#18181b 100%)", overflow:"hidden" }}>
                  <div style={{ position:"absolute", inset:0, backgroundImage:"repeating-linear-gradient(0deg,transparent,transparent 49px,rgba(255,255,255,0.014) 49px,rgba(255,255,255,0.014) 50px),repeating-linear-gradient(90deg,transparent,transparent 49px,rgba(255,255,255,0.014) 49px,rgba(255,255,255,0.014) 50px)", pointerEvents:"none" }} />
                  <div style={{ position:"absolute", top:"20%", left:"-5%", width:300, height:300, borderRadius:"50%", background:`radial-gradient(circle, ${pc}22 0%, transparent 70%)`, pointerEvents:"none" }} />
                  <div style={{ position:"absolute", top:0, left:0, bottom:0, width:3, background:`linear-gradient(to bottom, ${pc}, ${pc}60, transparent)` }} />
                  <button onClick={() => setSel(null)} className="bebas" style={{ position:"absolute", top:isMobile?72:20, left:isMobile?14:20, background:"rgba(255,255,255,0.08)", border:"1px solid rgba(255,255,255,0.18)", color:"rgba(255,255,255,0.9)", padding:"9px 24px", fontSize:14, letterSpacing:2.5, borderRadius:6, cursor:"pointer", zIndex:5, transition:"all 0.2s" }}>← BACK</button>
                  <div style={{ position:"relative", zIndex:2, maxWidth:560 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12 }}>
                      <div style={{ background:pc, borderRadius:6, padding:"5px 16px" }}>
                        <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:13, color:"white", letterSpacing:3 }}>{sel.pos.toUpperCase()}</span>
                      </div>
                      <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:13, color:"rgba(255,255,255,0.6)", letterSpacing:2.5 }}>NAFC · {season === "ALL" ? "ALL-TIME" : season}</span>
                    </div>
                    <div className="bebas" style={{ fontSize:isMobile?24:isTablet?28:34, color:pc, letterSpacing:4, lineHeight:1, marginBottom:6 }}>#{sel.jersey}</div>
                    <div className="bebas" style={{ fontSize: isMobile?"clamp(38px,9vw,54px)":isTablet?"clamp(48px,6vw,70px)":"clamp(58px,5vw,88px)", color:"#fff", lineHeight:0.9, letterSpacing:1.5, marginBottom:16 }}>{sel.name}</div>
                    <div style={{ width:64, height:4, background:`linear-gradient(90deg,${pc},transparent)`, marginBottom:24, borderRadius:2 }} />
                    {isMobile && sel.photoURL && (
                      <div style={{ width:"100%", height:260, borderRadius:14, overflow:"hidden", marginBottom:20, border:`1px solid ${pc}30` }}>
                        <img src={sel.photoURL} alt={sel.name} style={{ width:"100%", height:"100%", objectFit:"cover", objectPosition: getPhotoPos(sel, "center 35%") }} />
                      </div>
                    )}
                    {isMobile && !sel.photoURL && (
                      <div style={{ width:"100%", height:180, borderRadius:14, background:"rgba(255,255,255,0.04)", border:`1px solid rgba(255,255,255,0.08)`, display:"flex", alignItems:"center", justifyContent:"center", marginBottom:20 }}>
                        <div style={{ textAlign:"center" }}>
                          <svg width="60" height="60" viewBox="0 0 80 80" fill="none" style={{ opacity:0.15 }}><circle cx="40" cy="28" r="18" fill="white"/><path d="M6 76c0-18.778 15.222-34 34-34s34 15.222 34 34" fill="white"/></svg>
                          <div className="bebas" style={{ fontSize:12, color:"rgba(255,255,255,0.35)", letterSpacing:3, marginTop:8 }}>PHOTO COMING SOON</div>
                        </div>
                      </div>
                    )}
                    <div style={{ display:"flex", gap:0, background:"rgba(255,255,255,0.06)", border:"1px solid rgba(255,255,255,0.14)", borderRadius:12, overflow:"hidden" }}>
                      {(() => {
                        const isClean2027P = season === "2027" && !played.some(m => String(m.date || "").startsWith("2027"));
                        const z = v => isClean2027P ? 0 : (v || 0);
                        return (isGK
                          ?[["SAVES",z(sel.saves),"#60a5fa"],["CLEAN SHT",z(sel.cleanSheets),"#4ade80"],["APPS",z(sel.appearances),"rgba(255,255,255,0.85)"]]
                          :(isDef && (isClean2027P || hasDefStats))
                          ?[["BLOCKS",z(sel.blocks),"#60a5fa"],["INTERCEPT",z(sel.interceptions),"#38bdf8"],["CLEARANCES",z(sel.clearances),"#4ade80"],["APPS",z(sel.appearances),"rgba(255,255,255,0.85)"]]
                          :[["GOALS",z(sel.goals),"#e8002d"],["ASSISTS",z(sel.assists),"#fbbf24"],["APPS",z(sel.appearances),"rgba(255,255,255,0.85)"]]
                        ).map(([l,v,c],idx,arr) => (
                          <div key={l} style={{ flex:1, padding: isMobile?"14px 8px":"20px 16px", textAlign:"center", borderRight:idx<arr.length-1?"1px solid rgba(255,255,255,0.09)":"none", borderTop:`3px solid ${c}` }}>
                            <div className="bebas" style={{ fontSize: isMobile?34:isTablet?40:48, color:c, lineHeight:1 }}>{v||0}</div>
                            <div style={{ fontSize:12, letterSpacing:2.5, color:"rgba(255,255,255,0.7)", fontFamily:"'Bebas Neue',sans-serif", marginTop:6 }}>{l}</div>
                          </div>
                        ));
                      })()}
                    </div>
                  </div>
                </div>

                {/* Right: Photo (tablet + desktop) */}
                {!isMobile && (
                  <div style={{ position:"relative", overflow:"hidden", minHeight: isTablet?380:500, background:"#111" }}>
                    {sel.photoURL ? (
                      <>
                        <img src={sel.photoURL} alt={sel.name} style={{ position:"absolute", inset:0, width:"100%", height:"100%", objectFit:"cover", objectPosition: getPhotoPos(sel, "center 35%"), display:"block" }} />
                        <div style={{ position:"absolute", inset:0, background:"linear-gradient(to right, rgba(10,10,10,0.55) 0%, rgba(10,10,10,0.15) 30%, transparent 55%)" }} />
                        <div style={{ position:"absolute", inset:0, background:"linear-gradient(to bottom, transparent 55%, rgba(10,10,10,0.5) 100%)" }} />
                      </>
                    ) : (
                      <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column", gap:12 }}>
                        <svg width="100" height="100" viewBox="0 0 80 80" fill="none" style={{ opacity:0.06 }}><circle cx="40" cy="28" r="18" fill="white"/><path d="M6 76c0-18.778 15.222-34 34-34s34 15.222 34 34" fill="white"/></svg>
                        <div className="bebas" style={{ fontSize:14, color:"rgba(255,255,255,0.25)", letterSpacing:4 }}>PHOTO COMING SOON</div>
                      </div>
                    )}
                    <div style={{ position:"absolute", top:0, left:0, bottom:0, width:100, background:"linear-gradient(135deg, #0a0a0a 0%, #141414 100%)", clipPath:"polygon(0 0, 70% 0, 30% 100%, 0 100%)", zIndex:4, pointerEvents:"none" }} />
                    <div style={{ position:"absolute", top:0, left:0, right:0, height:3, background:`linear-gradient(90deg, ${pc} 0%, ${pc}60 40%, transparent 80%)`, zIndex:5 }} />
                  </div>
                )}

                {/* Bottom bar (tablet + desktop) */}
                {!isMobile && (
                  <div style={{ position:"absolute", bottom:0, left:0, right:0, zIndex:10, background:T.cardBg, borderTop:`1px solid ${T.border}`, display:"flex" }}>
                    {[["POSITION",sel.pos],["JERSEY",`#${sel.jersey}`],["CLUB","NAFC"],["SEASON",season === "ALL" ? "ALL-TIME" : season]].map(([l,v],i,arr) => (
                      <div key={l} style={{ flex:1, padding: isTablet?"14px 18px":"18px 28px", borderRight:i<arr.length-1?`1px solid ${T.borderLight}`:"none" }}>
                        <div style={{ fontFamily:"'Bebas Neue',sans-serif", letterSpacing:3, fontSize:11, color:T.textDim, marginBottom:4 }}>{l}</div>
                        <div style={{ fontFamily:"'Bebas Neue',sans-serif", letterSpacing:2, fontSize:isTablet?15:18, color:l==="JERSEY"?pc:T.text, display:"flex", alignItems:"center", gap:8 }}>
                          {l==="CLUB"&&<img src={LOGO} alt="NAFC" style={{ width:18 }} />}
                          {v}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Mobile info bar */}
              {isMobile && (
                <div style={{ background:T.cardBg, borderTop:`1px solid ${T.border}`, display:"grid", gridTemplateColumns:"1fr 1fr" }}>
                  {[["POSITION",sel.pos],["JERSEY",`#${sel.jersey}`],["CLUB","NAFC"],["SEASON",season === "ALL" ? "ALL-TIME" : season]].map(([l,v],i) => (
                    <div key={l} style={{ padding:"14px 16px", borderRight:i%2===0?`1px solid ${T.borderLight}`:"none", borderBottom:i<2?`1px solid ${T.borderLight}`:"none" }}>
                      <div style={{ fontFamily:"'Bebas Neue',sans-serif", letterSpacing:2.5, fontSize:11, color:T.textDim, marginBottom:3 }}>{l}</div>
                      <div style={{ fontFamily:"'Bebas Neue',sans-serif", letterSpacing:2, fontSize:16, color:l==="JERSEY"?pc:T.text }}>{v}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Stats section */}
              <div style={{ background:T.bg, padding: isMobile?`28px ${px} 40px`:`40px ${px} 56px` }}>
                <div style={{ maxWidth:900, margin:"0 auto" }}>
                  {season === "2027" && !played.some(m => String(m.date || "").startsWith("2027")) ? (
                    <div className="stat-card" style={{ padding: isMobile?"44px 22px":"64px 36px", textAlign:"center" }}>
                      <div className="bebas" style={{ fontSize:13, letterSpacing:3.5, color:kit.primary, marginBottom:10 }}>SEASON 2027 · COMING SOON</div>
                      <div className="bebas" style={{ fontSize: isMobile?38:52, color:T.text, lineHeight:0.95, marginBottom:12 }}>
                        NO 2027 STATS FOR <span style={{ color:kit.primary }}>{sel.name}</span>
                      </div>
                      <p style={{ fontSize:14.5, color:T.textMuted, maxWidth:460, margin:"0 auto 24px", lineHeight:1.6 }}>
                        Player DNA, ratings, recent form, and milestones for 2027 will build automatically once the first 2027 match is logged.
                      </p>
                      <div style={{ display:"flex", gap:10, justifyContent:"center", flexWrap:"wrap" }}>
                        <button onClick={() => setSeason("2026")} className="btn-red" style={{ padding:"12px 24px", borderRadius:8, color:"#0a0a0a" }}>
                          VIEW 2026 PROFILE
                        </button>
                        <button onClick={() => setSeason("ALL")} className="btn-outline" style={{ padding:"12px 24px", borderRadius:8 }}>
                          ALL-TIME PROFILE
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                  {/* Apple-grade Player DNA Matrix */}
                  <PlayerDnaRadar player={sel} potMonthAwards={getPlayerPotMonthAwards(sel.id, sel.name)} pc={pc} isMobile={isMobile} totalSeasonMatches={played.length} />

                  {/* Player Form Guide */}
                  <PlayerFormGuide player={sel} played={played} T={T} isMobile={isMobile} />

                  {/* Club Milestone Badges */}
                  {(() => {
                    const milestones = getPlayerMilestones(sel);
                    if (!milestones.length) return null;
                    return (
                      <div style={{ background:T.cardBg, border:`1px solid ${T.border}`, borderRadius:14, padding:"16px 18px", marginBottom:20 }}>
                        <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:12, letterSpacing:2.5, color:T.textDim, marginBottom:10 }}>🏅 CLUB MILESTONES & HONOURS</div>
                        <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                          {milestones.map(b => (
                            <div key={b.label} style={{ display:"inline-flex", alignItems:"center", gap:7, background:`${b.color}16`, border:`1px solid ${b.color}45`, color:b.color, padding:"6px 14px", borderRadius:24, fontSize:13, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5, boxShadow:`0 2px 10px ${b.color}15` }}>
                              <span style={{ fontSize:15 }}>{b.icon}</span>
                              <span>{b.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  <div style={{ display:"flex", justifyContent:"flex-end", marginBottom:20 }}>
                    <button onClick={() => setCompareModal({ a: sel, b: plrs.find(x => x.id !== sel.id) || sel })} className="bebas" style={{ background:T.subtleBg, border:`1px solid ${T.border}`, color:T.text, padding:"8px 20px", borderRadius:8, fontSize:13, letterSpacing:2, cursor:"pointer", display:"flex", alignItems:"center", gap:8, transition:"all 0.2s" }} onMouseEnter={e=>{e.currentTarget.style.borderColor=T_RED;e.currentTarget.style.color=T_RED;}} onMouseLeave={e=>{e.currentTarget.style.borderColor=T.border;e.currentTarget.style.color=T.text;}}>
                      ⚖️ COMPARE WITH TEAMMATE
                    </button>
                  </div>

                  <div style={{ display:"grid", gridTemplateColumns: isMobile?"1fr 1fr":"repeat(3,1fr)", gap:isMobile?10:14, marginBottom:32 }}>
                    {(() => {
                      const selPotMonthAwards = getPlayerPotMonthAwards(sel.id, sel.name);
                      if (isGK) {
                        return [
                          ["SAVES", sel.saves, "#2563eb", "Saves this season"],
                          ["CLEAN SHEETS", sel.cleanSheets, "#16a34a", "Games without conceding"],
                          ["APPEARANCES", sel.appearances, T.text, "Games played"],
                          ...(selPotMonthAwards.length>0?[["PLAYER OF MONTH",selPotMonthAwards.length,T_GOLD,selPotMonthAwards.map(a=>a.monthLabel.split(" ")[0]).join(", ")]]:[]),
                          ...(sel.potmCount>0?[["POTM AWARDS",sel.potmCount,"#eab308","Match MVP awards"]]:[])
                        ];
                      }
                      
                      const cards = [];
                      if (isDef && hasDefStats) {
                        cards.push(
                          ["BLOCKS", sel.blocks||0, "#2563eb", "Crucial shots & passes blocked"],
                          ["INTERCEPTIONS", sel.interceptions||0, "#0ea5e9", "Opponent attacks intercepted"],
                          ["CLEARANCES", sel.clearances||0, "#10b981", "Dangerous balls cleared"],
                          ["GOALS", sel.goals||0, T_RED, "Goals scored"],
                          ["ASSISTS", sel.assists||0, T_GOLD, "Assists provided"],
                          ["APPEARANCES", sel.appearances||0, T.text, "Matches played"]
                        );
                      } else if (hasDefStats) {
                        cards.push(
                          ["GOALS", sel.goals||0, T_RED, "Goals this season"],
                          ["ASSISTS", sel.assists||0, T_GOLD, "Assists provided"],
                          ["APPEARANCES", sel.appearances||0, T.text, "Matches played"],
                          ["BLOCKS", sel.blocks||0, "#2563eb", "Crucial shots & passes blocked"],
                          ["INTERCEPTIONS", sel.interceptions||0, "#0ea5e9", "Opponent attacks intercepted"],
                          ["CLEARANCES", sel.clearances||0, "#10b981", "Dangerous balls cleared"]
                        );
                      } else {
                        cards.push(
                          ["GOALS", sel.goals||0, T_RED, "Goals this season"],
                          ["ASSISTS", sel.assists||0, T_GOLD, "Assists provided"],
                          ["APPEARANCES", sel.appearances||0, T.text, "Games played"]
                        );
                      }

                      if (selPotMonthAwards.length > 0) {
                        cards.push(["PLAYER OF MONTH", selPotMonthAwards.length, T_GOLD, selPotMonthAwards.map(a=>a.monthLabel.split(" ")[0]).join(", ")]);
                      }
                      if ((sel.potmCount||0) > 0) {
                        cards.push(["POTM AWARDS", sel.potmCount, "#eab308", "Match MVP awards"]);
                      }

                      return cards;
                    })().map(([l,v,c,desc]) => (
                      <div key={l} className="profile-stat-box" style={{ borderTop:`3px solid ${c}` }}>
                        <div className="bebas" style={{ fontSize: isMobile?44:54, color:c, lineHeight:1, marginBottom:4 }}><StatNum value={v||0} /></div>
                        <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:isMobile?12:14, color:T.text, letterSpacing:2, marginBottom:4 }}>{l}</div>
                        <div style={{ fontSize:12, color:T.textDim }}>{desc}</div>
                      </div>
                    ))}
                  </div>
                    </>
                  )}
                  <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:14, marginTop:season === "2027" && !played.some(m => String(m.date || "").startsWith("2027")) ? 32 : 0 }}>
                    <div style={{ width:3, height:18, background:T_RED, borderRadius:2 }} />
                    <div className="bebas" style={{ fontSize:16, color:T.text, letterSpacing:2 }}>OTHER SQUAD MEMBERS</div>
                  </div>
                  <div style={{ display:"grid", gridTemplateColumns:`repeat(auto-fill,minmax(${isMobile?"140px":"180px"},1fr))`, gap:8 }}>
                    {plrs.filter(p=>p.id!==sel.id).map(p => (
                      <div key={p.id} onClick={() => { setSel(p); window.scrollTo(0,0); }} style={{ background:T.cardBg, border:`1px solid ${T.border}`, borderRadius:10, padding:"10px 12px", cursor:"pointer", transition:"all 0.2s", display:"flex", alignItems:"center", gap:8 }} onMouseEnter={e=>{e.currentTarget.style.borderColor=`${T_RED}60`;e.currentTarget.style.transform="translateY(-2px)";}} onMouseLeave={e=>{e.currentTarget.style.borderColor=T.border;e.currentTarget.style.transform="none";}}>
                        <div style={{ width:34, height:34, borderRadius:"50%", background:`${POS_COLOR[p.pos]||T_RED}20`, display:"flex", alignItems:"center", justifyContent:"center", overflow:"hidden", flexShrink:0, border:`2px solid ${POS_COLOR[p.pos]||T_RED}30` }}>
                          {p.photoURL?<img src={p.photoURL} alt={p.name} style={{ width:"100%", height:"100%", objectFit:"cover", objectPosition: getPhotoPos(p, "center 25%") }} />:<span className="bebas" style={{ fontSize:12, color:T.textDim }}>{p.jersey ? `#${p.jersey}` : "—"}</span>}
                        </div>
                        <div style={{ minWidth:0 }}>
                          <div style={{ fontWeight:600, fontSize:14, color:T.text, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{p.name}</div>
                          <div style={{ fontSize:10, color:POS_COLOR[p.pos]||T_RED, letterSpacing:2, fontFamily:"'Bebas Neue',sans-serif", marginTop:1 }}>{p.pos.slice(0,3).toUpperCase()}{p.jersey ? ` · #${p.jersey}` : ""}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ══════════════ FIXTURES ══════════════ */}
        {pg === "Fixtures" && (
          <div className="page-transition" key="page-Fixtures" style={{ background:T.bg, minHeight:"100vh", paddingBottom:60 }}>
            <div style={{ background:T.headerGrad, borderBottom:`1px solid ${T.border}`, padding:`${isMobile?"36px":"52px"} ${px}`, position:"relative", overflow:"hidden" }}>
              <div style={{ position:"absolute", inset:0, backgroundImage:`repeating-linear-gradient(45deg,transparent,transparent 24px,${T.borderLight} 24px,${T.borderLight} 25px)` }} />
              <div style={{ position:"absolute", top:0, left:0, right:0, height:3, background:`linear-gradient(90deg,${kit.primary},${kit.accent},transparent)` }} />
              <div style={{ maxWidth:900, margin:"0 auto", position:"relative", zIndex:1 }}>
                <div style={{ fontFamily:"'Bebas Neue',sans-serif", letterSpacing:3, fontSize:13, color:T.textDim, marginBottom:8 }}>SCHEDULE · {season === "ALL" ? "ALL SEASONS" : season}</div>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems: isMobile?"flex-start":"flex-end", flexWrap:"wrap", gap:12, marginBottom:20 }}>
                  <div className="bebas" style={{ fontSize: isMobile?42:isTablet?56:68, color:T.text, lineHeight:0.85 }}>FIXTURES <span style={{ color:kit.primary }}>& RESULTS</span></div>
                  <div style={{ display:"flex", gap:4, background:T.subtleBg, border:`1px solid ${T.border}`, padding:4, borderRadius:10 }}>
                    {[["2026","2026"],["2027","2027"],["ALL","ALL-TIME"]].map(([val, lbl]) => (
                      <button key={val} onClick={() => setSeason(val)} className="bebas" style={{ background: season===val ? kit.primary : "transparent", color: season===val ? (kitId==="volt"?"#0a0d07":"#fff") : T.textMuted, border:"none", padding:"7px 14px", fontSize:13, letterSpacing:1.5, borderRadius:7, cursor:"pointer", transition:"all 0.2s" }}>{lbl}</button>
                    ))}
                  </div>
                </div>
                {(() => {
                  const sPlayed = played.filter(m => season === "ALL" || (m.date && String(m.date).startsWith(season)));
                  const sWins = sPlayed.filter(m => m.result === "W").length;
                  const sDraws = sPlayed.filter(m => m.result === "D").length;
                  const sLosses = sPlayed.filter(m => m.result === "L").length;
                  return (
                    <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                      {[["WINS",sWins,"#16a34a","rgba(22,163,74,0.15)"],["DRAWS",sDraws,T_GOLD,"rgba(217,119,6,0.15)"],["LOSSES",sLosses,"#e8002d","rgba(232,0,45,0.15)"],["PLAYED",sPlayed.length,T.text,T.subtleBg]].map(([l,v,c,bg]) => (
                        <div key={l} style={{ display:"flex", alignItems:"center", gap:8, background:bg, border:`1px solid ${c}30`, borderRadius:10, padding: isMobile?"7px 14px":"10px 22px" }}>
                          <div className="bebas" style={{ fontSize: isMobile?26:34, color:c, lineHeight:1 }}><StatNum value={v} /></div>
                          <div style={{ fontSize:12, letterSpacing:2, color:T.textDim, fontFamily:"'Bebas Neue',sans-serif" }}>{l}</div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>

            <div style={{ maxWidth:900, margin:"0 auto", padding:`${isMobile?"20px":"32px"} ${px} 0` }}>
              {!mtchsLoaded
                ? <div style={{ display:"flex", flexDirection:"column", gap:isMobile?10:14 }}>
                    {[0,1,2,3,4].map(i => <SkeletonFixture key={i} T={T} />)}
                  </div>
                : mtchs.filter(m => season === "ALL" || (m.date && String(m.date).startsWith(season))).length === 0 && season === "2027"
                ? <div className="stat-card" style={{ padding: isMobile?"44px 22px":"68px 36px", textAlign:"center", marginTop:12 }}>
                    <div className="bebas" style={{ fontSize:13, letterSpacing:3.5, color:kit.primary, marginBottom:10 }}>SEASON 2027 · COMING SOON</div>
                    <div className="bebas" style={{ fontSize: isMobile?40:56, color:T.text, lineHeight:0.95, marginBottom:14 }}>
                      NO 2027 FIXTURES <span style={{ color:kit.primary }}>YET</span>
                    </div>
                    <p style={{ fontSize:14.5, color:T.textMuted, maxWidth:460, margin:"0 auto 26px", lineHeight:1.6 }}>
                      New season fixtures and results will appear here automatically as soon as they are published.
                    </p>
                    <div style={{ display:"flex", gap:10, justifyContent:"center", flexWrap:"wrap" }}>
                      <button onClick={() => setSeason("2026")} className="btn-red" style={{ padding:"12px 24px", borderRadius:8, color:"#0a0d07" }}>
                        VIEW 2026 FIXTURES
                      </button>
                      <button onClick={() => setSeason("ALL")} className="btn-outline" style={{ padding:"12px 24px", borderRadius:8 }}>
                        ALL-TIME FIXTURES
                      </button>
                    </div>
                  </div>
                : mtchs.filter(m => season === "ALL" || (m.date && String(m.date).startsWith(season))).length === 0
                ? <div style={{ textAlign:"center", padding:60, color:T.textDim, fontSize:15 }}>No {season} matches logged yet.</div>
                : <div style={{ display:"flex", flexDirection:"column", gap:isMobile?10:14 }}>
                    {mtchs.filter(m => season === "ALL" || (m.date && String(m.date).startsWith(season))).map((m,i) => {
                      const isW=m.result==="W", isD=m.result==="D", isUpc=m.result==="upcoming";
                      const ac=isUpc?"#2563eb":isW?"#16a34a":isD?T_GOLD:"#e8002d";
                      const rl=isUpc?"UPCOMING":isW?"WIN":isD?"DRAW":"LOSS";
                      return (
                        <div key={m.id} className="fx-timeline-card" onClick={() => setSelMatch(m)} style={{ animation:`fadeUp 0.3s ${i*0.05}s ease both`, borderLeft:`4px solid ${ac}`, ...(kitId === "volt" ? {} : { background:`linear-gradient(90deg, ${ac}0e 0%, ${T.cardBg} 32%)` }) }}>
                          <div style={{ height:3, background:`linear-gradient(90deg,${ac},${ac}50,transparent)` }} />
                          <div style={{ padding: isMobile?"16px 14px":"20px 24px" }}>
                            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:14, flexWrap:"wrap", gap:6 }}>
                              {/* ── Result + competition + FMT BADGE ── */}
                              <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                                <div style={{ display:"flex", alignItems:"center", gap:6, background:`${ac}12`, border:`1px solid ${ac}30`, borderRadius:20, padding:"4px 14px" }}>
                                  <div style={{ width:6, height:6, borderRadius:"50%", background:ac, flexShrink:0 }} />
                                  <span style={{ fontFamily:"'Bebas Neue',sans-serif", color:ac, fontSize:12, letterSpacing:2 }}>{rl}</span>
                                </div>
                                {m.competition && (
                                  <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:12, color:T.textDim, letterSpacing:1.5, background:T.subtleBg, padding:"4px 14px", borderRadius:20 }}>{m.competition.toUpperCase()}</span>
                                )}
                                {m.fmt && (
                                  <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:12, color:"white", letterSpacing:1.5, background:"#0033a0", padding:"4px 14px", borderRadius:20 }}>{m.fmt}</span>
                                )}
                              </div>
                              <span style={{ fontSize:13, color:T.textDim, fontWeight:500 }}>{m.date}{m.venue ? ` · ${m.venue}` : ""}</span>
                            </div>
                            {(() => {
                              const teamName = m.team || "NAFC";
                              const isTeamEFC = teamName.includes("EFC") || teamName.includes("ENNE");
                              const isOppEFC = (m.opponent || "").includes("EFC") || (m.opponent || "").includes("ENNE");
                              return (
                                <div style={{ display:"flex", alignItems:"center", gap: isMobile?8:16 }}>
                                  {/* Team 1 (NAFC / EFC) */}
                                  <div style={{ display:"flex", alignItems:"center", gap: isMobile?8:12, flex:1 }}>
                                    <div style={{ width: isMobile?42:50, height: isMobile?42:50, borderRadius:12, background: isTeamEFC ? "rgba(37,99,235,0.12)" : T.subtleBg, border:`1px solid ${isTeamEFC ? "rgba(37,99,235,0.3)" : T.border}`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                                      {isTeamEFC ? <span style={{ fontFamily:"'Bebas Neue',sans-serif", color:"#2563eb", fontSize: isMobile?14:16, fontWeight:700 }}>EFC</span> : <img src={LOGO} alt="NAFC" style={{ width: isMobile?28:34 }} />}
                                    </div>
                                    <div>
                                      <div className="bebas" style={{ fontSize: isMobile?20:25, color: isTeamEFC ? "#3b82f6" : T.text, letterSpacing:1, lineHeight:1 }}>{teamName}</div>
                                      <div style={{ fontSize:11, color:T.textDim, letterSpacing:2, fontFamily:"'Bebas Neue',sans-serif", marginTop:2 }}>HOME</div>
                                    </div>
                                  </div>
                                  {/* Score */}
                                  <div style={{ textAlign:"center", flexShrink:0 }}>
                                    {isUpc ? (
                                      <div style={{ background:"rgba(37,99,235,0.07)", border:"1px solid rgba(37,99,235,0.18)", borderRadius:10, padding: isMobile?"6px 12px":"8px 20px" }}>
                                        <div className="bebas" style={{ fontSize: isMobile?16:20, color:"#2563eb", letterSpacing:3, lineHeight:1 }}>VS</div>
                                        <div style={{ fontSize:11, color:T.textDim, letterSpacing:2, marginTop:2, fontFamily:"'Bebas Neue',sans-serif" }}>TBD</div>
                                      </div>
                                    ) : (
                                      <div style={{ display:"flex", alignItems:"center", gap: isMobile?6:10, background:`${ac}08`, border:`1px solid ${ac}18`, borderRadius:12, padding: isMobile?"6px 12px":"8px 18px" }}>
                                        <span className="bebas fx-score-font" style={{ fontSize: isMobile?40:isTablet?50:58, color:T.text, lineHeight:1, minWidth: isMobile?26:36, textAlign:"center" }}>{m.nafcScore}</span>
                                        <span style={{ fontSize: isMobile?16:20, color:T.textDim, fontWeight:300 }}>—</span>
                                        <span className="bebas fx-score-font" style={{ fontSize: isMobile?40:isTablet?50:58, color:T.textMuted, lineHeight:1, minWidth: isMobile?26:36, textAlign:"center" }}>{m.opponentScore}</span>
                                      </div>
                                    )}
                                  </div>
                                  {/* Opponent */}
                                  <div style={{ display:"flex", alignItems:"center", gap: isMobile?8:12, flex:1, justifyContent:"flex-end" }}>
                                    <div style={{ textAlign:"right" }}>
                                      <div className="bebas" style={{ fontSize: isMobile?18:23, color: isOppEFC ? "#3b82f6" : T.textMuted, letterSpacing:1, lineHeight:1 }}>{m.opponent}</div>
                                      <div style={{ fontSize:11, color:T.textDim, letterSpacing:2, fontFamily:"'Bebas Neue',sans-serif", marginTop:2 }}>AWAY</div>
                                    </div>
                                    <div style={{ width: isMobile?42:50, height: isMobile?42:50, borderRadius:12, background: isOppEFC ? "rgba(37,99,235,0.12)" : T.subtleBg, border:`1px solid ${isOppEFC ? "rgba(37,99,235,0.3)" : T.border}`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, fontSize: isOppEFC ? 15 : isMobile?22:26 }}>
                                      {isOppEFC ? <span style={{ fontFamily:"'Bebas Neue',sans-serif", color:"#2563eb", fontSize: isMobile?14:16, fontWeight:700 }}>EFC</span> : "🛡️"}
                                    </div>
                                  </div>
                                </div>
                              );
                            })()}
                            {/* Scorers & POTM */}
                            {!isUpc && ((m.scorers && m.scorers.length > 0) || m.potm) && (
                              <div style={{ marginTop:14, paddingTop:12, borderTop:`1px solid ${T.borderLight}`, display:"flex", alignItems:"center", justifyContent:"space-between", gap:8, flexWrap:"wrap" }}>
                                {m.scorers && m.scorers.length > 0 ? (
                                  <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                                    <span style={{ fontSize:14 }}>⚽</span>
                                    <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:12, color:T.textDim, letterSpacing:2 }}>SCORERS</span>
                                    {m.scorers.map((s,si) => (
                                      <span key={si} style={{ fontSize:13, color:T.text, fontWeight:600, background:T.subtleBg, padding:"4px 12px", borderRadius:16, border:`1px solid ${T.borderLight}` }}>
                                        {typeof s==="string"?s:s.name}{typeof s==="object"&&s.goals>1?` ×${s.goals}`:""}
                                      </span>
                                    ))}
                                  </div>
                                ) : <div />}
                                {m.potm && (
                                  <div style={{ display:"inline-flex", alignItems:"center", gap:6, background:"rgba(217,119,6,0.12)", border:"1px solid rgba(217,119,6,0.3)", padding:"4px 12px", borderRadius:16 }}>
                                    <span style={{ fontSize:13 }}>⭐</span>
                                    <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:12, color:T_GOLD, letterSpacing:1.5 }}>
                                      POTM: {typeof m.potm === "object" ? m.potm.name : m.potm}
                                    </span>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
              }
            </div>
          </div>
        )}

        {/* ══════════════ STATS ══════════════ */}
        {pg === "Stats" && (
          <div className="page-transition" key="page-Stats" style={{ background:T.bg, minHeight:"100vh", paddingBottom:60 }}>
            <div style={{ background:T.headerGrad, borderBottom:`1px solid ${T.border}`, padding:`${isMobile?"28px":"46px"} ${px} ${isMobile?"20px":"32px"}`, position:"relative", overflow:"hidden" }}>
              <div style={{ position:"absolute", inset:0, backgroundImage:`repeating-linear-gradient(0deg,transparent,transparent 59px,${T.borderLight} 59px,${T.borderLight} 60px),repeating-linear-gradient(90deg,transparent,transparent 59px,${T.borderLight} 59px,${T.borderLight} 60px)` }} />
              <div style={{ maxWidth:1100, margin:"0 auto", position:"relative", zIndex:1 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems: isMobile?"flex-start":"flex-end", flexWrap:"wrap", gap:14 }}>
                  <div>
                    <div className="section-label" style={{ marginBottom:8, fontSize:13 }}>{season === "2027" ? "SEASON 2027" : statTab==="season" ? (season === "ALL" ? "ALL-TIME ARCHIVE" : "SEASON 2026") : getMonthLabel(activeMonth)}</div>
                    <div className="bebas" style={{ fontSize: isMobile?46:isTablet?58:68, color:T.text, lineHeight:0.88 }}>PLAYER <span style={{ color:T_RED }}>STATISTICS</span></div>
                    <div style={{ fontSize:13, color:T.textDim, marginTop:10, letterSpacing:1 }}>{season === "2027" && played.filter(m => String(m.date || "").startsWith("2027")).length === 0 ? "Awaiting first 2027 fixture" : "↓ Click any player to view their full profile"}</div>
                  </div>
                  {/* Tab switcher */}
                  {!(season === "2027" && played.filter(m => String(m.date || "").startsWith("2027")).length === 0) && (
                  <div style={{ position:"relative", display:"flex", background: themeMode==="dark" ? "rgba(0,0,0,0.55)" : "rgba(0,0,0,0.06)", border:`1px solid ${T.border}`, padding:4, borderRadius:14, boxShadow:"inset 0 1px 3px rgba(0,0,0,0.3)" }}>
                    <div style={{ position:"absolute", top:4, bottom:4, left: statTab==="season" ? 4 : "calc(50% + 2px)", width:"calc(50% - 6px)", background:T_RED, borderRadius:10, transition:"all 0.35s cubic-bezier(0.16,1,0.3,1)", boxShadow:`0 4px 16px ${T_RED}66, inset 0 1px 0 rgba(255,255,255,0.3)`, zIndex:1 }} />
                    <button onClick={() => setStatTab("season")} className="bebas" style={{ position:"relative", zIndex:2, flex:1, background:"transparent", color:statTab==="season"?"#fff":T.textMuted, border:"none", padding:isMobile?"10px 16px":"12px 28px", fontSize:isMobile?14:16, cursor:"pointer", letterSpacing:2, transition:"color 0.25s" }}>
                      🏆 ALL-TIME SEASON
                    </button>
                    <button onClick={() => setStatTab("month")} className="bebas" style={{ position:"relative", zIndex:2, flex:1, background:"transparent", color:statTab==="month"?"#fff":T.textMuted, border:"none", padding:isMobile?"10px 16px":"12px 28px", fontSize:isMobile?14:16, cursor:"pointer", letterSpacing:2, transition:"color 0.25s" }}>
                      📅 MONTHLY LEADERS
                    </button>
                  </div>
                  )}
                </div>
              </div>
            </div>

            <div style={{ maxWidth:1100, margin:"0 auto", padding:`24px ${px} 0` }}>
              {season === "2027" && played.filter(m => String(m.date || "").startsWith("2027")).length === 0 ? (
                <div className="stat-card" style={{ padding: isMobile?"44px 22px":"68px 36px", textAlign:"center", marginTop:12 }}>
                  <div className="bebas" style={{ fontSize:13, letterSpacing:3.5, color:kit.primary, marginBottom:10 }}>SEASON 2027 · COMING SOON</div>
                  <div className="bebas" style={{ fontSize: isMobile?40:56, color:T.text, lineHeight:0.95, marginBottom:14 }}>
                    NO 2027 STATS <span style={{ color:kit.primary }}>YET</span>
                  </div>
                  <p style={{ fontSize:14.5, color:T.textMuted, maxWidth:460, margin:"0 auto 26px", lineHeight:1.6 }}>
                    Season 2027 starts with a clean slate. Goals, assists, defensive stats, monthly leaders, and milestones will appear automatically as soon as the first 2027 match is logged.
                  </p>
                  <div style={{ display:"flex", gap:10, justifyContent:"center", flexWrap:"wrap" }}>
                    <button onClick={() => setSeason("2026")} className="btn-red" style={{ padding:"12px 24px", borderRadius:8, color:"#0a0d07" }}>
                      VIEW 2026 STATS
                    </button>
                    <button onClick={() => setSeason("ALL")} className="btn-outline" style={{ padding:"12px 24px", borderRadius:8 }}>
                      ALL-TIME STATS
                    </button>
                  </div>
                </div>
              ) : statTab === "month" ? (
                <>
                  {/* Month Pills Selector */}
                  {availableMonths.length > 0 && (
                    <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:22, flexWrap:"wrap" }}>
                      <span className="section-label" style={{ marginRight:4, fontSize:13 }}>SELECT MONTH:</span>
                      {availableMonths.map(ym => (
                        <button key={ym} onClick={() => setSelMonth(ym)} className="bebas" style={{ background:activeMonth===ym?T_RED:T.subtleBg, color:activeMonth===ym?"#fff":T.textMuted, border:`1px solid ${activeMonth===ym?T_RED:T.border}`, padding:"9px 20px", fontSize:isMobile?14:15, letterSpacing:2, borderRadius:8, cursor:"pointer", transition:"all 0.2s" }}>
                          {getMonthLabel(ym)}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Player of the Month Spotlight Banner */}
                  {topPerformerMonth && ((topPerformerMonth.monthContributions || topPerformerMonth.contributions || 0) > 0 || (topPerformerMonth.monthAppearances || topPerformerMonth.appearances || 0) > 0) && (
                    <div style={{ background:"linear-gradient(135deg, #18181b 0%, #27272a 100%)", borderRadius:16, border:"1px solid rgba(255,255,255,0.12)", padding: isMobile?"20px 18px":"26px 34px", marginBottom:24, display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:16, boxShadow:"0 12px 32px rgba(0,0,0,0.3)", position:"relative", overflow:"hidden" }}>
                      <div style={{ position:"absolute", right:-10, bottom:-20, fontSize:130, fontFamily:"'Bebas Neue',sans-serif", opacity:0.04, color:"#fff", pointerEvents:"none" }}>#{topPerformerMonth.jersey}</div>
                      <div style={{ display:"flex", alignItems:"center", gap:18, zIndex:1 }}>
                        <div style={{ width:isMobile?68:84, height:isMobile?68:84, borderRadius:"50%", background:`${POS_COLOR[topPerformerMonth.pos]||T_RED}20`, border:`2.5px solid ${POS_COLOR[topPerformerMonth.pos]||T_RED}`, overflow:"hidden", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center" }}>
                          {topPerformerMonth.photoURL ? <img src={topPerformerMonth.photoURL} alt={topPerformerMonth.name} style={{ width:"100%", height:"100%", objectFit:"cover", objectPosition: getPhotoPos(topPerformerMonth, "center 35%") }} /> : <span className="bebas" style={{ fontSize:24, color:"#fff" }}>#{topPerformerMonth.jersey}</span>}
                        </div>
                        <div>
                          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4, flexWrap:"wrap" }}>
                            <span style={{ background:"#d97706", color:"white", fontFamily:"'Bebas Neue',sans-serif", fontSize:13, letterSpacing:2, padding:"4px 12px", borderRadius:4 }}>⭐ PLAYER OF THE MONTH</span>
                            <span style={{ color:"rgba(255,255,255,0.6)", fontSize:13, letterSpacing:2, fontFamily:"'Bebas Neue',sans-serif" }}>{getMonthLabel(activeMonth)}</span>
                            <button onClick={() => setShowPotmRules(true)} style={{ background:"rgba(255,255,255,0.12)", border:"1px solid rgba(255,255,255,0.22)", color:"#ffffff", borderRadius:20, padding:"3px 10px", fontSize:11, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5, cursor:"pointer", transition:"all 0.2s" }} onMouseEnter={e=>e.currentTarget.style.background="rgba(255,255,255,0.25)"} onMouseLeave={e=>e.currentTarget.style.background="rgba(255,255,255,0.12)"}>ⓘ HOW IT'S SCORED</button>
                          </div>
                          <div className="bebas" style={{ fontSize:isMobile?32:44, color:"#fff", letterSpacing:1, lineHeight:1 }}>{topPerformerMonth.name}</div>
                          <div style={{ fontSize:15, color:POS_COLOR[topPerformerMonth.pos]||T_RED, letterSpacing:2, fontFamily:"'Bebas Neue',sans-serif", marginTop:4 }}>{topPerformerMonth.pos.toUpperCase()} · #{topPerformerMonth.jersey}</div>
                        </div>
                      </div>
                      <div style={{ display:"flex", gap:14, zIndex:1, flexWrap:"wrap" }}>
                        {[
                          ["GOALS", topPerformerMonth.monthGoals ?? topPerformerMonth.goals ?? 0, T_RED],
                          ["ASSISTS", topPerformerMonth.monthAssists ?? topPerformerMonth.assists ?? 0, T_GOLD],
                          ...((topPerformerMonth.monthDefActions || topPerformerMonth.defActions) > 0 ? [["DEF ACTIONS", topPerformerMonth.monthDefActions || topPerformerMonth.defActions, "#22c55e"]] : []),
                          ...((topPerformerMonth.monthPotmCount || topPerformerMonth.potmCount) > 0 ? [["POTM", topPerformerMonth.monthPotmCount || topPerformerMonth.potmCount, "#fbbf24"]] : []),
                          ["MATCHES", topPerformerMonth.monthAppearances ?? topPerformerMonth.appearances ?? 0, "#3b82f6"]
                        ].map(([l,v,c]) => (
                          <div key={l} style={{ background:"rgba(255,255,255,0.06)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:10, padding:"12px 18px", textAlign:"center", minWidth:80 }}>
                            <div className="bebas" style={{ fontSize:isMobile?30:40, color:c, lineHeight:1 }}>{v}</div>
                            <div style={{ fontSize:12, letterSpacing:2, color:"rgba(255,255,255,0.6)", fontFamily:"'Bebas Neue',sans-serif", marginTop:3 }}>{l}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Monthly Summary cards */}
                  <div className="stat-grid-4" style={{ display:"grid", gap:isMobile?10:14, marginBottom:24 }}>
                    {[["MONTHLY RECORD",`${monthWins}W - ${monthDraws}D - ${monthLosses}L`,"#2563eb"],["TEAM GOALS",monthGoalsCount,T_RED],["TOP SCORER",topScorerMonth&&topScorerMonth.monthGoals>0?`${topScorerMonth.name} (${topScorerMonth.monthGoals})`:"—",T_GOLD],["TOP PLAYMAKER",topAssistMonth&&topAssistMonth.monthAssists>0?`${topAssistMonth.name} (${topAssistMonth.monthAssists})`:"—","#16a34a"]].map(([l,v,c]) => (
                      <div key={l} style={{ background:T.cardBg, border:`1px solid ${T.border}`, padding: isMobile?"16px 14px":"22px 20px", borderTop:`3px solid ${c}`, borderRadius:12 }}>
                        <div className="bebas" style={{ fontSize: typeof v==="number"?(isMobile?40:54):(isMobile?24:30), color:c, lineHeight:1.1 }}>
                          {typeof v==="number" ? <StatNum value={v} /> : v}
                        </div>
                        <div style={{ fontSize:13, letterSpacing:2, color:T.textMuted, marginTop:6, fontFamily:"'Bebas Neue',sans-serif" }}>{l}</div>
                      </div>
                    ))}
                  </div>

                  {/* Monthly Leaderboards (Podium + Category Switcher) */}
                  <LeaderboardShowcase
                    T={T}
                    isMobile={isMobile}
                    onSelectPlayer={setSelStatPlayer}
                    boards={[
                      {
                        key: "m-goals",
                        shortTitle: "GOALS",
                        title: `TOP SCORERS (${getMonthLabel(activeMonth)})`,
                        unitLabel: "GOALS",
                        color: T_RED,
                        icon: "⚽",
                        emptyMsg: "No goals recorded for this month.",
                        sorted: [...playerMonthlyStats].filter(p => (p.monthGoals || 0) > 0).sort((a,b) => (b.monthGoals||0) - (a.monthGoals||0) || (b.monthAssists||0) - (a.monthAssists||0)),
                        renderValue: p => p.monthGoals || 0,
                        subValue: null
                      },
                      {
                        key: "m-assists",
                        shortTitle: "ASSISTS",
                        title: `TOP ASSISTS (${getMonthLabel(activeMonth)})`,
                        unitLabel: "ASSISTS",
                        color: T_GOLD,
                        icon: "🅰️",
                        emptyMsg: "No assists recorded for this month.",
                        sorted: [...playerMonthlyStats].filter(p => (p.monthAssists || 0) > 0).sort((a,b) => (b.monthAssists||0) - (a.monthAssists||0) || (b.monthGoals||0) - (a.monthGoals||0)),
                        renderValue: p => p.monthAssists || 0,
                        subValue: null
                      },
                      {
                        key: "m-def",
                        shortTitle: "DEFENSE",
                        title: `DEFENSIVE LEADERS (${getMonthLabel(activeMonth)})`,
                        unitLabel: "ACTIONS",
                        color: "#2563eb",
                        icon: "🛡️",
                        emptyMsg: "No defensive actions recorded for this month.",
                        sorted: [...playerMonthlyStats].filter(p => (p.monthDefActions || 0) > 0).sort((a,b) => (b.monthDefActions||0) - (a.monthDefActions||0) || (b.monthAppearances||0) - (a.monthAppearances||0)),
                        renderValue: p => p.monthDefActions || 0,
                        subValue: p => [p.monthBlocks>0&&`${p.monthBlocks} Blk`, p.monthInterceptions>0&&`${p.monthInterceptions} Int`, p.monthClearances>0&&`${p.monthClearances} Clr`].filter(Boolean).join(" · ") || null
                      },
                      {
                        key: "m-apps",
                        shortTitle: "APPEARANCES",
                        title: `APPEARANCES (${getMonthLabel(activeMonth)})`,
                        unitLabel: "APPS",
                        color: "#16a34a",
                        icon: "🎽",
                        emptyMsg: "No appearances recorded for this month.",
                        sorted: [...playerMonthlyStats].filter(p => (p.monthAppearances || 0) > 0).sort((a,b) => (b.monthAppearances||0) - (a.monthAppearances||0) || (b.monthGoals||0) - (a.monthGoals||0)),
                        renderValue: p => p.monthAppearances || 0,
                        subValue: null
                      },
                      {
                        key: "m-potm",
                        shortTitle: "POTM",
                        title: `POTM AWARDS (${getMonthLabel(activeMonth)})`,
                        unitLabel: "AWARDS",
                        color: "#d97706",
                        icon: "⭐",
                        emptyMsg: "No POTM awards recorded for this month.",
                        sorted: [...playerMonthlyStats].filter(p => (p.monthPotmCount || 0) > 0).sort((a,b) => (b.monthPotmCount||0) - (a.monthPotmCount||0) || (b.monthGoals||0) - (a.monthGoals||0)),
                        renderValue: p => p.monthPotmCount || 0,
                        subValue: null
                      }
                    ]}
                  />
                </>
              ) : (
                <>
                  {/* Monthly MVP Roll of Honour */}
                  {monthlyWinners.length > 0 && (
                    <div style={{ background:T.cardBg, border:`1px solid ${T.border}`, borderTop:`4px solid ${T_GOLD}`, borderRadius:14, padding: isMobile?"18px 14px":"22px 24px", marginBottom:24, boxShadow:"0 4px 20px rgba(0,0,0,0.06)" }}>
                      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14, flexWrap:"wrap", gap:8 }}>
                        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                          <span style={{ fontSize:22 }}>👑</span>
                          <span className="bebas" style={{ fontSize:20, color:T.text, letterSpacing:1.5 }}>PLAYER OF THE MONTH ROLL OF HONOUR</span>
                        </div>
                        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                          <button onClick={() => setShowPotmRules(true)} style={{ background:T.hoverBg, border:`1px solid ${T.borderLight}`, color:T.textMuted, borderRadius:6, padding:"4px 10px", fontSize:11, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5, cursor:"pointer", transition:"all 0.2s" }} onMouseEnter={e=>{e.currentTarget.style.color=T_GOLD;e.currentTarget.style.borderColor=T_GOLD;}} onMouseLeave={e=>{e.currentTarget.style.color=T.textMuted;e.currentTarget.style.borderColor=T.borderLight;}}>ⓘ SCORING RULES</button>
                          <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:12, color:T_GOLD, background:"rgba(217,119,6,0.12)", border:"1px solid rgba(217,119,6,0.3)", padding:"3px 10px", borderRadius:4, letterSpacing:1.5 }}>MONTHLY MVPS</span>
                        </div>
                      </div>
                      <div style={{ display:"grid", gridTemplateColumns: isMobile?"1fr":isTablet?"repeat(2, 1fr)":"repeat(4, 1fr)", gap:10 }}>
                        {monthlyWinners.map(w => (
                          <div key={w.ym} onClick={() => { const p = plrs.find(x => x.id === w.winnerId); if (p) setSelStatPlayer(p); }} style={{ background: themeMode==="dark" ? "linear-gradient(135deg, rgba(234,179,8,0.1) 0%, rgba(24,24,27,0.8) 100%)" : "linear-gradient(135deg, rgba(234,179,8,0.06) 0%, #ffffff 100%)", border:"1px solid rgba(234,179,8,0.25)", borderRadius:10, padding:"12px 14px", display:"flex", alignItems:"center", gap:12, cursor:"pointer", transition:"all 0.2s" }} onMouseEnter={e=>{e.currentTarget.style.borderColor=T_GOLD;e.currentTarget.style.transform="translateY(-2px)";}} onMouseLeave={e=>{e.currentTarget.style.borderColor="rgba(234,179,8,0.25)";e.currentTarget.style.transform="none";}}>
                            <div style={{ width:42, height:42, borderRadius:"50%", background:"rgba(234,179,8,0.2)", border:`2px solid ${T_GOLD}`, overflow:"hidden", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center" }}>
                              {w.photoURL ? <img src={w.photoURL} alt={w.winnerName} style={{ width:"100%", height:"100%", objectFit:"cover", objectPosition: getPhotoPos(w, "center 35%") }} /> : <span className="bebas" style={{ fontSize:14, color:T_GOLD }}>#{w.jersey}</span>}
                            </div>
                            <div style={{ minWidth:0 }}>
                              <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:11, color:T_GOLD, letterSpacing:1.5 }}>{w.monthLabel}</div>
                              <div style={{ fontWeight:700, fontSize:15, color:T.text, lineHeight:1.1, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{w.winnerName}</div>
                              <div style={{ fontSize:11, color:T.textDim, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1, marginTop:2 }}>
                                {w.goals > 0 && `${w.goals}G `}{w.assists > 0 && `${w.assists}A `}{w.potmCount > 0 && `⭐${w.potmCount} `}{w.appearances > 0 && `· ${w.appearances}M`}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Pinterest/Apple Dynamic Club Records Bento Grid */}
                  <div style={{ marginBottom:28 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
                      <span style={{ fontSize:20 }}>⚡</span>
                      <span className="bebas" style={{ fontSize:22, color:T.text, letterSpacing:1.5 }}>CLUB RECORDS & HIGHLIGHTS MATRIX</span>
                    </div>

                    <div style={{ display:"grid", gridTemplateColumns: isMobile ? "1fr" : isTablet ? "1fr 1fr" : "repeat(3, 1fr)", gap:14 }}>
                      {/* Box 1: Dynamic Golden Boot Chase */}
                      {(() => {
                        const topScorers = [...plrs].filter(p => (p.goals||0) > 0).sort((a,b) => (b.goals||0) - (a.goals||0));
                        const s1 = topScorers[0] || { name:"—", goals:0, appearances:1 };
                        const s2 = topScorers[1] || { name:"—", goals:0, appearances:1 };
                        const totalTopG = (s1.goals||0) + (s2.goals||0) || 1;
                        const s1Pct = Math.round(((s1.goals||0) / totalTopG) * 100);
                        const s2Pct = 100 - s1Pct;
                        const s1Rate = ((s1.goals||0) / Math.max(1, s1.appearances||0)).toFixed(2);
                        const s2Rate = ((s2.goals||0) / Math.max(1, s2.appearances||0)).toFixed(2);
                        return (
                          <div style={{ background: themeMode==="dark" ? "linear-gradient(145deg, rgba(232,0,45,0.08) 0%, rgba(24,24,27,0.9) 100%)" : T.cardBg, border:`1px solid ${T_RED}35`, borderRadius:14, padding:"18px 20px", display:"flex", flexDirection:"column", justifyContent:"space-between" }}>
                            <div>
                              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                                <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:12, letterSpacing:2, color:T_RED }}>👟 THE GOLDEN BOOT CHASE</span>
                                <span style={{ fontSize:11, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1, color:T.textDim }}>TOP 2 SCORERS</span>
                              </div>
                              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:6 }}>
                                <span className="bebas" style={{ fontSize:24, color:T.text }}>{s1.name} ({s1.goals}G)</span>
                                <span className="bebas" style={{ fontSize:20, color:T_GOLD }}>{s2.name} ({s2.goals}G)</span>
                              </div>
                              <div style={{ height:7, borderRadius:4, background:"rgba(255,255,255,0.08)", overflow:"hidden", display:"flex", marginBottom:10 }}>
                                <div style={{ width: s1Pct + "%", background:T_RED, transition:"width 0.6s ease" }} />
                                <div style={{ width: s2Pct + "%", background:T_GOLD, transition:"width 0.6s ease" }} />
                              </div>
                            </div>
                            <div style={{ fontSize:12, color:T.textDim, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1 }}>
                              STRIKE RATES: <span style={{ color:T.text }}>{s1Rate} G/M</span> vs <span style={{ color:T_GOLD }}>{s2Rate} G/M</span>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Box 2: Dynamic Season Form & Clean Sheets */}
                      {(() => {
                        const csCount = played.filter(m => (m.opponentScore ?? m.goalsAgainst) === 0).length;
                        const csPct = played.length ? Math.round((csCount / played.length) * 100) : 0;
                        const totalWins = played.filter(m => m.result === "W").length;
                        const winPct = played.length ? Math.round((totalWins / played.length) * 100) : 0;
                        return (
                          <div style={{ background: themeMode==="dark" ? "linear-gradient(145deg, rgba(16,185,129,0.08) 0%, rgba(24,24,27,0.9) 100%)" : T.cardBg, border:"1px solid rgba(16,185,129,0.3)", borderRadius:14, padding:"18px 20px", display:"flex", flexDirection:"column", justifyContent:"space-between" }}>
                            <div>
                              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                                <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:12, letterSpacing:2, color:"#10b981" }}>🛡️ SEASON FORM & RESILIENCE</span>
                                <span style={{ background:"rgba(16,185,129,0.15)", color:"#10b981", fontSize:10.5, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5, padding:"2px 8px", borderRadius:4 }}>{winPct}% WIN RATE</span>
                              </div>
                              <div className="bebas" style={{ fontSize:30, color:T.text, lineHeight:1, marginBottom:4 }}>{totalWins} WINS · {csCount} CLEAN SHEETS</div>
                              <div style={{ fontSize:13, color:T.textDim }}>From {played.length} competitive matches played this season ({csPct}% clean sheet rate).</div>
                            </div>
                            <div style={{ fontSize:12, color:"#10b981", fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1, marginTop:12 }}>
                              {wins}W · {draws}D · {losses}L RECORD ACROSS ALL FIXTURES
                            </div>
                          </div>
                        );
                      })()}

                      {/* Box 3: Dynamic Iron Man of the Squad */}
                      {(() => {
                        const ironMan = [...plrs].sort((a,b) => (b.appearances||0) - (a.appearances||0))[0];
                        const totalM = played.length || 1;
                        const ironApps = ironMan ? (ironMan.appearances||0) : 0;
                        const ironPct = Math.round((ironApps / totalM) * 100);
                        const missed = Math.max(0, totalM - ironApps);
                        const totalContrib = ironMan ? ((ironMan.goals||0) + (ironMan.assists||0)) : 0;
                        return (
                          <div style={{ background: themeMode==="dark" ? "linear-gradient(145deg, rgba(56,189,248,0.08) 0%, rgba(24,24,27,0.9) 100%)" : T.cardBg, border:"1px solid rgba(56,189,248,0.3)", borderRadius:14, padding:"18px 20px", display:"flex", flexDirection:"column", justifyContent:"space-between" }}>
                            <div>
                              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                                <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:12, letterSpacing:2, color:"#38bdf8" }}>⚡ IRON MAN & SQUAD ENGINE</span>
                                <span style={{ fontSize:10.5, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5, color:T.textDim }}>{ironApps} / {totalM} MATCHES ({ironPct}%)</span>
                              </div>
                              <div className="bebas" style={{ fontSize:28, color:T.text, lineHeight:1, marginBottom:4 }}>{ironMan ? ironMan.name : "—"}</div>
                              <div style={{ fontSize:13, color:T.textDim }}>Club appearance leader with {ironApps} matches played (missed only {missed} of {totalM} games all season), logging {ironMan?ironMan.goals:0} goals and {ironMan?ironMan.assists:0} assists.</div>
                            </div>
                            <div style={{ fontSize:12, color:"#38bdf8", fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1, marginTop:12 }}>
                              {ironApps} APPS IN {totalM} MATCHES · {totalContrib} TOTAL CONTRIBUTIONS
                            </div>
                          </div>
                        );
                      })()}

                      {/* Box 4: Dynamic Playmaking Leaders */}
                      {(() => {
                        const topAssisters = [...plrs].filter(p => (p.assists||0) > 0).sort((a,b) => (b.assists||0) - (a.assists||0));
                        const a1 = topAssisters[0] || { name:"—", assists:0, appearances:1 };
                        const a2 = topAssisters[1] || { name:"—", assists:0, appearances:1 };
                        const totalTopA = (a1.assists||0) + (a2.assists||0) || 1;
                        const a1Pct = Math.round(((a1.assists||0) / totalTopA) * 100);
                        const a2Pct = 100 - a1Pct;
                        const a1Rate = ((a1.assists||0) / Math.max(1, a1.appearances||0)).toFixed(2);
                        const a2Rate = ((a2.assists||0) / Math.max(1, a2.appearances||0)).toFixed(2);
                        return (
                          <div style={{ background: themeMode==="dark" ? "linear-gradient(145deg, rgba(245,158,11,0.08) 0%, rgba(24,24,27,0.9) 100%)" : T.cardBg, border:"1px solid rgba(245,158,11,0.3)", borderRadius:14, padding:"18px 20px", display:"flex", flexDirection:"column", justifyContent:"space-between" }}>
                            <div>
                              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                                <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:12, letterSpacing:2, color:T_GOLD }}>🎯 CREATIVE PLAYMAKERS</span>
                                <span style={{ fontSize:10.5, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5, color:T.textDim }}>TOP 2 ASSISTERS</span>
                              </div>
                              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", gap:12, marginBottom:6, flexWrap:"wrap" }}>
                                <span className="bebas" style={{ fontSize:20, color:T.text }}>{a1.name} ({a1.assists}A)</span>
                                <span className="bebas" style={{ fontSize:18, color:T_RED }}>{a2.name} ({a2.assists}A)</span>
                              </div>
                              <div style={{ height:7, borderRadius:4, background:"rgba(255,255,255,0.08)", overflow:"hidden", display:"flex", marginBottom:10 }}>
                                <div style={{ width: a1Pct + "%", background:T_GOLD, transition:"width 0.6s ease" }} />
                                <div style={{ width: a2Pct + "%", background:T_RED, transition:"width 0.6s ease" }} />
                              </div>
                            </div>
                            <div style={{ fontSize:12, color:T.textDim, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1 }}>
                              ASSIST RATES: <span style={{ color:T_GOLD }}>{a1Rate} A/M</span> vs <span style={{ color:T_RED }}>{a2Rate} A/M</span>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Box 5: Dynamic Impact Density Leaders */}
                      {(() => {
                        const densityLeaders = [...plrs]
                          .filter(p => (p.appearances||0) >= 5)
                          .map(p => ({
                            ...p,
                            density: ((p.goals||0) + (p.assists||0)) / Math.max(1, p.appearances||0)
                          }))
                          .sort((a,b) => b.density - a.density)
                          .slice(0, 3);
                        return (
                          <div style={{ background: themeMode==="dark" ? "linear-gradient(145deg, rgba(168,85,247,0.08) 0%, rgba(24,24,27,0.9) 100%)" : T.cardBg, border:"1px solid rgba(168,85,247,0.3)", borderRadius:14, padding:"18px 20px", display:"flex", flexDirection:"column", justifyContent:"space-between" }}>
                            <div>
                              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                                <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:12, letterSpacing:2, color:"#c084fc" }}>🎯 IMPACT DENSITY LEADERS</span>
                                <span style={{ fontSize:10.5, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5, color:T.textDim }}>G+A / MATCH</span>
                              </div>
                              <div style={{ display:"flex", flexDirection:"column", gap:4, marginTop:4 }}>
                                {densityLeaders.map((dl, idx) => (
                                  <div key={dl.id} style={{ display:"flex", justifyContent:"space-between", fontSize:13.5, color:T.text }}>
                                    <span>{idx+1}. {dl.name}</span>
                                    <span className="bebas" style={{ color:"#c084fc", fontSize:17 }}>{dl.density.toFixed(2)} / GM ({dl.appearances}M)</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div style={{ fontSize:12, color:"#c084fc", fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1, marginTop:10 }}>
                              HIGHEST PER-MATCH EFFICIENCY IN SQUAD
                            </div>
                          </div>
                        );
                      })()}

                      {/* Box 6: Dynamic Defensive Foundation */}
                      {(() => {
                        const topGk = plrs.find(p => p.pos === "Goalkeeper") || { name: "Akarsh", appearances: 0 };
                        const topDef = [...plrs].filter(p => p.pos === "Defender").sort((a,b) => (b.appearances||0) - (a.appearances||0))[0] || { name: "Gopal", appearances: 0 };
                        const combApps = (topGk.appearances || 0) + (topDef.appearances || 0);
                        return (
                          <div style={{ background: themeMode==="dark" ? "linear-gradient(145deg, rgba(37,99,235,0.08) 0%, rgba(24,24,27,0.9) 100%)" : T.cardBg, border:"1px solid rgba(37,99,235,0.3)", borderRadius:14, padding:"18px 20px", display:"flex", flexDirection:"column", justifyContent:"space-between" }}>
                            <div>
                              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                                <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:12, letterSpacing:2, color:"#60a5fa" }}>🛡️ DEFENSIVE FOUNDATION</span>
                                <span style={{ fontSize:10.5, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5, color:T.textDim }}>SAVES & TACKLES</span>
                              </div>
                              <div className="bebas" style={{ fontSize:26, color:T.text, lineHeight:1, marginBottom:4 }}>{topGk.name} (GK) & {topDef.name} (CB)</div>
                              <div style={{ fontSize:13, color:T.textDim }}>{topGk.name} has {topGk.appearances||0} apps in goal with a POTM award; {topDef.name} anchors the backline with {topDef.appearances||0} appearances.</div>
                            </div>
                            <div style={{ fontSize:12, color:"#60a5fa", fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1, marginTop:12 }}>
                              {combApps} COMBINED DEFENSIVE APPEARANCES
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Season All-Time Summary cards */}
                  <div className="stat-grid-4" style={{ display:"grid", gap:isMobile?10:14, marginBottom:24 }}>
                    {[["TOTAL GOALS",played.reduce((a,m)=>a+(Number(m.nafcScore)||0),0),T_RED],["TOTAL ASSISTS",plrs.reduce((a,p)=>a+(p.assists||0),0),T_GOLD],["MATCH POTMS",plrs.reduce((a,p)=>a+(p.potmCount||0),0),"#d97706"],["MATCHES PLAYED",played.length,"#16a34a"]].map(([l,v,c]) => (
                      <div key={l} style={{ background:T.cardBg, border:`1px solid ${T.border}`, padding: isMobile?"16px 14px":"22px 20px", borderTop:`3px solid ${c}`, borderRadius:12 }}>
                        <div className="bebas" style={{ fontSize: isMobile?40:54, color:c, lineHeight:1 }}><StatNum value={v} /></div>
                        <div style={{ fontSize:13, letterSpacing:2, color:T.textMuted, marginTop:6, fontFamily:"'Bebas Neue',sans-serif" }}>{l}</div>
                      </div>
                    ))}
                  </div>

                  {/* Club Milestone Honours (50 Goals / 50 Assists / 50 Apps / 50 Def) */}
                  <div style={{ marginBottom:28 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
                      <span style={{ fontSize:20 }}>🏅</span>
                      <span className="bebas" style={{ fontSize:22, color:T.text, letterSpacing:1.5 }}>THE 50 CLUB & SEASON MILESTONES</span>
                    </div>
                    <div className="stat-grid-4" style={{ display:"grid", gap:isMobile?10:14 }}>
                      {[
                        { title:"50 GOALS CLUB", icon:"🔥", target:50, color:T_RED, getVal: p => p.goals||0, unit:"G" },
                        { title:"50 ASSISTS CLUB", icon:"🎯", target:50, color:T_GOLD, getVal: p => p.assists||0, unit:"A" },
                        { title:"50 APPS CLUB", icon:"🎖️", target:50, color:"#2563eb", getVal: p => p.appearances||0, unit:"M" },
                        { title:"50 DEF ACTIONS CLUB", icon:"🛡️", target:50, color:"#22c55e", getVal: p => (p.blocks||0)+(p.interceptions||0)+(p.clearances||0), unit:"DEF" }
                      ].map(club => {
                        const members = [...plrs].filter(p => club.getVal(p) >= club.target).sort((a,b) => club.getVal(b) - club.getVal(a));
                        const closest = !members.length ? [...plrs].sort((a,b) => club.getVal(b) - club.getVal(a))[0] : null;
                        const closestVal = closest ? club.getVal(closest) : 0;
                        const closestPct = Math.min(100, Math.round((closestVal / club.target) * 100));
                        return (
                          <div key={club.title} className="stat-card" style={{ borderTop:`3px solid ${club.color}`, padding:"16px 18px", display:"flex", flexDirection:"column", justifyContent:"space-between" }}>
                            <div>
                              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                                <span className="bebas" style={{ fontSize:16, color:T.text, letterSpacing:1.5 }}>{club.title}</span>
                                <span style={{ fontSize:18 }}>{club.icon}</span>
                              </div>
                              {members.length > 0 ? (
                                <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                                  {members.map(m => (
                                    <div key={m.id} onClick={() => setSelStatPlayer(m)} style={{ display:"inline-flex", alignItems:"center", gap:6, background:`${club.color}16`, border:`1px solid ${club.color}40`, borderRadius:20, padding:"4px 10px", cursor:"pointer" }}>
                                      <span style={{ fontSize:12, fontWeight:700, color:T.text }}>{m.name}</span>
                                      <span className="bebas" style={{ fontSize:12, color:club.color }}>{club.getVal(m)}{club.unit}</span>
                                    </div>
                                  ))}
                                </div>
                              ) : closest && closestVal > 0 ? (
                                <div>
                                  <div style={{ fontSize:11, color:T.textDim, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5, marginBottom:4 }}>NEXT IN LINE</div>
                                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:6 }}>
                                    <span onClick={() => setSelStatPlayer(closest)} style={{ fontWeight:700, fontSize:14, color:T.text, cursor:"pointer" }}>{closest.name}</span>
                                    <span className="bebas" style={{ fontSize:14, color:club.color }}>{closestVal} / {club.target} {club.unit}</span>
                                  </div>
                                  <div style={{ height:6, borderRadius:3, background:T.subtleBg, overflow:"hidden" }}>
                                    <div style={{ width:`${closestPct}%`, height:"100%", background:club.color, borderRadius:3, transition:"width 0.8s ease" }} />
                                  </div>
                                </div>
                              ) : (
                                <div style={{ fontSize:12.5, color:T.textDim }}>No members yet.</div>
                              )}
                            </div>
                            <div style={{ fontSize:11, color:T.textDim, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5, marginTop:12 }}>
                              {members.length > 0 ? `${members.length} INDUCTED` : `${closestPct}% TO MILESTONE`}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Season All-Time Leaderboards (Podium + Category Switcher) */}
                  <LeaderboardShowcase
                    T={T}
                    isMobile={isMobile}
                    onSelectPlayer={setSelStatPlayer}
                    boards={[
                      {
                        key: "s-goals",
                        shortTitle: "GOALS",
                        title: "TOP SCORERS",
                        unitLabel: "GOALS",
                        color: T_RED,
                        icon: "⚽",
                        emptyMsg: "No goals recorded yet.",
                        sorted: [...plrs].filter(p => (p.goals || 0) > 0).sort((a,b) => (b.goals||0) - (a.goals||0) || (b.assists||0) - (a.assists||0)),
                        renderValue: p => p.goals || 0,
                        subValue: null
                      },
                      {
                        key: "s-assists",
                        shortTitle: "ASSISTS",
                        title: "TOP ASSISTS",
                        unitLabel: "ASSISTS",
                        color: T_GOLD,
                        icon: "🅰️",
                        emptyMsg: "No assists recorded yet.",
                        sorted: [...plrs].filter(p => (p.assists || 0) > 0).sort((a,b) => (b.assists||0) - (a.assists||0) || (b.goals||0) - (a.goals||0)),
                        renderValue: p => p.assists || 0,
                        subValue: null
                      },
                      {
                        key: "s-def",
                        shortTitle: "DEFENSE",
                        title: "DEFENSIVE LEADERS",
                        unitLabel: "ACTIONS",
                        color: "#2563eb",
                        icon: "🛡️",
                        emptyMsg: "No defensive actions recorded yet.",
                        sorted: [...plrs].filter(p => ((p.blocks||0) + (p.interceptions||0) + (p.clearances||0)) > 0).sort((a,b) => ((b.blocks||0)+(b.interceptions||0)+(b.clearances||0)) - ((a.blocks||0)+(a.interceptions||0)+(a.clearances||0)) || (b.appearances||0) - (a.appearances||0)),
                        renderValue: p => (p.blocks||0) + (p.interceptions||0) + (p.clearances||0),
                        subValue: p => [p.blocks>0&&`${p.blocks} Blk`, p.interceptions>0&&`${p.interceptions} Int`, p.clearances>0&&`${p.clearances} Clr`].filter(Boolean).join(" · ") || null
                      },
                      {
                        key: "s-apps",
                        shortTitle: "APPEARANCES",
                        title: "APPEARANCES",
                        unitLabel: "APPS",
                        color: "#16a34a",
                        icon: "🎽",
                        emptyMsg: "No appearances recorded yet.",
                        sorted: [...plrs].filter(p => (p.appearances || 0) > 0).sort((a,b) => (b.appearances||0) - (a.appearances||0) || (b.goals||0) - (a.goals||0)),
                        renderValue: p => p.appearances || 0,
                        subValue: null
                      },
                      {
                        key: "s-potm",
                        shortTitle: "MATCH POTM",
                        title: "MATCH POTM AWARDS",
                        unitLabel: "AWARDS",
                        color: "#d97706",
                        icon: "⭐",
                        emptyMsg: "No Player of the Match awards recorded yet.",
                        sorted: [...plrs].filter(p => (p.potmCount || 0) > 0).sort((a,b) => (b.potmCount||0) - (a.potmCount||0) || (b.goals||0) - (a.goals||0)),
                        renderValue: p => p.potmCount || 0,
                        subValue: null
                      },
                      {
                        key: "s-potmonth",
                        shortTitle: "POTMONTH",
                        title: "PLAYER OF THE MONTH",
                        unitLabel: "MONTHS",
                        color: T_GOLD,
                        icon: "🏆",
                        emptyMsg: "No Player of the Month awards recorded yet.",
                        sorted: [...plrsWithPotMonth].filter(p => (p.potMonthCount || 0) > 0).sort((a,b) => (b.potMonthCount||0) - (a.potMonthCount||0) || (b.goals||0) - (a.goals||0)),
                        renderValue: p => p.potMonthCount || 0,
                        subValue: p => p.potMonthAwards && p.potMonthAwards.length > 0 ? p.potMonthAwards.map(a => a.monthLabel.split(" ")[0]).join(", ") : null
                      }
                    ]}
                  />
                </>
              )}
            </div>
          </div>
        )}

        {/* ══════════════ GALLERY ══════════════ */}
        {pg === "Gallery" && (
          <div className="page-transition" key="page-Gallery" style={{ background:T.bg, minHeight:"100vh" }}>
            {lightbox !== null && (
              <div onClick={() => setLightbox(null)} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.95)", zIndex:9999, display:"flex", alignItems:"center", justifyContent:"center", cursor:"zoom-out" }}>
                <button onClick={e=>{e.stopPropagation();setLightbox(ii=>(ii-1+gal.length)%gal.length);}} style={{ position:"absolute", left: isMobile?8:20, top:"50%", transform:"translateY(-50%)", background:"rgba(255,255,255,0.1)", border:"1px solid rgba(255,255,255,0.15)", color:"#fff", fontSize:24, width:44, height:44, borderRadius:"50%", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>‹</button>
                <img src={gal[lightbox].url} alt="" onClick={e=>e.stopPropagation()} style={{ maxWidth:"86vw", maxHeight:"86vh", objectFit:"contain", borderRadius:6 }} />
                <button onClick={e=>{e.stopPropagation();setLightbox(ii=>(ii+1)%gal.length);}} style={{ position:"absolute", right: isMobile?8:20, top:"50%", transform:"translateY(-50%)", background:"rgba(255,255,255,0.1)", border:"1px solid rgba(255,255,255,0.15)", color:"#fff", fontSize:24, width:44, height:44, borderRadius:"50%", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>›</button>
                <button onClick={() => setLightbox(null)} style={{ position:"absolute", top:16, right:16, background:"rgba(255,255,255,0.1)", border:"1px solid rgba(255,255,255,0.15)", color:"#fff", fontSize:16, width:40, height:40, borderRadius:"50%", cursor:"pointer" }}>✕</button>
                <div className="bebas" style={{ position:"absolute", bottom:18, left:"50%", transform:"translateX(-50%)", color:"rgba(255,255,255,0.4)", fontSize:15, letterSpacing:4 }}>{lightbox+1} / {gal.length}</div>
              </div>
            )}
            <div style={{ background:T.headerGrad, borderBottom:`1px solid ${T.border}`, padding:`${isMobile?"28px":"46px"} ${px} ${isMobile?"20px":"32px"}` }}>
              <div style={{ maxWidth:1200, margin:"0 auto" }}>
                <div className="section-label" style={{ marginBottom:8, fontSize:13 }}>PHOTOS</div>
                <div className="bebas" style={{ fontSize: isMobile?46:isTablet?56:66, color:T.text, lineHeight:0.88 }}>MATCH <span style={{ color:T_RED }}>GALLERY</span></div>
                {gal.length>0&&<div style={{ fontSize:13, letterSpacing:2, color:T.textDim, marginTop:8, fontFamily:"'Bebas Neue',sans-serif" }}>{gal.length} PHOTOS</div>}
              </div>
            </div>
            <div style={{ padding:`16px ${isMobile?"8px":"12px"} 50px` }}>
              {gal.length===0
                ? <div style={{ textAlign:"center", padding:60, color:T.textDim }}><div style={{ fontSize:36, marginBottom:12, opacity:0.3 }}>📸</div>No photos yet.</div>
                : <div style={{ columns: isMobile?"2 140px":isTablet?"3 180px":"4 200px", columnGap:6, maxWidth:1400, margin:"0 auto" }}>
                    {gal.map((g,i) => (
                      <div key={g.id || g.url || i} className="gal-item" onClick={() => setLightbox(i)}>
                        <img src={g.url} alt="" loading="lazy" decoding="async" fetchpriority={i < 6 ? "high" : "low"} />
                        <div className="ov"><div className="bebas" style={{ color:"white", fontSize:14, letterSpacing:3 }}>VIEW</div></div>
                      </div>
                    ))}
                  </div>
              }
            </div>
          </div>
        )}

        {/* ══════════════ NEWS & TOURNAMENT HUB ══════════════ */}
        {pg === "News" && (
          <div className="page-transition" key="page-News" style={{ background:T.bg, minHeight:"100vh", paddingBottom:70 }}>
            <div style={{ background:T.headerGrad, borderBottom:`1px solid ${T.border}`, padding:`${isMobile?"28px":isTablet?"36px":"50px"} ${px} ${isMobile?"20px":"32px"}`, position:"relative", overflow:"hidden" }}>
              <div style={{ position:"absolute", inset:0, backgroundImage:`repeating-linear-gradient(0deg,transparent,transparent 59px,${T.borderLight} 59px,${T.borderLight} 60px),repeating-linear-gradient(90deg,transparent,transparent 59px,${T.borderLight} 59px,${T.borderLight} 60px)` }} />
              <div style={{ maxWidth:1100, margin:"0 auto", position:"relative", zIndex:1 }}>
                <div className="section-label" style={{ marginBottom:8, fontSize:13 }}>CLUB BULLETIN · {season === "ALL" ? "ALL-TIME" : season}</div>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems: isMobile?"flex-start":"flex-end", flexWrap:"wrap", gap:12 }}>
                  <div className="bebas" style={{ fontSize: isMobile?46:isTablet?58:68, color:T.text, lineHeight:0.88 }}>NEWS & <span style={{ color:T_RED }}>TOURNAMENTS</span></div>
                  {/* Category Filter */}
                  <div style={{ display:"flex", gap:4, background:T.subtleBg, border:`1px solid ${T.border}`, padding:4, borderRadius:8, flexWrap:"wrap" }}>
                    {["All","Tournament","Club News","Match Report"].map(cat => (
                      <button key={cat} onClick={() => setNewsFltr(cat)} className="bebas" style={{ background:newsFltr===cat?T_RED:"transparent", color:newsFltr===cat?"#fff":T.textMuted, border:"none", padding: isMobile?"8px 14px":"10px 22px", fontSize:isMobile?13:14, cursor:"pointer", letterSpacing:2, borderRadius:6, transition:"all 0.2s" }}>
                        {cat.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ maxWidth:1100, margin:"0 auto", padding:`28px ${px} 0` }}>
              {(() => {
                const filteredNews = newsList.filter(n =>
                  (season === "ALL" || (n.date && String(n.date).startsWith(season))) &&
                  (newsFltr === "All" || n.category === newsFltr)
                );
                if (filteredNews.length === 0) {
                  return season === "2027" ? (
                    <div className="stat-card" style={{ padding: isMobile?"44px 22px":"68px 36px", textAlign:"center", marginTop:12 }}>
                      <div className="bebas" style={{ fontSize:13, letterSpacing:3.5, color:kit.primary, marginBottom:10 }}>CLUB BULLETIN · 2027</div>
                      <div className="bebas" style={{ fontSize: isMobile?40:56, color:T.text, lineHeight:0.95, marginBottom:14 }}>
                        NO 2027 NEWS <span style={{ color:kit.primary }}>YET</span>
                      </div>
                      <p style={{ fontSize:14.5, color:T.textMuted, maxWidth:460, margin:"0 auto 26px", lineHeight:1.6 }}>
                        New season announcements, match reports, and tournaments will appear here as soon as they are published.
                      </p>
                      <div style={{ display:"flex", gap:10, justifyContent:"center", flexWrap:"wrap" }}>
                        <button onClick={() => setSeason("2026")} className="btn-red" style={{ padding:"12px 24px", borderRadius:8, color:"#0a0d07" }}>
                          VIEW 2026 NEWS
                        </button>
                        <button onClick={() => setSeason("ALL")} className="btn-outline" style={{ padding:"12px 24px", borderRadius:8 }}>
                          ALL-TIME NEWS
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ textAlign:"center", padding:60, color:T.textDim }}>No announcements in this category yet.</div>
                  );
                }
                return (
                <div style={{ display:"flex", flexDirection:"column", gap:24 }}>
                  {filteredNews.map((item, idx) => {
                 const isTournament = item.badge !== "OFFICIAL STATEMENT" && (item.category === "Tournament" || (item.teams && item.teams.length > 0));
                    const isLive = item.badge === "LIVE";
                    const isUpc = item.badge === "UPCOMING" || !item.badge;
                    const badgeColor = isLive ? "#16a34a" : isUpc ? "#2563eb" : "#7c3aed";
                    return (
                      <div key={item.id || idx} style={{ background:T.cardBg, border:`1px solid ${T.border}`, borderRadius:16, overflow:"hidden", boxShadow:"0 6px 24px rgba(0,0,0,0.06)", animation:`fadeUp 0.35s ${idx*0.08}s ease both` }}>
                        <div style={{ height:4, background: isTournament ? "linear-gradient(90deg, #E8002D 0%, #2563eb 100%)" : `linear-gradient(90deg, ${T_RED}, transparent)` }} />
                        <div style={{ padding: isMobile?"18px 16px":"28px 32px" }}>
                          {/* Card header */}
                          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:10, marginBottom:14 }}>
                            <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                              <span style={{ background:`${badgeColor}18`, border:`1px solid ${badgeColor}40`, color:badgeColor, padding:"4px 12px", borderRadius:6, fontFamily:"'Bebas Neue',sans-serif", fontSize:13, letterSpacing:2 }}>
                                {item.badge || "UPCOMING"}
                              </span>
                              {item.category && (
                                <span style={{ background:T.subtleBg, color:T.textDim, padding:"4px 12px", borderRadius:6, fontFamily:"'Bebas Neue',sans-serif", fontSize:12, letterSpacing:2 }}>
                                  {item.category.toUpperCase()}
                                </span>
                              )}
                              {item.format && (
                                <span style={{ background:"#0033a0", color:"#fff", padding:"4px 12px", borderRadius:6, fontFamily:"'Bebas Neue',sans-serif", fontSize:12, letterSpacing:2 }}>
                                  {item.format.toUpperCase()}
                                </span>
                              )}
                            </div>
                            <span style={{ fontSize:14, color:T.textDim, fontWeight:500 }}>
                              {item.date}{item.venue ? ` · ${item.venue}` : ""}
                            </span>
                          </div>

                          {/* Title & Summary */}
                          <div className="bebas" style={{ fontSize: isMobile?28:isTablet?34:40, color:T.text, lineHeight:1.1, marginBottom:10 }}>
                            {item.title}
                          </div>
                          {item.summary && (
                            <p style={{ color:T.textMuted, fontSize: isMobile?14:16, lineHeight:1.7, margin:"0 0 16px" }}>
                              {item.summary}
                            </p>
                          )}

                          {/* Featured Image if present */}
                          {item.image && (
                            <div style={{ borderRadius:12, overflow:"hidden", marginBottom:20, border:`1px solid ${T.borderLight}` }}>
                              <img src={item.image} alt={item.title} style={{ width:"100%", height:"auto", display:"block" }} />
                            </div>
                          )}

                          {/* Trophies showcase if present */}
                          {item.trophies && item.trophies.length > 0 && (
                            <div style={{ display:"grid", gridTemplateColumns: isMobile?"1fr":"1fr 1fr", gap:12, margin:"16px 0 20px" }}>
                              {item.trophies.map((tr, ti) => {
                                const isSilver = tr.icon === "🥈" || (tr.name && tr.name.includes("Silver"));
                                const trColor = isSilver ? "#38bdf8" : "#fb923c";
                                return (
                                  <div key={ti} style={{ background: themeMode==="dark" ? (isSilver ? "linear-gradient(135deg, rgba(56,189,248,0.12) 0%, rgba(24,24,27,0.8) 100%)" : "linear-gradient(135deg, rgba(251,146,60,0.12) 0%, rgba(24,24,27,0.8) 100%)") : (isSilver ? "linear-gradient(135deg, rgba(56,189,248,0.08) 0%, #ffffff 100%)" : "linear-gradient(135deg, rgba(251,146,60,0.08) 0%, #ffffff 100%)"), border:`1px solid ${trColor}40`, borderTop:`3px solid ${trColor}`, borderRadius:10, padding:"14px 18px", display:"flex", alignItems:"center", gap:14 }}>
                                    <span style={{ fontSize:34 }}>{tr.icon || "🏆"}</span>
                                    <div>
                                      <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:20, color:trColor, letterSpacing:1.5 }}>{tr.name}</div>
                                      <div style={{ fontSize:15, fontWeight:700, color:T.text }}>{tr.team}</div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Optional Tournament Squad Boards */}
                          {item.teams && item.teams.length > 0 && (
                            <div style={{ display:"grid", gridTemplateColumns: isMobile?"1fr":"1fr 1fr", gap:14, margin:"20px 0" }}>
                              {item.teams.map((tm, tIdx) => {
                                const isTeamRed = tm.color === "#E8002D" || tIdx === 0;
                                const squadAccent = isTeamRed ? T_RED : "#2563eb";
                                return (
                                  <div key={tm.name || tIdx} style={{ background: themeMode==="dark" ? (isTeamRed ? "linear-gradient(145deg, rgba(232,0,45,0.08) 0%, rgba(24,24,27,0.9) 100%)" : "linear-gradient(145deg, rgba(37,99,235,0.08) 0%, rgba(24,24,27,0.9) 100%)") : (isTeamRed ? "linear-gradient(145deg, rgba(232,0,45,0.04) 0%, #ffffff 100%)" : "linear-gradient(145deg, rgba(37,99,235,0.04) 0%, #ffffff 100%)"), border:`1px solid ${squadAccent}35`, borderTop:`3px solid ${squadAccent}`, borderRadius:12, padding:"16px 18px" }}>
                                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12, borderBottom:`1px solid ${squadAccent}20`, paddingBottom:8 }}>
                                      <div className="bebas" style={{ fontSize:20, color:squadAccent, letterSpacing:2 }}>{tm.name}</div>
                                      <span style={{ fontSize:11, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1.5, background:`${squadAccent}15`, color:squadAccent, padding:"3px 9px", borderRadius:4 }}>
                                        {tm.players ? `${tm.players.length} SQUAD MEMBERS` : "ROSTER"}
                                      </span>
                                    </div>
                                    <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
                                      {tm.players && tm.players.map((plyr, pIdx) => {
                                        const isCap = plyr.isCaptain || (plyr.name && plyr.name.includes('(C)'));
                                        return (
                                          <div key={plyr.name || pIdx} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"7px 12px", background:T.bg, borderRadius:6, border: isCap ? `1px solid ${T_GOLD}40` : `1px solid ${T.borderLight}` }}>
                                            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                                              <span className="bebas" style={{ fontSize:14, color:T.textDim, width:18, textAlign:"center" }}>{pIdx + 1}.</span>
                                              <span style={{ fontWeight:600, fontSize:15, color:T.text }}>{plyr.name}</span>
                                              {isCap && (
                                                <span style={{ background:"rgba(217,119,6,0.18)", color:T_GOLD, border:"1px solid rgba(217,119,6,0.4)", borderRadius:4, padding:"2px 7px", fontSize:11, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1 }}>CAPTAIN 🎽</span>
                                              )}
                                              {plyr.isGuest && (
                                                <span style={{ background:"rgba(37,99,235,0.15)", color:"#2563eb", border:"1px solid rgba(37,99,235,0.3)", borderRadius:4, padding:"2px 7px", fontSize:11, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1 }}>GUEST ⭐</span>
                                              )}
                                            </div>
                                            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                                              {plyr.role && <span style={{ fontSize:12, color:T.textDim, fontFamily:"'Bebas Neue',sans-serif", letterSpacing:1 }}>{plyr.role.toUpperCase()}</span>}
                                              {plyr.jersey && <span className="bebas" style={{ fontSize:15, color:squadAccent }}>#{plyr.jersey}</span>}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Content paragraph */}
                          {item.content && (
                            <div style={{ borderTop:`1px solid ${T.borderLight}`, paddingTop:16, marginTop:16, color:T.textMuted, fontSize:15, lineHeight:1.8, whiteSpace:"pre-line" }}>
                              {item.content}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                );
              })()}
            </div>
          </div>
        )}
      </div>

      {/* Unified Season Switcher (switches BOTH season data AND kit theme together) */}
      <div style={{ position:"fixed", bottom:16, right:16, zIndex:999, display:"flex", alignItems:"center", gap:4, padding:5, borderRadius:30, background:"rgba(16,16,20,0.88)", backdropFilter:"blur(16px)", border:"1px solid rgba(255,255,255,0.18)", boxShadow:"0 12px 32px rgba(0,0,0,0.5)" }}>
        {[["2026","2026",KIT_THEMES.red2026.primary],["2027","2027",KIT_THEMES.volt.primary],["ALL","ALL-TIME",KIT_THEMES.alltime.primary]].map(([val, lbl, col]) => (
          <button key={val} onClick={() => setSeason(val)} className="bebas" style={{ background: season===val ? col : "transparent", color: season===val ? (val==="2026"?"#fff":"#0a0a0a") : "rgba(255,255,255,0.65)", border:"none", borderRadius:22, padding:"6px 13px", fontSize:11.5, letterSpacing:1.5, cursor:"pointer", transition:"all 0.2s" }}>
            {lbl}
          </button>
        ))}
      </div>

      <div style={{ background:T.footerBg, borderTop:`3px solid ${kit.primary}`, padding: isMobile?`28px ${px} 18px`:`38px ${px} 24px` }}>
        <div style={{ maxWidth:1200, margin:"0 auto" }}>
          <div className="footer-grid" style={{ display:"grid", gap: isMobile?24:40, paddingBottom:20, borderBottom:"1px solid rgba(255,255,255,0.08)" }}>
            <div>
              <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12 }}>
                <img src={LOGO} alt="NAFC" style={{ width:40 }} />
                <div>
                  <div className="bebas" style={{ fontSize:22, color:"#fff" }}>NAFC</div>
                  <div style={{ fontSize:10, letterSpacing:3, color:"rgba(255,255,255,0.5)", fontWeight:600 }}>FOOTBALL CLUB</div>
                </div>
              </div>
              <p style={{ fontSize:14, color:"rgba(255,255,255,0.55)", lineHeight:1.8, maxWidth:240 }}>A passion-driven football club based in Bengaluru.</p>
              <div style={{ display:"flex", gap:6, marginTop:14 }}>
                {[["W",wins,"#16a34a"],["D",draws,T_GOLD],["L",losses,T_RED]].map(([l,v,c]) => (
                  <div key={l} style={{ background:`${c}14`, border:`1px solid ${c}28`, borderRadius:6, padding:"5px 14px", textAlign:"center" }}>
                    <div className="bebas" style={{ fontSize:18, color:c }}>{v}</div>
                    <div style={{ fontSize:11, letterSpacing:2, color:"rgba(255,255,255,0.5)", fontFamily:"'Bebas Neue',sans-serif" }}>{l}</div>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="section-label" style={{ marginBottom:14, fontSize:13 }}>NAVIGATE</div>
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {PGS.map(p => (
                  <span key={p} onClick={() => go(p)} className="bebas" style={{ color:"rgba(255,255,255,0.55)", cursor:"pointer", fontSize:16, letterSpacing:3, transition:"color 0.2s" }} onMouseEnter={e=>e.currentTarget.style.color="#fff"} onMouseLeave={e=>e.currentTarget.style.color="rgba(255,255,255,0.55)"}>{p}</span>
                ))}
              </div>
            </div>
            <div>
              <div className="section-label" style={{ marginBottom:14, fontSize:13 }}>CONTACT & INQUIRIES</div>
              <p style={{ fontSize:14, color:"rgba(255,255,255,0.65)", lineHeight:1.7, margin:"0 0 14px", maxWidth:280 }}>
                Looking to schedule a friendly (5v5/7v7/9v9/11v11) or join our upcoming trials? Drop us a text directly on Instagram:
              </p>
              <a href="https://www.instagram.com/nafc.blr?igsh=MTJvNzV1cXFyNzRxMA==" target="_blank" rel="noreferrer" style={{ display:"inline-flex", alignItems:"center", gap:10, color:"#fff", textDecoration:"none", background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.12)", padding:"11px 18px", borderRadius:8, transition:"all 0.2s" }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
                <span className="bebas" style={{ fontSize:14, letterSpacing:3 }}>@NAFC.BLR</span>
              </a>
            </div>
          </div>
          <div style={{ paddingTop:14, display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:8 }}>
            <div style={{ fontSize:12, color:"rgba(255,255,255,0.4)", letterSpacing:2 }}>© 2026 NAFC · BENGALURU</div>
            <div style={{ display:"flex", gap:5, alignItems:"center" }}>
              {[T_RED,"white","#1e40af"].map((c,i) => <div key={i} style={{ width:5, height:5, borderRadius:"50%", background:c }} />)}
            </div>
            <div style={{ fontSize:12, color:"rgba(255,255,255,0.3)", letterSpacing:1 }}>ALL RIGHTS RESERVED</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return <AuthProvider><AppShell /></AuthProvider>;
}
