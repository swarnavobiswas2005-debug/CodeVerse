import React, { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';

interface Packet {
  x: number;
  y: number;
  dx: number;
  dy: number;
  speed: number;
  length: number;
  isAccent: boolean;
  life: number;
  maxLife: number;
}

/**
 * Crisp orthographic blueprint grid + animated Manhattan-routed data packets.
 * Zero blobs, zero neon blur — pure precision engineering aesthetic.
 */
export const SignalCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const GRID = 64;
    let width = 0;
    let height = 0;
    let rafId = 0;
    let packets: Packet[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnPacket = (): Packet => {
      const horizontal = Math.random() > 0.38;
      const cols = Math.max(1, Math.floor(width / GRID));
      const rows = Math.max(1, Math.floor(height / GRID));
      const isAccent = Math.random() < 0.35;

      if (horizontal) {
        const y = Math.floor(Math.random() * rows) * GRID;
        const fromLeft = Math.random() > 0.5;
        return {
          x: fromLeft ? -40 : width + 40,
          y,
          dx: fromLeft ? 1 : -1,
          dy: 0,
          speed: 0.45 + Math.random() * 0.65,
          length: 60 + Math.random() * 80,
          isAccent,
          life: 0,
          maxLife: width + 200,
        };
      }
      const x = Math.floor(Math.random() * cols) * GRID;
      const fromTop = Math.random() > 0.5;
      return {
        x,
        y: fromTop ? -40 : height + 40,
        dx: 0,
        dy: fromTop ? 1 : -1,
        speed: 0.4 + Math.random() * 0.55,
        length: 48 + Math.random() * 64,
        isAccent,
        life: 0,
        maxLife: height + 200,
      };
    };

    resize();
    for (let i = 0; i < 6; i++) {
      const p = spawnPacket();
      p.x += p.dx * Math.random() * width * 0.6;
      p.y += p.dy * Math.random() * height * 0.6;
      packets.push(p);
    }

    const drawGrid = () => {
      const isDark = theme === 'dark';
      ctx.strokeStyle = isDark ? 'rgba(48, 48, 48, 0.22)' : 'rgba(200, 200, 200, 0.28)';
      ctx.lineWidth = 1;

      ctx.beginPath();
      for (let x = 0; x <= width; x += GRID) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
      }
      for (let y = 0; y <= height; y += GRID) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
      }
      ctx.stroke();
    };

    const frame = () => {
      ctx.clearRect(0, 0, width, height);
      drawGrid();

      if (!prefersReduced) {
        const isDark = theme === 'dark';
        packets.forEach((p, idx) => {
          p.x += p.dx * p.speed;
          p.y += p.dy * p.speed;
          p.life += p.speed;

          const tailX = p.x - p.dx * p.length;
          const tailY = p.y - p.dy * p.length;
          const grad = ctx.createLinearGradient(tailX, tailY, p.x, p.y);

          if (p.isAccent) {
            grad.addColorStop(0, 'rgba(255, 120, 73, 0)');
            grad.addColorStop(1, isDark ? 'rgba(255, 120, 73, 0.52)' : 'rgba(232, 93, 42, 0.45)');
          } else {
            grad.addColorStop(0, 'rgba(146, 146, 146, 0)');
            grad.addColorStop(1, isDark ? 'rgba(180, 180, 180, 0.25)' : 'rgba(100, 100, 100, 0.2)');
          }

          ctx.strokeStyle = grad;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          // Subtle leading pixel
          ctx.fillStyle = p.isAccent ? 'rgba(255, 120, 73, 0.7)' : isDark ? 'rgba(160, 160, 160, 0.4)' : 'rgba(100, 100, 100, 0.3)';
          ctx.fillRect(p.x - 1, p.y - 1, 2, 2);

          if (p.life > p.maxLife || p.x < -140 || p.x > width + 140 || p.y < -140 || p.y > height + 140) {
            packets[idx] = spawnPacket();
          }
        });
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    window.addEventListener('resize', resize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full"
    />
  );
};
