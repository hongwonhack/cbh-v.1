(() => {
  const CD_MULT = 0.25;
  let espOn = true;
  let cdOn = true;
  let folded = false;
  let toastTimer = null;

  const origHiddenFrom =
    typeof Bushes !== "undefined" && Bushes && typeof Bushes.hiddenFrom === "function"
      ? Bushes.hiddenFrom.bind(Bushes)
      : null;
  const origHiddenOnScreen =
    typeof Bushes !== "undefined" && Bushes && typeof Bushes.hiddenOnScreen === "function"
      ? Bushes.hiddenOnScreen.bind(Bushes)
      : null;

  function showToast(text, accentColor) {
    if (!document.body) return;
    let el = document.getElementById("cb-mod-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "cb-mod-toast";
      el.style.cssText =
        "position:fixed;bottom:56px;left:14px;z-index:2147483647;padding:5px 10px;" +
        "color:#ffffff;background:rgba(15,23,42,0.92);font:bold 12px sans-serif;" +
        "border-radius:8px;border:1px solid #ffffff40;pointer-events:none;transition:opacity 0.2s;";
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.style.borderColor = accentColor || "#ffffff66";
    el.style.opacity = "1";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (el) el.style.opacity = "0";
    }, 1100);
  }

  function pulseButton(btn) {
    if (!btn) return;
    btn.style.transform = "scale(1.08)";
    btn.style.boxShadow = "0 0 12px rgba(255,255,255,0.65)";
    setTimeout(() => {
      if (!btn) return;
      btn.style.transform = "scale(1)";
      btn.style.boxShadow = "none";
    }, 180);
  }

  function applyEsp(notify) {
    if (typeof Bushes !== "undefined" && Bushes) {
      if (espOn) {
        Bushes.hiddenFrom = () => false;
        Bushes.hiddenOnScreen = () => false;
      } else {
        if (origHiddenFrom) Bushes.hiddenFrom = origHiddenFrom;
        if (origHiddenOnScreen) Bushes.hiddenOnScreen = origHiddenOnScreen;
      }
    }
    syncButtons();
    if (notify) {
      pulseButton(document.getElementById("cb-esp-btn"));
      showToast(espOn ? "ESP 활성화" : "ESP 비활성화", espOn ? "#ff5c7c" : "#888888");
    }
  }

  function applyCd(notify) {
    if (typeof CHARACTERS !== "undefined" && CHARACTERS) {
      Object.values(CHARACTERS).forEach((ch) => {
        if (ch && ch.attack && typeof ch.attack.reloadSec === "number") {
          if (!ch.attack._baseReload) ch.attack._baseReload = ch.attack.reloadSec;
          ch.attack.reloadSec = cdOn ? Math.max(0.05, ch.attack._baseReload * CD_MULT) : ch.attack._baseReload;
        }
      });
    }
    syncButtons();
    if (notify) {
      pulseButton(document.getElementById("cb-cd-btn"));
      showToast(cdOn ? "CD 보조 활성화" : "CD 보조 비활성화", cdOn ? "#2563eb" : "#888888");
    }
  }

  function syncButtons() {
    const espBtn = document.getElementById("cb-esp-btn");
    const cdBtn = document.getElementById("cb-cd-btn");
    const foldBtn = document.getElementById("cb-fold-btn");

    if (espBtn) {
      espBtn.style.display = folded ? "none" : "inline-block";
      espBtn.textContent = espOn ? "ESP ON" : "ESP OFF";
      espBtn.style.background = espOn ? "#ff5c7c" : "#555555";
    }
    if (cdBtn) {
      cdBtn.style.display = folded ? "none" : "inline-block";
      cdBtn.textContent = cdOn ? "CD ON" : "CD OFF";
      cdBtn.style.background = cdOn ? "#2563eb" : "#555555";
    }
    if (foldBtn) {
      foldBtn.textContent = folded ? "열기" : "접기";
      foldBtn.style.background = "#111827";
    }
  }

  function makeBtn(id, onClick) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = id;
    btn.style.cssText =
      "padding:8px 11px;color:#ffffff;font:bold 12px sans-serif;border:none;border-radius:8px;" +
      "cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:transform 0.15s,box-shadow 0.15s;";
    btn.addEventListener("click", onClick);
    return btn;
  }

  function mountBox() {
    if (!document.body || document.getElementById("cb-mod-box")) return;
    const box = document.createElement("div");
    box.id = "cb-mod-box";
    box.style.cssText =
      "position:fixed;bottom:14px;left:14px;z-index:2147483647;display:flex;gap:6px;flex-wrap:wrap;";

    box.appendChild(
      makeBtn("cb-fold-btn", () => {
        folded = !folded;
        syncButtons();
        pulseButton(document.getElementById("cb-fold-btn"));
        showToast(folded ? "메뉴 접힘" : "메뉴 열림", "#38bdf8");
      })
    );
    box.appendChild(
      makeBtn("cb-esp-btn", () => {
        espOn = !espOn;
        applyEsp(true);
      })
    );
    box.appendChild(
      makeBtn("cb-cd-btn", () => {
        cdOn = !cdOn;
        applyCd(true);
      })
    );

    document.body.appendChild(box);
    syncButtons();
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "F1") {
      espOn = !espOn;
      applyEsp(true);
    }
    if (e.key === "F2") {
      cdOn = !cdOn;
      applyCd(true);
    }
  });

  function findState() {
    if (typeof state !== "undefined" && state && Array.isArray(state.players)) return state;
    if (typeof Game !== "undefined" && Game && Game.state && Array.isArray(Game.state.players)) return Game.state;
    for (const k of Object.keys(window)) {
      try {
        const v = window[k];
        if (v && typeof v === "object" && Array.isArray(v.players) && v.players.length > 0) return v;
      } catch (e) {}
    }
    return null;
  }

  function isPlayerInBush(p) {
    if (!p) return false;
    if (p.inBush === true || p.hiddenInBush === true || p.bush === true) return true;
    if (typeof Bushes !== "undefined" && Bushes && typeof Bushes.isInside === "function") {
      try {
        return !!Bushes.isInside(p.x, p.y);
      } catch (e) {}
    }
    return false;
  }

  // 최초 1회 초기화
  mountBox();
  applyEsp(false);
  applyCd(false);

  setInterval(() => {
    if (!document.getElementById("cb-mod-box")) mountBox();

    const st = findState();
    const cv = document.querySelector("#game-canvas, canvas");
    const me = st && (st.localPlayer || st.players.find((p) => p && p.isLocal) || st.players[0]);

    if (cdOn && me && me.alive) {
      const maxAmmo = typeof ammoMaxOf === "function" ? ammoMaxOf(me.charId) : (me.maxAmmo || 6);
      if (typeof me.ammo === "number") me.ammo = maxAmmo;
      if (typeof me.reloadTimer === "number") me.reloadTimer = 0;
      if (typeof me.fireCooldown === "number") me.fireCooldown = 0;
      if (typeof me.attackCooldown === "number") me.attackCooldown = 0;
    }

    if (espOn && st && cv && Array.isArray(st.players)) {
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      const ppm = (st.camera && st.camera.ppm) || 20;
      const hasCam = !!(st.camera && typeof st.camera.x === "number");
      const meSx = me ? (hasCam ? (me.x - st.camera.x) * ppm + cv.width / 2 : me.x * ppm) : cv.width / 2;
      const meSy = me ? (hasCam ? (me.y - st.camera.y) * ppm + cv.height / 2 : me.y * ppm) : cv.height / 2;

      // 내 캐릭터가 부쉬 안에 있을 때 주변 강조 링
      if (me && me.alive && isPlayerInBush(me)) {
        ctx.save();
        ctx.strokeStyle = "#4ade80";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.arc(meSx, meSy, Math.max(20, ((me.radius || 0.7) + 0.45) * ppm), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (const p of st.players) {
        if (!p || !p.alive || (me && p.id === me.id)) continue;
        const sx = hasCam ? (p.x - st.camera.x) * ppm + cv.width / 2 : p.x * ppm;
        const sy = hasCam ? (p.y - st.camera.y) * ppm + cv.height / 2 : p.y * ppm;
        const r = Math.max(12, (p.radius || 0.7) * ppm);
        const inBush = isPlayerInBush(p);

        const dx = sx - meSx;
        const dy = sy - meSy;
        const distPx = Math.hypot(dx, dy);
        const outOfView = sx < 0 || sx > cv.width || sy < 0 || sy > cv.height;

        // 1. 대상 조준선 / 방향 인디케이터
        if (distPx > 1 && (outOfView || distPx > 120)) {
          const angle = Math.atan2(dy, dx);
          const len = outOfView ? 75 : Math.min(95, distPx * 0.4);
          ctx.save();
          ctx.strokeStyle = inBush ? "#4ade80" : "#ff5c7c";
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(meSx + Math.cos(angle) * 22, meSy + Math.sin(angle) * 22);
          ctx.lineTo(meSx + Math.cos(angle) * (22 + len), meSy + Math.sin(angle) * (22 + len));
          ctx.stroke();
          ctx.restore();
        }

        if (outOfView) {
          const pad = 36;
          const ix = Math.max(pad, Math.min(cv.width - pad, sx));
          const iy = Math.max(pad, Math.min(cv.height - pad, sy));
          const tipAngle = Math.atan2(iy - meSy, ix - meSx);
          ctx.save();
          ctx.translate(ix, iy);
          ctx.rotate(tipAngle);
          ctx.fillStyle = inBush ? "#4ade80" : "#ff5c7c";
          ctx.beginPath();
          ctx.moveTo(10, 0);
          ctx.lineTo(-7, -6);
          ctx.lineTo(-7, 6);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // 2. 부쉬 안팎 구분 색깔·라벨
        ctx.save();
        ctx.strokeStyle = inBush ? "#4ade80" : "#ff5c7c";
        ctx.lineWidth = inBush ? 3 : 2;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.font = "bold 12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = inBush ? "#4ade80" : "#ffffff";
        ctx.fillText(`${p.name || p.charId || p.id}${inBush ? " [IN BUSH]" : " [OUT]"}`, sx, sy - r - 10);
        ctx.restore();
      }
    }
  }, 50);
})();