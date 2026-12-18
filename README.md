# Web y CV de Alberto Cobaleda Lluch

Los textos están solo en `content/es.json` y `content/en.json`. La web los lee directamente; los CV se generan con `ruby build.rb`.

## Publicar en GitHub Pages

1. Instala [GitHub Desktop](https://desktop.github.com) y entra con tu cuenta.
2. **File > Add Local Repository**, elige esta carpeta y acepta crear el repositorio.
3. Antes del primer commit, comprueba que en la lista no aparecen `cv/` ni `privado/`.
4. Haz el commit y pulsa **Publish repository**, sin marcar "Keep this code private" (Pages gratis exige un repositorio público).
5. En github.com: **Settings > Pages > Deploy from a branch > main > / (root) > Save**.
6. Cuando tengas la dirección, ponla en `meta.url` de `content/es.json`, ejecuta `ruby build.rb` y sube el cambio. Así LinkedIn y WhatsApp mostrarán la imagen de vista previa.

**No arrastres la carpeta entera a la web de GitHub:** así se ignora el `.gitignore` y subirías tu teléfono.

## Añadir un proyecto de Sanofi

Pega este bloque al principio de `"projects"`, tanto en `es.json` como en `en.json` (traducido), y sube el cambio:

```json
{
  "id": "sanofi-nombre-corto",
  "icon": "megaphone",
  "year": "2027",
  "title": "Nombre del proyecto",
  "subtitle": "Sanofi, Corporate Affairs",
  "hook": "Una frase o pregunta que enganche.",
  "intro": "Qué era y para quién.",
  "points": [
    { "icon": "users", "label": "Qué hice", "text": "..." },
    { "icon": "target", "label": "Resultado", "text": "..." }
  ]
},
```

El `id` debe ser único e igual en los dos idiomas. Comprueba antes que Sanofi permite hacer público el proyecto.

## Otros cambios

- **Frases destacadas:** están en `"hook"`, en cada entrada y proyecto.
- **Mapa de paradas:** está en `"route"`. El `"id"` es la entrada de la trayectoria que abre.
- **Colores de los paneles:** al principio de `assets/style.css`, uno por panel.
- **Iconos:** los nombres disponibles están en `assets/icons.js` (`megaphone`, `news`, `handshake`, `heartbeat`, `building`...). Ponlos en `"icon"`.
- **Foto de fondo:** se cambia en `"photo"`, en los dos JSON. La intensidad es `opacity: .55` en `.ambient img.ready`, dentro de `assets/style.css`. La licencia de la foto actual (CC BY-SA 4.0) obliga a mantener el crédito y la licencia (salen en la portada y en Contacto).
- **Qué aprendiste:** rellena `"learned"` en cualquier entrada de `"timeline"`. Si está vacío, no se muestra.
- **CV:** después de cambiar los textos, abre Terminal en esta carpeta y ejecuta `ruby build.rb`. Necesita Microsoft Word y `privado/telefono.txt`.
- **Ver la web en tu Mac:** ejecuta `ruby -run -e httpd . -p 8123` y abre http://localhost:8123. Abrir `index.html` con doble clic no funciona.
