import React from 'react';

/**
 * Inline data-URI SVG displacement maps (neutral #808080 center, strongest red->blue
 * gradient at edges) for real edge refraction in Chromium / Android WebView.
 */
const DISPLACEMENT_MAP_X =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 100' preserveAspectRatio='none'%3E%3Cdefs%3E%3ClinearGradient id='gx' x1='0%25' y1='0%25' x2='100%25' y2='0%25'%3E%3Cstop offset='0%25' stop-color='%23ff8080'/%3E%3Cstop offset='16%25' stop-color='%23808080'/%3E%3Cstop offset='84%25' stop-color='%23808080'/%3E%3Cstop offset='100%25' stop-color='%230080ff'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='200' height='100' fill='url(%23gx)'/%3E%3C/svg%3E";

const DISPLACEMENT_MAP_Y =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 100' preserveAspectRatio='none'%3E%3Cdefs%3E%3ClinearGradient id='gy' x1='0%25' y1='0%25' x2='0%25' y2='100%25'%3E%3Cstop offset='0%25' stop-color='%2380ff80'/%3E%3Cstop offset='22%25' stop-color='%23808080'/%3E%3Cstop offset='78%25' stop-color='%23808080'/%3E%3Cstop offset='100%25' stop-color='%238000ff'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='200' height='100' fill='url(%23gy)'/%3E%3C/svg%3E";

export const LiquidRefractionDefs: React.FC = () => (
  <svg
    aria-hidden="true"
    width="0"
    height="0"
    style={{
      position: 'fixed',
      width: 0,
      height: 0,
      overflow: 'hidden',
      pointerEvents: 'none',
    }}
  >
    <defs>
      {/* Real iOS 26 Liquid Glass refraction filter with RGB chromatic aberration */}
      <filter
        id="liquid"
        x="-18%"
        y="-28%"
        width="136%"
        height="156%"
        colorInterpolationFilters="sRGB"
      >
        <feImage
          href={DISPLACEMENT_MAP_X}
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          result="mapX"
        />
        <feImage
          href={DISPLACEMENT_MAP_Y}
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          result="mapY"
        />

        {/* Combine X (R channel) + Y (G channel) with neutral center (0.5, 0.5) */}
        <feComposite
          in="mapX"
          in2="mapY"
          operator="arithmetic"
          k1="0"
          k2="1"
          k3="1"
          k4="-0.5"
          result="mapXY"
        />

        {/* Chromatic aberration: R=38, G=46, B=54 */}
        <feDisplacementMap
          in="SourceGraphic"
          in2="mapXY"
          scale="38"
          xChannelSelector="R"
          yChannelSelector="G"
          result="dispR"
        />
        <feColorMatrix
          in="dispR"
          type="matrix"
          values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
          result="chR"
        />

        <feDisplacementMap
          in="SourceGraphic"
          in2="mapXY"
          scale="46"
          xChannelSelector="R"
          yChannelSelector="G"
          result="dispG"
        />
        <feColorMatrix
          in="dispG"
          type="matrix"
          values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
          result="chG"
        />

        <feDisplacementMap
          in="SourceGraphic"
          in2="mapXY"
          scale="54"
          xChannelSelector="R"
          yChannelSelector="G"
          result="dispB"
        />
        <feColorMatrix
          in="dispB"
          type="matrix"
          values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
          result="chB"
        />

        <feBlend in="chR" in2="chG" mode="screen" result="chRG" />
        <feBlend in="chRG" in2="chB" mode="screen" result="refracted" />
      </filter>

      {/* Keep legacy alias pointing to identical physics so existing references stay crisp */}
      <filter
        id="liquid-glass-refract"
        x="-18%"
        y="-28%"
        width="136%"
        height="156%"
        colorInterpolationFilters="sRGB"
      >
        <feImage
          href={DISPLACEMENT_MAP_X}
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          result="lMapX"
        />
        <feImage
          href={DISPLACEMENT_MAP_Y}
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          result="lMapY"
        />
        <feComposite
          in="lMapX"
          in2="lMapY"
          operator="arithmetic"
          k1="0"
          k2="1"
          k3="1"
          k4="-0.5"
          result="lMapXY"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="lMapXY"
          scale="38"
          xChannelSelector="R"
          yChannelSelector="G"
          result="lDispR"
        />
        <feColorMatrix
          in="lDispR"
          type="matrix"
          values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
          result="lChR"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="lMapXY"
          scale="46"
          xChannelSelector="R"
          yChannelSelector="G"
          result="lDispG"
        />
        <feColorMatrix
          in="lDispG"
          type="matrix"
          values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
          result="lChG"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="lMapXY"
          scale="54"
          xChannelSelector="R"
          yChannelSelector="G"
          result="lDispB"
        />
        <feColorMatrix
          in="lDispB"
          type="matrix"
          values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
          result="lChB"
        />
        <feBlend in="lChR" in2="lChG" mode="screen" result="lChRG" />
        <feBlend in="lChRG" in2="lChB" mode="screen" />
      </filter>
    </defs>
  </svg>
);
