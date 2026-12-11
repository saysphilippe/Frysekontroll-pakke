// Zoom på bilder: trykk på et miniatyrbilde eller hovedbildet for å åpne det i full skjerm.
// Klyp eller bruk musehjul for å zoome, dra for å flytte, dobbelttrykk for å veksle, Esc eller × for å lukke.
const MAX = 6;
let ov = null, st = null;

function close() {
  if (!ov) return;
  ov.remove(); ov = null; st = null;
  document.body.style.overflow = "";
  document.removeEventListener("keydown", onKey, true);
}
const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };

function open(src, alt) {
  close();
  ov = document.createElement("div");
  ov.className = "zoom";
  ov.setAttribute("role", "dialog");
  ov.setAttribute("aria-modal", "true");
  ov.setAttribute("aria-label", alt ? `Bilde: ${alt}` : "Bilde");
  const img = document.createElement("img");
  img.src = src; img.alt = alt || ""; img.draggable = false;
  const x = document.createElement("button");
  x.type = "button"; x.className = "zoom-x"; x.textContent = "×"; x.setAttribute("aria-label", "Lukk bildet");
  const hint = document.createElement("div");
  hint.className = "zoom-hint"; hint.textContent = "Klyp eller dobbelttrykk for å zoome";
  ov.append(img, x, hint);
  document.body.append(ov);
  document.body.style.overflow = "hidden";
  document.addEventListener("keydown", onKey, true);
  x.focus();

  st = { s: 1, x: 0, y: 0 };
  const pts = new Map();
  let startDist = 0, startS = 1, lastTap = 0, moved = false, downAt = null;
  const apply = () => { img.style.transform = `translate(${st.x}px, ${st.y}px) scale(${st.s})`; };
  const clamp = () => {
    if (st.s <= 1) { st.s = 1; st.x = 0; st.y = 0; return; }
    const r = img.getBoundingClientRect(), w = img.offsetWidth * st.s, h = img.offsetHeight * st.s;
    const mx = Math.max(0, (w - innerWidth) / 2 + 40), my = Math.max(0, (h - innerHeight) / 2 + 40);
    st.x = Math.max(-mx, Math.min(mx, st.x)); st.y = Math.max(-my, Math.min(my, st.y));
    void r;
  };
  const zoomAt = (ns, cx, cy) => {
    ns = Math.max(1, Math.min(MAX, ns));
    const ox = cx - innerWidth / 2, oy = cy - innerHeight / 2, k = ns / st.s;
    st.x = ox - (ox - st.x) * k; st.y = oy - (oy - st.y) * k; st.s = ns; clamp(); apply();
    hint.hidden = true;
  };

  x.addEventListener("click", close);
  ov.addEventListener("wheel", (e) => { e.preventDefault(); zoomAt(st.s * Math.exp(-e.deltaY * 0.002), e.clientX, e.clientY); }, { passive: false });
  ov.addEventListener("pointerdown", (e) => {
    if (e.target === x) return;
    ov.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = false; downAt = { x: e.clientX, y: e.clientY };
    if (pts.size === 2) { const [a, b] = [...pts.values()]; startDist = Math.hypot(a.x - b.x, a.y - b.y); startS = st.s; }
  });
  ov.addEventListener("pointermove", (e) => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) moved = true;
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      zoomAt(startS * Math.hypot(a.x - b.x, a.y - b.y) / startDist, (a.x + b.x) / 2, (a.y + b.y) / 2);
    } else if (st.s > 1) { st.x += dx; st.y += dy; clamp(); apply(); }
  });
  const up = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size > 0 || moved || e.target === x) return;
    const now = Date.now();
    if (now - lastTap < 320) { lastTap = 0; if (st.s > 1) { st.s = 1; clamp(); apply(); } else zoomAt(2.5, e.clientX, e.clientY); }
    else { lastTap = now; setTimeout(() => { if (lastTap === now && ov && st.s === 1 && e.target !== img) close(); }, 330); }
  };
  ov.addEventListener("pointerup", up);
  ov.addEventListener("pointercancel", (e) => pts.delete(e.pointerId));
}

// Fanger klikk i capture-fasen, så miniatyrbilder inne i lenker zoomer i stedet for å åpne varen.
document.addEventListener("click", (e) => {
  const img = e.target.closest?.("img.thumb, img.hero");
  if (!img || ov) return;
  e.preventDefault(); e.stopPropagation();
  open(img.currentSrc || img.src, img.alt);
}, true);
