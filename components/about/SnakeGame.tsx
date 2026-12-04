"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { gameState } from "./gameState";

// Snake on a yellow pixel screen (like an old Nokia). The snake is a chain of pink pixel blocks, little envelopes (letters for Coralie)
// to catch. Catch them all and you've got mail: the win screen has a button
// to send her an email.
// Steer with the arrow keys / WASD, or swipe on a phone.

const ROWS = 16; // grid rows; the number of columns follows the board's shape
const START_STEP = 150; // ms per move at the start
const MIN_STEP = 70; // fastest it gets
const SPEED_UP = 4; // ms faster per letter caught
const BEST_KEY = "coralie-snake-best";
const WIN_SCORE = 5; // letters to catch to win (so the game isn't endless)
const EMAIL = "coralierasmus@gmail.com";
const MAILTO = `mailto:${EMAIL}?subject=${encodeURIComponent("I beat your snake game")}&body=${encodeURIComponent(
  "Hi Coralie,\n\nI caught all your letters, so here's a real one.\n\n"
)}`;

// What it says when you crash. One is picked at random each time.
const DEATH_LINES = [
  "skill issue",
  "this was supposed to be the relaxing part.",
  "game over. time to touch grass",
  "you died. but you can always try again.",
  "rip 💀",
];

// What it says when you win.
const WIN_LINES = [
  "you're now legally obligated to email me",
  "omg ur so good at this, hire me?",
  "you caught all my letters. now send me one?",
];

const pick = (lines: string[]) => lines[Math.floor(Math.random() * lines.length)];

const COLORS = {
  board: "#fff63e",
  snake: "#ff56b6",
  head: "#e5249a",
  letter: "#ffffff", // envelope paper
  letterEdge: "#000000",
  off: "#f2e72f", // the "switched off" LCD pixels in the background
  frame: "#000000", // pixel frame round the board
};

type Pt = { x: number; y: number };
type Status = "ready" | "playing" | "over" | "won";

const KEY_DIRS: Record<string, Pt> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  w: { x: 0, y: -1 },
  s: { x: 0, y: 1 },
  a: { x: -1, y: 0 },
  d: { x: 1, y: 0 },
};

function randomFree(snake: Pt[], cols: number, rows: number): Pt {
  let p: Pt;
  do {
    p = { x: Math.floor(Math.random() * cols), y: Math.floor(Math.random() * rows) };
  } while (snake.some((s) => s.x === p.x && s.y === p.y));
  return p;
}

// ---- Pixel look (like an old Nokia screen) -------------------------------
// Every grid cell is a block of PX × PX little square "LCD pixels". The
// snake and the envelope are drawn with them.
const PX = 9;


// The envelope (k = black outline, w = white paper): a wide rectangle with
// the flap as a V from the top corners down to the middle.
const ENVELOPE = [
  "kkkkkkkkk",
  "kkwwwwwkk",
  "kwkwwwkwk",
  "kwwkwkwwk",
  "kwwwkwwwk",
  "kwwwwwwwk",
  "kkkkkkkkk",
];

// One LCD pixel: a small square with a hairline gap around it.
function pix(ctx: CanvasRenderingContext2D, x: number, y: number, pw: number, ph: number) {
  const g = Math.max(0.6, Math.min(pw, ph) * 0.14);
  ctx.fillRect(x + g / 2, y + g / 2, pw - g, ph - g);
}

// Draws a bitmap (rows of characters) into grid cell (cx, cy), starting at
// pixel (ox, oy) inside the cell. colors maps a character to a fill colour.
function bitmap(
  ctx: CanvasRenderingContext2D,
  rows: string[],
  cx: number,
  cy: number,
  cw: number,
  ch: number,
  ox: number,
  oy: number,
  colors: Record<string, string>
) {
  const pw = cw / PX;
  const ph = ch / PX;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const col = colors[row[x]];
      if (!col) continue;
      ctx.fillStyle = col;
      pix(ctx, cx * cw + (ox + x) * pw, cy * ch + (oy + y) * ph, pw, ph);
    }
  });
}

