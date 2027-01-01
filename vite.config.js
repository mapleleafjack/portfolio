import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const PUBLIC_ROUTES = ['/', '/work', '/about', '/creative', '/chingsphere', '/torus', '/flyingsaucer', '/realitypixel']

const STATIC_TEXT_FILES = new Map([
  ['/profile.md', 'profile.md'],
  ['/llms.txt', 'llms.txt'],
])

function serveStaticText(root) {
  return (req, res, next) => {
    const clean = req.url?.split('?')[0] || ''
    const name = STATIC_TEXT_FILES.get(clean)
    if (!name) return next()
    const file = path.join(root, name)
    if (!fs.existsSync(file)) return next()
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.setHeader('Content-Disposition', 'inline')
    fs.createReadStream(file).pipe(res)
  }
}

export default defineConfig(({ mode }) => {
  // Site origin for canonical / og:url / og:image / sitemap.xml. Netlify exposes
  // URL and DEPLOY_PRIME_URL automatically; VITE_SITE_URL covers other hosts.
  const env = loadEnv(mode, __dirname, '')
  const siteUrl = (env.VITE_SITE_URL || env.URL || env.DEPLOY_PRIME_URL || '').replace(/\/+$/, '')

  const seo = () => {
    let outDir = path.join(__dirname, 'dist')
    return {
      name: 'seo-meta',
      configResolved(config) {
        outDir = path.resolve(config.root, config.build.outDir)
      },
      transformIndexHtml(html) {
        if (siteUrl) return html.replaceAll('__SITE_URL__', siteUrl)
        // No origin known at build time — drop the URL-dependent tags instead of
        // emitting placeholders or root-relative URLs that crawlers reject.
        return html
          .replace(/^.*__SITE_URL__.*\n/gm, '')
          .replace(/^\s*<meta property="og:image:(width|height|alt)"[^\n]*\n/gm, '')
      },
      closeBundle() {
        if (!siteUrl) return
        const urls = PUBLIC_ROUTES
          .map((route) => `  <url><loc>${siteUrl}${route}</loc></url>`)
          .join('\n')
        fs.writeFileSync(
          path.join(outDir, 'sitemap.xml'),
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
        )
        fs.writeFileSync(
          path.join(outDir, 'robots.txt'),
          `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`,
        )
      },
    }
  }

  const staticText = () => {
    let outDir = path.join(__dirname, 'dist')
    return {
      name: 'static-text',
      configResolved(config) {
        outDir = path.resolve(config.root, config.build.outDir)
      },
      configureServer(server) {
        server.middlewares.use(serveStaticText(path.join(__dirname, 'public')))
      },
      configurePreviewServer(server) {
        server.middlewares.use(serveStaticText(outDir))
      },
    }
  }

  return {
    plugins: [
      staticText(),
      {
        name: 'static-html',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const clean = req.url?.split('?')[0].replace(/\/+$/, '') || '';
            const file = path.join(__dirname, 'public', clean, 'index.html');
            if (clean && clean !== '') {
              if (fs.existsSync(file)) {
                res.setHeader('Content-Type', 'text/html');
                fs.createReadStream(file).pipe(res);
                return;
              }
            }
            next();
          });
        },
      },
      react(),
      tailwindcss(),
      seo(),
    ],
  }
})
