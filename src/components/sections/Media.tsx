import { lazy, Suspense, useState } from "react";
import { MEDIA, SITE } from "../../data/site";
import Picture from "../ui/Picture";
import { Eyebrow, Reveal, SplitHeading } from "../ui/Reveal";

const Panorama = lazy(() => import("../three/Panorama"));

const CAPABILITIES = [
  {
    title: "4D sequencing",
    body: "Revit model linked to the programme in Synchro 4D Pro. Baseline sequences first, then planned against actual, week by week.",
  },
  {
    title: "VR design review",
    body: "Enscape walkthroughs and panoramas so clients and site teams review the model at eye level, where clashes are obvious.",
  },
  {
    title: "Clash to closure",
    body: "Clashes found in the federated model are tracked in Revizto or ACC and closed before drawings are issued.",
  },
];

/** 4D + VR (F-07, F-11): self-hosted clips and 360 panoramas. */
function Media() {
  const [pano, setPano] = useState<(typeof MEDIA.panoramas)[number] | null>(null);
  const hasMedia = MEDIA.videos.length + MEDIA.panoramas.length > 0;

  return (
    <section id="media" aria-labelledby="media-title" className="relative py-24 md:py-32">
      <div className="page grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-5">
          <Eyebrow index="05">4D + VR</Eyebrow>
          <SplitHeading
            id="media-title"
            lines={["Walk it, sequence it,", "before anyone builds it."]}
            className="mt-5 text-4xl leading-[1.05] font-semibold sm:text-5xl"
          />
          <Reveal as="ul" className="mt-8 space-y-6">
            {CAPABILITIES.map((c) => (
              <li key={c.title} className="border-l border-gridline pl-4">
                <h3 className="font-display text-lg font-semibold">{c.title}</h3>
                <p className="mt-1 text-sm text-cloud/80">{c.body}</p>
              </li>
            ))}
          </Reveal>
        </div>

        <div className="col-span-12 lg:col-span-7">
          <Reveal stagger={0}>
            <figure className="card overflow-hidden">
              <Picture
                name="v1"
                alt="First-person VR view of a model corridor: a green duct passes through an amber beam, the clash glowing red"
                sizesAttr="(min-width: 1024px) 58vw, 100vw"
                imgClassName="aspect-[16/9] h-auto w-full object-cover"
              />
              <figcaption className="label border-t border-gridline px-4 py-2 text-[0.625rem] text-steel">
                Illustrative image · VR clash review
              </figcaption>
            </figure>
          </Reveal>

          {hasMedia ? (
            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              {MEDIA.videos.map((v) => (
                <figure key={v.src} className="card overflow-hidden">
                  <video controls playsInline preload="none" poster={v.poster} className="aspect-video w-full bg-ink">
                    <source src={v.src} type="video/mp4" />
                    {v.captions ? <track kind="captions" src={v.captions} srcLang="en" label="English" default /> : null}
                  </video>
                  <figcaption className="label px-4 py-2 text-[0.6875rem] text-steel">{v.title}</figcaption>
                </figure>
              ))}
              {MEDIA.panoramas.map((p) => (
                <button
                  key={p.src}
                  type="button"
                  data-cursor="view"
                  onClick={() => setPano(p)}
                  className="card card-hover p-5 text-left"
                >
                  <p className="label text-blueprint">360° panorama</p>
                  <p className="mt-2 font-display text-lg font-semibold">{p.title}</p>
                  <p className="mt-1 text-sm text-steel">Drag to look around. Gyroscope on phones.</p>
                </button>
              ))}
            </div>
          ) : (
            <div className="card mt-6 p-5">
              <p className="label text-amber">Clips in production</p>
              <p className="mt-2 text-sm text-cloud/85">
                Synchro 4D sequences and Enscape panoramas are being re-rendered at 1080p to host here. Until then
                they're available on request.
              </p>
              <a
                className="btn btn-secondary mt-4"
                href={`mailto:${SITE.email}?subject=${encodeURIComponent("4D / VR samples")}`}
              >
                Request the 4D clips
              </a>
            </div>
          )}
        </div>
      </div>

      {pano ? (
        <Suspense fallback={null}>
          <Panorama src={pano.src} title={pano.title} onClose={() => setPano(null)} />
        </Suspense>
      ) : null}
    </section>
  );
}

export default Media;
