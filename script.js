// BURAYI DOLDUR: boş bırakılan bağlantılar sitede görünmez.
const LINKS = {
  email: "",     // örnek: "adim@ornek.com"
  github: "https://github.com/muhammedsunay",
  linkedin: ""
};

// Açılıştaki altyazılar: İngilizce kelime|Türkçe anlamı
const CUES = [
  { tr: "Her gün baktığım ekranlar için küçük araçlar yapıyorum.",
    en: "I|ben make|yapmak small|küçük tools|araçlar for|için the|belirli tanımlık screens|ekranlar I|ben stare|gözünü dikip bakmak at|-e doğru" },
  { tr: "Biri, altyazıda kaçırdığın kelimeleri yakalıyor.",
    en: "One|biri catches|yakalar the|belirli tanımlık words|kelimeler you|sen miss|kaçırmak in|içinde subtitles|altyazılar" },
  { tr: "Diğeri, masaüstünün tepesinde sessizce yaşıyor.",
    en: "The|belirli tanımlık other|diğeri lives|yaşar quietly|sessizce at|-de, -da the|belirli tanımlık top|tepe of|-in, -ın your|senin desktop|masaüstü" },
  { tr: "Hadi, bir kelimeye tıkla.",
    en: "Go|gitmek on|devam (go on: hadi) click|tıklamak a|bir word|kelime" }
];

const $ = id => document.getElementById(id);
const root = document.documentElement;
const pair = (tr, en) => `<span class="tr" lang="tr">${tr}</span><span class="en" lang="en">${en}</span>`;
const say = (tr, en) => { $("live").innerHTML = pair(tr, en); };
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const EASE = "cubic-bezier(.2,.8,.2,1)";

/* ---------- Bağlantılar ve dil ---------- */
function addLink(box, href, html) {
  const a = document.createElement("a");
  a.href = href;
  a.innerHTML = html;
  box.append(a);
  box.hidden = false;
}
if (LINKS.email) addLink($("contactLinks"), "mailto:" + LINKS.email, LINKS.email);
if (LINKS.github) addLink($("contactLinks"), LINKS.github, "GitHub");
if (LINKS.linkedin) addLink($("contactLinks"), LINKS.linkedin, "LinkedIn");

function setLang(lang) {
  root.lang = lang;
  document.title = "Muhammed Sunay | " + (lang === "tr" ? "Projeler" : "Projects");
}
try { if (localStorage.getItem("lang") === "en") setLang("en"); } catch {}
$("lang").addEventListener("click", () => {
  const next = root.lang === "tr" ? "en" : "tr";
  setLang(next);
  try { localStorage.setItem("lang", next); } catch {}
});

/* ---------- Boyutu yumuşakça değişen panel ---------- */
function morph(el, change) {
  const a = el.getBoundingClientRect();
  change();
  const b = el.getBoundingClientRect();
  if (calm.matches || (a.width === b.width && a.height === b.height)) return;
  el.animate(
    [{ width: a.width + "px", height: a.height + "px" }, { width: b.width + "px", height: b.height + "px" }],
    { duration: 380, easing: EASE });
}

const island = $("island");
let toastTimer;
const menuLabel = () => $("drawer").hidden ? pair("Menü", "Menu") : pair("Kapat", "Close");
function openIsland(open) {
  if (open !== $("drawer").hidden) return;
  clearTimeout(toastTimer);
  morph(island, () => {
    $("drawer").hidden = !open;
    $("pill").setAttribute("aria-expanded", open);
    $("pillText").innerHTML = menuLabel();
  });
}
function toast(html) {
  clearTimeout(toastTimer);
  morph(island, () => { $("pillText").innerHTML = html; });
  toastTimer = setTimeout(() => morph(island, () => { $("pillText").innerHTML = menuLabel(); }), 2600);
}
$("pill").addEventListener("click", () => openIsland($("drawer").hidden));
$("drawer").addEventListener("click", e => { if (e.target.closest("a")) openIsland(false); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !$("drawer").hidden) { openIsland(false); $("pill").focus(); }
});
document.addEventListener("pointerdown", e => { if (!island.contains(e.target)) openIsland(false); });
// Gerçek uygulamadaki gibi: imleç ekranın üst kenarına değince açılır
let byEdge = false;
document.addEventListener("mousemove", e => {
  if (e.clientY <= 3 && $("drawer").hidden) { byEdge = true; openIsland(true); }
});
island.addEventListener("mouseleave", () => { if (byEdge) { byEdge = false; openIsland(false); } });

