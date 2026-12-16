import React, { useEffect, useRef } from 'react';

interface Streak {
  x: number;
  width: number;
  height: number;
  speed: number;
  alpha: number;
  phase: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

export const InteractiveGrid: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const mouse = { x: -1000, y: -1000 };

    const spacing = 48;
    const radius = 160;

    // Vertical light streaks from top
    const streaks: Streak[] = Array.from({ length: 18 }, (_, i) => ({
      x: (i / 18) * width + (Math.random() - 0.5) * 80,
      width: 40 + Math.random() * 110,
      height: 180 + Math.random() * 340,
      speed: 0.008 + Math.random() * 0.015,
      alpha: 0.03 + Math.random() * 0.08,
      phase: Math.random() * Math.PI * 2,
    }));

    // Floating sparks/particles
    const sparks: Spark[] = Array.from({ length: 45 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -0.25 - Math.random() * 0.55,
      size: 0.8 + Math.random() * 1.6,
      alpha: 0.15 + Math.random() * 0.5,
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    const handleMouseLeave = () => {
      mouse.x = -1000;
      mouse.y = -1000;
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseleave', handleMouseLeave);

    let time = 0;

    const draw = () => {
      time += 1;
      ctx.clearRect(0, 0, width, height);

      // 1. Top atmospheric cyan glow
      const topGlow = ctx.createLinearGradient(0, 0, 0, height * 0.45);
      topGlow.addColorStop(0, 'rgba(0, 229, 255, 0.12)');
      topGlow.addColorStop(0.5, 'rgba(0, 229, 255, 0.03)');
      topGlow.addColorStop(1, 'rgba(0, 229, 255, 0)');
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, width, height * 0.45);

      // 2. Bottom-right subtle corner glow
      const cornerGlow = ctx.createRadialGradient(
        width * 0.92,
        height * 0.95,
        10,
        width * 0.92,
        height * 0.95,
        Math.max(width, height) * 0.35
      );
      cornerGlow.addColorStop(0, 'rgba(0, 229, 255, 0.10)');
      cornerGlow.addColorStop(1, 'rgba(0, 229, 255, 0)');
      ctx.fillStyle = cornerGlow;
      ctx.fillRect(0, 0, width, height);

      // 3. Animated vertical light streaks
      for (const s of streaks) {
        const pulse = 0.65 + 0.35 * Math.sin(time * s.speed + s.phase);
        const driftX = s.x + Math.sin(time * s.speed * 0.5 + s.phase) * 18;
        const grad = ctx.createLinearGradient(0, 0, 0, s.height);
        grad.addColorStop(0, `rgba(0, 229, 255, ${s.alpha * pulse})`);
        grad.addColorStop(1, 'rgba(0, 229, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(driftX - s.width / 2, 0, s.width, s.height);
      }

      // 4. Floating sparks
      for (const sp of sparks) {
        sp.x += sp.vx;
        sp.y += sp.vy;
        if (sp.y < -10) {
          sp.y = height + 10;
          sp.x = Math.random() * width;
        }
        if (sp.x < -10) sp.x = width + 10;
        if (sp.x > width + 10) sp.x = -10;

        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(sp.x - sp.vx * 6, sp.y - sp.vy * 8);
        ctx.strokeStyle = `rgba(0, 229, 255, ${sp.alpha})`;
        ctx.lineWidth = sp.size;
        ctx.stroke();
      }

      // 5. Subtle interactive grid
      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;

      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const baseX = i * spacing;
          const baseY = j * spacing;

          const dx = mouse.x - baseX;
          const dy = mouse.y - baseY;
          const dist = Math.sqrt(dx * dx + dy * dy);

          let x = baseX;
          let y = baseY;
          let alpha = 0.08;
          let pointSize = 1.0;

          if (dist < radius) {
            const force = 1 - dist / radius;
            const push = force * 9;
            const angle = Math.atan2(dy, dx);
            x -= Math.cos(angle) * push;
            y -= Math.sin(angle) * push;
            alpha = 0.08 + force * 0.55;
            pointSize = 1.0 + force * 1.8;

            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.strokeStyle = `rgba(0, 229, 255, ${force * 0.16})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }

          ctx.beginPath();
          ctx.arc(x, y, pointSize, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(0, 229, 255, ${alpha})`;
          ctx.fill();
        }
      }

      // 6. Subtle HUD edge tick marks
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.25)';
      ctx.lineWidth = 1;
      const tick = 10;
      const positions = [0.25, 0.5, 0.75];
      for (const p of positions) {
        // Top & Bottom
        ctx.beginPath();
        ctx.moveTo(width * p, 0);
        ctx.lineTo(width * p, tick);
        ctx.moveTo(width * p, height);
        ctx.lineTo(width * p, height - tick);
        // Left & Right
        ctx.moveTo(0, height * p);
        ctx.lineTo(tick, height * p);
        ctx.moveTo(width, height * p);
        ctx.lineTo(width - tick, height * p);
        ctx.stroke();
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0"
      aria-hidden="true"
    />
  );
};
