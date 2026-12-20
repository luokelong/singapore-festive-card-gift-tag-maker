import React from 'react';
import type { FestivalId } from '../types/print';
import type { ThemeVectorPalette } from '../data/festivals';

interface FestivalEmblemProps {
  festival: FestivalId;
  cx: number;
  cy: number;
  scale?: number;
  palette: ThemeVectorPalette;
  isInkSaver: boolean;
}

/**
 * Pure vector SVG festival emblems built strictly from flat primitives and inline
 * SVG attributes so preview and exported PDF remain 100% identical across viewers.
 * Coordinate system: centered at (0, 0) within roughly [-22..22, -22..22].
 */
export function FestivalEmblem({
  festival,
  cx,
  cy,
  scale = 1,
  palette,
  isInkSaver,
}: FestivalEmblemProps) {
  const primary = palette.emblemPrimary;
  const secondary = palette.emblemSecondary;
  const detail = palette.emblemDetail;

  return (
    <g transform={`translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) scale(${scale.toFixed(3)})`}>
      {festival === 'cny' ? (
        <g>
          {/* Hanging cord & ring */}
          <line
            x1={0}
            y1={-22}
            x2={0}
            y2={-16}
            stroke={secondary}
            strokeWidth={1.3}
            strokeLinecap="round"
          />
          <circle
            cx={0}
            cy={-14.5}
            r={2}
            fill="none"
            stroke={secondary}
            strokeWidth={1.1}
          />
          {/* Top cap */}
          <rect
            x={-6.5}
            y={-12.5}
            width={13}
            height={2.8}
            rx={1}
            fill={isInkSaver ? 'none' : secondary}
            stroke={primary}
            strokeWidth={1.1}
          />
          {/* Main lantern body */}
          <ellipse
            cx={0}
            cy={-1.5}
            rx={14.5}
            ry={10.5}
            fill={isInkSaver ? 'none' : primary}
            stroke={primary}
            strokeWidth={1.3}
          />
          {/* Inner curved ribs */}
          <ellipse
            cx={0}
            cy={-1.5}
            rx={7.5}
            ry={10.4}
            fill="none"
            stroke={isInkSaver ? primary : secondary}
            strokeWidth={0.95}
          />
          <line
            x1={0}
            y1={-11.8}
            x2={0}
            y2={8.8}
            stroke={isInkSaver ? primary : secondary}
            strokeWidth={0.85}
          />
          {/* Center auspicious diamond medallion */}
          <polygon
            points="0,-6.2 4.8,-1.5 0,3.2 -4.8,-1.5"
            fill={detail}
            stroke={isInkSaver ? primary : secondary}
            strokeWidth={1}
          />
          <circle
            cx={0}
            cy={-1.5}
            r={1.3}
            fill={primary}
          />
          {/* Bottom cap */}
          <rect
            x={-6}
            y={8.8}
            width={12}
            height={2.6}
            rx={1}
            fill={isInkSaver ? 'none' : secondary}
            stroke={primary}
            strokeWidth={1.1}
          />
          {/* Tassel knot & strands */}
          <circle
            cx={0}
            cy={13.4}
            r={1.6}
            fill={isInkSaver ? 'none' : secondary}
            stroke={primary}
            strokeWidth={0.95}
          />
          <line
            x1={0}
            y1={15}
            x2={0}
            y2={21.5}
            stroke={primary}
            strokeWidth={1.1}
            strokeLinecap="round"
          />
          <line
            x1={-2.6}
            y1={14.6}
            x2={-4}
            y2={20.2}
            stroke={secondary}
            strokeWidth={0.95}
            strokeLinecap="round"
          />
          <line
            x1={2.6}
            y1={14.6}
            x2={4}
            y2={20.2}
            stroke={secondary}
            strokeWidth={0.95}
            strokeLinecap="round"
          />
        </g>
      ) : festival === 'hari-raya' ? (
        <g>
          {/* Subtle crescent & eight-point star accents flanking woven ketupat */}
          {/* Top loop */}
          <path
            d="M -2.2 -13.5 C -2.2 -18.5, 2.2 -18.5, 2.2 -13.5"
            fill="none"
            stroke={secondary}
            strokeWidth={1.2}
            strokeLinecap="round"
          />
          {/* Woven ketupat diamond */}
          <polygon
            points="0,-13.5 13.5,0 0,13.5 -13.5,0"
            fill={isInkSaver ? 'none' : primary}
            stroke={primary}
            strokeWidth={1.35}
            strokeLinejoin="round"
          />
          {/* Diagonal weave lines */}
          <line
            x1={-6.75}
            y1={-6.75}
            x2={6.75}
            y2={6.75}
            stroke={isInkSaver ? primary : detail}
            strokeWidth={0.95}
          />
          <line
            x1={6.75}
            y1={-6.75}
            x2={-6.75}
            y2={6.75}
            stroke={isInkSaver ? primary : detail}
            strokeWidth={0.95}
          />
          <polygon
            points="0,-6.75 6.75,0 0,6.75 -6.75,0"
            fill={isInkSaver ? 'none' : secondary}
            stroke={isInkSaver ? primary : detail}
            strokeWidth={0.95}
          />
          {/* Bottom woven ribbon tails */}
          <path
            d="M -1.5 13.2 L -5.5 20.5 L -2.2 19.2 L -0.4 13.5"
            fill={isInkSaver ? 'none' : secondary}
            stroke={primary}
            strokeWidth={0.95}
            strokeLinejoin="round"
          />
          <path
            d="M 1.5 13.2 L 5.5 20.5 L 2.2 19.2 L 0.4 13.5"
            fill={isInkSaver ? 'none' : secondary}
            stroke={primary}
            strokeWidth={0.95}
            strokeLinejoin="round"
          />
          {/* Small flanking crescent left & star right */}
          <path
            d="M -17.2 -10.5 A 4.2 4.2 0 1 0 -17.2 -3.3 A 3.1 3.1 0 1 1 -17.2 -10.5 Z"
            fill={isInkSaver ? 'none' : secondary}
            stroke={secondary}
            strokeWidth={0.9}
          />
          <polygon
            points="17.5,-10.8 18.6,-8.2 21.3,-7.1 18.6,-6 17.5,-3.4 16.4,-6 13.7,-7.1 16.4,-8.2"
            fill={isInkSaver ? 'none' : secondary}
            stroke={secondary}
            strokeWidth={0.85}
            strokeLinejoin="round"
          />
        </g>
      ) : festival === 'deepavali' ? (
        <g>
          {/* Radiating subtle lotus rays behind flame */}
          <line x1={0} y1={-21} x2={0} y2={-17.8} stroke={secondary} strokeWidth={1.1} strokeLinecap="round" />
          <line x1={-9.5} y1={-17} x2={-7.4} y2={-14.4} stroke={secondary} strokeWidth={1} strokeLinecap="round" />
          <line x1={9.5} y1={-17} x2={7.4} y2={-14.4} stroke={secondary} strokeWidth={1} strokeLinecap="round" />
          <line x1={-15.5} y1={-9.5} x2={-12.5} y2={-8.2} stroke={secondary} strokeWidth={0.95} strokeLinecap="round" />
          <line x1={15.5} y1={-9.5} x2={12.5} y2={-8.2} stroke={secondary} strokeWidth={0.95} strokeLinecap="round" />

          {/* Outer flame teardrop */}
          <path
            d="M 0 -15.5 C 4.8 -10.2, 5.4 -4.8, 0 -1.2 C -5.4 -4.8, -4.8 -10.2, 0 -15.5 Z"
            fill={isInkSaver ? 'none' : secondary}
            stroke={primary}
            strokeWidth={1.2}
            strokeLinejoin="round"
          />
          {/* Inner flame core */}
          <path
            d="M 0 -10.8 C 2.2 -7.8, 2.4 -4.8, 0 -2.6 C -2.4 -4.8, -2.2 -7.8, 0 -10.8 Z"
            fill={detail}
            stroke={isInkSaver ? primary : secondary}
            strokeWidth={0.8}
          />
          {/* Clay oil lamp (diya) bowl */}
          <path
            d="M -17.5 1.5 Q 0 5.5, 17.5 1.5 C 14.5 10.8, 7.8 14.6, 0 14.6 C -7.8 14.6, -14.5 10.8, -17.5 1.5 Z"
            fill={isInkSaver ? 'none' : primary}
            stroke={primary}
            strokeWidth={1.35}
            strokeLinejoin="round"
          />
          {/* Decorative rim & geometric scalloped dots */}
          <path
            d="M -13.5 5.2 Q 0 8.5, 13.5 5.2"
            fill="none"
            stroke={isInkSaver ? primary : detail}
            strokeWidth={0.95}
          />
          <circle cx={-6.5} cy={9.4} r={1.1} fill={isInkSaver ? primary : detail} />
          <circle cx={0} cy={10.4} r={1.25} fill={isInkSaver ? primary : detail} />
          <circle cx={6.5} cy={9.4} r={1.1} fill={isInkSaver ? primary : detail} />
          {/* Pedestal foot */}
          <path
            d="M -6.5 14.5 L -8.2 17.8 L 8.2 17.8 L 6.5 14.5 Z"
            fill={isInkSaver ? 'none' : secondary}
            stroke={primary}
            strokeWidth={1.1}
            strokeLinejoin="round"
          />
        </g>
      ) : (
        /* Christmas: 8-point festive star & minimalist evergreen pine silhouette */
        <g>
          {/* Star burst at top */}
          <polygon
            points="0,-20.5 1.6,-15.8 6.3,-14.2 1.6,-12.6 0,-7.9 -1.6,-12.6 -6.3,-14.2 -1.6,-15.8"
            fill={isInkSaver ? 'none' : secondary}
            stroke={secondary}
            strokeWidth={1}
            strokeLinejoin="round"
          />
          {/* Minimalist three-tier evergreen pine */}
          <polygon
            points="0,-7.2 8.2,2.2 -8.2,2.2"
            fill={isInkSaver ? 'none' : primary}
            stroke={primary}
            strokeWidth={1.2}
            strokeLinejoin="round"
          />
          <polygon
            points="0,-0.8 11.4,9.2 -11.4,9.2"
            fill={isInkSaver ? 'none' : primary}
            stroke={primary}
            strokeWidth={1.2}
            strokeLinejoin="round"
          />
          <polygon
            points="0,5.6 14.2,15.6 -14.2,15.6"
            fill={isInkSaver ? 'none' : primary}
            stroke={primary}
            strokeWidth={1.2}
            strokeLinejoin="round"
          />
          {/* Minimalist tree trunk */}
          <rect
            x={-2.2}
            y={15.6}
            width={4.4}
            height={4.2}
            fill={isInkSaver ? 'none' : secondary}
            stroke={primary}
            strokeWidth={1.05}
          />
          {/* Subtle ornament dots */}
          <circle cx={-2.8} cy={6.2} r={1.1} fill={detail} stroke={isInkSaver ? primary : 'none'} strokeWidth={0.6} />
          <circle cx={3.6} cy={12.2} r={1.1} fill={detail} stroke={isInkSaver ? primary : 'none'} strokeWidth={0.6} />
          <circle cx={-4.6} cy={12.8} r={1.1} fill={detail} stroke={isInkSaver ? primary : 'none'} strokeWidth={0.6} />
        </g>
      )}
    </g>
  );
}