/* ---------- Kelimeler ---------- */
const cues = CUES.map(c => ({
  tr: c.tr,
  words: [...c.en.matchAll(/(\S+?)\|(.*?)(?=\s\S+?\||$)/g)].map(m => ({ word: m[1], mean: m[2] }))
}));
cues.forEach(c => { c.text = c.words.map(w => w.word).join(" ") + "."; });
const saved = new Map(); // kelime -> { word, mean, line, state }
const key = w => w.toLowerCase();

function setWord(entry, state) {
  const k = key(entry.word);
  if (state) saved.set(k, { ...entry, state }); else saved.delete(k);
  document.querySelectorAll(".w").forEach(b => {
    if (key(b.textContent) === k) b.className = "w " + (state || "");
  });
  $("count").textContent = saved.size;
  $("count").hidden = !saved.size;
  $("chips").replaceChildren(...[...saved.values()].map(s => {
    const x = document.createElement("span");
    x.lang = "en"; x.textContent = s.word; x.className = s.state;
    return x;
  }));
  drawCard();
}
function clickWord(entry) {
  const now = saved.get(key(entry.word))?.state;
  const next = !now ? "saved" : now === "saved" ? "learned" : "";
  setWord(entry, next);
  const note = { saved: ["kaydedildi", "saved"], learned: ["öğrenildi", "learned"], "": ["silindi", "removed"] }[next];
  const head = next === "saved" ? `<b lang="en">${entry.word}</b>: <span lang="tr">${entry.mean}</span>` : `<b lang="en">${entry.word}</b> ${pair(...note)}`;
  if ($("drawer").hidden) toast(head);
  say(`${entry.word}: ${entry.mean}, ${note[0]}`, `${entry.word}: ${entry.mean}, ${note[1]}`);
}

/* ---------- Altyazı oynatıcı ---------- */
let cue = 0, playing = !calm.matches, cueTimer, held = false;
cues.forEach((c, i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.setAttribute("aria-label", `${i + 1} / ${cues.length}`);
  b.innerHTML = "<i></i>";
  b.addEventListener("click", () => showCue(i));
  $("segs").append(b);
});
function showCue(i) {
  cue = i;
  const c = cues[i];
  $("cueEn").replaceChildren();
  c.words.forEach((w, n) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = w.word;
    b.className = "w " + (saved.get(key(w.word))?.state || "");
    b.addEventListener("click", () => clickWord({ ...w, line: c.text }));
    const box = document.createElement("span");
    const last = n === c.words.length - 1;
    box.append(b, last ? "." : "");
    $("cueEn").append(box, last ? "" : " ");
  });
  $("cueTr").textContent = c.tr;
  [...$("segs").children].forEach((b, n) => n === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
  schedule();
}
function schedule() {
  clearTimeout(cueTimer);
  if (playing && !held) cueTimer = setTimeout(() => showCue((cue + 1) % cues.length), 5000);
}
function hold(v) { held = v; schedule(); }
const subs = document.querySelector(".subs");
subs.addEventListener("pointerenter", () => hold(true));
subs.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") hold(false); });
subs.addEventListener("focusin", () => hold(true));
subs.addEventListener("focusout", () => hold(false));

