/**
 * data.js
 * Maneja la obtención de datos históricos y cálculos de proyección.
 * NOTA: Para producción, reemplaza la función 'getHistoricalData' 
 * con una llamada real a tu proveedor (ej. GoldAPI, AlphaVantage).
 */

// --- CONFIGURACIÓN ---
const CONFIG = {
    baseGold: 2350, // Precio base simulado para Oro (USD)
    baseSilver: 28, // Precio base simulado para Plata (USD)
    volatility: 0.02 // Volatilidad del 2% para datos simulados
};

// --- OBTENCIÓN DE DATOS (Simulada vs Real) ---

/**
 * Obtiene datos históricos para el periodo seleccionado.
 * @param {string} metal - 'gold' o 'silver'
 * @param {number} days - Número de días históricos a recuperar
 * @returns {Array<number>} Array de precios
 */
function getHistoricalData(metal, days) {
    // 1. OPCIÓN REAL (Ejemplo para cuando tengas tu API Key):
    // const apiKey = 'TU_API_KEY';
    // const response = await fetch(`https://www.goldapi.io/api/${metal === 'gold' ? 'XAU' : 'XAG'}-USD`, {
    //     headers: { 'x-access-token': apiKey, 'Content-Type': 'application/json' }
    // });
    // const data = await response.json();
    // return [data.price]; // Aquí deberías recibir un array completo

    // 2. OPCIÓN SIMULADA (Usa esto para que funcione ya mismo):
    const basePrice = metal === 'gold' ? CONFIG.baseGold : CONFIG.baseSilver;
    const historical = [];
    
    // Generamos días aleatorios alrededor del precio base
    for (let i = 0; i < days; i++) {
        const change = (Math.random() - 0.5) * (basePrice * CONFIG.volatility);
        historical.push(parseFloat((basePrice + change).toFixed(2)));
    }
    return historical;
}

// --- CÁLCULOS DE PROYECCIÓN ---

/**
 * Calcula la proyección basada en la Media Móvil (SMA) y las Bandas de Confianza.
 * @param {Array<number>} historicalData - Array de precios históricos
 * @param {number} projectionDays - Días a proyectar (por defecto 7)
 * @returns {Object} Objeto con la línea de proyección y las bandas de confianza
 */
function calculateProjection(historicalData, projectionDays = 7) {
    if (!historicalData || historicalData.length < 2) {
        return { forecast: [], bands: [] };
    }

    // 1. Calcular la Media Móvil Simple (SMA) de los últimos 7 días
    const recentData = historicalData.slice(-7);
    const sum = recentData.reduce((acc, val) => acc + val, 0);
    const sma = sum / recentData.length;

    // 2. Calcular Desviación Estándar (para las bandas de confianza)
    const variance = recentData.reduce((acc, val) => acc + Math.pow(val - sma, 2), 0) / recentData.length;
    const stdDev = Math.sqrt(variance);

    // 3. Generar la línea de proyección (basada en la media)
    const forecast = Array(projectionDays).fill(sma);

    // 4. Generar las Bandas de Confianza (SMA ± 2 desviaciones estándar)
    // Chart.js necesita un array continuo para dibujar el área de confianza
    const upperBand = forecast.map(val => val + (2 * stdDev));
    const lowerBand = forecast.map(val => val - (2 * stdDev));

    // Combinamos: subimos por la banda superior y bajamos en reversa por la inferior
    // Esto permite que Chart.js rellene el área entre ambas como una "banda"
    const bands = [...upperBand, ...lowerBand.reverse()];

    return {
        forecast: forecast,
        bands: bands
    };
}