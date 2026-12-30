// Clic en el ícono de la extensión: abre el panel de APEX Session Peek en la pestaña activa.
// activeTab da acceso temporal a la pestaña solo tras el clic del usuario; no se lee nada más.
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab || !tab.id) return;
  const target = { tabId: tab.id };
  try {
    // Se inyecta el script (si ya estaba cargado, se ignora a sí mismo) y se le pide abrir el panel.
    await chrome.scripting.executeScript({ target, files: ['content.js'], world: 'MAIN' });
    await chrome.scripting.executeScript({
      target,
      world: 'MAIN',
      func: () => window.dispatchEvent(new CustomEvent('apex-session-peek-toggle'))
    });
  } catch (e) {
    // Páginas donde Chrome no permite inyectar (chrome://, tienda web, etc.)
    console.warn('APEX Session Peek: no se pudo abrir en esta pestaña', e);
  }
});
