import fs from "node:fs";
import path from "node:path";
import { Inter_Tight } from "next/font/google";
import Image from "next/image";
import Ticker from "./Ticker";
import { Clock, CopyEmail, LetsTalk } from "./FooterBits";
import { PROJECTS } from "@/content/projects";

// The end of every page (about + all project pages):
// 1. Fields of work: one big line that keeps sliding past (draggable), with
//    little project pictures in between.
// 2. The blue footer: a huge "(Let's Talk)" that opens an email (and copies
//    the address, for computers without an email app), and under it
//    a row of small labels: contact, local times, typefaces and the
//    disclaimer. The big line is the point; the rest stays quiet.

const FIELDS = [
  "UI/UX Design",
  "Frontend Development",
  "Graphic Design",
  "Creative Direction",
  "Prototyping",
  "Custom Product Design",
  "Motion Graphics",
  "Immersive Experience Design",
  "Visual and Brand Identity",
];
const TICKER_SECONDS = 80; // time for one full loop at normal speed (higher = slower)

const EMAIL = "coralierasmus@gmail.com";
const LINKEDIN = "https://www.linkedin.com/in/coralieerasmus/";
const LINKEDIN_HANDLE = "@coralieerasmus";

// Credits, shown on every page: one line per item, name (by). Add a new
// group or item here when something needs crediting, e.g.
// { title: "3D models", items: [{ name: "Gumball Machine", by: "raydrips" }] }.
export type CreditGroup = { title: string; items: { name: string; by?: string }[] };
const DEFAULT_CREDITS: CreditGroup[] = [
  {
    title: "Typefaces",
    items: [
      { name: "NerSans", by: "Garisman Studio" },
      { name: "Alte Haas Grotesk", by: "Yann Le Coroller" },
      { name: "Inter Tight", by: "Rasmus Andersson" },
    ],
  },
];
const DISCLAIMER =
  "All texts and images are the exclusive copyright of Coralie Erasmus, unless credited otherwise. Content on this website may not be reproduced or redistributed without permission.";

// One picture per project (the first one that exists in /public), for the
// little pictures between the fields of work.
const THUMBS = PROJECTS.flatMap((p) => {
  for (const b of p.blocks) {
    if (!("media" in b)) continue;
    for (const m of b.media) {
      if ((!m.type || m.type === "image") && fs.existsSync(path.join(process.cwd(), "public", m.src))) return [m.src];
    }
  }
  return [];
});

// Thin font for the big lines (Alte Haas only comes in regular and bold).
const light = Inter_Tight({ subsets: ["latin"], weight: ["300"], display: "swap" });

// Styles for the small labels row.
const labelHead = "font-bold";
const smallLink =
  "underline-offset-[3px] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black";

type Props = {
  credits?: CreditGroup[];
  className?: string; // extra classes for the fields-of-work band
};

export default function ProjectFooter({ credits = DEFAULT_CREDITS, className = "" }: Props) {
  return (
    <>
      {/* 1. Fields of work: centred in its own white band (same space above and below). */}
      <section aria-label="Fields of work" className={`py-16 md:py-28 ${className}`}>
        <Ticker seconds={TICKER_SECONDS} draggable className="py-2">
          <p
            className={`${light.className} flex items-center whitespace-nowrap text-[clamp(36px,5.2vw,88px)] leading-none tracking-[-0.035em]`}
          >
            {FIELDS.map((f, i) => {
              const src = THUMBS.length ? THUMBS[i % THUMBS.length] : null;
              return (
                <span key={f} className="flex items-center">
                  <span>{f}</span>
                  {src && (
                    <Image
                      src={src}
                      alt=""
                      aria-hidden="true"
                      width={160}
                      height={160}
                      draggable={false}
                      className="mx-[0.35em] size-[1.05em] rounded-[22%] object-cover"
                    />
                  )}
                </span>
              );
            })}
          </p>
        </Ticker>
      </section>

      {/* 2. The blue footer */}
      <footer>
        <div className="bg-sky pb-[env(safe-area-inset-bottom,0px)] text-black">
          {/* Opens an email and copies the address (see LetsTalk in FooterBits) */}
          <LetsTalk
            email={EMAIL}
            className={`${light.className} block whitespace-nowrap px-4 pt-10 text-[21vw] leading-[0.95] tracking-[-0.045em] transition-colors duration-300 hover:text-pink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black md:px-8 md:pt-14 md:text-[22.4vw]`}
          />

          <div className="grid grid-cols-2 gap-x-6 gap-y-8 px-4 pb-10 pt-12 text-[11px] leading-[1.45] md:grid-cols-[1fr_1fr_1.3fr_1.7fr] md:gap-x-8 md:px-8 md:pb-12 md:pt-20 md:text-[12px]">
            <dl className="space-y-3">
              <div>
                <dt className={labelHead}>Email</dt>
                <dd>
                  <CopyEmail email={EMAIL} className={`${smallLink} text-left`} />
                </dd>
              </div>
              <div>
                <dt className={labelHead}>LinkedIn</dt>
                <dd>
                  <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" className={smallLink}>
                    {LINKEDIN_HANDLE}
                  </a>
                </dd>
              </div>
            </dl>

            <dl className="space-y-3">
              <div>
                <dt className={labelHead}>Eindhoven</dt>
                <dd>
                  <Clock zone="Europe/Amsterdam" />
                </dd>
              </div>
              <div>
                <dt className={labelHead}>Aruba</dt>
                <dd>
                  <Clock zone="America/Aruba" />
                </dd>
              </div>
            </dl>

            <div className="space-y-3">
              {credits.map((group) => (
                <dl key={group.title}>
                  <dt className={labelHead}>{group.title}</dt>
                  {group.items.map((item) => (
                    <dd key={item.name}>
                      {item.name}
                      {item.by && <span> ({item.by})</span>}
                    </dd>
                  ))}
                </dl>
              ))}
            </div>

            <div className="col-span-2 md:col-span-1">
              <p className="max-w-[48ch]">{DISCLAIMER}</p>
              <p className="mt-3">©{new Date().getFullYear()} Coralie Erasmus</p>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
