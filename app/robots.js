import { SITE } from "../lib/constants";

// Robots: todo indexable salvo APIs y páginas privadas. Los crawlers de IA (ChatGPT, Claude,
// Perplexity, Gemini, etc.) están permitidos explícitamente → visibilidad en respuestas de IA (GEO).
// Crawl budget (auditoría 28/12/2026): se bloquean las variantes por query de buscadores y chat
// (combinaciones infinitas, todas con canonical a la URL limpia). Las landings indexables por
// barrio/tipología tienen URL propia (/desarrollos-inmobiliarios-en-{barrio}/, etc.).
const PRIVADAS = ["/api/", "/mi-seleccion/", "/panel/", "/explorar/", "/*?*q=", "/*?*orden=", "/*?*modo=", "/*?*excluir=", "/*?*zonas="];
const AI_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "Claude-SearchBot", "anthropic-ai", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "CCBot", "Bingbot", "DuckAssistBot", "Meta-ExternalAgent", "MistralAI-User", "cohere-ai"];

export default function robots() {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVADAS },
      { userAgent: AI_BOTS, allow: "/", disallow: PRIVADAS },
    ],
    sitemap: [`${SITE}/sitemap.xml`, `${SITE}/video-sitemap.xml`],
    host: SITE,
  };
}