export default function SnakeGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<Status>("ready");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const [line, setLine] = useState("");

  // Hooks into the game loop (set up once in the effect below).
  const startRef = useRef<() => void>(() => {});
  const turnRef = useRef<(d: Pt) => void>(() => {});
  const swipe = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const g = {
      status: "ready" as Status,
      snake: [] as Pt[],
      dir: { x: 1, y: 0 } as Pt,
      queue: [] as Pt[], // turns pressed but not yet used (so quick double-taps work)
      food: null as Pt | null,
      step: START_STEP,
      acc: 0,
      last: 0,
      raf: 0,
      score: 0,
      best: 0,
      cols: ROWS,
      rows: ROWS,
    };

    // Square board on phones, wide band on desktop: keep square cells and fit
    // as many columns as the width allows.
    function fitGrid() {
      if (!canvas) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      // Small boards (phones) get fewer, bigger cells, so the pixels stay
      // chunky and the snake is easy to see and steer.
      g.rows = h < 420 ? 12 : ROWS;
      g.cols = Math.max(8, Math.round(w / (h / g.rows)));
    }

    try {
      g.best = Number(localStorage.getItem(BEST_KEY)) || 0;
      setBest(g.best);
    } catch {
      // Storage blocked: best score just won't be remembered.
    }

    // The background (LCD pixels + frame) only changes when the board
    // changes size, so it's drawn once onto a spare canvas and copied.
    let bg: HTMLCanvasElement | null = null;
    let bgKey = "";

    function drawBackground(w: number, h: number, dpr: number, cw: number, ch: number) {
      const key = `${w}x${h}x${dpr}x${g.cols}x${g.rows}`;
      if (bg && bgKey === key) return bg;
      bg = bg ?? document.createElement("canvas");
      bgKey = key;
      bg.width = Math.round(w * dpr);
      bg.height = Math.round(h * dpr);
      const b = bg.getContext("2d")!;
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      b.fillStyle = COLORS.board;
      b.fillRect(0, 0, w, h);
      const pw = cw / PX;
      const ph = ch / PX;
      const nx = g.cols * PX;
      const ny = g.rows * PX;
      // every pixel faintly "off", like an LCD
      b.fillStyle = COLORS.off;
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) pix(b, x * pw, y * ph, pw, ph);
      // a pixel frame along the edge (the snake's letters never touch it)
      b.fillStyle = COLORS.frame;
      for (let x = 0; x < nx; x++) {
        pix(b, x * pw, 0, pw, ph);
        pix(b, x * pw, (ny - 1) * ph, pw, ph);
      }
      for (let y = 0; y < ny; y++) {
        pix(b, 0, y * ph, pw, ph);
        pix(b, (nx - 1) * pw, y * ph, pw, ph);
      }
      return bg;
    }

    function draw() {
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      if (g.status !== "playing") fitGrid();
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = window.devicePixelRatio || 1;
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      const cw = w / g.cols;
      const ch = h / g.rows;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(drawBackground(w, h, dpr, cw, ch), 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // The envelope blinks a little (every other half second it shifts a pixel).
      if (g.food) {
        const hop = Math.floor(performance.now() / 450) % 2;
        bitmap(ctx, ENVELOPE, g.food.x, g.food.y, cw, ch, 0, 1 + hop, {
          k: COLORS.letterEdge,
          w: COLORS.letter,
        });
      }

      // The snake, Nokia style: a chain of chunky pixel blocks. Each block
      // reaches over to its neighbours with a slightly narrower "neck", the
      // tail end is smaller, and the head has two eyes looking ahead.
      const pwx = cw / PX;
      const phy = ch / PX;
      const dot = (cx: number, cy: number, x: number, y: number) => pix(ctx, cx * cw + x * pwx, cy * ch + y * phy, pwx, phy);
      const n = g.snake.length;
      for (let i = n - 1; i >= 0; i--) {
        const seg = g.snake[i];
        const head = i === 0;
        const tail = i === n - 1;
        ctx.fillStyle = head ? COLORS.head : COLORS.snake;
        // the block itself (the tail a bit smaller)
        const a = tail ? 2 : 1;
        const b = tail ? PX - 3 : PX - 2;
        for (let y = a; y <= b; y++) for (let x = a; x <= b; x++) dot(seg.x, seg.y, x, y);
        // necks towards the neighbours, so the body is one connected chain
        for (const nb of [g.snake[i - 1], g.snake[i + 1]]) {
          if (!nb) continue;
          const dx = nb.x - seg.x;
          const dy = nb.y - seg.y;
          if (Math.abs(dx) + Math.abs(dy) !== 1) continue;
          for (let k = 2; k <= PX - 3; k++) {
            if (dx === 1) dot(seg.x, seg.y, PX - 1, k);
            if (dx === -1) dot(seg.x, seg.y, 0, k);
            if (dy === 1) dot(seg.x, seg.y, k, PX - 1);
            if (dy === -1) dot(seg.x, seg.y, k, 0);
          }
        }
        if (head) {
          // two eyes on the front half, side by side across the direction
          ctx.fillStyle = COLORS.letterEdge;
          const fx = g.dir.x;
          const fy = g.dir.y;
          const c = (PX - 1) / 2; // middle pixel
          for (const side of [-2, 2]) {
            const x = c + fx * 2 + (fy !== 0 ? side : 0);
            const y = c + fy * 2 + (fx !== 0 ? side : 0);
            dot(seg.x, seg.y, x, y);
          }
        }
      }
    }

    function end(won = false) {
      g.status = won ? "won" : "over";
      gameState.setPlaying(false);
      if (g.score > g.best) {
        g.best = g.score;
        setBest(g.best);
        setNewBest(true);
        try {
          localStorage.setItem(BEST_KEY, String(g.best));
        } catch {
          // ignore
        }
      }
      setLine(pick(won ? WIN_LINES : DEATH_LINES));
      setStatus(won ? "won" : "over");
    }

    function tick() {
      const next = g.queue.shift();
      if (next) g.dir = next;
      const head = { x: g.snake[0].x + g.dir.x, y: g.snake[0].y + g.dir.y };

      const eating = !!g.food && head.x === g.food.x && head.y === g.food.y;
      const body = eating ? g.snake : g.snake.slice(0, -1); // the tail moves away unless we grow
      const hitWall = head.x < 0 || head.y < 0 || head.x >= g.cols || head.y >= g.rows;
      const hitSelf = body.some((s) => s.x === head.x && s.y === head.y);
      if (hitWall || hitSelf) {
        end();
        return;
      }

      g.snake.unshift(head);
      if (eating) {
        g.score += 1;
        setScore(g.score);
        if (g.score >= WIN_SCORE) {
          end(true);
          return;
        }
        g.step = Math.max(MIN_STEP, g.step - SPEED_UP);
        g.food = randomFree(g.snake, g.cols, g.rows);
      } else {
        g.snake.pop();
      }
    }

    function loop(time: number) {
      if (g.status !== "playing") return;
      if (g.last === 0) g.last = time;
      const dt = Math.min(time - g.last, 250);
      g.last = time;
      g.acc += dt;
      while (g.acc >= g.step && g.status === "playing") {
        g.acc -= g.step;
        tick();
      }
      draw();
      if (g.status === "playing") g.raf = requestAnimationFrame(loop);
    }

    function start() {
      fitGrid();
      const mx = Math.floor(g.cols / 2);
      const my = Math.floor(g.rows / 2);
      // Five long, so it spells SNAKE from the start.
      g.snake = [0, 1, 2, 3, 4].map((k) => ({ x: mx - k, y: my }));
      g.dir = { x: 1, y: 0 };
      g.queue = [];
      g.food = randomFree(g.snake, g.cols, g.rows);
      g.step = START_STEP;
      g.acc = 0;
      g.last = 0;
      g.score = 0;
      g.status = "playing";
      gameState.setPlaying(true);
      setScore(0);
      setNewBest(false);
      setStatus("playing");
      cancelAnimationFrame(g.raf);
      g.raf = requestAnimationFrame(loop);
    }

    function turn(d: Pt) {
      if (g.status !== "playing") return;
      const last = g.queue[g.queue.length - 1] ?? g.dir;
      if (d.x === -last.x && d.y === -last.y) return; // can't reverse into itself
      if (d.x === last.x && d.y === last.y) return;
      if (g.queue.length < 3) g.queue.push(d);
    }

    startRef.current = start;
    turnRef.current = turn;

    const onKey = (e: KeyboardEvent) => {
      if (g.status !== "playing") return;
      const d = KEY_DIRS[e.key] ?? KEY_DIRS[e.key.toLowerCase()];
      if (!d) return;
      e.preventDefault(); // don't scroll the page while playing
      turn(d);
    };

    // Pause when the tab is hidden.
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(g.raf);
      } else if (g.status === "playing") {
        g.last = 0;
        g.raf = requestAnimationFrame(loop);
      }
    };

    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    const resize = new ResizeObserver(draw);
    resize.observe(canvas);
    draw();

    return () => {
      gameState.setPlaying(false);
      cancelAnimationFrame(g.raf);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
      resize.disconnect();
    };
  }, []);

  // Swipe to steer on touch screens.
  const onPointerDown = (e: ReactPointerEvent) => {
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: ReactPointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) turnRef.current({ x: Math.sign(dx), y: 0 });
    else turnRef.current({ x: 0, y: Math.sign(dy) });
  };

  // Text in the game scales with the board: cqmin = 1% of the board's shorter
  // side, cqw = 1% of its width. The board also resets Tailwind's spacing.
  const button =
    "cursor-pointer border-0 bg-transparent px-[2cqmin] py-[1cqmin] font-pixel font-bold uppercase leading-none text-black hover:text-pink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black";

  return (
    <div
      className={`relative size-full select-none border-l border-t border-[#bdbdbd] bg-sunny shadow-[3px_3px_0_#e6dc2c] [--spacing:0.25rem] [container-type:size] md:border-0 md:shadow-none ${
        status === "playing" ? "touch-none" : "touch-manipulation"
      }`}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
    >
      <canvas ref={canvasRef} className="absolute inset-0 block size-full" aria-hidden="true" />

      {status === "playing" && (
        <div
          className="pointer-events-none absolute inset-x-[4cqmin] top-[3.2cqmin] flex justify-between font-pixel text-[3.2cqmin] uppercase"
          aria-live="polite"
        >
          <span>
            mail {score}/{WIN_SCORE}
          </span>
          <span>best {best}</span>
        </div>
      )}

      {status !== "playing" && (
        <div className="absolute inset-[1.5%] flex items-center justify-center bg-[#fff63e]/85">
          <p
            className="absolute left-[16cqw] top-1/2 hidden -translate-y-1/2 flex-col font-pixel text-[8cqmin] leading-[1.15] md:flex"
            aria-hidden="true"
          >
            {"SNAKE".split("").map((l, i) => (
              <span key={i}>{l}</span>
            ))}
          </p>
          <div className="flex max-w-[86cqw] flex-col items-center gap-[3cqmin] text-center">
            {status === "won" && (
              <p className="font-pixel text-[6cqmin] uppercase leading-none text-[#e5249a]">you&apos;ve got mail!</p>
            )}
            {(status === "over" || status === "won") && (
              <div className="flex max-w-[70cqw] flex-col items-center gap-[1.5cqmin]">
                <p className="font-pixel text-[3.8cqmin] leading-[1.2]">{line}</p>
                <p className="font-pixel text-[3.4cqmin] uppercase">
                  score {score}
                  {newBest && <span className="text-[#e5249a]"> · new best!</span>}
                </p>
              </div>
            )}
            {/* Won: the reward is a real letter to send. */}
            {status === "won" && (
              <a
                href={MAILTO}
                data-cursor="send"
                className="inline-flex items-center gap-[1.2cqmin] bg-pink px-[3cqmin] py-[1.2cqmin] text-[3.6cqmin] leading-none transition-transform hover:-rotate-2 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
              >
                send me a real one
                <span aria-hidden="true">✉</span>
              </a>
            )}
            <button
              type="button"
              className={`${button} ${status === "ready" ? "text-[13cqw] md:text-[7.5cqw]" : "text-[8cqw] md:text-[4cqw]"}`}
              onClick={() => startRef.current()}
            >
              {status === "ready" ? "Play" : "Play again"}
            </button>
            <p className="font-pixel text-[3.6cqmin] leading-[1.4] [text-wrap:balance] md:text-[3cqmin]">catch {WIN_SCORE} letters to win · arrow keys or swipe</p>
          </div>
        </div>
      )}
    </div>
  );
}