/* ---------- Fener ışığı: kendi döner, imleci izler ---------- */
const hero = $("hero");
const narrow = matchMedia("(max-width: 44rem)");
let mid = 280; // ışığın salındığı orta açı: ismin üstü
const setMid = () => { mid = narrow.matches ? 322 : 280; };
setMid();
narrow.addEventListener("change", setMid);
let angle = mid, target = null, lastMove = 0, visible = true, raf = 0, lastFrame = 0, phase = 0;
function aim(e) {
  const box = hero.getBoundingClientRect(), css = getComputedStyle(document.querySelector(".beam"));
  const x = e.clientX - box.left - parseFloat(css.left), y = e.clientY - box.top - parseFloat(css.top);
  target = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
  lastMove = performance.now();
  start();
}
hero.addEventListener("pointermove", aim);
hero.addEventListener("pointerdown", aim);
function frame(t) {
  raf = 0;
  if (t - lastFrame >= 30) { // zayıf bilgisayarlar için saniyede ~30 kare yeter
    const dt = Math.min(t - lastFrame, 100);
    lastFrame = t;
    const follow = target !== null && t - lastMove < 2500;
    if (!follow && playing) phase += dt / 2600;
    const goal = follow ? target : playing ? mid + Math.sin(phase) * 24 : angle;
    const diff = ((goal - angle + 540) % 360) - 180;
    angle = calm.matches && follow ? goal : angle + diff * Math.min(1, dt / (follow ? 110 : 420));
    hero.style.setProperty("--a", angle.toFixed(2) + "deg");
    if (!follow && !playing) return;
  }
  start();
}
function start() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); }
new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(hero);
document.addEventListener("visibilitychange", start);

hero.style.setProperty("--a", angle + "deg");
function setPlaying(v) {
  playing = v;
  $("playPause").innerHTML = v ? pair("Duraklat", "Pause") : pair("Oynat", "Play");
  schedule();
  start();
}
$("playPause").addEventListener("click", () => setPlaying(!playing));

/* ---------- Çalışma kartları ---------- */
const samples = [[0, "stare"], [1, "catches"], [2, "quietly"]].map(([c, word]) => ({
  ...cues[c].words.find(w => w.word === word), line: cues[c].text }));
