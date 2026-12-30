import "./globals.css";
import { Libre_Caslon_Text, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import { ORG_SCHEMA } from "../lib/entidad";
import Header from "./_components/Header";
import Footer from "./_components/Footer";
import ImgFallback from "./_ui/ImgFallback";
import MetricsTracker from "./_ui/MetricsTracker";
import BottomStack from "./_components/BottomStack";
import AuthProvider from "./_auth/AuthProvider";
import AsesorLauncher from "./asesor/AsesorLauncher";
import PlanToast from "./_components/PlanToast";
import PlanContextBar from "./_components/PlanContextBar";
import CookieBanner from "./_components/CookieBanner";
import AdsTracking from "./_ui/AdsTracking";
import { SITE, GA_ID } from "../lib/constants";

// Fuentes self-hosteadas por Next (next/font): se sirven desde nuestro dominio, con
// preload automático y display:swap. Elimina las 2 <link> render-blocking a Google Fonts
// que disparaban el FCP en TODAS las páginas. Se exponen como variables CSS y globals.css
// + tailwind.config las consumen vía var(--font-serif) / var(--font-sans).
const fontSerif = Libre_Caslon_Text({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-serif",
  fallback: ["Georgia", "serif"],
});
const fontSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
  fallback: ["system-ui", "sans-serif"],
});

// viewport-fit=cover: habilita env(safe-area-inset-*) para el home indicator de iPhone.
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#FAF8F3" };

export const metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: "Departamentos en Pozo | Inversiones Inmobiliarias en Buenos Aires",
    template: "%s",
  },
  description:
    "Buscador independiente de departamentos en pozo en Argentina y Uruguay: proyectos con precio, desarrolladoras verificadas y precios por m² por barrio.",
  // NO canonical global acá: cada página setea el suyo (buildMeta). Un canonical fijo
  // a la home se aplicaba a todas las páginas y hacía que Google las consolidara mal.
  openGraph: {
    type: "website",
    siteName: "Departamentos en Pozo",
    locale: "es_AR",
  },
  robots: { index: true, follow: true },
  // Verificación de dominio de Meta Business (NEXT_PUBLIC_FB_DOMAIN_VERIFICATION = el código del meta tag).
  ...(process.env.NEXT_PUBLIC_FB_DOMAIN_VERIFICATION ? { other: { "facebook-domain-verification": process.env.NEXT_PUBLIC_FB_DOMAIN_VERIFICATION } } : {}),
};

export default function RootLayout({ children }) {
  return (
    <html className={`scroll-smooth ${fontSerif.variable} ${fontSans.variable}`} lang="es">
      <head>
        {/* Solo queda Material Symbols (íconos) desde Google. Las fuentes de texto ya se
            self-hostean con next/font, sin request externo ni render-block. Preconnect
            acelera la carga del icon-font. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Warm-up de conexión para GTM/GA (antes se cargaban en frío). */}
        <link rel="preconnect" href="https://www.googletagmanager.com" />
        {/* Descubrimiento para buscadores IA (GEO): feed RSS + llms.txt */}
        <link rel="alternate" type="application/rss+xml" title="Departamentos en Pozo — Guías y novedades" href="/feed/" />
        <link rel="alternate" type="text/plain" title="llms.txt" href="/llms.txt" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
        <link rel="preconnect" href="https://www.google-analytics.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&icon_names=account_balance,add_business,analytics,apartment,architecture,arrow_back,arrow_forward,arrow_upward,auto_awesome,badge,bolt,bookmark,business,calculate,calendar_today,call,chat,check,check_circle,chevron_left,chevron_right,close,construction,currency_exchange,domain,download,edit,edit_note,emoji_events,event,event_available,expand_more,explore,fact_check,favorite,format_list_bulleted,forum,gavel,grid_view,groups,handyman,history,home,image,info,insights,landscape,language,location_city,location_on,login,logout,mail,map,mark_email_read,menu,menu_book,notifications_active,open_in_new,payments,person,photo_library,play_arrow,progress_activity,query_stats,quiz,radio_button_unchecked,rate_review,real_estate_agent,refresh,savings,schedule,search,search_off,send,share,smart_display,space_dashboard,square_foot,storefront,support_agent,table_rows,timeline,trending_up,tune,verified,verified_user,visibility,workspace_premium&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-background text-on-surface selection:bg-secondary-container font-body-md">
        <ImgFallback />
        <MetricsTracker />
        {/* GA a lazyOnload: se carga después del onload para no bloquear el hilo principal
            (el audit medía ~700ms de TBT por GTM). Analytics se registra igual, apenas más tarde. */}
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
          strategy="lazyOnload"
        />
        <Script id="ga4" strategy="lazyOnload">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'});
gtag('consent','default',{analytics_storage:'denied',region:['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IS','IE','IT','LV','LI','LT','LU','MT','NL','NO','PL','PT','RO','SK','SI','ES','SE','GB','CH']});
try{var c=localStorage.getItem('dpp_cookies_v1');if(c){gtag('consent','update',{analytics_storage:c==='aceptado'?'granted':'denied'});}}catch(e){}
gtag('js', new Date());
gtag('config', '${GA_ID}');`}
        </Script>
        <AuthProvider>
          {/* A11y: salto directo al contenido (teclado / lector de pantalla). Único <main> del sitio. */}
          <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-white focus:text-primary focus:px-4 focus:py-2 focus:rounded focus:shadow">Saltar al contenido</a>
          <Header />
          <PlanContextBar />
          {/* GEO: entidad única (mismo @id/sameAs en todo el sitio). Escapado para JSON-LD. */}
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_SCHEMA).replace(/</g, "\\u003c") }} />
          <main id="contenido" tabIndex={-1} className="outline-none">{children}</main>
          <Footer />
          <AsesorLauncher />
          <PlanToast />
          <CookieBanner />
          <BottomStack />
          <AdsTracking />
        </AuthProvider>
      </body>
    </html>
  );
}
