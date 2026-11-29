'use client';

import { useEffect, useRef } from 'react';

interface ConfettiBurstProps {
  intensity?: 'small' | 'first';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vr: number;
  alpha: number;
}

const COLORS = ['#d2ac5a', '#b08d3c', '#6fb08f', '#1f4d3a', '#efece4'];

export function ConfettiBurst({ intensity = 'small' }: ConfettiBurstProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const count = intensity === 'first' ? 110 : 48;
    const durationMs = intensity === 'first' ? 3600 : 2300;
    const particles: Particle[] = [];

    function spawnBurst(originX: number, originY: number, amount: number) {
      for (let i = 0; i < amount; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.45;
        const speed = (intensity === 'first' ? 6 : 4.5) + Math.random() * 7.5;
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2,
          size: 4 + Math.random() * 5,
          color: COLORS[i % COLORS.length],
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.22,
          alpha: 1,
        });
      }
    }

    if (intensity === 'first') {
      spawnBurst(width * 0.28, height * 0.55, Math.floor(count * 0.45));
      spawnBurst(width * 0.72, height * 0.55, Math.floor(count * 0.45));
      spawnBurst(width * 0.5, height * 0.35, Math.ceil(count * 0.2));
    } else {
      spawnBurst(width * 0.5, height * 0.45, count);
    }

    const start = performance.now();
    let rafId = 0;

    function frame(now: number) {
      if (!ctx) return;
      const elapsed = now - start;
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.vy += 0.22;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vr;
        p.alpha = Math.max(0, 1 - elapsed / durationMs);

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        ctx.restore();
      }

      if (elapsed < durationMs) {
        rafId = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    }

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [intensity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[70] h-dvh w-screen"
    />
  );
}
