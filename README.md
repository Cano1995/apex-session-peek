# APEX Session Peek

Browser extension for Oracle APEX developers. It adds a **Session Peek** button to the APEX developer toolbar
and opens a panel with the session values, reports, files and Ajax calls of the page you are testing.

Works in Microsoft Edge and Google Chrome (Manifest V3). Tested with APEX 24.2.

[Español más abajo](#español)

![Page tab](store/screenshots/en-1-page.png)

## Features

- **Page**: every page item with its browser value next to its server session value. Differences are highlighted
  (for example an item changed by a Dynamic Action that was not submitted yet). Double-click a browser value to
  change it; the change event fires, so Dynamic Actions run.
- **Application**: application items and their session values.
- **Grids / IR**: new, modified, deleted or selected rows of each Interactive Grid. For each Interactive Report, the
  saved report, search, filters, sort, pagination and the rows by column heading, including hidden items
  (`APEX_ITEM` `fNN` inputs) and rows hidden with CSS or JavaScript.
- **JS / CSS**: detected libraries and versions, the page's JS and CSS files grouped by origin with their load status
  (OK, 404, failed, wrong content type) and the JavaScript errors of the page.
- **Ajax**: every `apex.server.process` and `apex.server.plugin` call with its request, response, status and time.
- Filter by name or value, "only differences" filter, click to copy a name or value, copy a whole tab as JSON.
- Movable and resizable panel, works with modal dialogs, light and dark theme, English and Spanish interface.

| Grids / IR | JS / CSS | Ajax |
|---|---|---|
| ![Grids / IR](store/screenshots/en-2-grids-ir.png) | ![JS / CSS](store/screenshots/en-3-js-css.png) | ![Ajax](store/screenshots/en-4-ajax-dark.png) |

## Install

1. Download the `.zip` from [Releases](../../releases) and unzip it in a folder you will keep, or clone this
   repository.
2. Open `edge://extensions` (Edge) or `chrome://extensions` (Chrome).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the `extension` folder.

## Use

Run any page from the App Builder and click **Session Peek** in the developer toolbar, or click the extension icon.
Server and application values are read from the App Builder "View Session State" screen, so they need an open App
Builder session, just like the toolbar's Session menu. Without it, only browser values are shown.

## Privacy

The extension does not collect, store or send any data. Everything happens in your browser: it only reads what the
APEX page already contains and the "View Session State" screen of the same server.
See the [privacy policy](docs/privacy.html).

## License

[Apache License 2.0](LICENSE).

APEX Session Peek is an independent tool, not affiliated with, endorsed or sponsored by Oracle. Oracle and APEX are
trademarks of their respective owners.

---

## Español

Extensión del navegador para desarrolladores de Oracle APEX. Agrega un botón **Session Peek** a la barra de
desarrollo de APEX y abre un panel con los valores de sesión, los reportes, los archivos y las llamadas Ajax de la
página que estás probando.

Funciona en Microsoft Edge y Google Chrome (Manifest V3). Probada con APEX 24.2.

![Pestaña Página](store/screenshots/es-1-pagina.png)

### Qué muestra

- **Página**: cada item con su valor en el navegador junto al valor en la sesión del servidor. Marca las diferencias
  (por ejemplo, un item que cambió una Dynamic Action y todavía no se envió). Con doble clic en un valor del
  navegador se puede cambiar; se dispara el evento change, así que corren las Dynamic Actions.
- **Aplicación**: los items de aplicación con su valor de sesión.
- **Grids / IR**: las filas nuevas, modificadas, borradas o seleccionadas de cada Interactive Grid. De cada
  Interactive Report, el reporte guardado, la búsqueda, los filtros, el orden, la paginación y las filas por título de
  columna, con los items ocultos (los `fNN` de `APEX_ITEM`) y las filas ocultas con CSS o JavaScript.
- **JS / CSS**: las librerías detectadas con su versión, los archivos JS y CSS de la página agrupados por origen con
  su estado de carga (OK, 404, falló, tipo incorrecto) y los errores de JavaScript de la página.
- **Ajax**: cada llamada a `apex.server.process` y `apex.server.plugin` con su petición, respuesta, estado y tiempo.
- Filtro por nombre o valor, filtro "solo diferencias", copia del nombre o del valor con un clic y copia de toda la
  pestaña como JSON.
- Panel movible y redimensionable, compatible con diálogos modales, tema claro y oscuro, interfaz en español e
  inglés.

### Instalación

1. Descargá el `.zip` desde [Releases](../../releases) y descomprimilo en una carpeta que no vayas a borrar, o cloná
   este repositorio.
2. Abrí `edge://extensions` (Edge) o `chrome://extensions` (Chrome).
3. Activá el **Modo de desarrollador**.
4. Hacé clic en **Cargar desempaquetada** y elegí la carpeta `extension`.

### Uso

Ejecutá cualquier página desde el App Builder y hacé clic en **Session Peek** en la barra de desarrollo, o en el
ícono de la extensión. Los valores del servidor y de aplicación se leen de la pantalla "Ver Estado de la Sesión" del
App Builder, así que necesitan una sesión del Builder abierta, igual que el menú Sesión de la barra. Sin ella se
muestran solo los valores del navegador.

### Privacidad

La extensión no recopila, guarda ni envía datos. Todo ocurre en tu navegador: solo lee lo que ya tiene la página de
APEX y la pantalla "Ver Estado de la Sesión" del mismo servidor. Ver la
[política de privacidad](docs/privacy.html).

### Licencia

[Apache License 2.0](LICENSE).

APEX Session Peek es una herramienta independiente. No está afiliada, respaldada ni patrocinada por Oracle. Oracle y
APEX son marcas de sus respectivos propietarios.
