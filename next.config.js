/** next.config.js
 *  - trailingSlash: true  => replica EXACTA de las URLs de WordPress (que usan barra final).
 *    Esto es CLAVE para no romper SEO: /contacto/ sigue siendo /contacto/.
 *  - redirects(): acá van SOLO las URLs que cambien. Hoy el plan es preservar todo 1:1,
 *    así que el array está listo para sumar redirects 301 si algo se renombra.
 *  - images.remotePatterns: permite servir las imágenes que hoy viven en tu WordPress.
 */
// CSP en modo REPORT-ONLY: no bloquea nada, sólo reporta a /api/csp-report/ lo que quedaría afuera.
// Después de ~2 semanas sin reportes legítimos se pasa a "Content-Security-Policy" (enforce).
// Plan para pasar a "enforce" (ver Seguridad-y-Arquitectura-2026-12.md §CSP):
//  1) 2 semanas de logs [csp] limpios en Vercel → 2) nonces por request en middleware para
//  eliminar 'unsafe-inline' en script-src → 3) cambiar la key a "Content-Security-Policy".
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://connect.facebook.net https://unpkg.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://va.vercel-scripts.com",
  "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://connect.facebook.net https://www.facebook.com https://formsubmit.co https://script.google.com https://script.googleusercontent.com https://googleads.g.doubleclick.net https://www.google.com https://vitals.vercel-insights.com https://*.supabase.co",
  "frame-src 'self' https://maps.google.com https://www.google.com https://www.youtube.com https://www.youtube-nocookie.com https://www.facebook.com https://td.doubleclick.net https://www.googletagmanager.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self' https://formsubmit.co https://www.mercadopago.com.ar https://www.mercadopago.com",
  "object-src 'none'",
  "upgrade-insecure-requests",
  "report-uri /api/csp-report/",
  "report-to csp",
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  trailingSlash: true,
  poweredByHeader: false, // no anunciar "X-Powered-By: Next.js"
  // output:'export' => genera HTML estático abrible sin servidor (para preview local).
  // En Vercel se puede quitar para usar ISR/SSR. Controlado por env EXPORT=1.
  ...(process.env.EXPORT ? { output: "export" } : {}),
  images: {
    // Optimización apagada a propósito: ~9.000 fotos de 70+ hosts de terceros dispararían el
    // costo de Image Optimization de Vercel y Next 14 tiene un advisory de DoS en el optimizer
    // self-hosted. Plan: migrar las fotos a un bucket propio (R2/S3 + CDN) y recién ahí
    // activar optimización sólo para ese host (ver doc de arquitectura).
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      // Hosts principales de fotos del catálogo (derivados de data/*.json, dic-2026).
      ...["imgar.zonapropcdn.com", "images.weserv.nl", "kkevijpywsidvjgujztg.supabase.co", "img.toribioachaval.com",
        "static.tokkobroker.com", "images.squarespace-cdn.com", "static.wixstatic.com", "framerusercontent.com",
        "d1v2p1s05qqabi.cloudfront.net", "d1acdg20u0pmxj.cloudfront.net", "proaimg.s3-sa-east-1.amazonaws.com",
        "images.pexels.com", "departamentosenpozo.com.ar"].map((hostname) => ({ protocol: "https", hostname })),
    ],
  },
  // Headers de seguridad en TODAS las respuestas (antes solo estaba HSTS). No incluimos CSP
  // acá a propósito: una CSP mal calibrada rompe GTM/GA/Maps/Fonts/Formsubmit; se deja para
  // una pasada dedicada con allowlist testeada.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
          { key: "Content-Security-Policy-Report-Only", value: CSP },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
          { key: "Report-To", value: '{"group":"csp","max_age":10886400,"endpoints":[{"url":"/api/csp-report/"}]}' },
          { key: "Reporting-Endpoints", value: 'csp="/api/csp-report/"' },
        ],
      },
      // Assets estáticos propios: caché larga en el navegador y en la CDN.
      ...["/wp-content/:path*", "/marca/:path*", "/img/:path*", "/fonts/:path*"].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }],
      })),
      // Endpoints de cron y APIs sensibles: nunca cachear.
      ...["/api/cron/:path*", "/api/send/:path*", "/api/lead/:path*", "/api/errores/:path*"].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "no-store" }, { key: "X-Robots-Tag", value: "noindex" }],
      })),
      // Reportes y panel privados: nunca indexar, no cachear, no filtrar el token por Referer.
      ...["/panel", "/panel/:path*", "/api/panel/:path*"].map((source) => ({
        source,
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, nosnippet" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
        ],
      })),
    ];
  },
  async redirects() {
    return [
      { source: "/directorio/desarrolladoras/", destination: "/desarrolladoras-inmobiliarias-en-capital-federal/", permanent: true },
      { source: "/directorio/inmobiliarias/", destination: "/inmobiliarias-que-venden-proyectos-en-pozo/", permanent: true },
      { source: "/directorio/corralones-y-materiales/", destination: "/corralones-y-materiales-de-construccion-en-caba/", permanent: true },
      // www → apex, permanente (308). Antes Vercel lo hacía con 307 temporal.
      { source: "/:path*", has: [{ type: "host", value: "www.departamentosenpozo.com.ar" }], destination: "https://departamentosenpozo.com.ar/:path*", permanent: true },

      // Los posts viven en la raíz (como en WordPress). Si algún link viejo apunta a
      // /novedades/{slug}, lo mandamos con 301 a /{slug} para no duplicar contenido.
      { source: "/novedades/:slug", destination: "/:slug", permanent: true },

      // --- Redirects legacy del WordPress viejo (evitan 404) ---
      // NOTA: /feed/ y /comments/feed/ NO se redirigen: /feed/ sirve RSS real
      // (Route Handler en app/feed/route.js).
      // Páginas de autor: no existen en el front nuevo → home.
      { source: "/author/:slug", destination: "/", permanent: true },
      // Archivos de tag: no hay páginas de tag → índice de novedades.
      { source: "/tag/:slug", destination: "/novedades/", permanent: true },
      // Feeds RSS por post del WP viejo (/{post}/feed/) → el post en sí. Limpia los 404
      // que reporta Search Console. OJO: "/:slug/feed" exige un segmento ANTES de /feed,
      // así que la raíz "/feed/" (RSS real del sitio) nunca matchea y sigue intacta.
      { source: "/:slug/feed", destination: "/:slug/", permanent: true },

      // --- Barrios: las viejas taxonomías /barrio/{x}/ del WP daban 404 en el front
      // headless pero seguían indexadas y con tráfico en Google. Las mandamos 301 a la
      // página curada de desarrolladoras de ese barrio (recupera tráfico + link equity). ---
      // --- SEO nov-2026: guías duplicadas que competían entre sí → 301 a la canónica ---
      { source: "/contrato-de-pozo-en-argentina-clausulas-clave-que-deberias-entender-antes-de-firmar", destination: "/contrato-de-pozo-12-clausulas-clave-que-deberias-entender-antes-de-firmar/", permanent: true },
      { source: "/contrato-de-pozo-en-argentina-clausulas-clave-que-deberias-entender-antes-de-firmar/", destination: "/contrato-de-pozo-12-clausulas-clave-que-deberias-entender-antes-de-firmar/", permanent: true },
      { source: "/precios-de-departamentos-en-pozo-por-barrio-en-caba-2026", destination: "/precio-departamentos-en-pozo-caba/", permanent: true },
      { source: "/precios-de-departamentos-en-pozo-por-barrio-en-caba-2026/", destination: "/precio-departamentos-en-pozo-caba/", permanent: true },
      { source: "/indice-precios-pozo-caba-por-barrio", destination: "/precio-departamentos-en-pozo-caba/", permanent: true },
      { source: "/indice-precios-pozo-caba-por-barrio/", destination: "/precio-departamentos-en-pozo-caba/", permanent: true },
      { source: "/8-desarrolladoras-de-departamentos-en-pozo-en-caba-con-proyectos-entregados", destination: "/10-desarrolladoras-de-departamentos-en-pozo-con-proyectos-finalizados-en-argentina/", permanent: true },
      { source: "/8-desarrolladoras-de-departamentos-en-pozo-en-caba-con-proyectos-entregados/", destination: "/10-desarrolladoras-de-departamentos-en-pozo-con-proyectos-finalizados-en-argentina/", permanent: true },
      { source: "/desarrolladoras-de-departamentos-en-pozo-como-evaluarlas-y-reducir-riesgos-al-invertir", destination: "/como-evaluar-una-desarrolladora-de-pozo-senales-de-confianza-y-red-flags/", permanent: true },
      { source: "/desarrolladoras-de-departamentos-en-pozo-como-evaluarlas-y-reducir-riesgos-al-invertir/", destination: "/como-evaluar-una-desarrolladora-de-pozo-senales-de-confianza-y-red-flags/", permanent: true },
      { source: "/como-elegir-escribano-para-comprar-en-pozo", destination: "/escribano-en-pozo-que-hace-cuando-interviene-y-por-que-lo-necesitas/", permanent: true },
      { source: "/como-elegir-escribano-para-comprar-en-pozo/", destination: "/escribano-en-pozo-que-hace-cuando-interviene-y-por-que-lo-necesitas/", permanent: true },
      { source: "/reels", destination: "/videos-de-emprendimientos-en-pozo/", permanent: true },
      { source: "/reels/", destination: "/videos-de-emprendimientos-en-pozo/", permanent: true },
      { source: "/barrio/palermo", destination: "/desarrolladoras-inmobiliarias-en-palermo/", permanent: true },
      { source: "/barrio/palermo/", destination: "/desarrolladoras-inmobiliarias-en-palermo/", permanent: true },
      { source: "/barrio/belgrano", destination: "/desarrolladoras-inmobiliarias-en-belgrano/", permanent: true },
      { source: "/barrio/belgrano/", destination: "/desarrolladoras-inmobiliarias-en-belgrano/", permanent: true },
      { source: "/barrio/caballito", destination: "/desarrolladoras-inmobiliarias-en-caballito/", permanent: true },
      { source: "/barrio/caballito/", destination: "/desarrolladoras-inmobiliarias-en-caballito/", permanent: true },
      { source: "/barrio/nunez", destination: "/desarrolladoras-inmobiliarias-en-nunez/", permanent: true },
      { source: "/barrio/nunez/", destination: "/desarrolladoras-inmobiliarias-en-nunez/", permanent: true },
      { source: "/barrio/puerto-madero", destination: "/desarrolladoras-inmobiliarias-en-puerto-madero/", permanent: true },
      { source: "/barrio/puerto-madero/", destination: "/desarrolladoras-inmobiliarias-en-puerto-madero/", permanent: true },
      { source: "/barrio/villa-urquiza", destination: "/desarrolladoras-inmobiliarias-en-villa-urquiza/", permanent: true },
      { source: "/barrio/villa-urquiza/", destination: "/desarrolladoras-inmobiliarias-en-villa-urquiza/", permanent: true },
      { source: "/barrio/colegiales", destination: "/desarrolladoras-inmobiliarias-en-colegiales-chacarita/", permanent: true },
      { source: "/barrio/colegiales/", destination: "/desarrolladoras-inmobiliarias-en-colegiales-chacarita/", permanent: true },

      // --- Renombre de landings de catálogo por barrio (consistencia con el pilar
      // /desarrollos-inmobiliarios/): /departamentos-en-pozo-en-{barrio}/ →
      // /desarrollos-inmobiliarios-en-{barrio}/. Fuentes EXACTAS por barrio para NO
      // atrapar el post de blog "departamentos-en-pozo-en-caballito-mejores-proyectos...". ---
      { source: "/departamentos-en-pozo-en-palermo", destination: "/desarrollos-inmobiliarios-en-palermo/", permanent: true },
      { source: "/departamentos-en-pozo-en-palermo/", destination: "/desarrollos-inmobiliarios-en-palermo/", permanent: true },
      { source: "/departamentos-en-pozo-en-caballito", destination: "/desarrollos-inmobiliarios-en-caballito/", permanent: true },
      { source: "/departamentos-en-pozo-en-caballito/", destination: "/desarrollos-inmobiliarios-en-caballito/", permanent: true },
      { source: "/departamentos-en-pozo-en-puerto-madero", destination: "/desarrollos-inmobiliarios-en-puerto-madero/", permanent: true },
      { source: "/departamentos-en-pozo-en-puerto-madero/", destination: "/desarrollos-inmobiliarios-en-puerto-madero/", permanent: true },
      { source: "/departamentos-en-pozo-en-belgrano", destination: "/desarrollos-inmobiliarios-en-belgrano/", permanent: true },
      { source: "/departamentos-en-pozo-en-belgrano/", destination: "/desarrollos-inmobiliarios-en-belgrano/", permanent: true },
      { source: "/departamentos-en-pozo-en-nunez", destination: "/desarrollos-inmobiliarios-en-nunez/", permanent: true },
      { source: "/departamentos-en-pozo-en-nunez/", destination: "/desarrollos-inmobiliarios-en-nunez/", permanent: true },
      { source: "/departamentos-en-pozo-en-villa-urquiza", destination: "/desarrollos-inmobiliarios-en-villa-urquiza/", permanent: true },
      { source: "/departamentos-en-pozo-en-villa-urquiza/", destination: "/desarrollos-inmobiliarios-en-villa-urquiza/", permanent: true },
      { source: "/departamentos-en-pozo-en-colegiales", destination: "/desarrollos-inmobiliarios-en-colegiales/", permanent: true },
      { source: "/departamentos-en-pozo-en-colegiales/", destination: "/desarrollos-inmobiliarios-en-colegiales/", permanent: true },

      // --- Consolidación de guías canibalizadoras (Auditoría-Guias-SEO-2026-07) ---
      // Guías duplicadas puras: 301 a la guía ganadora para concentrar señal por URL.
      // 164 → 10 (los tres "cómo elegir proyecto" 8/10/164; 10 es la ganadora del trío).
      { source: "/como-elegir-un-emprendimiento-en-pozo-guia-completa-para-reducir-riesgo", destination: "/emprendimientos-en-pozo-en-buenos-aires-como-elegir-el-mejor-proyecto-y-no-equivocarte/", permanent: true },
      // 167 → 192 (dos guías de contrato; 192 tiene mejor cuerpo y es la ganadora).
      { source: "/contrato-de-pozo-en-argentina-clausulas-clave-que-deberias-entender-antes-de-firmar", destination: "/contrato-de-pozo-12-clausulas-clave-que-deberias-entender-antes-de-firmar/", permanent: true },
      // (QA nov-2026) Se quitó "183 → 98": chocaba con el 301 previo 98 → 183 y generaba un loop. Queda 183 como canónica.

      // --- Fix link interno roto: el slug real es plural (…vs-usados). Varias guías
      // enlazan al singular (…vs-usado) → 301 al plural para no generar 404. ---
      { source: "/comprar-en-pozo-en-caba-vs-usado", destination: "/comprar-en-pozo-en-caba-vs-usados/", permanent: true },

      // --- Fusiones de guías (2da tanda, Auditoría-Guias-SEO): absorbida → ganadora ---
      { source: "/8-desarrolladoras-de-departamentos-en-pozo-en-caba-con-proyectos-entregados", destination: "/10-desarrolladoras-de-departamentos-en-pozo-con-proyectos-finalizados-en-argentina/", permanent: true },
      { source: "/mejores-barrios-para-invertir-en-pozo-en-caba-como-elegir-zona-sin-equivocarte", destination: "/desarrollos-en-pozo-por-barrio/", permanent: true },
      { source: "/tendencias-en-departamentos-en-pozo-tipologias-amenities-y-que-se-vende-mas-facil", destination: "/amenities-y-tipologias-que-mas-se-revenden-y-alquilan-en-pozo/", permanent: true },
      { source: "/estrategia-alquiler-en-pozo-que-tipologia-comprar-y-como-asegurar-demanda", destination: "/amenities-y-tipologias-que-mas-se-revenden-y-alquilan-en-pozo/", permanent: true },
      { source: "/estrategia-reventa-en-pozo-cuando-entrar-cuando-salir-y-como-maximizar-ganancia", destination: "/invertir-en-pozo-cuanto-se-gana-y-como-calcular-la-rentabilidad-paso-a-paso/", permanent: true },
    ];
  },
  // MIGRACIÓN COMPLETA: las imágenes ahora viven en /public/wp-content del repo.
  // Se quitó el proxy a WordPress (cms.*) — el sitio ya no depende del hosting de WP.
  // Verificado: 0 referencias a cms., 0 a /wp-includes, 80/80 imágenes locales.
};

module.exports = nextConfig;
