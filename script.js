// BURAYI DOLDUR: boş bırakılan bağlantılar sitede görünmez.
const LINKS = {
  email: "",     // örnek: "adim@ornek.com"
  github: "https://github.com/muhammedsunay",
  linkedin: "",
  eklenti: "",   // Chrome eklentisinin sayfası veya kodu
  panel: ""      // Windows panelinin indirme sayfası veya kodu
};

const $ = id => document.getElementById(id);
const root = document.documentElement;
const pair = (tr, en) => `<span class="tr" lang="tr">${tr}</span><span class="en" lang="en">${en}</span>`;

function addLink(box, href, html) {
  const a = document.createElement("a");
  a.href = href;
  a.innerHTML = html;
  box.append(a);
  box.hidden = false;
}
document.querySelectorAll("[data-link]").forEach(box => {
  const url = LINKS[box.dataset.link];
  if (url) addLink(box, url, pair("Projeyi aç", "View project"));
});
if (LINKS.email) addLink($("contactLinks"), "mailto:" + LINKS.email, LINKS.email);
if (LINKS.github) addLink($("contactLinks"), LINKS.github, "GitHub");
if (LINKS.linkedin) addLink($("contactLinks"), LINKS.linkedin, "LinkedIn");
$("contact").hidden = !$("contactLinks").children.length;

// Dil
function setLang(lang) {
  root.lang = lang;
  document.title = "Muhammed Sunay | " + (lang === "tr" ? "Projeler" : "Projects");
}
let stored = null;
try { stored = localStorage.getItem("lang"); } catch {}
if (stored === "en") setLang("en");
$("lang").addEventListener("click", () => {
  const next = root.lang === "tr" ? "en" : "tr";
  setLang(next);
  try { localStorage.setItem("lang", next); } catch {}
});

// Altyazı denemesi
const WORDS = [["She", "o"], ["barely", "zar zor"], ["noticed", "fark etti"], ["the", "belirli tanımlık"],
  ["lighthouse", "deniz feneri"], ["fading", "solmak, kaybolmak"], ["behind", "arkasında"], ["them", "onların"]];
const info = $("wordInfo");
info.innerHTML = pair("Altyazıdaki bir kelimeye tıkla.", "Click a word in the subtitle.");
WORDS.forEach(([word, meaning], i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = word;
  b.addEventListener("click", () => {
    const name = `<strong lang="en">${word}</strong>: <span lang="tr">${meaning}</span>. `;
    if (b.className === "saved") {
      b.className = "learned";
      info.innerHTML = name + pair("Öğrenildi. Kaldırmak için tekrar tıkla.", "Learned. Click again to remove it.");
    } else if (b.className === "learned") {
      b.className = "";
      info.innerHTML = name + pair("Listeden kaldırıldı.", "Removed from the list.");
    } else {
      b.className = "saved";
      info.innerHTML = name + pair("Kaydedildi. Öğrendiysen tekrar tıkla.", "Saved. Click again once you've learned it.");
    }
  });
  const last = i === WORDS.length - 1;
  const box = document.createElement("span");
  box.style.whiteSpace = "nowrap";
  box.append(b, last ? "." : "");
  $("subtitle").append(box, last ? "" : " ");
});

// Panel denemesi
const island = $("island");
$("islandBtn").addEventListener("click", () => {
  const open = island.classList.toggle("open");
  $("islandBody").hidden = !open;
  $("islandBtn").setAttribute("aria-expanded", open);
  $("islandBtn").innerHTML = open ? pair("Paneli kapat", "Close panel") : pair("Paneli aç", "Open panel");
});
$("play").addEventListener("click", () => {
  const on = island.classList.toggle("playing");
  $("play").innerHTML = on ? pair("Duraklat", "Pause") : pair("Oynat", "Play");
});
$("vol").addEventListener("input", e => { $("volOut").value = e.target.value; });
$("bri").addEventListener("input", e => {
  $("briOut").value = e.target.value;
  document.querySelector(".desktop").style.setProperty("--bri", e.target.value / 100);
});
