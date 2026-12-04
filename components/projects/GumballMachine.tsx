"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";

// The projects page: a photographed pink gumball machine on the left, the
// index of all projects on the right.
// Every gumball is a project. Click the machine to turn the knob: it
// shakes, one random gumball drops into the little window at the bottom, and
// that project lights up on the right with a link to open it. Picked
// gumballs are gone from the glass; when it's empty, turning refills it.
//
// The machine is two pictures on top of each other with the balls in between:
//   public/gumball/machine-v3.webp  the machine itself (empty glass, no knob)
//   public/gumball/knob-v3.webp     the silver knob on its own, so it can turn
//   public/gumball/glass-v4.webp    only the glass reflections, laid over the
//                                   balls so they look like they're inside
// Positions below are in pixels of the render (1450 × 2091, cropped to the machine).

export type GumballItem = {
  slug: string;
  name: string;
  title: string;
  kind: string;
  tag: string; // first field of work, shown in the index
  src?: string; // cover picture (projects without one get no gumball)
  alt?: string;
};

const IMG = { w: 1450, h: 2091 };
const GLOBE = { cx: 592, cy: 680, r: 524, floor: 1104 }; // glass bowl; floor = the glass dish the balls rest on
const CHUTE = { x: 202, y: 1498, w: 228, h: 248 }; // window where the ball lands
const KNOB = { x: 127, y: 1264, size: 300 }; // square round the knob; it turns round its centre
const BALL = 214; // gumball size

const SHAKE_MS = 750; // also how long one turn of the knob takes
const DROP_MS = 900;

// Spots for the balls, filled from the bottom of the glass upwards.
// Packed tighter than their size so they overlap like a real pile: each row
// sinks into the one below, with a little wobble in place and size (bigger =
// closer to the front) so it doesn't look like a neat grid.
function makeSlots() {
  const r = BALL / 2;
  const slots: { x: number; y: number; s: number }[] = [];
  const step = BALL * 0.76; // side by side: overlapping by about a quarter
  const rise = BALL * 0.6; // each row up sinks well into the row below
  // Same "random" wobble every time (no jumping around between renders).
  const wob = (n: number) => {
    const v = Math.sin(n * 12.9898) * 43758.5453;
    return v - Math.floor(v) - 0.5; // -0.5 .. 0.5
  };
  for (let row = 0; row < 7; row++) {
    const off = row % 2 ? step / 2 : 0;
    for (let k = -5; k <= 5; k++) {
      const n = row * 11 + k + 5;
      const x = GLOBE.cx + off + k * step + wob(n) * BALL * 0.16;
      const sc = 0.94 + (wob(n + 7) + 0.5) * 0.12; // 0.94 .. 1.06
      // never below the floor: the bottom row rests on it
      const y = Math.min(GLOBE.floor - r * sc, GLOBE.floor - r - row * rise + wob(n + 99) * BALL * 0.1);
      const fit = GLOBE.r - r * sc - 6;
      if ((x - GLOBE.cx) ** 2 + (y - GLOBE.cy) ** 2 <= fit * fit) {
        // rounded, so the server and the browser get exactly the same numbers
        slots.push({ x: Math.round(x), y: Math.round(y), s: Math.round(sc * 1000) / 1000 });
      }
    }
  }
  // Bottom rows first, middle of each row first, so the pile builds up from the floor.
  return slots.sort((a, b) => b.y - a.y + (Math.abs(a.x - GLOBE.cx) - Math.abs(b.x - GLOBE.cx)) * 0.15);
}
const SLOTS = makeSlots();

const pctX = (px: number) => `${((px / IMG.w) * 100).toFixed(4)}%`;
const pctY = (px: number) => `${((px / IMG.h) * 100).toFixed(4)}%`;

