"use client";

import dynamic from "next/dynamic";
import { GRAIN } from "./objects";

// three.js needs the browser (WebGL, window), so the 3D part is only loaded on
// the client.
const LandingCanvas = dynamic(() => import("./LandingCanvas"), { ssr: false });

export default function Landing() {
  return (
    <main className="relative h-dvh w-full">
      <h1 className="sr-only">Coralie</h1>


      <LandingCanvas />

      {/* Film grain over everything. Clicks pass straight through it. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20"
        style={{
          backgroundImage: `url(${GRAIN.image})`,
          backgroundSize: `${GRAIN.tileWidth}px ${GRAIN.tileHeight}px`,
          opacity: GRAIN.opacity,
          mixBlendMode: GRAIN.blend,
        }}
      />
    </main>
  );
}