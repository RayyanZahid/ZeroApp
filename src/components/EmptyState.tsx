"use client";

import { useEffect, useRef, useImperativeHandle, forwardRef } from "react";
import { motion } from "framer-motion";

interface Particle {
  x: number; y: number; vx: number; vy: number;
  baseVx: number; baseVy: number;
  size: number; opacity: number;
}

export interface EmptyStateHandle {
  scatter: (cx: number, cy: number) => void;
}

const EmptyState = forwardRef<EmptyStateHandle, { hasTools: boolean }>(
  function EmptyState({ hasTools }, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const particles = useRef<Particle[]>([]);
    const animRef = useRef<number>(0);

    useImperativeHandle(ref, () => ({
      scatter(cx: number, cy: number) {
        for (const p of particles.current) {
          const dx = p.x - cx;
          const dy = p.y - cy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 250 && dist > 0) {
            const force = (250 - dist) / 250;
            p.vx += (dx / dist) * force * 3;
            p.vy += (dy / dist) * force * 3;
          }
        }
      },
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
      resize();
      window.addEventListener("resize", resize);

      if (particles.current.length === 0) {
        for (let i = 0; i < 50; i++) {
          const vx = (Math.random() - 0.5) * 0.3;
          const vy = (Math.random() - 0.5) * 0.3;
          particles.current.push({
            x: Math.random() * canvas.width, y: Math.random() * canvas.height,
            vx, vy, baseVx: vx, baseVy: vy,
            size: Math.random() * 1.5 + 0.5, opacity: Math.random() * 0.06 + 0.02,
          });
        }
      }

      const animate = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const p of particles.current) {
          // Physics damping: ease back to base velocity
          p.vx += (p.baseVx - p.vx) * 0.02;
          p.vy += (p.baseVy - p.vy) * 0.02;
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0) p.x = canvas.width;
          if (p.x > canvas.width) p.x = 0;
          if (p.y < 0) p.y = canvas.height;
          if (p.y > canvas.height) p.y = 0;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(99, 102, 241, ${p.opacity})`;
          ctx.fill();
        }
        animRef.current = requestAnimationFrame(animate);
      };
      animate();

      return () => { window.removeEventListener("resize", resize); cancelAnimationFrame(animRef.current); };
    }, []);

    return (
      <>
        <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-0" />
        <div className="fixed inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
          {hasTools ? (
            <motion.h1 key="wm" className="text-[120px] font-extralight tracking-tight text-white/[0.04] select-none"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }}>
              zero
            </motion.h1>
          ) : (
            <>
              <motion.h1 key="t" className="text-6xl font-extralight tracking-tight text-white/90 select-none"
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}>
                zero
              </motion.h1>
              <motion.p key="s" className="text-white/25 text-sm font-light mt-3 select-none"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.3 }}>
                type anything — tools appear
              </motion.p>
            </>
          )}
        </div>
      </>
    );
  }
);

export default EmptyState;