interface CornerOrnamentsProps {
  x: number;
  y: number;
  w: number;
  h: number;
  palette: ThemeVectorPalette;
  compact?: boolean;
}

/**
 * Understated geometric corner flourishes for Pro themes only.
 * Ink Saver uses 'none' to preserve ultra-minimal line restraint.
 */
export function CornerOrnaments({
  x,
  y,
  w,
  h,
  palette,
  compact = false,
}: CornerOrnamentsProps) {
  if (palette.cornerStyle === 'none' || !palette.innerAccentStroke) {
    return null;
  }

  const stroke = palette.innerAccentStroke;
  const size = compact ? 8 : 12;
  const inset = compact ? 4.5 : 6;
  const x1 = x + inset;
  const y1 = y + inset;
  const x2 = x + w - inset;
  const y2 = y + h - inset;

  if (palette.cornerStyle === 'double-bracket') {
    return (
      <g fill="none" stroke={stroke} strokeWidth={0.85} strokeLinecap="square">
        {/* Top-left */}
        <polyline points={`${x1},${y1 + size} ${x1},${y1} ${x1 + size},${y1}`} />
        {/* Top-right */}
        <polyline points={`${x2 - size},${y1} ${x2},${y1} ${x2},${y1 + size}`} />
        {/* Bottom-left */}
        <polyline points={`${x1},${y2 - size} ${x1},${y2} ${x1 + size},${y2}`} />
        {/* Bottom-right */}
        <polyline points={`${x2 - size},${y2} ${x2},${y2} ${x2},${y2 - size}`} />
      </g>
    );
  }

  if (palette.cornerStyle === 'peranakan-tile') {
    const d = compact ? 3.2 : 4.2;
    const pts = [
      [x1 + d, y1 + d],
      [x2 - d, y1 + d],
      [x1 + d, y2 - d],
      [x2 - d, y2 - d],
    ];
    return (
      <g>
        {pts.map(([cx, cy], idx) => (
          <g key={idx}>
            <polygon
              points={`${cx},${cy - d} ${cx + d},${cy} ${cx},${cy + d} ${cx - d},${cy}`}
              fill="none"
              stroke={stroke}
              strokeWidth={0.85}
            />
            <circle cx={cx} cy={cy} r={1} fill={palette.borderStroke} />
          </g>
        ))}
      </g>
    );
  }

  /* botanical-arc */
  const r = compact ? 6.5 : 9;
  return (
    <g fill="none" stroke={stroke} strokeWidth={0.85} strokeLinecap="round">
      <path d={`M ${x1} ${y1 + r} A ${r} ${r} 0 0 0 ${x1 + r} ${y1}`} />
      <path d={`M ${x2 - r} ${y1} A ${r} ${r} 0 0 0 ${x2} ${y1 + r}`} />
      <path d={`M ${x1} ${y2 - r} A ${r} ${r} 0 0 1 ${x1 + r} ${y2}`} />
      <path d={`M ${x2 - r} ${y2} A ${r} ${r} 0 0 0 ${x2} ${y2 - r}`} />
    </g>
  );
}
