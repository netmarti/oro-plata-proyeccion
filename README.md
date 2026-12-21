# oro-plata-proyeccion

Panel único de **oro, plata y Bitcoin en euros**, resultado de fusionar este
repositorio con `metales-y-btc` (21-12-2026, rama `fusion-panel-usabilidad`).

- Tres tarjetas grandes: precio en €, €/g en los metales, Bitcoin también en $,
  variación del día y semáforo anti-ruido del proyecto mercadoRogelio
  (🟢 tranquilo · 🟡 a vigilar: oro ±0,8 %, plata ±1,5 %, Bitcoin ±2,5 % ·
  🔴 movimiento fuerte: el doble).
- Un solo gráfico (Chart.js) con el activo que elijas y la media de las
  últimas observaciones.
- Precios reales en vivo desde gold-api.com, la fuente que ya usaba
  `metales-y-btc`. Sin datos simulados: la variación y el gráfico usan los
  precios reales observados hoy en tu navegador (localStorage).
- Página estática: basta abrir `index.html` o publicarla con GitHub Pages.

La rama `main` conserva la versión anterior como respaldo hasta que Daniel
revise y apruebe la fusión.
