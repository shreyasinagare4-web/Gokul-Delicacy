/* ==========================================================================
   Gokul Delicacy: script.js
   Plain JavaScript, no dependencies. Every feature works as an enhancement:
   without JS the pages are still readable and every link still works.
   ========================================================================== */

/* ---- Business details: edit here, then search the HTML for old values ---- */
const BUSINESS = {
  name: "Gokul Delicacy",
  whatsappNumber: "917579622333",      // country code + number, digits only
  // Opening hours (24h). `close` above 24 means it runs past midnight (25 = 1 AM next day).
  // Day index: 0 = Sunday ... 6 = Saturday. Source: Google Maps listing, 8 Dec 2026.
  hours: {
    0: { open: 7, close: 25 }, 1: { open: 7, close: 23.5 }, 2: { open: 7, close: 23.5 },
    3: { open: 7, close: 23.5 }, 4: { open: 7, close: 23.5 }, 5: { open: 7, close: 25 },
    6: { open: 7, close: 25 },
  },
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ---- Mobile navigation ---------------------------------------------------- */
(() => {
  const toggle = $(".nav-toggle");
  const nav = $("#site-nav");
  if (!toggle || !nav) return;
  const mq = matchMedia("(min-width: 56rem)");
  const set = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.hidden = !open && !mq.matches;
  };
  set(false);
  toggle.addEventListener("click", () => set(toggle.getAttribute("aria-expanded") !== "true"));
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") { set(false); toggle.focus(); }
  });
  mq.addEventListener("change", () => set(false));
})();

/* ---- Open-now status (Indian Standard Time) -------------------------------- */
function istNow() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", weekday: "short", hour: "numeric", minute: "numeric", hour12: false,
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day, hour: (Number(get("hour")) % 24) + Number(get("minute")) / 60 };
}
function openStatus() {
  const { day, hour } = istNow();
  const today = BUSINESS.hours[day];
  const yesterday = BUSINESS.hours[(day + 6) % 7];
  const fmt = (h) => {
    const x = h % 24, hh = Math.floor(x), mm = Math.round((x - hh) * 60);
    return `${((hh + 11) % 12) + 1}${mm ? ":" + String(mm).padStart(2, "0") : ""} ${hh < 12 ? "AM" : "PM"}`;
  };
  if (yesterday.close > 24 && hour < yesterday.close - 24) return { open: true, text: `Open now · closes ${fmt(yesterday.close)}`, day };
  if (hour >= today.open && hour < today.close) return { open: true, text: `Open now · closes ${fmt(today.close)}`, day };
  return { open: false, text: `Closed now · opens ${fmt(today.open)}`, day };
}
(() => {
  const s = openStatus();
  $$("[data-open-status]").forEach((el) => {
    el.textContent = s.text;
    el.dataset.state = s.open ? "open" : "closed";
  });
  const row = $(`.hours tr[data-day="${s.day}"]`);
  if (row) row.setAttribute("aria-current", "date");
})();

/* ---- Footer year ------------------------------------------------------------ */
$$("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });

/* ---- Menu tabs (selection follows focus; panels stay findable with Ctrl+F) -- */
(() => {
  const list = $('[role="tablist"]');
  if (!list) return;
  const tabs = $$('[role="tab"]', list);
  const panelOf = (tab) => $("#" + tab.dataset.panel);

  const select = (tab, { focus = false, scroll = true } = {}) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      const p = panelOf(t);
      if (on) p.hidden = false; else p.hidden = "until-found";
    });
    if (focus) tab.focus();
    if (scroll) tab.scrollIntoView({ block: "nearest", inline: "nearest", container: "nearest" });
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("keydown", (e) => {
      const keys = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
      if (!(e.key in keys)) return;
      e.preventDefault();
      select(tabs[(keys[e.key] + tabs.length) % tabs.length], { focus: true });
    });
  });
  // Find-in-page revealed a hidden panel: sync the tab state.
  tabs.forEach((tab) => panelOf(tab).addEventListener("beforematch", () => select(tab, { scroll: true })));

  const fromHash = tabs.find((t) => t.dataset.panel === "panel-" + location.hash.slice(1));
  select(fromHash || tabs[0], { scroll: Boolean(fromHash) });
  if (fromHash) $(".menu-bar")?.scrollIntoView({ block: "start" });
  window.addEventListener("hashchange", () => {
    const t = tabs.find((x) => x.dataset.panel === "panel-" + location.hash.slice(1));
    if (t) select(t);
  });
})();

