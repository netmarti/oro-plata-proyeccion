/**
 * Sistema de Monitoreo de Repositorios Similares
 * Utiliza la API de GitHub para buscar proyectos que puedan mejorar este código.
 */

async function checkForSimilarRepos() {
    const query = 'oro-plata-proyeccion metal-forecast gold-silver-prediction';
    const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&order=desc&per_page=5`;

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.items && data.items.length > 0) {
            const similarRepos = data.items.filter(repo => 
                !repo.html_url.includes('tu-usuario') // Excluir tu propio repo
            );

            if (similarRepos.length > 0) {
                console.warn("Repositorios similares encontrados:", similarRepos);
                sendNotification(similarRepos);
            }
        }
    } catch (error) {
        console.error("Error al buscar repositorios:", error);
    }
}

function sendNotification(repos) {
    // Opción 1: Notificación del Navegador
    if (Notification.permission === "granted") {
        new Notification("Mejoras Detectadas en GitHub", {
            body: "Se encontraron repositorios similares que podrían enriquecer tu código.",
            icon: "/icon.png"
        });
    } else if (Notification.permission !== "denied") {
        Notification.requestPermission().then(permission => {
            if (permission === "granted") {
                new Notification("Mejoras Detectadas", {
                    body: "Revisa los nuevos repositorios sugeridos."
                });
            }
        });
    }

    // Opción 2: Registrar en una bitácora (Log)
    const logEntry = {
        timestamp: new Date().toISOString(),
        similarRepos: repos.map(repo => ({
            name: repo.name,
            url: repo.html_url,
            stars: repo.stargazers_count
        }))
    };

    console.log("Bitácora de Monitoreo:", JSON.stringify(logEntry, null, 2));
    // Aquí también podrías guardar en localStorage o enviar a un webhook (ej. Discord/Slack)
}

// Solicitar permiso para notificaciones
if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
}

// Ejecutar monitoreo al cargar
checkForSimilarRepos();

// Ejecutar monitoreo cada 24 horas
setInterval(checkForSimilarRepos, 24 * 60 * 60 * 1000);