import React, { useEffect, useRef } from 'react';

/**
 * Advanced Professional Watercolor SVG Filter Bank:
 * Simulates real cold-press cotton watercolor paper, wet-on-wet pigment granulation,
 * darkened wet-edge pigment rings (cauliflower/backrun effect), and fountain-pen sepia linework.
 */
export const WatercolorFilters: React.FC = () => {
  return (
    <svg
      width="0"
      height="0"
      className="fixed pointer-events-none opacity-0"
      aria-hidden="true"
    >
      <defs>
        {/*
          1. Authentic Watercolor Pigment Wash Filter (#wc-paint):
          Combines organic paper displacement + soft pigment diffusion + subtle wet-edge darkening
        */}
        <filter id="wc-paint" x="-25%" y="-25%" width="150%" height="150%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.032"
            numOctaves="4"
            seed="19"
            result="paperNoise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="paperNoise"
            scale="7"
            xChannelSelector="R"
            yChannelSelector="G"
            result="displaced"
          />
          <feGaussianBlur in="displaced" stdDeviation="0.6" result="blurred" />
          {/* Granulation texture modulation */}
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.45"
            numOctaves="2"
            seed="5"
            result="grain"
          />
          <feColorMatrix
            in="grain"
            type="matrix"
            values="0 0 0 0 0.96
                    0 0 0 0 0.94
                    0 0 0 0 0.90
                    0 0 0 0.14 0"
            result="softGrain"
          />
          <feComposite in="softGrain" in2="blurred" operator="in" result="maskedGrain" />
          <feBlend in="blurred" in2="maskedGrain" mode="multiply" />
        </filter>

        {/*
          2. Professional Character & Object Watercolor Filter (#wc-soft):
          Organic brush edge + pigment paper bite without distorting facial expressions
        */}
        <filter id="wc-soft" x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.05"
            numOctaves="3"
            seed="11"
            result="brushNoise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="brushNoise"
            scale="2.4"
            xChannelSelector="R"
            yChannelSelector="G"
            result="organic"
          />
          <feGaussianBlur in="organic" stdDeviation="0.2" />
        </filter>

        {/*
          3. Fountain Pen & Sepia Colored-Pencil Linework Filter (#wc-pencil):
          Gives ink contours a natural hand-drawn tremor and variable paper bite
        */}
        <filter id="wc-pencil" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence
            type="turbulence"
            baseFrequency="0.075"
            numOctaves="2"
            seed="8"
            result="pencilTremor"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="pencilTremor"
            scale="1.45"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>

        {/*
          4. Cold-Press 300gsm Arches Watercolor Paper Surface Texture
        */}
        <filter id="wc-paper-texture" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.65"
            numOctaves="4"
            seed="33"
            result="cottonFibers"
          />
          <feDiffuseLighting
            in="cottonFibers"
            lightingColor="#FFFDF8"
            surfaceScale="1.45"
            result="litPaper"
          >
            <feDistantLight azimuth="42" elevation="60" />
          </feDiffuseLighting>
        </filter>
      </defs>
    </svg>
  );
};

/**
 * Cold-Press Cotton Paper Texture Overlay
 */
export const PaperTextureOverlay: React.FC = () => {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden opacity-[0.13] mix-blend-overlay"
      aria-hidden="true"
    >
      <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" filter="url(#wc-paper-texture)" />
      </svg>
    </div>
  );
};

interface WatercolorWashCanvasProps {
  variant: 'space-night' | 'nursery-room';
  className?: string;
}

/**
 * Procedural HTML5 Canvas Watercolor Wet-on-Wet Wash & Splatter Renderer
 * Paints multi-layered organic polygon pigment blooms (simulating Tyler Hobbs' wet watercolor bloom algorithm)
 * directly onto an HTML5 Canvas for authentic hand-painted depth.
 */
