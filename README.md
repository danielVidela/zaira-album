# Zaira — Álbum Fotográfico (DABRE Digital)

Sitio web estático para GitHub Pages con la cobertura fotográfica de **Zaira**, desarrollado por **Daniel Videla (DABRE Digital)** en Mendoza, Argentina.

## Secciones incluidas
- **Inicio (`index.html`):** portada con fondo 3D (`Three.js`), accesos a los álbumes y enlaces de contacto.
- **Zaira (`albums/zaira.html`):** álbum principal con retratos y momentos destacados.
- **Show (`albums/show.html`):** puesta en escena y energía de la jornada (preparado para sumar videos desde YouTube más adelante).
- **Alumnos (`albums/alumnos.html`):** compañeros y momentos compartidos.
- **Autoridades (`albums/autoridades.html`):** directivos, docentes y autoridades presentes.
- **Diploma (`albums/diploma.html`):** entrega de diplomas y reconocimientos.

## Características técnicas
- **Rendimiento:** grillas y carrusel alimentados por miniaturas en `thumbs/`, cargando las fotos originales al hacer zoom, abrir el visor (lightbox) o descargar.
- **Interacción:** preloader HUD, menú deslizable, visor con teclado/táctil, descarga directa y compartir por Web Share API o redes (WhatsApp, Facebook, Telegram, X).
- **SEO y Social:** meta tags Open Graph, `robots.txt` y `sitemap.xml`.

## Estructura del proyecto
```text
.
├── index.html
├── robots.txt
├── sitemap.xml
├── css/
│   ├── poster.css
│   └── carrusel.css
├── js/
│   ├── poster.js
│   └── carrusel.js
├── albums/
│   ├── zaira.html
│   ├── show.html
│   ├── alumnos.html
│   ├── autoridades.html
│   └── diploma.html
└── img/
    ├── og-zaira.jpg
    ├── zaira/thumbs/
    ├── show/thumbs/
    ├── alumnos/thumbs/
    ├── autoridades/thumbs/
    └── diploma/thumbs/
