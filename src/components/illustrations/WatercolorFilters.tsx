import React, { useEffect, useRef } from 'react';

/**
 * Advanced Professional 3D Clay-Watercolor & Specular Volume SVG Filter Bank:
 * - #clay-3d: True 3D volumetric bevel, inner ambient occlusion, and soft specular lighting (`feSpecularLighting`)
 *   that turns 2D SVG paths into tactile 3D clay-gouache sculpted toys and furniture!
 * - #wc-paint: Soft wet-on-wet watercolor pigment bleed and paper granulation
 * - #wc-soft: Gentle organic brush edge with 3D volume highlight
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
          1. TRUE 3D CLAY-GOUACHE VOLUMETRIC SHADER (#wc-soft)
          Combines subtle organic watercolor edge with 3D inner specular lighting and soft drop depth
          so every asset (toys, baskets, bookshelves, groceries, Zumi, spaceship) looks like a 3D sculpted figure!
        */}
        <filter id="wc-soft" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
          {/* Subtle organic brush contour */}
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.045"
            numOctaves="2"
            seed="11"
            result="brushNoise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="brushNoise"
            scale="1.8"
            xChannelSelector="R"
            yChannelSelector="G"
            result="displaced"
          />

          {/* Extract alpha and blur it to create a 3D height-map dome for each shape */}
          <feGaussianBlur in="displaced" stdDeviation="3.2" result="blurAlpha" />

          {/* 3D Top-Left Warm Studio Specular Lighting */}
          <feSpecularLighting
            in="blurAlpha"
            surfaceScale="4.5"
            specularConstant="0.55"
            specularExponent="22"
            lightingColor="#FFFDF5"
            result="specOut"
          >
            <fePointLight x="-80" y="-120" z="180" />
          </feSpecularLighting>

          {/* Clip 3D Specular Highlight strictly inside the object's alpha mask */}
          <feComposite in="specOut" in2="displaced" operator="in" result="specClipped" />

          {/* Blend the 3D Specular Highlight softly over the painted object */}
          <feComposite
            in="displaced"
            in2="specClipped"
            operator="arithmetic"
            k1="0"
            k2="1"
            k3="0.45"
            k4="0"
            result="lit3DObject"
          />

          {/* Soft 3D Contact Depth Shadow */}
          <feDropShadow
            in="lit3DObject"
            dx="0"
            dy="3.5"
            stdDeviation="2.5"
            floodColor="#2A1B2E"
            floodOpacity="0.28"
          />
        </filter>

        {/*
          2. Authentic Watercolor Pigment Wash Filter (#wc-paint)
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
            scale="6.5"
            xChannelSelector="R"
            yChannelSelector="G"
            result="displaced"
          />
          <feGaussianBlur in="displaced" stdDeviation="0.55" result="blurred" />
        </filter>

        {/*
          3. Cold-Press 300gsm Arches Watercolor Paper Surface Texture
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
            surfaceScale="1.35"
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
 * Authentic Fibrous Recycled Oatmeal Sketch Paper Grain Overlay
 * Gently unifies every screen, sprite, and UI card onto one real sketchbook page.
 */
export const PaperTextureOverlay: React.FC = () => {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden opacity-[0.22] mix-blend-multiply"
      aria-hidden="true"
      style={{
        backgroundImage: `url('/assets/sketch-paper-tile.jpg')`,
        backgroundSize: '360px 360px',
        backgroundRepeat: 'repeat',
      }}
    />
  );
};

interface WatercolorWashCanvasProps {
  variant: 'space-night' | 'nursery-room';
  className?: string;
}

/**
 * Procedural HTML5 Canvas Watercolor Wet-on-Wet Wash & Splatter Renderer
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

    let seed = variant === 'space-night' ? 1337 : 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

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

        if (l === layers - 1) {
          ctx.strokeStyle = edgeColor;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        ctx.restore();
      }
    };

    if (variant === 'space-night') {
      drawWetBlotch(95, 110, 175, 130, 'rgba(88, 66, 138, 0.14)', 'rgba(130, 102, 188, 0.12)', 6);
      drawWetBlotch(340, 190, 180, 145, 'rgba(48, 86, 128, 0.15)', 'rgba(88, 138, 182, 0.12)', 6);
      drawWetBlotch(210, 310, 195, 150, 'rgba(128, 76, 122, 0.11)', 'rgba(182, 118, 165, 0.10)', 5);
      drawWetBlotch(120, 490, 185, 135, 'rgba(56, 98, 118, 0.13)', 'rgba(98, 156, 172, 0.11)', 5);
      drawWetBlotch(320, 520, 170, 130, 'rgba(138, 92, 118, 0.12)', 'rgba(202, 142, 165, 0.10)', 5);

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
      drawWetBlotch(110, 75, 145, 70, 'rgba(246, 212, 168, 0.16)', 'rgba(226, 178, 128, 0.14)', 5);
      drawWetBlotch(310, 80, 140, 65, 'rgba(228, 192, 218, 0.15)', 'rgba(198, 156, 188, 0.13)', 5);
      drawWetBlotch(220, 290, 190, 95, 'rgba(218, 172, 132, 0.13)', 'rgba(188, 138, 96, 0.12)', 5);
      drawWetBlotch(140, 420, 160, 80, 'rgba(236, 186, 192, 0.12)', 'rgba(208, 148, 158, 0.11)', 4);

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
