import type { Metadata } from "next";
import Image from "next/image";
import SnakeGame from "@/components/about/SnakeGame";
import Stickers from "@/components/about/Stickers";
import ProjectFooter from "@/components/projects/ProjectFooter";
import ScrollReveal, { Words } from "@/components/projects/ScrollReveal";
import TiltPhoto from "@/components/about/TiltPhoto";

export const metadata: Metadata = {
  title: "this is me | Coralie Erasmus",
  description: "About Coralie Erasmus, designer and frontend developer from Eindhoven.",
};

// Stickers wiggle when you hover over them. (The pop-in animation is listed
// again so it doesn't replay; the wiggle uses "rotate" so the two don't clash.)
const STICKER_CSS = `
[data-page="about"] img[src^="/about/"] { pointer-events: auto; }
@keyframes sticker-wiggle {
  0%, 100% { rotate: 0deg; }
  20% { rotate: -9deg; }
  45% { rotate: 7deg; }
  70% { rotate: -4deg; }
  85% { rotate: 2deg; }
}
@media (prefers-reduced-motion: no-preference) {
  [data-page="about"] img[src^="/about/"]:hover {
    animation: pop 650ms cubic-bezier(0.2, 1.6, 0.4, 1) both, sticker-wiggle 0.6s ease-in-out;
  }
}
`;

// HOW THE SIZING WORKS
// There are two designs: the phone design (402 wide) and the desktop design
// (390 wide in the wireframe). Inside the "design" wrappers, Tailwind's
// spacing unit is set to 1 pixel of whichever design is showing:
//   phones:           [--spacing:calc(100cqw/402)]
//   md (768px) and up: md:[--spacing:calc(100cqw/390)]
// So classes read straight from the designs: left-240 = 240 from the left in
// the phone design, md:left-245 = 245 from the left in the desktop design.
// On desktop the unit is also capped by the window height, so the whole
// "about" part (text, photo, stickers) always fits on screen when the page
// opens. Desktop positions are the wireframe's, moved up by 20 to sit higher.
const design = "[--spacing:calc(100cqw/402)] md:[--spacing:min(calc(100cqw/390),calc(100dvh/205))]";
const column = "@container mx-auto w-[min(100%,720px)] md:w-full md:px-8 md:pt-16";
// Desktop type: one big title, everything else small and easy to read, so
// the stickers and the photo are what pop.
// Desktop follows the teacher's wireframe: a huge pink "About me" that runs
// over the photo, a small pink caps paragraph under it, and "About my
// brain" small and black under the photo.
const heading =
  "mb-9 font-title leading-none text-[calc(7.6*var(--spacing))] uppercase tracking-[0.01em] md:mb-4 md:font-sans md:text-[calc(54*var(--spacing))] md:normal-case md:leading-[0.82] md:tracking-[-0.055em] md:whitespace-nowrap";
// Desktop "About my brain": a bold little ad-style block (ref: the
// Scapegrace "Meet Mai." page), a short bold title over bold, tight text.
const subheading =
  "mb-9 font-title leading-none text-[calc(7.6*var(--spacing))] uppercase tracking-[0.01em] md:mb-4 md:font-sans md:text-[calc(6.4*var(--spacing))] md:normal-case md:leading-[0.95] md:tracking-[-0.03em]";
// Desktop "About me" text: set like the body of a magazine spread, in big
// pink sentence case with tight lines and hyphenation (ref: the Pramuk spread).
const copy =
  "text-[calc(8.6*var(--spacing))] leading-[0.92] tracking-[-0.01em] md:text-[calc(5.8*var(--spacing))] md:leading-[1.06] md:tracking-[-0.012em] md:hyphens-auto md:[text-wrap:pretty]";
// Desktop: the same type as the "About me" text above it, a size smaller.
const brainCopy =
  "text-[calc(8.6*var(--spacing))] leading-[0.92] tracking-[-0.01em] md:text-[calc(4.2*var(--spacing))] md:leading-[1.12] md:tracking-[-0.01em] md:hyphens-auto md:[text-wrap:pretty]";

