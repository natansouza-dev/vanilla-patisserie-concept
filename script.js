// Vanilla Patisseries concept - dependency-free interactions.
(() => {
  const SHOP_EMAIL = "info@vanillafood.co.uk";
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Mobile menu
  const toggle = document.querySelector(".nav-toggle");
  const links = document.getElementById("nav-links");
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    links.classList.toggle("open", !open);
  });
  const closeMenu = () => { toggle.setAttribute("aria-expanded", "false"); links.classList.remove("open"); };
  links.addEventListener("click", (e) => { if (e.target.closest("a")) closeMenu(); });
  // Tapping anywhere outside the open menu closes it (and does nothing else)
  document.addEventListener("click", (e) => {
    if (!links.classList.contains("open") || links.contains(e.target) || toggle.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    closeMenu();
  }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && links.classList.contains("open")) { closeMenu(); toggle.focus(); } });

  // Reveal on scroll
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); }
  }), { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  // Hero collage follows the mouse a little (desktop only)
  const collage = document.querySelector(".hero-collage");
  if (collage && !reduceMotion && matchMedia("(pointer: fine)").matches) {
    const layers = [[".ph-main", 10], [".ph-a", -18], [".ph-b", 22]];
    collage.closest(".hero").addEventListener("mousemove", (e) => {
      const x = e.clientX / innerWidth - 0.5;
      const y = e.clientY / innerHeight - 0.5;
      layers.forEach(([sel, depth]) => {
        const el = collage.querySelector(sel);
        const base = sel === ".ph-a" ? "rotate(-5deg)" : sel === ".ph-b" ? "rotate(4deg)" : "";
        el.style.transform = `translate(${x * depth}px, ${y * depth}px) ${base}`;
      });
    });
  }

  // Creation tiles preselect the order form
  document.querySelectorAll(".tile").forEach((tile) => tile.addEventListener("click", () => {
    const select = document.getElementById("o-what");
    const match = [...select.options].find((o) => o.text.toLowerCase().includes(tile.dataset.occasion.toLowerCase().slice(0, 6)));
    if (match) select.value = match.value || match.text;
  }));

  // ---- Photo strip: moves on its own, and can be dragged/swiped faster ---
  (() => {
    const strip = document.querySelector(".strip");
    const track = strip && strip.querySelector(".strip-track");
    if (!strip || !track || reduceMotion) return;
    strip.classList.add("js-drive");
    const AUTO = 30; // px per second when nobody is touching it
    let offset = 0, velocity = 0, dragging = false, lastX = 0, lastT = 0, moved = 0, prev = performance.now();
    const half = () => track.scrollWidth / 2;
    const wrap = () => { const h = half(); if (h) offset = ((offset % h) + h) % h; };
    const tick = (now) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      if (!dragging) {
        if (!strip.paused) offset += (AUTO + velocity) * dt;
        velocity *= Math.pow(0.04, dt); // fling slows down smoothly
        if (Math.abs(velocity) < 2) velocity = 0;
      }
      wrap();
      track.style.transform = `translate3d(${-offset}px,0,0)`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    strip.addEventListener("pointerdown", (e) => {
      dragging = true; moved = 0; lastX = e.clientX; lastT = performance.now(); velocity = 0;
      strip.classList.add("dragging");
      strip.setPointerCapture(e.pointerId);
    });
    strip.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const now = performance.now();
      const dx = e.clientX - lastX;
      offset -= dx; moved += Math.abs(dx);
      const inst = (-dx / Math.max(1, now - lastT)) * 1000;
      velocity = velocity * 0.6 + inst * 0.4;
      lastX = e.clientX; lastT = now;
    });
    const end = () => {
      if (!dragging) return;
      dragging = false;
      strip.classList.remove("dragging");
      velocity = Math.max(-3000, Math.min(3000, velocity - AUTO));
    };
    strip.addEventListener("pointerup", end);
    strip.addEventListener("pointercancel", end);
    // A drag should not count as a click on a photo
    strip.addEventListener("click", (e) => { if (moved > 6) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    strip.paused = false;
    window.__stripPause = (v) => { strip.paused = v; };
  })();

  // ---- Strip photo: tap to expand in place, tap outside or X to shrink back
  (() => {
    const zoom = document.getElementById("zoom");
    const strip = document.querySelector(".strip");
    if (!zoom || !strip) return;
    const closeBtn = zoom.querySelector(".zoom-close");
    let source = null, clone = null, closing = false;
    const place = (r) => Object.assign(clone.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    const info = document.getElementById("zoom-info");
    let withInfo = false;
    const target = () => {
      if (withInfo) {
        // Card layout: photo on top, details underneath, centred as one block
        const w = Math.min(window.innerWidth * 0.92, 440);
        const infoH = info.offsetHeight;
        const h = Math.max(160, Math.min(w * 0.9, window.innerHeight - infoH - 96));
        const top = Math.max(80, (window.innerHeight - h - infoH) / 2);
        const left = (window.innerWidth - w) / 2;
        Object.assign(info.style, { left: `${left}px`, top: `${top + h}px`, width: `${w}px` });
        return { left, top, width: w, height: h };
      }
      const iw = source.naturalWidth || 4, ih = source.naturalHeight || 5;
      const maxW = window.innerWidth * 0.92, maxH = window.innerHeight * 0.78;
      const k = Math.min(maxW / iw, maxH / ih);
      const w = iw * k, h = ih * k;
      return { left: (window.innerWidth - w) / 2, top: (window.innerHeight - h) / 2, width: w, height: h };
    };
    const open = (img, details) => {
      if (clone) return;
      source = img;
      withInfo = !!details;
      zoom.classList.toggle("has-info", withInfo);
      info.hidden = !withInfo;
      if (withInfo) {
        info.querySelector(".zoom-title").textContent = details.title;
        info.querySelector(".zoom-sub").textContent = details.sub;
        info.querySelector(".zoom-desc").textContent = details.desc;
      }
      window.__stripPause && window.__stripPause(true);
      clone = document.createElement("img");
      clone.className = "zoom-img";
      clone.src = img.currentSrc || img.src; // show the small copy at once...
      const hi = new Image(); // ...then swap in the full-size photo when it arrives
      hi.onload = () => { if (clone) clone.src = hi.src; };
      hi.src = (img.currentSrc || img.src).replace("/sm/", "/");
      clone.alt = img.alt || "";
      zoom.appendChild(clone);
      place(img.getBoundingClientRect());
      zoom.hidden = false;
      img.style.visibility = "hidden";
      requestAnimationFrame(() => requestAnimationFrame(() => {
        zoom.classList.add("open");
        place(target());
        clone.style.borderRadius = withInfo ? "22px 22px 0 0" : "22px";
      }));
      closeBtn.focus({ preventScroll: true });
      document.addEventListener("keydown", onKey);
    };
    const close = () => {
      if (!clone || closing) return;
      closing = true;
      zoom.classList.remove("open");
      place(source.getBoundingClientRect());
      clone.style.borderRadius = getComputedStyle(source.closest(".tile") || source).borderRadius || "18px";
      const done = () => {
        source.style.visibility = "";
        clone.remove(); clone = null; closing = false;
        zoom.hidden = true;
        info.hidden = true;
        window.__stripPause && window.__stripPause(false);
      };
      if (reduceMotion) done(); else setTimeout(done, 430);
      document.removeEventListener("keydown", onKey);
    };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    strip.addEventListener("click", (e) => { const img = e.target.closest("img"); if (img) open(img); });
    // "Our sweets" cards open the same way, with their details underneath
    document.querySelectorAll(".tile").forEach((tile) => tile.addEventListener("click", (e) => {
      e.preventDefault();
      open(tile.querySelector("img"), {
        title: tile.querySelector(".tile-label b").textContent,
        sub: tile.querySelector(".tile-label small").textContent,
        desc: tile.dataset.desc || "",
      });
    }));
    // "Order this" closes the card, then goes to the order form
    info.querySelector(".zoom-cta").addEventListener("click", (e) => {
      e.preventDefault();
      close();
      // Photos load lazily while scrolling and push the form down, so re-aim until it settles
      const form = document.getElementById("order");
      let tries = 0, last = null;
      const aim = () => {
        const top = Math.round(form.getBoundingClientRect().top);
        if (top === last || tries++ > 6) return;
        last = top;
        form.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
        setTimeout(aim, 700);
      };
      setTimeout(aim, 300);
    });
    zoom.addEventListener("click", (e) => { if (e.target !== clone && !info.contains(e.target)) close(); });
    closeBtn.addEventListener("click", close);
    window.addEventListener("resize", () => { if (clone && !closing) place(target()); });
  })();

  // ---- Cake designer -----------------------------------------------------
  const svg = document.getElementById("cake-svg");
  const dForm = document.getElementById("designer-form");
  const plaqueInput = document.getElementById("plaque");
  const caption = document.getElementById("cake-caption");
  const inspoImg = document.getElementById("inspo-img");
  const inspoText = document.getElementById("inspo-text");
  const sendDesign = document.getElementById("design-send");
  const NS = "http://www.w3.org/2000/svg";

  const COLORS = {
    sponge: { Vanilla: "#f1d9a6", Chocolate: "#5b3423", "Red velvet": "#a3252f", Pistachio: "#b6c47a" },
    filling: { "Fresh cream": "#fffaf0", "Chocolate ganache": "#3a2016", "Salted caramel": "#c8832f", Berry: "#c63b5a" },
    finish: { "White cream": "#fbf6ee", "Blush pink": "#f3c3cf", Chocolate: "#5b3524", Pistachio: "#cfdcae" },
    drip: { Caramel: "#c27a2c", Chocolate: "#3a2016", Gold: "url(#gold)" },
  };
  const TIERS = { 1: [[270, 135]], 2: [[270, 112], [196, 96]], 3: [[284, 96], [214, 86], [150, 78]] };

  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  };
  // Deterministic "random" so drips do not jump around on every change
  const rnd = (seed) => { const x = Math.sin(seed * 999) * 10000; return x - Math.floor(x); };
  const state = () => Object.fromEntries(new FormData(dForm));
  let prev = {};

  const drawTopping = (g, kind, cx, cy, i) => {
    if (kind === "Fresh berries") {
      const t = i % 3;
      if (t === 0) { // strawberry
        el("path", { d: `M${cx - 10} ${cy - 6} Q${cx} ${cy + 16} ${cx + 10} ${cy - 6} Q${cx} ${cy - 12} ${cx - 10} ${cy - 6}Z`, fill: "#d3263a" }, g);
        el("path", { d: `M${cx - 8} ${cy - 7} l4 -5 l4 4 l4 -4 l4 5 z`, fill: "#3f8a3a" }, g);
      } else if (t === 1) { // blackberry
        for (let k = 0; k < 6; k++) el("circle", { cx: cx - 5 + (k % 3) * 5, cy: cy - 6 + Math.floor(k / 3) * 6, r: 3.6, fill: "#2b1530" }, g);
      } else { // blueberry
        el("circle", { cx, cy: cy - 2, r: 6.5, fill: "#3d4a8c" }, g);
        el("circle", { cx: cx - 2, cy: cy - 4, r: 1.8, fill: "#9aa6dc", opacity: .7 }, g);
      }
    } else if (kind === "Chocolates") {
      el("circle", { cx, cy: cy - 6, r: 10, fill: "#6b3f22" }, g);
      for (let k = 0; k < 6; k++) el("circle", { cx: cx - 6 + rnd(i * 7 + k) * 12, cy: cy - 12 + rnd(i * 3 + k) * 12, r: 1.4, fill: "#c79a5a" }, g);
      el("circle", { cx: cx - 3, cy: cy - 10, r: 2.4, fill: "#fff", opacity: .25 }, g);
    } else if (kind === "Oreo") {
      const r = i % 2 ? 18 : -18;
      const o = el("g", { transform: `rotate(${r} ${cx} ${cy})` }, g);
      el("rect", { x: cx - 5, y: cy - 26, width: 10, height: 26, rx: 4, fill: "#2b2220" }, o);
      el("rect", { x: cx - 1, y: cy - 25, width: 2.5, height: 24, fill: "#f4efe6" }, o);
    } else if (kind === "Macarons") {
      const col = ["#f2a7bb", "#c9b3e3", "#bcd28e"][i % 3];
      el("ellipse", { cx, cy: cy - 4, rx: 12, ry: 5, fill: col }, g);
      el("rect", { x: cx - 10, y: cy - 10, width: 20, height: 4, rx: 2, fill: "#fff6e8" }, g);
      el("ellipse", { cx, cy: cy - 12, rx: 12, ry: 5, fill: col }, g);
    }
  };

  const renderCake = () => {
    const st = state();
    const msg = plaqueInput.value.trim();
    const tiers = TIERS[st.tiers];
    const changedTiers = prev.tiers !== st.tiers;
    svg.querySelectorAll(":scope > :not(title)").forEach((n) => n.remove());

    const defs = el("defs", {}, svg);
    const gold = el("linearGradient", { id: "gold", x1: 0, x2: 1, y1: 0, y2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": "#f3dc8f" }, gold); el("stop", { offset: .5, "stop-color": "#d6ac4f" }, gold); el("stop", { offset: 1, "stop-color": "#a77a26" }, gold);
    const silver = el("linearGradient", { id: "silver", x1: 0, x2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": "#c9c9cf" }, silver); el("stop", { offset: .5, "stop-color": "#f4f4f7" }, silver); el("stop", { offset: 1, "stop-color": "#b9b9c0" }, silver);
    const shade = el("linearGradient", { id: "shade", x1: 0, x2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": "#000", "stop-opacity": 0 }, shade); el("stop", { offset: .85, "stop-color": "#000", "stop-opacity": 0 }, shade); el("stop", { offset: 1, "stop-color": "#000", "stop-opacity": .14 }, shade);

    const root = el("g", {}, svg);
    el("ellipse", { cx: 200, cy: 392, rx: 178, ry: 16, fill: "url(#silver)" }, root);
    let base = 386;
    let topY = base, topW = 0;
    tiers.forEach(([w, h], t) => {
      const x = 200 - w / 2, y = base - h;
      const g = el("g", changedTiers ? { class: "tier", style: `animation-delay:${t * 0.18}s` } : {}, root);
      const clipId = `clip${t}`;
      const cp = el("clipPath", { id: clipId }, defs);
      el("rect", { x, y, width: w, height: h, rx: 12 }, cp);
      const body = el("g", { "clip-path": `url(#${clipId})` }, g);
      el("rect", { x, y, width: w, height: h, style: `fill:${COLORS.finish[st.finish]}` }, body);
      el("rect", { x, y, width: w, height: h, fill: "url(#shade)" }, body);
      // Cut face: show the inside layers on the left side
      const cw = w * 0.4, cx0 = x + 8, cy0 = y + 10, ch = h - 16, cwi = cw - 8;
      const layers = ["sponge", "filling", "sponge", "filling", "sponge"];
      const shares = [0.24, 0.14, 0.24, 0.14, 0.24];
      let ly = cy0;
      layers.forEach((k, n) => {
        const lh = ch * shares[n];
        el("rect", { x: cx0, y: ly, width: cwi, height: lh + 0.5, style: `fill:${k === "sponge" ? COLORS.sponge[st.sponge] : COLORS.filling[st.filling]}` }, body);
        if (k === "sponge") for (let d = 0; d < 7; d++) el("circle", { cx: cx0 + 6 + rnd(t * 50 + n * 9 + d) * (cwi - 12), cy: ly + 4 + rnd(t * 31 + n * 5 + d) * (lh - 8), r: 1.2, fill: "#000", opacity: .1 }, body);
        ly += lh;
      });
      el("rect", { x: x + cw - 2, y: y + 6, width: 5, height: h - 6, fill: "#000", opacity: .12 }, body);
      el("rect", { x, y, width: w, height: 5, fill: "#fff", opacity: .35 }, body);
      // Drip
      if (st.drip !== "None") {
        const dg = el("g", prev.drip !== st.drip || changedTiers ? { class: "drip" } : {}, body);
        const col = COLORS.drip[st.drip];
        el("rect", { x, y, width: w, height: 9, fill: col }, dg);
        for (let dx = x + cw + 6; dx < x + w - 6; dx += 15) {
          const L = 10 + rnd(dx + t * 13) * (h * 0.42);
          el("rect", { x: dx, y: y + 4, width: 10, height: L, rx: 5, fill: col }, dg);
        }
      }
      // Piped cream border along the bottom of the tier
      for (let px = x + 7; px <= x + w - 7; px += 11) {
        el("circle", { cx: px, cy: y + h - 2, r: 6, style: `fill:${COLORS.finish[st.finish]}`, stroke: "rgba(58,36,25,.18)", "stroke-width": 1 }, g);
        el("circle", { cx: px - 1.6, cy: y + h - 4, r: 1.8, fill: "#fff", opacity: .45 }, g);
      }
      topY = y; topW = w;
      base = y;
    });

    // Message plaque
    if (msg) {
      const pw = Math.min(220, 30 + msg.length * 8.2);
      const pg = el("g", {}, root);
      el("rect", { x: 199, y: topY - 34, width: 2.5, height: 30, fill: "#c9b48a" }, pg);
      el("rect", { x: 200 - pw / 2, y: topY - 66, width: pw, height: 32, rx: 9, fill: "#fffaf2", stroke: "#e3caa0", "stroke-width": 1.5 }, pg);
      const tx = el("text", { x: 200, y: topY - 45, "text-anchor": "middle", "font-family": "Fraunces, serif", "font-style": "italic", "font-size": 15, fill: "#3a2419" }, pg);
      tx.textContent = msg;
    }
    // Toppings
    if (st.topping !== "None") {
      const n = Math.max(4, Math.round(topW / 30));
      const tg = el("g", {}, root);
      for (let k = 0; k < n; k++) {
        const cx = 200 - topW / 2 + 18 + (k * (topW - 36)) / (n - 1);
        if (msg && Math.abs(cx - 200) < 10) continue;
        const one = el("g", prev.topping !== st.topping || changedTiers ? { class: "topping", style: `animation-delay:${(changedTiers ? 0.5 : 0) + k * 0.05}s` } : {}, tg);
        drawTopping(one, st.topping, cx, topY + 2, k);
      }
    }

    // Centre the cake vertically in the stage
    const contentTop = topY - (msg ? 72 : 34);
    root.setAttribute("transform", `translate(0 ${-Math.max(0, contentTop - 10) / 2})`);

    const tierTxt = st.tiers === "1" ? "1 tier" : `${st.tiers} tiers`;
    caption.textContent = `${tierTxt} · ${st.sponge} sponge with ${st.filling.toLowerCase()}` + (st.drip !== "None" ? ` · ${st.drip.toLowerCase()} drip` : "");

    // Real cake from the shop that matches the choices best
    const pick = st.topping === "Oreo" ? ["oreo-drip-cake", "An Oreo and berry drip cake"]
      : st.drip === "Caramel" ? ["caramel-drip-cake", "A caramel drip cake"]
      : st.topping === "Chocolates" ? ["mirror-glaze-cake", "A mirror-glaze cake with chocolates"]
      : st.sponge === "Red velvet" ? ["red-velvet", "Our red velvet layer cake"]
      : st.tiers !== "1" ? ["unicorn-cake", "A two-tier birthday cake"]
      : st.topping === "Fresh berries" ? ["caramel-cake", "A glazed cake with fresh berries"]
      : ["chocolate-slice", "Our chocolate cake"];
    if (!inspoImg.src.endsWith(`${pick[0]}.jpg`)) { inspoImg.src = `img/sm/${pick[0]}.jpg`; }
    inspoText.textContent = pick[1];

    const body = `Hello Vanilla Patisseries,\n\nI'd like to order this cake:\n- Size: ${tierTxt} (${dForm.querySelector('input[name="tiers"]:checked').parentElement.textContent.split("·")[1].replace("people","").trim()} people)\n- Sponge: ${st.sponge}\n- Filling: ${st.filling}\n- Finish: ${st.finish}\n- Drip: ${st.drip}\n- Topping: ${st.topping}` +
      (msg ? `\n- Message: "${msg}"` : "") + "\n\nDate needed: \nCould you let me know the price?\n\nThank you!";
    sendDesign.href = `mailto:${SHOP_EMAIL}?subject=${encodeURIComponent("Custom cake design")}&body=${encodeURIComponent(body)}`;
    prev = st;
  };

  dForm.addEventListener("change", renderCake);
  plaqueInput.addEventListener("input", renderCake);
  document.getElementById("design-surprise").addEventListener("click", () => {
    ["tiers", "sponge", "filling", "finish", "drip", "topping"].forEach((name) => {
      const opts = dForm.querySelectorAll(`input[name="${name}"]`);
      opts[Math.floor(Math.random() * opts.length)].checked = true;
    });
    prev = {};
    renderCake();
  });
  renderCake();

  // ---- Lightbox ------------------------------------------------------------
  const dlg = document.getElementById("lightbox");
  const lbImg = document.getElementById("lb-img");
  const lbCap = document.getElementById("lb-caption");
  const items = [...document.querySelectorAll(".m-item img")];
  let current = 0;
  const show = (i) => {
    current = (i + items.length) % items.length;
    lbImg.src = items[current].src;
    lbImg.alt = items[current].alt;
    lbCap.textContent = items[current].alt;
  };
  items.forEach((img, i) => img.parentElement.addEventListener("click", () => { show(i); dlg.showModal(); }));
  dlg.querySelector(".lb-close").addEventListener("click", () => dlg.close());
  dlg.querySelector(".lb-prev").addEventListener("click", () => show(current - 1));
  dlg.querySelector(".lb-next").addEventListener("click", () => show(current + 1));
  // Click outside the photo closes on desktop; on touch screens only the X closes,
  // so a tap beside the photo during a swipe never shuts the viewer by accident.
  const coarse = matchMedia("(pointer: coarse)").matches;
  dlg.addEventListener("click", (e) => { if (e.target === dlg && !coarse) dlg.close(); });
  const counter = document.getElementById("lb-counter");
  const frame = dlg.querySelector(".lb-frame");
  new MutationObserver(() => { counter.textContent = `${current + 1} / ${items.length}`; }).observe(lbImg, { attributes: true, attributeFilter: ["src"] });
  // Swipe left/right to move through every photo (loops from last back to first)
  let sx = 0, sy = 0, dx = 0, swiping = false;
  dlg.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1 || e.target.closest(".lb-close, .lb-like")) return;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; dx = 0; swiping = true;
    frame.classList.add("dragging");
  }, { passive: true });
  dlg.addEventListener("touchmove", (e) => {
    if (!swiping) return;
    dx = e.touches[0].clientX - sx;
    const dy = e.touches[0].clientY - sy;
    if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 12) return;
    frame.style.transform = `translateX(${dx}px)`;
    frame.style.opacity = String(1 - Math.min(0.5, Math.abs(dx) / 600));
  }, { passive: true });
  dlg.addEventListener("touchend", () => {
    if (!swiping) return;
    swiping = false;
    frame.classList.remove("dragging");
    if (Math.abs(dx) > 50) {
      const dir = dx < 0 ? 1 : -1;
      frame.style.transform = `translateX(${dir * -40}vw)`; frame.style.opacity = "0";
      setTimeout(() => {
        show(current + dir);
        frame.classList.add("dragging");
        frame.style.transform = `translateX(${dir * 40}vw)`;
        requestAnimationFrame(() => requestAnimationFrame(() => {
          frame.classList.remove("dragging");
          frame.style.transform = ""; frame.style.opacity = "";
        }));
      }, 180);
    } else {
      frame.style.transform = ""; frame.style.opacity = "";
    }
  });
  dlg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") show(current + 1);
    if (e.key === "ArrowLeft") show(current - 1);
  });

  // ---- Hearts on gallery photos (like Instagram's "love") -----------------
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C1 8.6 3 5 6.6 5c2 0 3.4 1.1 4.2 2.4h2.4C14 6.1 15.4 5 17.4 5 21 5 23 8.6 21.6 11.8 19.5 16.4 12 21 12 21z"/></svg>';
  let toggleLove = () => {}; // set in the likes block below: one action for every heart
  const hearts = [];
  let renderHearts = () => {};
  document.querySelectorAll(".m-item").forEach((item) => {
    const img = item.querySelector("img");
    const src = img.getAttribute("src");
    const wrap = document.createElement("div");
    wrap.className = "m-wrap";
    item.replaceWith(wrap);
    wrap.appendChild(item);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "heart";
    btn.innerHTML = `${HEART}<span class="heart-count">0</span>`;
    btn.addEventListener("click", () => {
      btn.classList.remove("pop"); void btn.offsetWidth; btn.classList.add("pop");
      toggleLove(src);
    });
    wrap.appendChild(btn);
    hearts.push({ btn, src, alt: img.alt });
  });

  // ---- Likes on photos ----------------------------------------------------
  // Demo store: counts live in this browser. To show likes from every visitor,
  // set LIKES_API to a small endpoint (GET /likes -> {src: count}, POST /likes {src, delta}).
  const LIKES_API = "";
  const LIKES_KEY = "vanilla-likes";
  const likeStore = {
    counts: {},
    mine: new Set(),
    async load() {
      try {
        const saved = JSON.parse(localStorage.getItem(LIKES_KEY)) || {};
        this.counts = saved.counts || {};
        this.mine = new Set(saved.mine || []);
      } catch { /* storage unavailable */ }
      if (LIKES_API) {
        try { this.counts = await (await fetch(LIKES_API)).json(); } catch { /* keep local counts */ }
      }
    },
    save() { try { localStorage.setItem(LIKES_KEY, JSON.stringify({ counts: this.counts, mine: [...this.mine] })); } catch { /* ignore */ } },
    toggle(src) {
      const liked = this.mine.has(src);
      const delta = liked ? -1 : 1;
      liked ? this.mine.delete(src) : this.mine.add(src);
      this.counts[src] = Math.max(0, (this.counts[src] || 0) + delta);
      this.save();
      if (LIKES_API) fetch(LIKES_API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ src, delta }) }).catch(() => {});
      return !liked;
    },
  };
  const lbLike = document.getElementById("lb-like");
  const lbCount = document.getElementById("lb-like-count");
  const lbBurst = document.getElementById("lb-burst");
  const syncLike = () => {
    const src = items[current].getAttribute("src");
    const n = likeStore.counts[src] || 0;
    const liked = likeStore.mine.has(src);
    lbLike.setAttribute("aria-pressed", String(liked));
    lbCount.textContent = n;
    lbLike.setAttribute("aria-label", `${liked ? "Unlike" : "Love"} this photo, ${n} ${n === 1 ? "like" : "likes"}`);
  };
  renderHearts = () => hearts.forEach(({ btn, src, alt }) => {
    const n = likeStore.counts[src] || 0;
    const liked = likeStore.mine.has(src);
    btn.setAttribute("aria-pressed", String(liked));
    btn.querySelector(".heart-count").textContent = n;
    btn.setAttribute("aria-label", `${liked ? "Unlike" : "Love"} ${alt}, ${n} ${n === 1 ? "like" : "likes"}`);
  });
  toggleLove = (src) => {
    const liked = likeStore.toggle(src);
    renderHearts();
    if (dlg.open) syncLike();
    return liked;
  };
  const clearBurst = () => lbBurst.classList.remove("show");
  lbBurst.addEventListener("animationend", clearBurst);
  const doLike = () => {
    const img = items[current];
    const liked = toggleLove(img.getAttribute("src"));
    lbLike.classList.remove("pop"); void lbLike.offsetWidth; lbLike.classList.add("pop");
    clearBurst();
    if (liked && !reduceMotion) { void lbBurst.offsetWidth; lbBurst.classList.add("show"); }
  };
  lbLike.addEventListener("click", doLike);
  // Double-click on the photo also likes it, like on social apps
  lbImg.addEventListener("dblclick", () => { if (!likeStore.mine.has(items[current].getAttribute("src"))) doLike(); });
  new MutationObserver(() => { clearBurst(); syncLike(); }).observe(lbImg, { attributes: true, attributeFilter: ["src"] });
  dlg.addEventListener("close", clearBurst);
  likeStore.load().then(() => { renderHearts(); if (dlg.open) syncLike(); });

  // ---- Order form ----------------------------------------------------------
  const form = document.getElementById("order-form");
  const t = new Date();
  const min = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 2);
  form.date.min = `${min.getFullYear()}-${String(min.getMonth() + 1).padStart(2, "0")}-${String(min.getDate()).padStart(2, "0")}`;
  const rules = {
    name: (v) => (v.trim().length >= 2 ? "" : "Please tell us your name."),
    phone: (v) => (v.replace(/\D/g, "").length >= 10 ? "" : "Please add a phone number."),
    what: (v) => (v ? "" : "Please choose what you'd like."),
    date: (v) => (!v ? "Please choose a date." : v < form.date.min ? "We need at least 2 days' notice." : ""),
    guests: (v) => (v >= 1 && v <= 500 ? "" : "Between 1 and 500 guests."),
  };
  const check = (n) => {
    const el = form.elements[n];
    const msg = rules[n](el.value);
    el.setAttribute("aria-invalid", msg ? "true" : "false");
    el.closest(".field").querySelector(".error").textContent = msg;
    return !msg;
  };
  Object.keys(rules).forEach((n) => form.elements[n].addEventListener("blur", () => check(n)));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!Object.keys(rules).map(check).every(Boolean)) { form.querySelector('[aria-invalid="true"]').focus(); return; }
    const f = form.elements;
    const body = `Name: ${f.name.value}\nPhone: ${f.phone.value}\nOrder: ${f.what.value}\nDate: ${f.date.value}\nGuests: ${f.guests.value}\n\n${f.notes.value}`;
    const ok = form.querySelector(".form-success");
    ok.innerHTML = `Thank you, ${f.name.value.trim().split(" ")[0]}! <a href="mailto:${SHOP_EMAIL}?subject=${encodeURIComponent(f.what.value + " request")}&body=${encodeURIComponent(body)}">Tap here to send your request</a> and we'll reply with ideas and a price.`;
    ok.hidden = false;
  });
})();

// Opening hours: highlight today and show "Open now" using London time
(() => {
  const HOURS = { 0: [10, 20], 1: [9, 21], 2: [9, 21], 3: [9, 21], 4: [9, 21], 5: [9, 21], 6: [9, 21] };
  const DAYS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  let parts;
  try {
    parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date()).reduce((acc, p) => ({ ...acc, [p.type]: p.value }), {});
  } catch { return; }
  const day = DAYS[parts.weekday];
  if (day === undefined) return;
  const now = Number(parts.hour) + Number(parts.minute) / 60;
  const [open, close] = HOURS[day];
  const isOpen = now >= open && now < close;
  const pad = (h) => `${h}:00`;
  let text;
  if (isOpen) text = `Open now · until ${pad(close)}`;
  else if (now < open) text = `Closed · opens today at ${pad(open)}`;
  else text = `Closed · opens tomorrow at ${pad(HOURS[(day + 1) % 7][0])}`;

  document.querySelectorAll('[data-open-status]').forEach((el) => {
    el.hidden = false;
    el.classList.toggle('is-closed', !isOpen);
    el.querySelector('[data-open-text]').textContent = text;
  });
  document.querySelector(`.hours-list li[data-day="${day}"]`)?.classList.add('today');
})();