let at = 0, current;
function drawCard() {
  const mine = [...saved.values()].filter(s => s.state === "saved");
  const deck = mine.length ? mine : samples.filter(s => !saved.has(key(s.word)));
  $("card").classList.remove("flipped");
  current = deck.length ? deck[at % deck.length] : null;
  $("card").disabled = $("learn").disabled = $("next").disabled = !current;
  $("cardWord").textContent = current ? current.word : "✓";
  $("cardLine").textContent = current ? current.line : "";
  $("cardMean").textContent = current ? current.mean : "";
  $("txt").hidden = !saved.size;
  $("deckHint").innerHTML = !current
    ? pair("Hepsini öğrendin. Yeni kelimeler için yukarıdaki altyazıya dön.", "All learned. Go back to the subtitles above for more words.")
    : mine.length
      ? pair(`Yukarıdaki altyazıdan kaydettiğin kelimeler: ${mine.length}. Kartı çevirmek için tıkla.`, `Words you saved from the subtitles above: ${mine.length}. Click the card to flip it.`)
      : pair("Bunlar örnek kartlar. Yukarıdaki altyazıdan bir kelime kaydet, burada kendi kartın çıksın.", "These are sample cards. Save a word from the subtitles above and your own card will appear here.");
}
$("card").addEventListener("click", () => {
  const on = $("card").classList.toggle("flipped");
  if (current) on ? say(current.mean, current.mean) : say(current.word, current.word);
});
$("next").addEventListener("click", () => { at++; drawCard(); });
$("learn").addEventListener("click", () => {
  if (!current) return;
  toast(`<b lang="en">${current.word}</b> ${pair("öğrenildi", "learned")}`);
  setWord(current, "learned");
});
$("txt").addEventListener("click", () => {
  const text = [...saved.values()].map(s => `${s.word}: ${s.mean}\r\n${s.line}`).join("\r\n\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + text], { type: "text/plain" }));
  a.download = "kelimeler.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

/* ---------- Ekran görüntüleri ---------- */
document.querySelectorAll(".shots a").forEach(a => a.addEventListener("click", e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  $("viewerImg").src = a.href;
  $("viewerImg").alt = a.querySelector("img").alt;
  $("viewer").showModal();
}));
$("viewer").addEventListener("click", e => { if (e.target === $("viewer")) $("viewer").close(); });

/* ---------- Windows paneli ---------- */
const dyn = $("dyn"), screenBox = $("screen");
function openDyn(open) {
  if (open !== $("dynBody").hidden) return;
  morph(dyn, () => {
    $("dynBody").hidden = !open;
    $("dynBtn").setAttribute("aria-expanded", open);
    $("dynBtn").innerHTML = open ? pair("Paneli kapat", "Close panel") : pair("Paneli aç", "Open panel");
  });
}
$("dynBtn").addEventListener("click", () => openDyn($("dynBody").hidden));
let armed = true;
screenBox.addEventListener("mousemove", e => {
  const y = e.clientY - screenBox.getBoundingClientRect().top;
  if (y > 60) armed = true;
  else if (y < 10 && armed) { armed = false; openDyn(true); }
});
$("play").addEventListener("click", () => {
  const on = dyn.classList.toggle("playing");
  $("play").innerHTML = on ? pair("Duraklat", "Pause") : pair("Oynat", "Play");
});
$("vol").addEventListener("input", e => { $("volOut").value = e.target.value; });
$("bri").addEventListener("input", e => {
  $("briOut").value = e.target.value;
  screenBox.style.setProperty("--bri", e.target.value / 100);
});
[["#8fe3a4", "Yeşil / Green"], ["#ffd95c", "Sarı / Yellow"], ["#ff9d86", "Mercan / Coral"], ["#9fd0ff", "Mavi / Blue"]].forEach(([c, name], i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.style.setProperty("--c", c);
  b.setAttribute("aria-label", name);
  b.setAttribute("aria-pressed", i === 0);
  b.addEventListener("click", () => {
    screenBox.style.setProperty("--accent", c);
    [...$("colors").children].forEach(x => x.setAttribute("aria-pressed", x === b));
  });
  $("colors").append(b);
});
let dropped = 0;
function drawDrop() {
  $("dropText").innerHTML = dropped ? pair(`${dropped} dosya bekliyor`, `${dropped} file${dropped > 1 ? "s" : ""} waiting`) : pair("Depo", "Shelf");
}
function dropFile(b) {
  if (!b || b.hidden) return;
  openDyn(true);
  b.hidden = true;
  dropped++;
  drawDrop();
  say(`${dropped} dosya bırakma alanında`, `${dropped} files in the drop area`);
}
let dragged = null;
["not.txt", "foto.jpg", "ses.mp3"].forEach(n => {
  const b = document.createElement("button");
  b.type = "button";
  b.draggable = true;
  b.innerHTML = `<i></i>${n}`;
  b.addEventListener("click", () => dropFile(b));
  b.addEventListener("dragstart", e => { dragged = b; e.dataTransfer.setData("text/plain", n); setTimeout(() => openDyn(true)); });
  b.addEventListener("dragend", () => { dragged = null; $("drop").classList.remove("over"); });
  $("files").append(b);
});
$("drop").addEventListener("dragover", e => { if (dragged) { e.preventDefault(); $("drop").classList.add("over"); } });
$("drop").addEventListener("dragleave", () => $("drop").classList.remove("over"));
$("drop").addEventListener("drop", e => { e.preventDefault(); $("drop").classList.remove("over"); dropFile(dragged); });

drawDrop();
drawCard();
showCue(0);
setPlaying(playing);
