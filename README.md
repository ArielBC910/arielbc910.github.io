# Ariel Baldeón · Espacio personal

## Ejecutar en local

Con Node.js 24, ejecuta `npm ci` y `npm run dev`. Para revisar la versión de producción, ejecuta `npm run build`, `npm run validate:build` y `npm run preview`.

## Actualizar el contenido

- Edita tu perfil y tus redes en [src/content.ts](src/content.ts).
- Agrega proyectos, colaboraciones o exclusiones en [src/github.config.json](src/github.config.json). Guarda las capturas en `public/proyectos/` y escribe la ruta sin el prefijo `public/`.
- Añade certificaciones y eventos a `experiences` en [src/content.ts](src/content.ts).
- Pega la URL de una playlist pública de Spotify en `profile.spotifyPlaylistUrl`.
- Coloca el PDF del CV en `public/cv/` y añade su ruta a `profile.cv.path`. Usa, por ejemplo, `cv/ariel-baldeon.pdf`.

## Publicar cambios

Haz un commit y súbelo a `main`. El workflow **Publicar en GitHub Pages** actualiza la información pública, valida y despliega el sitio. También se ejecuta diariamente y puedes iniciarlo manualmente desde **Actions**.
