// Vanilla Patisserie concept - small, dependency-free interactions.
(() => {
  const SHOP_EMAIL = "info@vanillafood.co.uk";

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

  // ---- Gift box builder ----------------------------------------------------
  const box = document.getElementById("box");
  const countEl = document.getElementById("box-count");
  const listEl = document.getElementById("box-list");
  const sendBtn = document.getElementById("box-send");
  let size = 6;
  let pieces = []; // [{ item, color }]

  const render = () => {
    box.style.setProperty("--cols", size === 6 ? 3 : size === 12 ? 4 : 5);
    box.innerHTML = "";
    for (let i = 0; i < size; i++) {
      const slot = document.createElement("div");
      slot.className = "slot";
      if (pieces[i]) {
        const p = document.createElement("span");
        p.className = "piece";
        p.style.setProperty("--c", pieces[i].color);
        p.title = pieces[i].item;
        slot.appendChild(p);
      }
      box.appendChild(slot);
    }
    countEl.textContent = `${pieces.length} of ${size} pieces`;

    const counts = pieces.reduce((acc, { item }) => ((acc[item] = (acc[item] || 0) + 1), acc), {});
    listEl.innerHTML = Object.entries(counts).map(([item, n]) => `<li>${n} &times; ${item}</li>`).join("");

    const ready = pieces.length > 0;
    sendBtn.setAttribute("aria-disabled", String(!ready));
    const body = `Hello Vanilla Patisserie,\n\nI'd like to order a gift box (${size} pieces):\n` +
      Object.entries(counts).map(([item, n]) => `- ${n} x ${item}`).join("\n") +
      `\n\nPlease let me know the price and when I can collect it.\n\nThank you!`;
    sendBtn.href = `mailto:${SHOP_EMAIL}?subject=${encodeURIComponent("Gift box order")}&body=${encodeURIComponent(body)}`;
  };

  document.querySelectorAll('input[name="size"]').forEach((r) => r.addEventListener("change", () => {
    size = Number(r.value);
    pieces = pieces.slice(0, size);
    render();
  }));

  document.getElementById("picker").addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (pieces.length >= size) {
      countEl.textContent = `Your box is full (${size} pieces). Choose a bigger box or clear it.`;
      return;
    }
    pieces.push({ item: btn.dataset.item, color: btn.dataset.color });
    render();
  });

  document.getElementById("box-clear").addEventListener("click", () => { pieces = []; render(); });
  render();

  // ---- Cake quote form -----------------------------------------------------
  const form = document.getElementById("cake-form");
  const today = new Date();
  const minDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  form.date.min = iso(minDate);

  const rules = {
    name: (v) => (v.trim().length >= 2 ? "" : "Please tell us your name."),
    phone: (v) => (v.replace(/\D/g, "").length >= 10 ? "" : "Please add a phone number."),
    date: (v) => (!v ? "Please choose a date." : v < form.date.min ? "We need at least 2 days' notice." : ""),
    people: (v) => (v >= 2 && v <= 300 ? "" : "Between 2 and 300 people."),
    occasion: (v) => (v ? "" : "Please choose an occasion."),
  };
  const check = (name) => {
    const el = form.elements[name];
    const msg = rules[name](el.value);
    el.setAttribute("aria-invalid", msg ? "true" : "false");
    el.closest(".field").querySelector(".error").textContent = msg;
    return !msg;
  };
  Object.keys(rules).forEach((n) => form.elements[n].addEventListener("blur", () => check(n)));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const ok = Object.keys(rules).map(check).every(Boolean);
    if (!ok) { form.querySelector('[aria-invalid="true"]').focus(); return; }
    const f = form.elements;
    const body = `Name: ${f.name.value}\nPhone: ${f.phone.value}\nDate: ${f.date.value}\nPeople: ${f.people.value}\nOccasion: ${f.occasion.value}\n\n${f.notes.value}`;
    const success = form.querySelector(".form-success");
    success.innerHTML = `Thank you, ${f.name.value.trim().split(" ")[0]}! <a href="mailto:${SHOP_EMAIL}?subject=${encodeURIComponent("Cake quote request")}&body=${encodeURIComponent(body)}">Click here to send your request</a> and we'll reply with ideas and a quote.`;
    success.hidden = false;
  });
})();
