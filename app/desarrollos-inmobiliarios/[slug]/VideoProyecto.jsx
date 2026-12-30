// Bloque "Video del proyecto" en la ficha: muestra hasta 2 videos (reels curados o canal oficial
// de la desarrolladora, data/videos-auto.json). Liviano: miniatura + link a YouTube (sin iframe
// hasta el click), con VideoObject para que Google lo muestre como resultado de video.
import Link from "next/link";
import JsonLd from "../../_ui/JsonLd";
import { videosDeProyecto } from "../../../lib/videos";

export default function VideoProyecto({ slug, nombre }) {
  const vids = videosDeProyecto(slug, nombre);
  if (!vids.length) return null;
  const schema = vids.map((v) => ({
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: v.title,
    description: `${v.title} · ${nombre}. Video de emprendimiento en pozo.`,
    thumbnailUrl: `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
    embedUrl: `https://www.youtube.com/embed/${v.videoId}`,
    contentUrl: `https://www.youtube.com/watch?v=${v.videoId}`,
    ...(v.fecha ? { uploadDate: v.fecha } : {}),
  }));
  return (
    <div id="ficha-video" className="mb-14">
      <JsonLd data={schema} />
      <h2 className="ds-h2 mb-4">Video del proyecto</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        {vids.map((v) => (
          <a key={v.videoId} href={`https://www.youtube.com/watch?v=${v.videoId}`} target="_blank" rel="noopener noreferrer" className="group block border border-outline-variant rounded-lg overflow-hidden hover:border-secondary transition-colors">
            <span className="relative block aspect-video bg-surface-container">
              <img src={`https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`} alt={v.title} loading="lazy" width={480} height={360} className="w-full h-full object-cover" />
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-[40px] bg-black/55 rounded-full p-2 group-hover:scale-110 transition-transform">play_arrow</span>
              </span>
            </span>
            <span className="block p-3 text-[14px] text-primary leading-snug">{v.title}</span>
          </a>
        ))}
      </div>
      <p className="mt-3 text-[13px] text-on-surface-variant">
        Video publicado por la desarrolladora o su comercializadora. Más en <Link href="/videos-de-emprendimientos-en-pozo/" className="text-secondary hover:underline">videos de emprendimientos en pozo</Link>.
      </p>
    </div>
  );
}