export default function AboutPage() {
  return (
    <div data-page="about" className="min-h-dvh overflow-x-clip bg-white text-black">

      <main>
        <div className={column}>
          <div className={`${design} relative h-771 md:mx-auto md:h-380 md:w-390`}>
            <p className="absolute right-50 top-80 text-[calc(8*var(--spacing))] text-pink md:left-290 md:right-auto md:-top-1 md:z-3 md:origin-bottom-right md:rotate-[3deg] md:whitespace-nowrap md:text-[calc(4.5*var(--spacing))]">
              coralie erasmus
            </p>
            <p className="absolute left-355 top-91 text-[calc(8*var(--spacing))] text-pink [writing-mode:vertical-rl] md:left-323 md:top-8 md:z-3 md:origin-top-left md:rotate-[3deg] md:text-[calc(4.5*var(--spacing))]">
              eindhoven
            </p>

            {/* Desktop only: a magazine folio across the top, like a page header */}
            <div className="absolute hidden md:left-24 md:top-2 md:flex md:w-158 md:items-center md:justify-between md:text-[calc(2.6*var(--spacing))] md:uppercase md:tracking-[0.02em]">
              <span>001—002</span>
              <span>This is me</span>
              <span aria-hidden="true" className="size-[calc(1.6*var(--spacing))] rounded-full bg-pink" />
            </div>

            {/* Phones: photo under the text. Desktop: the photo covers the end of "About me". */}
            <TiltPhoto className="absolute left-240 top-92 z-0 h-138 w-112 overflow-hidden md:left-214 md:top-4 md:z-2 md:h-140 md:w-104 md:rotate-[3deg]">
              <Image
                src="/about/coralie-photo.webp"
                alt="Coralie smiling in a doorway, holding one foot up"
                fill
                sizes="(max-width: 767px) 40vw, 30vw"
                quality={90}
                priority
                className="object-cover"
              />
            </TiltPhoto>

            <section className="absolute left-55 top-96 z-1 w-222 text-pink md:left-24 md:top-12 md:z-3 md:w-158">
              <h1 className={`reveal-text ${heading}`}>
                <Words text="About me" />
              </h1>
              <p className={`reveal-text ${copy}`}>
                <Words
                  text="Hey, I'm Coralie, a designer and front-end developer from Eindhoven. I'm ambitious, maybe even a little too much. I want to do everything, everywhere, all at once. That's why my work jumps from typefaces to websites, from brand identities to immersive installations. I love experimenting with design in every medium I can get my hands on, and I put my whole heart into every project. If it's creative, a little unexpected and makes people feel something, count me in."
                />
              </p>
            </section>

            <section className="absolute left-55 top-276 z-1 w-222 text-pink md:left-24 md:top-120 md:w-158">
              <h2 className={`reveal-text ${subheading}`}>
                <Words text="Meet my brain." />
              </h2>
              <p className={`reveal-text ${brainCopy}`}>
                <Words
                  text="My brain lives outside the box, and honestly, it can't always relate to people who stay inside it. It's a positive place, but a critical one too, so every idea gets thoroughly thought about. There's always music playing in there, and at least 20 tabs open. And yes, they're all important, I wouldn't have it any other way. Some say it's a little chaotic, but it keeps me on my toes and always ready for the next challenge."
                />
              </p>
            </section>

            <p className="reveal-text absolute left-91 top-400 w-220 text-center text-[calc(13.5*var(--spacing))] leading-none tracking-[-0.01em] md:hidden">
              <Words text="Too much information? Rest your mind and play a game." />
            </p>

            {/* Phones: a square board. Desktop: a wide board framed inside the page grid. */}
            <div className="absolute left-55 top-443 size-293 md:left-0 md:top-196 md:h-184 md:w-390">
              <SnakeGame />
            </div>

            {/* Stickers that slowly pop up the longer you stay. */}
            <Stickers />
          </div>
        </div>
      </main>

      {/* Same footer as every other page. */}
      <ProjectFooter />
      <ScrollReveal />
      <style>{STICKER_CSS}</style>
    </div>
  );
}