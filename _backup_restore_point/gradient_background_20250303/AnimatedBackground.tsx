import React from "react";
import { motion } from "framer-motion";

interface AnimatedBackgroundProps {
  children: React.ReactNode;
  /** Cor da plataforma para combinar o background (ex: #E50914 Netflix) */
  brandColor?: string | null;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = hex.match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
  return m ? { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) } : null;
}

export default function AnimatedBackground({ children, brandColor }: AnimatedBackgroundProps) {
  const rgb = brandColor ? hexToRgb(brandColor) : null;
  const glowColor = rgb ? `rgba(${rgb.r},${rgb.g},${rgb.b},0.2)` : undefined;
  const glowColor2 = rgb ? `rgba(${rgb.r},${rgb.g},${rgb.b},0.15)` : undefined;

  return (
    <div className="relative w-full min-w-[100vw] min-h-screen overflow-hidden bg-[#0a0a0f]">
      {/* Animated Gradient Base — usa brandColor quando filtro por plataforma */}
      <div
        className={`absolute inset-0 min-w-[100vw] min-h-full animate-gradient bg-no-repeat bg-[#0a0a0f] ${!brandColor ? "bg-cinema" : ""}`}
        style={
          brandColor && rgb
            ? {
                backgroundImage: `
                  radial-gradient(circle at 60% 40%, ${glowColor}, transparent 40%),
                  linear-gradient(135deg, #0a0a0f, #0f0f18, #141420, ${glowColor2}, #0a0a0f)
                `,
                backgroundSize: "400% 400%",
              }
            : undefined
        }
      />

      {/* Moving Light Effects — blur max 20px (TV Box safe) */}
      <motion.div
        className="absolute w-[800px] h-[800px] rounded-full pointer-events-none"
        style={{ backgroundColor: glowColor ?? "rgba(247, 37, 133, 0.2)", filter: "blur(20px)" }}
        animate={{
          x: ["-20%", "40%", "-20%"],
          y: ["-10%", "30%", "-10%"],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      <motion.div
        className="absolute w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{ backgroundColor: glowColor2 ?? "rgba(124, 58, 237, 0.2)", filter: "blur(20px)" }}
        animate={{
          x: ["30%", "-30%", "30%"],
          y: ["20%", "-20%", "20%"],
        }}
        transition={{
          duration: 22,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Page Content */}
      {children}
    </div>
  );
}