/* ---- Gallery: filter + lightbox ---------------------------------------------- */
(() => {
  const grid = $(".masonry");
  const dialog = $("dialog.lightbox");
  if (!grid || !dialog) return;
  const tiles = $$(".tile", grid);
  const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
  const img = $(".lb-stage img", dialog);
  const caption = $(".lb-caption", dialog);
  let current = 0;

  // Filters
  $$(".filter").forEach((btn) => btn.addEventListener("click", () => {
    $$(".filter").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    const f = btn.dataset.filter;
    tiles.forEach((t) => { t.hidden = f !== "all" && t.dataset.cat !== f; });
    const n = tiles.filter((t) => !t.hidden).length;
    $("#gallery-count").textContent = `Showing ${n} photo${n === 1 ? "" : "s"}`;
  }));

  // Lightbox
  const visible = () => tiles.filter((t) => !t.hidden);
  const show = (tile) => {
    const v = visible();
    current = v.indexOf(tile);
    const full = tile.dataset.full;
    img.src = full;
    img.alt = $("img", tile).alt;
    caption.textContent = `${$("img", tile).alt} (${current + 1} of ${v.length})`;
  };
  const step = (d) => { const v = visible(); show(v[(current + d + v.length) % v.length]); };

  tiles.forEach((t) => t.addEventListener("click", () => { show(t); dialog.showModal(); }));
  $(".lb-prev", dialog).addEventListener("click", () => step(-1));
  $(".lb-next", dialog).addEventListener("click", () => step(1));
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  });
  // Light dismiss fallback where `closedby` is unsupported.
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    dialog.addEventListener("click", (e) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      const inside = r.top <= e.clientY && e.clientY <= r.bottom && r.left <= e.clientX && e.clientX <= r.right;
      if (!inside) dialog.close();
    });
  }
  dialog.addEventListener("close", () => { img.src = BLANK; });
})();

/* ---- Enquiry form: validation after interaction, then hand off to WhatsApp ---- */
(() => {
  const form = $("#enquiry-form");
  if (!form) return;
  const status = $("#form-status");
  const fields = $$("input, select, textarea", form);

  // Keep aria-invalid and aria-describedby in step with :user-invalid, as the browser
  // only reports that state visually. Fallback classes cover browsers without it.
  const native = CSS.supports("selector(:user-invalid)");
  const touched = new WeakSet();
  const link = (el, shown) => {
    const id = el.dataset.error;
    const ids = (el.getAttribute("aria-describedby") || "").split(/\s+/).filter((x) => x && x !== id);
    if (shown && id) ids.push(id);
    ids.length ? el.setAttribute("aria-describedby", ids.join(" ")) : el.removeAttribute("aria-describedby");
  };
  const sync = (el) => {
    const bad = native ? el.matches(":user-invalid") : touched.has(el) && !el.validity.valid;
    if (!native) el.classList.toggle("user-invalid-fallback", bad);
    el.setAttribute("aria-invalid", String(bad));
    link(el, bad);
  };
  fields.forEach((el) => {
    el.setAttribute("aria-invalid", "false");
    el.addEventListener("blur", () => { touched.add(el); sync(el); });
    el.addEventListener("input", () => { if (el.getAttribute("aria-invalid") === "true" || touched.has(el)) sync(el); });
    el.addEventListener("invalid", () => { touched.add(el); sync(el); });
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    status.textContent = "";
    if (!form.checkValidity()) {
      fields.forEach((el) => { touched.add(el); sync(el); });
      form.reportValidity();
      status.textContent = "Please fix the highlighted fields.";
      return;
    }
    const d = Object.fromEntries(new FormData(form));
    const lines = [
      `Hello ${BUSINESS.name}, I have an enquiry.`,
      `Name: ${d.name.trim()}`,
      `Phone: ${d.phone.trim()}`,
      `About: ${d.topic}`,
      "",
      d.message.trim(),
    ];
    const url = `https://wa.me/${BUSINESS.whatsappNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
    status.textContent = "Opening WhatsApp with your message ready. Press send there to complete it.";
    window.open(url, "_blank", "noopener");
  });
})();

/* ---- Scroll reveal fallback (native CSS scroll-driven animation is preferred) -- */
(() => {
  const supported = CSS.supports("(animation-timeline: view()) and (animation-range: entry)");
  if (supported || !matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
  const els = $$(".reveal");
  els.forEach((el) => { el.style.translate = "0 28px"; });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      el.style.transition = "translate .8s cubic-bezier(.22,1,.36,1)";
      el.style.translate = "0 0";
      io.unobserve(el);
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  els.forEach((el) => io.observe(el));
})();
