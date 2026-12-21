"use strict";
/* Panel fusionado oro + plata + Bitcoin (EUR).
   Fuente única: gold-api.com, la que ya usaba metales-y-btc.
   Sin datos simulados: el gráfico usa precios reales observados
   en este navegador y guardados en localStorage. */

const API = "https://api.gold-api.com/price/";
const ASSETS = {
  XAU: { label: "Oro", color: "#d4af37", threshold: 0.8 },
  XAG: { label: "Plata", color: "#c0c0c0", threshold: 1.5 },
  BTC: { label: "Bitcoin", color: "#f7931a", threshold: 2.5 },
};
const GRAMS_PER_OZ = 31.1034768;
const COOLDOWN_MS = 5000;
const STORE_KEY = "panel-precios-observados-v1";

const fmtEUR = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });
const fmtUSD = new Intl.NumberFormat("es-ES", { style: "currency", currency: "USD" });
const statusEl = document.getElementById("status");
const refreshBtn = document.getElementById("refresh");
let currentAsset = "XAU";
let chart = null;

function todayKey() {
  return new Date().toLocaleDateString("sv-SE"); // AAAA-MM-DD local
}
function loadStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    return raw.date === todayKey() ? raw : { date: todayKey(), points: {} };
  } catch { return { date: todayKey(), points: {} }; }
}
function saveStore(store) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* sin almacenamiento: el panel sigue funcionando */ }
}

async function getPrice(symbol, currency) {
  const res = await fetch(`${API}${symbol}/${currency}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`${symbol}: HTTP ${res.status}`);
  const data = await res.json();
  if (typeof data.price !== "number") throw new Error(`${symbol}: respuesta sin precio`);
  return data.price;
}

function semaforo(changePct, threshold) {
  const abs = Math.abs(changePct);
  if (abs >= threshold * 2) return "🔴";
  if (abs >= threshold) return "🟡";
  return "🟢";
}

function renderCard(symbol, price, firstToday) {
  document.getElementById(`price-${symbol}`).textContent = fmtEUR.format(price);
  if (symbol !== "BTC") {
    document.getElementById(`gram-${symbol}`).textContent =
      `${fmtEUR.format(price / GRAMS_PER_OZ)} por gramo`;
  }
  const changeEl = document.getElementById(`change-${symbol}`);
  if (firstToday && firstToday > 0) {
    const pct = ((price - firstToday) / firstToday) * 100;
    const arrow = pct > 0.005 ? "▲" : pct < -0.005 ? "▼" : "■";
    changeEl.textContent = `${arrow} ${pct >= 0 ? "+" : ""}${pct.toFixed(2).replace(".", ",")} % hoy`;
    changeEl.className = "change " + (pct > 0.005 ? "up" : pct < -0.005 ? "down" : "flat");
    document.getElementById(`sem-${symbol}`).textContent =
      semaforo(pct, ASSETS[symbol].threshold);
  } else {
    changeEl.textContent = "Primer precio de hoy";
    changeEl.className = "change flat";
    document.getElementById(`sem-${symbol}`).textContent = "🟢";
  }
}

function renderChart(store) {
  const points = store.points[currentAsset] || [];
  const labels = points.map(p => new Date(p.t).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }));
  const values = points.map(p => p.v);
  const sma = values.map((_, i) => {
    const slice = values.slice(Math.max(0, i - 4), i + 1);
    return slice.reduce((a, b) => a + b, 0) / slice.length;
  });
  if (chart) chart.destroy();
  chart = new Chart(document.getElementById("chart"), {
    type: "line",
    data: {
      labels,
      datasets: [
        { label: `${ASSETS[currentAsset].label} (€) — precios observados hoy`,
          data: values, borderColor: ASSETS[currentAsset].color,
          backgroundColor: ASSETS[currentAsset].color + "22", fill: true, tension: 0.3, pointRadius: 3 },
        { label: "Media de las últimas observaciones",
          data: sma, borderColor: "#36a2eb", borderDash: [6, 4], fill: false, tension: 0.3, pointRadius: 0 },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: "#ddd", font: { size: 14 } } } },
      scales: {
        x: { ticks: { color: "#aaa", font: { size: 13 } }, grid: { color: "#2c2c2c" } },
        y: { ticks: { color: "#aaa", font: { size: 13 },
             callback: v => fmtEUR.format(v) }, grid: { color: "#2c2c2c" } },
      },
    },
  });
}

async function refresh() {
  refreshBtn.disabled = true;
  statusEl.textContent = "Actualizando…";
  try {
    const [xau, xag, btc, btcUsd] = await Promise.all([
      getPrice("XAU", "EUR"), getPrice("XAG", "EUR"),
      getPrice("BTC", "EUR"), getPrice("BTC", "USD"),
    ]);
    const prices = { XAU: xau, XAG: xag, BTC: btc };
    const store = loadStore();
    const now = Date.now();
    for (const symbol of Object.keys(ASSETS)) {
      const points = store.points[symbol] || (store.points[symbol] = []);
      const firstToday = points.length ? points[0].v : null;
      renderCard(symbol, prices[symbol], firstToday);
      const last = points[points.length - 1];
      if (!last || now - last.t > 60000 || last.v !== prices[symbol]) {
        points.push({ t: now, v: prices[symbol] });
      }
    }
    saveStore(store);
    document.getElementById("usd-BTC").textContent = fmtUSD.format(btcUsd);
    document.getElementById("ratio").textContent =
      `Ratio oro/plata: ${(xau / xag).toFixed(1).replace(".", ",")}`;
    renderChart(store);
    statusEl.textContent = "Actualizado a las " +
      new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }) + ".";
  } catch (e) {
    statusEl.textContent = "No se pudieron obtener los precios (" + e.message + "). Reinténtalo en un momento.";
  } finally {
    setTimeout(() => { refreshBtn.disabled = false; }, COOLDOWN_MS);
  }
}

document.querySelectorAll(".asset-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".asset-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentAsset = btn.dataset.asset;
    renderChart(loadStore());
  });
});
refreshBtn.addEventListener("click", refresh);
refresh();
