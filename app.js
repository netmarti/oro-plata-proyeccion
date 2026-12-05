let chartInstance = null;
let currentMetal = 'gold'; // 'gold' o 'silver'

// 1. Actualización de Precios en Vivo (CoinCap API)
async function fetchLivePrices() {
    try {
        const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=gold,silver&vs_currencies=usd');
        const data = await response.json();
        
        const goldPrice = data.gold.usd;
        const silverPrice = data.silver.usd;

        // Onza y Gramo
        document.getElementById('gold-usd').innerText = `$${goldPrice.toFixed(2)}`;
        document.getElementById('silver-usd').innerText = `$${silverPrice.toFixed(2)}`;

        // Actualizar valores en datos históricos para proyecciones
        metalData.gold.lastPrice = goldPrice;
        metalData.silver.lastPrice = silverPrice;

    } catch (error) {
        console.error("Error actualizando precios:", error);
    }
}

// Actualizar cada 30 segundos
fetchLivePrices();
setInterval(fetchLivePrices, 30000);

// 2. Configuración del Gráfico
function createChart(labels, historicalData, projectedData, confidenceBands) {
    const ctx = document.getElementById('metalChart').getContext('2d');
    
    if (chartInstance) {
        chartInstance.destroy();
    }

    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Precio Histórico',
                    data: historicalData,
                    borderColor: '#d4af37',
                    backgroundColor: 'rgba(212, 175, 55, 0.1)',
                    tension: 0.4,
                    fill: false
                },
                {
                    label: 'Proyección (Media Móvil)',
                    data: projectedData,
                    borderColor: '#36a2eb',
                    borderDash: [5, 5],
                    tension: 0.4,
                    fill: false
                },
                {
                    label: 'Banda de Confianza (7 días)',
                    data: confidenceBands,
                    borderColor: 'rgba(255, 99, 132, 0.2)',
                    backgroundColor: 'rgba(255, 99, 132, 0.1)',
                    fill: '+1', // Relleno entre banda superior e inferior
                    pointRadius: 0
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: '#e0e0e0' } }
            },
            scales: {
                x: { ticks: { color: '#888' }, grid: { color: '#333' } },
                y: { ticks: { color: '#888' }, grid: { color: '#333' } }
            }
        }
    });
}

// 3. Actualización dinámica del gráfico
function updateChart(period) {
    // Actualizar botones activos
    document.querySelectorAll('.controls button').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    const config = getPeriodConfig(period);
    const historical = getHistoricalData(currentMetal, config.days);
    const projection = calculateProjection(historical);
    
    // Etiquetas de tiempo
    const labels = Array.from({length: historical.length + 7}, (_, i) => {
        if (i < historical.length) {
            return new Date(Date.now() - (historical.length - 1 - i) * 86400000).toLocaleDateString();
        } else {
            return `Día Proyectado ${i - historical.length + 1}`;
        }
    });

    createChart(labels, historical, projection.forecast, projection.bands);
}

// Funciones auxiliares para manejar datos y proyecciones
function getPeriodConfig(period) {
    switch(period) {
        case '1d': return { days: 1 };
        case '7d': return { days: 7 };
        case '1m': return { days: 30 };
        case '1y': return { days: 365 };
        default: return { days: 7 };
    }
}

// Simulación de datos para que el gráfico funcione inicialmente sin API Key
const metalData = {
    gold: { lastPrice: 2350 },
    silver: { lastPrice: 28 }
};

// En producción, reemplazar esto con llamadas a freegoldapi.com
function getHistoricalData(metal, days) {
    // Generar datos sintéticos basados en el precio actual
    const base = metal === 'gold' ? 2350 : 28;
    return Array.from({length: days}, () => base + (Math.random() - 0.5) * (base * 0.02));
}

function calculateProjection(historicalData) {
    // Media Móvil Simple (SMA) de 7 días para la proyección
    const sma = historicalData.slice(-7).reduce((a, b) => a + b, 0) / 7;
    const forecast = Array(7).fill(sma);
    
    // Bandas de confianza (SMA ± 2 desviaciones estándar)
    const stdDev = Math.sqrt(historicalData.slice(-7).reduce((a, b) => a + Math.pow(b - sma, 2), 0) / 7);
    const upperBand = forecast.map(v => v + 2 * stdDev);
    const lowerBand = forecast.map(v => v - 2 * stdDev);
    
    // Chart.js necesita un solo array para el relleno si usamos fill: '+1'
    const bands = [...upperBand, ...lowerBand.reverse()];

    return { forecast, bands };
}

// Inicializar con 7 días
updateChart('7d');