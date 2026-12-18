import { useEffect, useRef } from "react";

// Realistic P-QRS-T ECG beat shape on a 0..1 cycle
function ecgWaveform(t) {
  if (t > 0.12 && t < 0.2) {
    return -Math.sin(((t - 0.12) / 0.08) * Math.PI) * 8;
  }
  if (t >= 0.26 && t < 0.29) {
    return ((t - 0.26) / 0.03) * 10;
  }
  if (t >= 0.29 && t < 0.33) {
    const u = (t - 0.29) / 0.04;
    return u < 0.5 ? 10 - u * 120 : -50 + (u - 0.5) * 128;
  }
  if (t >= 0.33 && t < 0.36) {
    return 14 * (1 - (t - 0.33) / 0.03);
  }
  if (t >= 0.46 && t < 0.6) {
    return -Math.sin(((t - 0.46) / 0.14) * Math.PI) * 13;
  }
  return 0;
}

function LiveBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animationId;

    const pointer = {
      x: window.innerWidth * 0.5,
      y: window.innerHeight * 0.35,
      smoothX: window.innerWidth * 0.5,
      smoothY: window.innerHeight * 0.35,
      active: false,
    };

    const ripples = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();

    const handleMouseMove = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const handleMouseLeave = () => {
      pointer.active = false;
    };

    const handleClick = (e) => {
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: 10,
        alpha: 0.35,
      });
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseleave", handleMouseLeave);
    window.addEventListener("click", handleClick);

    let sweepX = 0;
    let breathPhase = 0;
    const beatWidth = 220;

    const render = () => {
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);

      // Smooth cursor easing
      pointer.smoothX += (pointer.x - pointer.smoothX) * 0.08;
      pointer.smoothY += (pointer.y - pointer.smoothY) * 0.08;

      // 1. Hospital ECG paper grid (26px minor, 130px major)
      const minor = 26;
      const major = 130;
      ctx.lineWidth = 1;

      ctx.strokeStyle = "rgba(244, 114, 182, 0.09)";
      ctx.beginPath();
      for (let x = 0; x < width; x += minor) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 0; y < height; y += minor) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      ctx.strokeStyle = "rgba(236, 72, 153, 0.14)";
      ctx.beginPath();
      for (let x = 0; x < width; x += major) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 0; y < height; y += major) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // 2. Cursor-responsive clinical glow + grid intersection highlights
      if (pointer.active) {
        const glow = ctx.createRadialGradient(
          pointer.smoothX,
          pointer.smoothY,
          8,
          pointer.smoothX,
          pointer.smoothY,
          190
        );
        glow.addColorStop(0, "rgba(244, 114, 182, 0.22)");
        glow.addColorStop(0.5, "rgba(251, 207, 232, 0.12)");
        glow.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pointer.smoothX, pointer.smoothY, 190, 0, Math.PI * 2);
        ctx.fill();

        // Highlight nearby ECG grid crosses near cursor
        const startX = Math.floor((pointer.smoothX - 160) / minor) * minor;
        const endX = pointer.smoothX + 160;
        const startY = Math.floor((pointer.smoothY - 160) / minor) * minor;
        const endY = pointer.smoothY + 160;

        for (let gx = startX; gx <= endX; gx += minor) {
          for (let gy = startY; gy <= endY; gy += minor) {
            const dist = Math.hypot(gx - pointer.smoothX, gy - pointer.smoothY);
            if (dist < 150) {
              const strength = 1 - dist / 150;
              ctx.fillStyle = `rgba(219, 39, 119, ${strength * 0.35})`;
              ctx.beginPath();
              ctx.arc(gx, gy, 1.5 + strength * 2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      // 3. Expanding click ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += 3.2;
        rp.alpha *= 0.96;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(236, 72, 153, ${rp.alpha})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        if (rp.alpha < 0.02) ripples.splice(i, 1);
      }

      // 4. Breathing recovery rings anchored near cursor (or top-right when idle)
      breathPhase += 0.014;
      const ringCenterX = pointer.active ? pointer.smoothX : width * 0.85;
      const ringCenterY = pointer.active ? pointer.smoothY : height * 0.25;
      for (let r = 0; r < 2; r++) {
        const progress = (breathPhase * 0.35 + r / 2) % 1;
        const radius = 22 + progress * 120;
        const alpha = (1 - progress) * 0.18;
        ctx.beginPath();
        ctx.arc(ringCenterX, ringCenterY, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(236, 72, 153, ${alpha})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // 5. Dual-channel live ECG heartbeat trace that reacts subtly to cursor Y proximity
      sweepX = (sweepX + 1.8) % width;
      const channels = [
        { y: height * 0.36, color: "236, 72, 153", scale: 0.72, offset: 0 },
        { y: height * 0.76, color: "219, 39, 119", scale: 1.0, offset: 90 },
      ];

      channels.forEach((ch) => {
        const trailLen = 360;
        for (let i = 0; i < trailLen; i += 3) {
          const px = (sweepX - i + width) % width;
          const prevPx = (sweepX - i - 3 + width) % width;
          if (px < prevPx) continue;

          const boost =
            pointer.active && Math.abs(px - pointer.smoothX) < 120 && Math.abs(ch.y - pointer.smoothY) < 120
              ? 1.35
              : 1.0;

          const alpha = (1 - i / trailLen) * 0.35;
          const y1 = ch.y + ecgWaveform(((prevPx + ch.offset) % beatWidth) / beatWidth) * ch.scale * boost;
          const y2 = ch.y + ecgWaveform(((px + ch.offset) % beatWidth) / beatWidth) * ch.scale * boost;

          ctx.beginPath();
          ctx.strokeStyle = `rgba(${ch.color}, ${alpha})`;
          ctx.lineWidth = 2.2;
          ctx.moveTo(prevPx, y1);
          ctx.lineTo(px, y2);
          ctx.stroke();
        }

        const headY = ch.y + ecgWaveform(((sweepX + ch.offset) % beatWidth) / beatWidth) * ch.scale;
        ctx.beginPath();
        ctx.arc(sweepX, headY, 4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${ch.color}, 0.55)`;
        ctx.fill();
      });

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("click", handleClick);
    };
  }, []);

  return (
    <div className="live-bg-wrapper" aria-hidden="true">
      <canvas ref={canvasRef} className="live-bg-canvas" />
    </div>
  );
}

export default LiveBackground;
