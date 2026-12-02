// Vanilla Patisserie concept - dependency-free interactions.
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
  links.addEventListener("click", (e) => {
    if (e.target.closest("a")) { toggle.setAttribute("aria-expanded", "false"); links.classList.remove("open"); }
  });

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

  // ---- Sweet box ----------------------------------------------------------
  const card = document.getElementById("box-card");
  const box = document.getElementById("box");
  const countEl = document.getElementById("box-count");
  const progress = document.getElementById("box-progress");
  const listEl = document.getElementById("box-list");
  const sendBtn = document.getElementById("box-send");
  const tagPanel = document.getElementById("tag-panel");
  const confetti = document.getElementById("confetti");
  const steps = document.querySelectorAll(".gift-steps li");
  const treats = [...document.querySelectorAll(".treat")];
  let size = 6;
  let pieces = []; // ordered list of { item, img, pos }
  let wasFull = false;

  const counts = () => pieces.reduce((acc, { item }) => ((acc[item] = (acc[item] || 0) + 1), acc), {});

  const setStep = (n) => steps.forEach((li) => {
    const s = Number(li.dataset.step);
    li.classList.toggle("is-active", s === n);
    li.classList.toggle("is-done", s < n);
  });

  const burst = () => {
    if (reduceMotion) return;
    const colors = ["#d9748f", "#e7c77e", "#c58a4a", "#f2c7d3", "#3a2419"];
    confetti.innerHTML = "";
    for (let i = 0; i < 36; i++) {
      const c = document.createElement("i");
      const angle = Math.random() * Math.PI * 2;
      const dist = 120 + Math.random() * 160;
      c.style.left = `${45 + Math.random() * 10}%`;
      c.style.background = colors[i % colors.length];
      c.style.setProperty("--x", `${Math.cos(angle) * dist}px`);
      c.style.setProperty("--y", `${Math.sin(angle) * dist - 60}px`);
      c.style.setProperty("--r", `${Math.random() * 720 - 360}deg`);
      confetti.appendChild(c);
    }
    setTimeout(() => (confetti.innerHTML = ""), 1400);
  };

  const updateMail = () => {
    const to = document.getElementById("tag-to").value.trim();
    const msg = document.getElementById("tag-msg").value.trim();
    const lines = Object.entries(counts()).map(([item, n]) => `- ${n} x ${item}`).join("\n");
    const body = `Hello Vanilla Patisserie,\n\nI'd like a sweet box of ${size} pieces:\n${lines}\n` +
      (to ? `\nIt's a gift for: ${to}` : "") + (msg ? `\nCard message: "${msg}"` : "") +
      "\n\nCould you let me know the price and when I can collect it?\n\nThank you!";
    sendBtn.href = `mailto:${SHOP_EMAIL}?subject=${encodeURIComponent(`Sweet box of ${size}`)}&body=${encodeURIComponent(body)}`;
  };

  const render = (justAdded = -1) => {
    const full = pieces.length === size;
    box.style.setProperty("--cols", size === 12 ? 4 : 3);
    box.innerHTML = "";
    for (let i = 0; i < size; i++) {
      const p = pieces[i];
      const slot = document.createElement(p ? "button" : "div");
      slot.className = "slot" + (p ? " filled" : "");
      slot.dataset.n = i + 1;
      if (p) {
        slot.type = "button";
        slot.setAttribute("aria-label", `Remove ${p.item}`);
        slot.dataset.index = i;
        const piece = document.createElement("span");
        piece.className = "piece";
        piece.style.backgroundImage = `url(${p.img})`;
        piece.style.backgroundPosition = p.pos;
        if (i !== justAdded) piece.style.animation = "none";
        slot.appendChild(piece);
      }
      box.appendChild(slot);
    }
    const c = counts();
    treats.forEach((t) => {
      const n = c[t.dataset.item] || 0;
      t.querySelector(".treat-qty").textContent = n;
      t.classList.toggle("has-qty", n > 0);
      t.querySelector(".minus").disabled = n === 0;
      t.querySelector(".plus").disabled = full;
    });
    const left = size - pieces.length;
    countEl.textContent = full ? `Full: ${size} of ${size}` : `${pieces.length} of ${size} · ${left} to go`;
    progress.style.width = `${(pieces.length / size) * 100}%`;
    listEl.innerHTML = Object.entries(c).map(([item, n]) => `<li>${n} &times; ${item}</li>`).join("");
    setStep(full ? 3 : pieces.length ? 2 : 1);
    if (full && !wasFull) {
      card.classList.add("is-closed");
      tagPanel.hidden = false;
      burst();
      updateMail();
    } else if (!full) {
      card.classList.remove("is-closed");
      tagPanel.hidden = true;
    }
    wasFull = full;
    box.dispatchEvent(new Event("render"));
  };

  document.querySelectorAll('input[name="size"]').forEach((r) => r.addEventListener("change", () => {
    size = Number(r.value); pieces = pieces.slice(0, size); render();
  }));
  document.getElementById("treats").addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const t = btn.closest(".treat");
    if (btn.classList.contains("plus") && pieces.length < size) {
      pieces.push({ item: t.dataset.item, img: t.dataset.img, pos: t.dataset.pos });
      render(pieces.length - 1);
    } else if (btn.classList.contains("minus")) {
      const idx = pieces.map((p) => p.item).lastIndexOf(t.dataset.item);
      if (idx > -1) { pieces.splice(idx, 1); render(); }
    }
  });
  box.addEventListener("click", (e) => {
    const slot = e.target.closest(".slot.filled");
    if (!slot) return;
    pieces.splice(Number(slot.dataset.index), 1);
    render();
  });
  document.getElementById("box-clear").addEventListener("click", () => { pieces = []; render(); });
  document.getElementById("box-open").addEventListener("click", () => {
    pieces.pop(); render();
  });
  // Mobile shortcut: show while the treats are on screen but the box is not
  const pill = document.getElementById("box-pill");
  const pillText = document.getElementById("box-pill-text");
  let treatsVisible = false, boxVisible = false;
  const syncPill = () => { pill.hidden = !(treatsVisible && !boxVisible && pieces.length > 0); pillText.textContent = `${pieces.length} of ${size}`; };
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => { treatsVisible = e.isIntersecting; syncPill(); }).observe(document.getElementById("treats"));
    new IntersectionObserver(([e]) => { boxVisible = e.isIntersecting; syncPill(); }, { threshold: 0.25 }).observe(card);
  }
  box.addEventListener("render", syncPill);
  ["tag-to", "tag-msg"].forEach((id) => document.getElementById(id).addEventListener("input", updateMail));
  render();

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
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") show(current + 1);
    if (e.key === "ArrowLeft") show(current - 1);
  });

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
