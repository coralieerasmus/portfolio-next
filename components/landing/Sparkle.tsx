"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { useWorld } from "./world";

// Bling for the "coralie" necklace pendant on the landing page:
//   - glints: little four-point stars that flash on the metal, one after
//     another, each time in a new spot (like light catching the chrome)
//   - a soft cloud of tiny sparkles drifting around the pendant
// It sits inside the necklace's group, so it swings along with it.
//
// Tweak here:
export const SPARKLE = {
  glints: 7, // how many stars can flash at once
  glintSize: 0.42, // biggest star size, as a fraction of the pendant's height
  speed: 0.55, // how often each star flashes (higher = more often)
  dust: 36, // tiny sparkles around the pendant (0 = none)
};

// A soft four-point star with a glow, drawn once onto a small canvas.
function makeStarTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const m = 64;
  // A faint grey halo first, so the white star still reads on white chrome.
  const halo = g.createRadialGradient(m, m, 0, m, m, m * 0.5);
  halo.addColorStop(0, "rgba(30,30,30,0.85)");
  halo.addColorStop(0.5, "rgba(30,30,30,0.35)");
  halo.addColorStop(1, "rgba(40,40,40,0)");
  g.fillStyle = halo;
  g.fillRect(0, 0, 128, 128);
  const glow = g.createRadialGradient(m, m, 0, m, m, m);
  glow.addColorStop(0, "rgba(255,255,255,1)");
  glow.addColorStop(0.1, "rgba(255,255,255,0.9)");
  glow.addColorStop(0.3, "rgba(255,255,255,0.2)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, 128, 128);
  // the four long rays
  g.fillStyle = "#fff";
  g.shadowColor = "rgba(0,0,0,0.7)";
  g.shadowBlur = 4;
  for (const [w, h] of [
    [5, 62],
    [62, 5],
  ]) {
    g.beginPath();
    g.moveTo(m - w, m);
    g.quadraticCurveTo(m, m, m, m - h);
    g.quadraticCurveTo(m, m, m + w, m);
    g.quadraticCurveTo(m, m, m, m + h);
    g.quadraticCurveTo(m, m, m - w, m);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

type Glint = { phase: number; speed: number; cycle: number; spin: number };

export default function Sparkle({
  center,
  half,
}: {
  center: [number, number, number]; // middle of the pendant (world units, in the necklace's group)
  half: [number, number, number]; // half its width / height / depth
}) {
  const world = useWorld();
  const tex = useMemo(() => makeStarTexture(), []);
  const sprites = useRef<(THREE.Sprite | null)[]>([]);
  const glints = useMemo<Glint[]>(
    () =>
      Array.from({ length: SPARKLE.glints }, (_, i) => ({
        phase: i / SPARKLE.glints + Math.random() * 0.1,
        speed: SPARKLE.speed * (0.7 + Math.random() * 0.6),
        cycle: -1,
        spin: (Math.random() - 0.5) * 0.6,
      })),
    []
  );

  // New random spot on the front of the pendant (mostly on the letters' band).
  const place = (s: THREE.Sprite) => {
    s.position.set(
      center[0] + (Math.random() * 2 - 1) * half[0] * 0.92,
      center[1] + (Math.random() * 2 - 1) * half[1] * 0.75,
      center[2] + half[2] * 1.6 // just in front of the metal
    );
  };

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const peak = half[1] * 2 * SPARKLE.glintSize;
    glints.forEach((gl, i) => {
      const s = sprites.current[i];
      if (!s) return;
      if (world.reducedMotion) {
        s.visible = false;
        return;
      }
      const x = t * gl.speed + gl.phase;
      const cycle = Math.floor(x);
      if (cycle !== gl.cycle) {
        gl.cycle = cycle;
        place(s);
      }
      // a quick flash in the first part of each cycle, then rest
      const f = x - cycle;
      const flash = f < 0.45 ? Math.sin((f / 0.45) * Math.PI) : 0;
      const k = Math.min(1, flash * 1.3);
      s.visible = k > 0.001;
      s.scale.setScalar(peak * (0.35 + 0.65 * k));
      (s.material as THREE.SpriteMaterial).opacity = k;
      (s.material as THREE.SpriteMaterial).rotation = gl.spin * x;
    });
  });

  return (
    <group>
      {glints.map((_, i) => (
        <sprite
          key={i}
          ref={(s) => {
            sprites.current[i] = s;
          }}
          visible={false}
          renderOrder={10}
        >
          <spriteMaterial
            map={tex}
            transparent
            depthWrite={false}
            color="#fff6b8" // a hint of warm gold, so it reads on the silver
            toneMapped={false}
          />
        </sprite>
      ))}
      {SPARKLE.dust > 0 && (
        <Sparkles
          position={center}
          scale={[half[0] * 2.6, half[1] * 4, half[0] * 0.8]}
          count={SPARKLE.dust}
          size={2.2}
          speed={0.3}
          opacity={0.85}
          noise={0.6}
          color="#ffffff"
        />
      )}
    </group>
  );
}