const CSS = `
@keyframes gm-shake {
  0%, 100% { rotate: 0deg; }
  15% { rotate: -1.6deg; }
  35% { rotate: 1.4deg; }
  55% { rotate: -1deg; }
  75% { rotate: 0.6deg; }
}
.gm-shake { animation: gm-shake ${SHAKE_MS}ms ease-in-out; transform-origin: 50% 95%; }
.gm-grain {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 1.6 -0.3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  background-size: 180px 180px;
  mix-blend-mode: overlay;
  opacity: 0.55;
  animation: gm-grain 0.8s steps(4) infinite;
}
@keyframes gm-grain {
  0% { background-position: 0 0; }
  25% { background-position: -47px 31px; }
  50% { background-position: 62px -18px; }
  75% { background-position: -23px -66px; }
  100% { background-position: 0 0; }
}
@keyframes gm-jiggle {
  0%, 100% { translate: 0 0; }
  25% { translate: 6% -14%; }
  50% { translate: -5% -6%; }
  75% { translate: 4% -10%; }
}
.gm-jiggle { animation: gm-jiggle ${SHAKE_MS / 2}ms ease-in-out 2; }
/* Before the first spin the knob gives a little nudge now and then, and the
   "Turn" button sits next to the text. */
@keyframes gm-nudge {
  0%, 62%, 100% { rotate: 0deg; }
  70% { rotate: -32deg; }
  80% { rotate: 10deg; }
  88% { rotate: -5deg; }
  94% { rotate: 0deg; }
}
.gm-nudge { animation: gm-nudge 2.8s ease-in-out infinite; }

@keyframes gm-drop {
  0% { transform: translateY(-140%); }
  60% { transform: translateY(0); }
  75% { transform: translateY(-16%); }
  88% { transform: translateY(0); }
  94% { transform: translateY(-4%); }
  100% { transform: translateY(0); }
}
.gm-drop { animation: gm-drop ${DROP_MS}ms cubic-bezier(0.35, 0, 0.5, 1) both; }
@media (prefers-reduced-motion: reduce) {
  .gm-shake, .gm-jiggle, .gm-drop, .gm-grain, .gm-nudge { animation: none; }
}
`;

type Phase = "idle" | "shaking" | "dropping" | "revealed";

