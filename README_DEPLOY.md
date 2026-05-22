# Publicar ImageCode Lab en internet

La aplicación es 100% estática: solo usa `index.html`, `styles.css`, `app.js` y assets SVG. No necesita backend ni base de datos.

## Opción rápida: Netlify

1. Entra a Netlify.
2. Elige **Add new site**.
3. Sube esta carpeta o conéctala desde GitHub.
4. Netlify detectará `netlify.toml`.
5. La carpeta de publicación es la raíz: `.`.

## Opción rápida: Vercel

1. Entra a Vercel.
2. Importa el repositorio.
3. Framework preset: **Other**.
4. Build command: dejar vacío.
5. Output directory: `.`.
6. Vercel usará `vercel.json`.

## GitHub Pages

1. Crea un repositorio y sube estos archivos.
2. En GitHub: **Settings > Pages**.
3. Source: **Deploy from branch**.
4. Branch: `main`, folder `/root`.
5. Guarda y espera el enlace público.

## Archivos importantes para publicar

- `index.html`
- `styles.css`
- `app.js`
- `favicon.svg`
- `social-preview.svg`
- `site.webmanifest`
- `robots.txt`
- `.nojekyll`
- `netlify.toml` o `vercel.json`, según la plataforma

No necesitas subir `outputs/`, `presentation_assets/` ni el `.pptx`; quedaron en `.gitignore`.