export const WatercolorWashCanvas: React.FC<WatercolorWashCanvasProps> = ({
  variant,
  className = 'pointer-events-none absolute inset-0 w-full h-full',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 440;
    const height = 720;
    canvas.width = width;
    canvas.height = height;

    ctx.clearRect(0, 0, width, height);

    // Deterministic pseudo-random generator so paintings are stable across renders
    let seed = variant === 'space-night' ? 1337 : 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Helper to draw an organic wet watercolor blotch with wet-edge ring
    const drawWetBlotch = (
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      color: string,
      edgeColor: string,
      layers: number = 5
    ) => {
      for (let l = 0; l < layers; l++) {
        ctx.save();
        ctx.beginPath();
        const points = 18;
        const scale = 0.72 + (l / layers) * 0.42;
        for (let i = 0; i <= points; i++) {
          const angle = (i / points) * Math.PI * 2;
          const wobble = 0.78 + rand() * 0.44;
          const px = cx + Math.cos(angle) * rx * scale * wobble;
          const py = cy + Math.sin(angle) * ry * scale * wobble;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();

        // Subtle wet-edge pigment ring on outer layer
        if (l === layers - 1) {
          ctx.strokeStyle = edgeColor;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        ctx.restore();
      }
    };

    if (variant === 'space-night') {
      // Deep Prussian Blue, Ultramarine Violet, Rose Madder & Raw Sienna night sky washes
      drawWetBlotch(95, 110, 175, 130, 'rgba(88, 66, 138, 0.14)', 'rgba(130, 102, 188, 0.12)', 6);
      drawWetBlotch(340, 190, 180, 145, 'rgba(48, 86, 128, 0.15)', 'rgba(88, 138, 182, 0.12)', 6);
      drawWetBlotch(210, 310, 195, 150, 'rgba(128, 76, 122, 0.11)', 'rgba(182, 118, 165, 0.10)', 5);
      drawWetBlotch(120, 490, 185, 135, 'rgba(56, 98, 118, 0.13)', 'rgba(98, 156, 172, 0.11)', 5);
      drawWetBlotch(320, 520, 170, 130, 'rgba(138, 92, 118, 0.12)', 'rgba(202, 142, 165, 0.10)', 5);

      // Fine White & Gold Gouache Toothbrush Splatters (Starfield Dust)
      for (let i = 0; i < 65; i++) {
        const sx = rand() * width;
        const sy = rand() * (height - 110);
        const sr = 0.6 + rand() * 1.9;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fillStyle =
          rand() > 0.35
            ? `rgba(255, 252, 242, ${0.28 + rand() * 0.55})`
            : `rgba(248, 212, 132, ${0.35 + rand() * 0.5})`;
        ctx.fill();
      }
    } else {
      // Warm Nursery Room Washes: Yellow Ochre, Rose Madder, Lavender & Sage washes
      drawWetBlotch(110, 75, 145, 70, 'rgba(246, 212, 168, 0.16)', 'rgba(226, 178, 128, 0.14)', 5);
      drawWetBlotch(310, 80, 140, 65, 'rgba(228, 192, 218, 0.15)', 'rgba(198, 156, 188, 0.13)', 5);
      drawWetBlotch(220, 290, 190, 95, 'rgba(218, 172, 132, 0.13)', 'rgba(188, 138, 96, 0.12)', 5);
      drawWetBlotch(140, 420, 160, 80, 'rgba(236, 186, 192, 0.12)', 'rgba(208, 148, 158, 0.11)', 4);

      // Subtle watercolor pigment speckles on paper
      for (let i = 0; i < 35; i++) {
        const sx = rand() * width;
        const sy = rand() * height;
        const sr = 0.8 + rand() * 2.1;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fillStyle =
          rand() > 0.5
            ? 'rgba(214, 158, 112, 0.16)'
            : 'rgba(218, 142, 162, 0.14)';
        ctx.fill();
      }
    }
  }, [variant]);

  return <canvas ref={canvasRef} className={className} />;
};