// One gumball: the project picture wrapped round a sphere.
// The picture is bulged with an SVG filter (#gm-sphere, see <SphereFilter />),
// turned a little so the balls don't all look the same, then lit from the top left: soft shading, a bright highlight, a bit of
// bounce light at the bottom and a dark rim, so it reads as a real ball.
function Ball({ src, sizes, turn = 0 }: { src: string; sizes: string; turn?: number }) {
  return (
    <span className="relative block size-full rounded-full">
      {/* Shadow the ball casts under itself */}
      <span
        aria-hidden="true"
        className="absolute left-[12%] top-[78%] h-[26%] w-[76%] rounded-[50%] bg-black/35 blur-[5px]"
      />
      <span className="absolute inset-0 overflow-hidden rounded-full bg-neutral-300">
        <Image
          src={src}
          alt=""
          fill
          sizes={sizes}
          className="object-cover [filter:url(#gm-sphere)_saturate(1.08)]"
          style={{ transform: `rotate(${turn}deg) scale(1.04)` }}
          draggable={false}
        />
        {/* Shading: light from the top left, falling off into shadow */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full mix-blend-multiply bg-[radial-gradient(circle_at_36%_30%,#fff_0%,#f2f2f2_28%,#b9b9b9_62%,#6b6b6b_88%,#3d3d3d_100%)]"
        />
        {/* Bounce light from the glass along the bottom right edge */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full mix-blend-screen bg-[radial-gradient(circle_at_68%_80%,rgba(255,255,255,0)_52%,rgba(255,255,255,0.35)_66%,rgba(255,255,255,0)_74%)]"
        />
        {/* Big soft shine and a small sharp highlight */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[radial-gradient(ellipse_34%_26%_at_36%_27%,rgba(255,255,255,0.55),rgba(255,255,255,0)_100%),radial-gradient(circle_at_33%_24%,rgba(255,255,255,0.95)_0%,rgba(255,255,255,0.9)_4%,rgba(255,255,255,0)_10%)]"
        />
        {/* Dark rim so the edge curves away */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.18),inset_-4px_-6px_10px_rgba(0,0,0,0.25)]"
        />
      </span>
    </span>
  );
}

// The filter that wraps a flat picture round a sphere: it pushes the middle
// of the picture outwards and squeezes the edges, like a fisheye lens.
// /gumball/sphere-map.png holds how far each pixel moves.
function SphereFilter() {
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <filter
        id="gm-sphere"
        x="0"
        y="0"
        width="1"
        height="1"
        primitiveUnits="objectBoundingBox"
        colorInterpolationFilters="sRGB"
      >
        <feImage href="/gumball/sphere-map.png" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="map" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale="0.25" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}

export default function GumballMachine({ items }: { items: GumballItem[] }) {
  const balls = useMemo(() => items.filter((p) => p.src), [items]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [taken, setTaken] = useState<string[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [turns, setTurns] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const result = useRef<HTMLDivElement>(null);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const inGlass = balls.filter((b) => !taken.includes(b.slug));
  const empty = inGlass.length === 0;
  const busy = phase === "shaking" || phase === "dropping";
  const current = picked ? balls.find((b) => b.slug === picked) ?? null : null;

  const turn = () => {
    if (busy) return;
    if (empty) {
      setTaken([]);
      setPicked(null);
      setPhase("idle");
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const choice = inGlass[Math.floor(Math.random() * inGlass.length)].slug;
    setTurns((t) => t + 1);
    setPicked(choice);
    setPhase("shaking");
    timers.current.push(
      setTimeout(
        () => {
          setTaken((t) => [...t, choice]);
          setPhase("dropping");
          timers.current.push(
            setTimeout(
              () => {
                setPhase("revealed");
                // Phones: the result is under the machine, bring it into view.
                if (window.innerWidth < 768) result.current?.scrollIntoView({ behavior: "smooth", block: "center" });
              },
              reduce ? 0 : DROP_MS
            )
          );
        },
        reduce ? 0 : SHAKE_MS
      )
    );
  };

  return (
    <div className="grid gap-y-14 md:grid-cols-12 md:gap-x-6">
      <style>{CSS}</style>
      <SphereFilter />

      {/* ---------- The machine ---------- */}
      {/* Stays in view (sticky) while you scroll through the list on desktop */}
      <div className="md:sticky md:top-20 md:col-span-7 md:col-start-1 md:self-start">
        <div
          // The machine sits a bit left in its picture (the knob sticks out on the
          // left, the shadow on the right), so on phones it's nudged right to
          // look centred.
          className="relative mx-auto w-full translate-x-[7%] md:translate-x-0"
          style={{ maxWidth: `min(520px, 80vw, calc((100dvh - 130px) * ${IMG.w / IMG.h}))`, aspectRatio: `${IMG.w} / ${IMG.h}` }}
        >
          <div className={`absolute inset-0 ${phase === "shaking" ? "gm-shake" : ""}`}>
            <Image
              src="/gumball/machine-v3.webp"
              alt="Pink gumball machine with stickers, filled with gumballs that each show a project"
              fill
              priority
              sizes="(min-width: 768px) 520px, 90vw"
              className="pointer-events-none select-none object-contain"
              draggable={false}
            />

            {/* Gumballs inside the glass */}
            {inGlass.map((b, n) => {
              const s = SLOTS[n % SLOTS.length];
              return (
                <span
                  key={b.slug}
                  className={`absolute transition-[left,top] duration-700 ease-[cubic-bezier(0.3,1.4,0.5,1)] ${
                    phase === "shaking" ? "gm-jiggle" : ""
                  }`}
                  style={
                    {
                      left: pctX(s.x - (BALL * s.s) / 2),
                      top: pctY(s.y - (BALL * s.s) / 2),
                      width: pctX(BALL * s.s),
                      aspectRatio: "1",
                      animationDelay: `${(n % 4) * 60}ms`,
                    } as CSSProperties
                  }
                >
                  <Ball src={b.src!} sizes="120px" turn={(n * 53) % 360} />
                </span>
              );
            }).reverse() /* lower balls drawn last, so they sit in front */}

            {/* The knob: one full turn every time you spin */}
            <Image
              src="/gumball/knob-v3.webp"
              alt=""
              width={342}
              height={342}
              className={`pointer-events-none absolute select-none transition-transform ease-[cubic-bezier(0.5,0,0.3,1)] motion-reduce:transition-none ${turns === 0 && phase === "idle" ? "gm-nudge" : ""}`}
              style={{
                left: pctX(KNOB.x),
                top: pctY(KNOB.y),
                width: pctX(KNOB.size),
                height: "auto",
                transform: `rotate(${turns * 360}deg)`,
                transitionDuration: `${SHAKE_MS}ms`,
              }}
              draggable={false}
            />


            {/* Glass reflections on top of the balls */}
            <Image
              src="/gumball/glass-v4.webp"
              alt=""
              fill
              sizes="(min-width: 768px) 520px, 90vw"
              className="pointer-events-none select-none object-contain"
              draggable={false}
            />

            {/* The ball that came out, in the little window */}
            <div
              className="absolute overflow-hidden"
              style={{ left: pctX(CHUTE.x), top: pctY(CHUTE.y), width: pctX(CHUTE.w), height: pctY(CHUTE.h) }}
            >
              {current && phase !== "shaking" && (
                <span
                  key={`drop-${turns}`}
                  className="absolute bottom-[4%] left-1/2 w-[76%] -translate-x-1/2"
                  style={{ aspectRatio: "1" }}
                >
                  <span className={`block size-full ${phase === "dropping" ? "gm-drop" : ""}`}>
                    <Ball src={current.src!} sizes="120px" />
                  </span>
                </span>
              )}
            </div>

            {/* Film grain, only on the machine itself (masked to its shape) */}
            <div
              aria-hidden
              className="gm-grain pointer-events-none absolute inset-0"
              style={{
                WebkitMaskImage: "url(/gumball/machine-v3.webp)",
                maskImage: "url(/gumball/machine-v3.webp)",
                WebkitMaskSize: "100% 100%",
                maskSize: "100% 100%",
              }}
            />

            {/* Click anywhere on the machine to turn the knob */}
            <button
              type="button"
              onClick={turn}
              disabled={busy}
              data-cursor={empty ? "refill" : "turn"}
              aria-label={empty ? "Refill the gumball machine" : "Turn the knob for a random project"}
              className="absolute inset-0 cursor-pointer rounded-[40%_40%_12%_12%] outline-none disabled:cursor-default"
            />
          </div>
        </div>
      </div>

      {/* ---------- Result + index ---------- */}
      <div className="md:col-span-5 md:col-start-8 md:self-start">
        <div ref={result} aria-live="polite" className="min-h-[200px] md:min-h-[190px]">
          {phase === "revealed" && current ? (
            <div key={turns} className="flex animate-fade-in gap-5">
              <Link
                href={`/projects/${current.slug}`}
                className="relative block aspect-[4/5] w-[120px] shrink-0 overflow-hidden md:w-[150px]"
              >
                <Image src={current.src!} alt={current.alt ?? ""} fill sizes="300px" quality={90} className="object-cover" />
              </Link>
              <div className="flex min-w-0 flex-col">
                <p className="text-[11px] uppercase tracking-[0.01em] md:text-[13px]">The machine picked</p>
                <p className="mt-2 text-[22px] leading-[1.05] tracking-[-0.02em] md:text-[28px]">{current.name}</p>
                <p className="mt-2 max-w-[34ch] text-[12px] leading-[1.4] md:text-[13px]">{current.title}</p>
                <div className="mt-auto flex flex-wrap items-center gap-4 pt-4 text-[13px]">
                  <Link
                    href={`/projects/${current.slug}`}
                    className="inline-flex items-center gap-1.5 bg-lime px-4 py-1.5 transition-transform hover:-rotate-2 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
                  >
                    Open project <span aria-hidden="true">→</span>
                  </Link>
                  <button
                    type="button"
                    onClick={turn}
                    className="cursor-pointer underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
                  >
                    {empty ? "Refill" : "Spin again"}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <p className="text-[11px] uppercase tracking-[0.01em] md:text-[13px]">Projects ({items.length})</p>
              <p className="mt-3 max-w-[30ch] text-[22px] leading-[1.1] tracking-[-0.02em] md:text-[28px]">
                {busy ? "Here it comes…" : "Feeling lucky? Turn the knob."}
                {/* The Turn button sits right after the text, at the end of the line */}
                <span className="mt-4 block md:ml-4 md:mt-0 md:inline-block md:align-[0.2em]">
                  {/* Does the same as clicking the machine */}
                  <button
                    type="button"
                    onClick={turn}
                    disabled={busy}
                    data-cursor="turn"
                    className="inline-flex shrink-0 cursor-pointer items-center gap-2 bg-lime px-4 py-2 text-[13px] leading-none tracking-normal transition-transform hover:-rotate-2 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black disabled:cursor-default disabled:opacity-50 md:text-[14px]"
                  >
                    Turn
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 12a8 8 0 1 1-2.34-5.66" />
                      <path d="M20 4v5h-5" />
                    </svg>
                  </button>
                </span>
              </p>
              <p className="mt-3 text-[12px] md:text-[13px]">Or pick one yourself below.</p>
            </div>
          )}
        </div>

        {/* Every project, newest first */}
        <ol className="mt-8 border-t border-black md:mt-10">
          {items.map((p, i) => {
            const active = phase === "revealed" && p.slug === picked;
            return (
              <li key={p.slug} className="border-b border-black">
                <Link
                  href={`/projects/${p.slug}`}
                  className={`group grid grid-cols-[3.2em_1fr_auto] items-baseline gap-3 px-1 py-3 text-[13px] transition-colors md:py-3.5 md:text-[14px] ${
                    active ? "bg-lime" : "hover:bg-black/[0.04]"
                  }`}
                >
                  <span className="tabular-nums">{`{${String(i + 1).padStart(2, "0")}}`}</span>
                  <span className="min-w-0">
                    <span className="block transition-transform duration-300 group-hover:translate-x-1">{p.name}</span>
                    <span className="block text-[11px] opacity-60 md:text-[12px]">{p.tag}</span>
                  </span>
                  <span className="text-[11px] uppercase md:text-[12px]">{p.kind.match(/\d{4}/)?.[0]}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
