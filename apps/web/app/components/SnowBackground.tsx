"use client";

import { useEffect, useRef } from "react";

type Flake = {
  /** Position as a fraction of the viewport, so a resize never makes them jump. */
  x: number;
  y: number;
  /** Depth: 0 is far away (small, slow, faint), 1 is close (big, fast, bright). */
  z: number;
  /** Side-to-side sway: size in px, speed, and where in the swing it starts. */
  sway: number;
  swaySpeed: number;
  phase: number;
};

const TINT = "238, 244, 255";
const SPRITE = 48;

// One soft round dot, drawn once and stamped for every flake: much cheaper than gradients per frame.
function makeSprite(): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = SPRITE;
  const g = sprite.getContext("2d")!;
  const gradient = g.createRadialGradient(SPRITE / 2, SPRITE / 2, 0, SPRITE / 2, SPRITE / 2, SPRITE / 2);
  gradient.addColorStop(0, `rgba(${TINT}, 1)`);
  gradient.addColorStop(0.35, `rgba(${TINT}, 0.85)`);
  gradient.addColorStop(1, `rgba(${TINT}, 0)`);
  g.fillStyle = gradient;
  g.fillRect(0, 0, SPRITE, SPRITE);
  return sprite;
}

const newFlake = (randomY: boolean): Flake => ({
  x: Math.random(),
  y: randomY ? Math.random() : -0.05,
  // Squared so most flakes are far away and only a few are big and close.
  z: Math.random() ** 2,
  sway: 8 + Math.random() * 30,
  swaySpeed: 0.3 + Math.random() * 0.7,
  phase: Math.random() * Math.PI * 2,
});

// Falling snow behind the page content. Three depths of flakes, a slow wind that comes and goes, and a
// gentle sway on each flake. It scrolls with the page (the canvas is viewport-sized, the flakes are offset
// by the scroll position), never catches clicks, and stands still when the visitor asked for less motion. Put it first inside an element with `isolate`, so it sits above
// the page background but below everything else.
export function SnowBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const sprite = makeSprite();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const flakes: Flake[] = [];
    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;
    let last = 0;

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      // Density follows the screen size: sparse on a phone, fuller on a desktop.
      const target = Math.round(Math.min(Math.max((width * height) / 9000, 60), 200));
      while (flakes.length < target) flakes.push(newFlake(true));
      flakes.length = Math.min(flakes.length, target);
    }

    function draw(time: number) {
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.clearRect(0, 0, width, height);
      const scroll = window.scrollY;
      for (const f of flakes) {
        const size = 3 + f.z * 9;
        const px = f.x * width + Math.sin(time * f.swaySpeed + f.phase) * f.sway;
        // The snow belongs to the page: scrolling moves every flake by exactly as much as the content moves.
        // The field repeats every screen height, so it never runs out however long the page is.
        const py = (((f.y * height - scroll) % height) + height) % height;
        ctx!.globalAlpha = 0.2 + f.z * 0.6;
        ctx!.drawImage(sprite, px - size / 2, py - size / 2, size, size);
        // A flake on the seam is also drawn on the other side, so none pops in or out at the edge.
        if (py < size) ctx!.drawImage(sprite, px - size / 2, py + height - size / 2, size, size);
        else if (py > height - size) ctx!.drawImage(sprite, px - size / 2, py - height - size / 2, size, size);
      }
    }

    function tick(now: number) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const time = now / 1000;
      // The wind: two slow waves added together, so it rises and fades instead of blowing steadily.
      const wind = Math.sin(time * 0.17) * 14 + Math.sin(time * 0.41) * 7 + 6;
      for (const f of flakes) {
        f.y += ((14 + f.z * 70) * dt) / height;
        f.x += (wind * (0.3 + f.z) * dt) / width;
        if (f.y > 1) f.y -= 1;
        if (f.x > 1.05) f.x -= 1.1;
        else if (f.x < -0.05) f.x += 1.1;
      }
      draw(time);
      frame = requestAnimationFrame(tick);
    }

    resize();
    window.addEventListener("resize", resize);
    if (reduced) {
      // No animation, but the snow still has to follow the page when it scrolls.
      const redraw = () => draw(0);
      redraw();
      window.addEventListener("scroll", redraw, { passive: true });
      window.addEventListener("resize", redraw);
      return () => {
        window.removeEventListener("scroll", redraw);
        window.removeEventListener("resize", redraw);
        window.removeEventListener("resize", resize);
      };
    } else {
      frame = requestAnimationFrame((now) => {
        last = now;
        tick(now);
      });
    }
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />;
}
