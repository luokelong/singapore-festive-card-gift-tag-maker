import React from 'react';
import type {
  HostTier,
  LayoutMode,
  PaperConfig,
  SlotContent,
  ThemeId,
} from '../types/print';
import {
  FESTIVAL_PRESETS,
  LAYOUT_BY_ID,
  THEME_OPTIONS,
  THEME_PALETTES,
} from '../data/festivals';
import { CornerOrnaments, FestivalEmblem } from './FestivalEmblems';

export interface FestiveSheetCanvasProps {
  paper: PaperConfig;
  layoutMode: LayoutMode;
  slots: SlotContent[];
  showCutGuides: boolean;
  showPunchHoles: boolean;
  includeInsidePage: boolean;
  themeId: ThemeId;
  hostTier?: HostTier;
  sheetWidthClass?: string;
  onRegisterSvg: (pageIndex: number, el: SVGSVGElement | null) => void;
}

/**
 * Wrap text into clean multi-line chunks calibrated for standard PDF Helvetica/Times metrics.
 */
function wrapText(text: string, maxCharsPerLine: number, maxLines: number): string[] {
  const cleaned = text.trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    return [];
  }

  const words = cleaned.split(' ');
  const result: string[] = [];
  let line = '';

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    if (!line) {
      line = word;
    } else if (`${line} ${word}`.length <= maxCharsPerLine) {
      line = `${line} ${word}`;
    } else {
      if (result.length === maxLines - 1) {
        const rest = `${line} ${words.slice(i).join(' ')}`;
        result.push(
          rest.length > maxCharsPerLine
            ? `${rest.slice(0, Math.max(4, maxCharsPerLine - 1)).trimEnd()}...`
            : rest
        );
        return result;
      }
      result.push(line);
      line = word;
    }
  }

  if (line) {
    result.push(
      line.length > maxCharsPerLine
        ? `${line.slice(0, Math.max(4, maxCharsPerLine - 1)).trimEnd()}...`
        : line
    );
  }
  return result.slice(0, maxLines);
}

function clampSingleLine(text: string, maxChars: number): string {
  const cleaned = text.trim().replace(/\s+/g, ' ');
  if (cleaned.length <= maxChars) {
    return cleaned;
  }
  return `${cleaned.slice(0, Math.max(3, maxChars - 1)).trimEnd()}...`;
}

interface CropTicksProps {
  x: number;
  y: number;
  w: number;
  h: number;
  stroke: string;
}

function CropTicks({ x, y, w, h, stroke }: CropTicksProps) {
  const t = 5;
  return (
    <g stroke={stroke} strokeWidth={0.55} fill="none">
      {/* Top-left */}
      <line x1={x} y1={y - 1} x2={x} y2={y + t} />
      <line x1={x - 1} y1={y} x2={x + t} y2={y} />
      {/* Top-right */}
      <line x1={x + w} y1={y - 1} x2={x + w} y2={y + t} />
      <line x1={x + w + 1} y1={y} x2={x + w - t} y2={y} />
      {/* Bottom-left */}
      <line x1={x} y1={y + h + 1} x2={x} y2={y + h - t} />
      <line x1={x - 1} y1={y + h} x2={x + t} y2={y + h} />
      {/* Bottom-right */}
      <line x1={x + w} y1={y + h + 1} x2={x + w} y2={y + h - t} />
      <line x1={x + w + 1} y1={y + h} x2={x + w - t} y2={y + h} />
    </g>
  );
}

export function FestiveSheetCanvas({
  paper,
  layoutMode,
  slots,
  showCutGuides,
  showPunchHoles,
  includeInsidePage,
  themeId,
  hostTier = 'free',
  sheetWidthClass = 'sheet-fit-a4',
  onRegisterSvg,
}: FestiveSheetCanvasProps) {
  const palette = THEME_PALETTES[themeId];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const isInkSaver = themeId === 'ink-saver';
  const showFreeWatermark = hostTier !== 'pro' && !activeTheme.isPro;

  const { widthPt, heightPt, marginPt } = paper;
  const innerX = marginPt;
  const innerY = marginPt;
  const innerW = widthPt - marginPt * 2;
  const innerH = heightPt - marginPt * 2;
  const centerX = widthPt / 2;
  const footerY = innerY + innerH - 3;
  const gridH = innerH - 20;

  const layoutMeta = LAYOUT_BY_ID[layoutMode];
  const pageCount = layoutMode === 'folded-2up' && includeInsidePage ? 2 : 1;
  const aspectClass =
    paper.id === 'a4' ? 'aspect-[595.28/841.89]' : 'aspect-[612/792]';

  const renderFooter = (pageNumber: number, pageSuffix?: string) => (
    <g>
      <text
        x={innerX}
        y={footerY}
        fill={palette.mutedMetaFill}
        fontFamily={palette.metaFont}
        fontSize={7.5}
        textAnchor="start"
        dominantBaseline="alphabetic"
      >
        {pageSuffix
          ? `${paper.shortLabel} · ${layoutMeta.name} (${pageSuffix})`
          : `${paper.shortLabel} · ${layoutMeta.name}`}
      </text>

      {showFreeWatermark ? (
        <text
          x={centerX}
          y={footerY}
          fill="#94A3B8"
          fontFamily={palette.bodyFont}
          fontSize={7.5}
          fontWeight={400}
          letterSpacing={0.35}
          textAnchor="middle"
          dominantBaseline="alphabetic"
        >
          PrintReadyTool.com
        </text>
      ) : null}

      <text
        x={innerX + innerW}
        y={footerY}
        fill={palette.headingFill}
        fontFamily={palette.metaFont}
        fontSize={7.5}
        fontWeight={700}
        textAnchor="end"
        dominantBaseline="alphabetic"
      >
        {`Page ${pageNumber} of ${pageCount}`}
      </text>
    </g>
  );

  const renderTags8Up = () => {
    const cols = 2;
    const rows = 4;
    const gapX = 12;
    const gapY = 10;
    const cellW = (innerW - gapX * (cols - 1)) / cols;
    const cellH = (gridH - gapY * (rows - 1)) / rows;
    const frameInset = 6;

    return Array.from({ length: 8 }, (_, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cellX = innerX + col * (cellW + gapX);
      const cellY = innerY + row * (cellH + gapY);
      const cx = cellX + cellW / 2;
      const slot = slots[idx] ?? slots[0];
      const preset = FESTIVAL_PRESETS[slot.festival];

      const greetingText = slot.greeting.trim() || preset.defaultGreeting;
      const greetingFontSize =
        greetingText.length > 26 ? 12 : greetingText.length > 20 ? 13.2 : 14.5;
      const messageLines = wrapText(slot.message, 34, 2);

      const holeCy = cellY + 13;
      const emblemCy = showPunchHoles ? cellY + 37.5 : cellY + 31;
      const greetingY = showPunchHoles ? cellY + 69 : cellY + 63;
      const msgStartY = greetingY + 15;
      const dividerY = cellY + cellH - 46;
      const toY = cellY + cellH - 31;
      const fromY = cellY + cellH - 15.5;
      const textLeftX = cellX + 18;
      const textRightX = cellX + cellW - 18;
      const toValue = clampSingleLine(slot.to, 26);
      const fromValue = clampSingleLine(slot.from, 26);

      return (
        <g key={`tag-${idx}`}>
          {/* Card fill inside cut boundary */}
          <rect
            x={cellX}
            y={cellY}
            width={cellW}
            height={cellH}
            fill={palette.cardFill}
          />

          {/* Outer trim dashed guide */}
          {showCutGuides ? (
            <g>
              <rect
                x={cellX}
                y={cellY}
                width={cellW}
                height={cellH}
                fill="none"
                stroke={palette.cutGuideStroke}
                strokeWidth={0.55}
                strokeDasharray="3 3"
              />
              <CropTicks
                x={cellX}
                y={cellY}
                w={cellW}
                h={cellH}
                stroke={palette.cutGuideStroke}
              />
            </g>
          ) : null}

          {/* Clean inner tag frame */}
          <rect
            x={cellX + frameInset}
            y={cellY + frameInset}
            width={cellW - frameInset * 2}
            height={cellH - frameInset * 2}
            rx={isInkSaver ? 3 : 2}
            fill="none"
            stroke={palette.borderStroke}
            strokeWidth={palette.borderWidth}
          />

          <CornerOrnaments
            x={cellX + frameInset}
            y={cellY + frameInset}
            w={cellW - frameInset * 2}
            h={cellH - frameInset * 2}
            palette={palette}
            compact
          />

          {/* Optional punch-hole guide */}
          {showPunchHoles ? (
            <g>
              <circle
                cx={cx}
                cy={holeCy}
                r={4.2}
                fill={palette.pageFill}
                stroke={palette.borderStroke}
                strokeWidth={0.8}
              />
              <circle
                cx={cx}
                cy={holeCy}
                r={6.4}
                fill="none"
                stroke={palette.lineRuleStroke}
                strokeWidth={0.45}
                strokeDasharray="1.5 1.5"
              />
            </g>
          ) : null}

          {/* Festival vector emblem */}
          <FestivalEmblem
            festival={slot.festival}
            cx={cx}
            cy={emblemCy}
            scale={0.62}
            palette={palette}
            isInkSaver={isInkSaver}
          />

          {/* Greeting headline */}
          <text
            x={cx}
            y={greetingY}
            fill={palette.headingFill}
            fontFamily={palette.headingFont}
            fontSize={greetingFontSize}
            fontWeight={700}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            {clampSingleLine(greetingText, 34)}
          </text>

          {/* Concise festive wish (1-2 lines) */}
          {messageLines.map((line, lineIdx) => (
            <text
              key={lineIdx}
              x={cx}
              y={msgStartY + lineIdx * 10.5}
              fill={palette.bodyFill}
              fontFamily={palette.bodyFont}
              fontSize={8.2}
              fontWeight={400}
              textAnchor="middle"
              dominantBaseline="alphabetic"
            >
              {line}
            </text>
          ))}

          {/* Subtle short divider */}
          <line
            x1={cx - 18}
            y1={dividerY}
            x2={cx + 18}
            y2={dividerY}
            stroke={palette.innerAccentStroke ?? palette.lineRuleStroke}
            strokeWidth={0.75}
          />

          {/* To: line */}
          <text
            x={textLeftX}
            y={toY}
            fill={palette.labelFill}
            fontFamily={palette.bodyFont}
            fontSize={8}
            fontWeight={700}
            textAnchor="start"
            dominantBaseline="alphabetic"
          >
            To:
          </text>
          {toValue ? (
            <text
              x={textLeftX + 18}
              y={toY}
              fill={palette.headingFill}
              fontFamily={palette.bodyFont}
              fontSize={8.5}
              fontWeight={400}
              textAnchor="start"
              dominantBaseline="alphabetic"
            >
              {toValue}
            </text>
          ) : (
            <line
              x1={textLeftX + 18}
              y1={toY + 1}
              x2={textRightX}
              y2={toY + 1}
              stroke={palette.lineRuleStroke}
              strokeWidth={0.6}
            />
          )}

          {/* From: line */}
          <text
            x={textLeftX}
            y={fromY}
            fill={palette.labelFill}
            fontFamily={palette.bodyFont}
            fontSize={8}
            fontWeight={700}
            textAnchor="start"
            dominantBaseline="alphabetic"
          >
            From:
          </text>
          {fromValue ? (
            <text
              x={textLeftX + 27}
              y={fromY}
              fill={palette.headingFill}
              fontFamily={palette.bodyFont}
              fontSize={8.5}
              fontWeight={400}
              textAnchor="start"
              dominantBaseline="alphabetic"
            >
              {fromValue}
            </text>
          ) : (
            <line
              x1={textLeftX + 27}
              y1={fromY + 1}
              x2={textRightX}
              y2={fromY + 1}
              stroke={palette.lineRuleStroke}
              strokeWidth={0.6}
            />
          )}
        </g>
      );
    });
  };

  const renderFlat4Up = () => {
    const cols = 2;
    const rows = 2;
    const gapX = 14;
    const gapY = 14;
    const cellW = (innerW - gapX * (cols - 1)) / cols;
    const cellH = (gridH - gapY * (rows - 1)) / rows;
    const frameInset = 10;

    return Array.from({ length: 4 }, (_, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cellX = innerX + col * (cellW + gapX);
      const cellY = innerY + row * (cellH + gapY);
      const cx = cellX + cellW / 2;
      const slot = slots[idx] ?? slots[0];
      const preset = FESTIVAL_PRESETS[slot.festival];

      const greetingText = slot.greeting.trim() || preset.defaultGreeting;
      const greetingLines = wrapText(greetingText, 20, 2);
      const greetingFontSize = greetingLines.length > 1 ? 16.5 : 18.5;
      const messageLines = wrapText(slot.message, 32, 3);

      const emblemCy = cellY + cellH * 0.255;
      const greetingStartY = cellY + cellH * 0.455;
      const msgStartY =
        greetingStartY + (greetingLines.length > 1 ? 34 : 22);
      const dividerY = cellY + cellH - 74;
      const toY = cellY + cellH - 51;
      const fromY = cellY + cellH - 30;
      const textLeftX = cellX + 26;
      const textRightX = cellX + cellW - 26;
      const toValue = clampSingleLine(slot.to, 26);
      const fromValue = clampSingleLine(slot.from, 26);

      return (
        <g key={`flat-${idx}`}>
          <rect
            x={cellX}
            y={cellY}
            width={cellW}
            height={cellH}
            fill={palette.cardFill}
          />

          {showCutGuides ? (
            <g>
              <rect
                x={cellX}
                y={cellY}
                width={cellW}
                height={cellH}
                fill="none"
                stroke={palette.cutGuideStroke}
                strokeWidth={0.55}
                strokeDasharray="3 3"
              />
              <CropTicks
                x={cellX}
                y={cellY}
                w={cellW}
                h={cellH}
                stroke={palette.cutGuideStroke}
              />
            </g>
          ) : null}

          <rect
            x={cellX + frameInset}
            y={cellY + frameInset}
            width={cellW - frameInset * 2}
            height={cellH - frameInset * 2}
            rx={2}
            fill="none"
            stroke={palette.borderStroke}
            strokeWidth={palette.borderWidth}
          />

          <CornerOrnaments
            x={cellX + frameInset}
            y={cellY + frameInset}
            w={cellW - frameInset * 2}
            h={cellH - frameInset * 2}
            palette={palette}
          />

          {/* Festival vector emblem */}
          <FestivalEmblem
            festival={slot.festival}
            cx={cx}
            cy={emblemCy}
            scale={1.18}
            palette={palette}
            isInkSaver={isInkSaver}
          />

          {/* Greeting headline */}
          {greetingLines.map((line, lineIdx) => (
            <text
              key={lineIdx}
              x={cx}
              y={greetingStartY + lineIdx * 21}
              fill={palette.headingFill}
              fontFamily={palette.headingFont}
              fontSize={greetingFontSize}
              fontWeight={700}
              textAnchor="middle"
              dominantBaseline="alphabetic"
            >
              {line}
            </text>
          ))}

          {/* Festive message */}
          {messageLines.map((line, lineIdx) => (
            <text
              key={lineIdx}
              x={cx}
              y={msgStartY + lineIdx * 13.5}
              fill={palette.bodyFill}
              fontFamily={palette.bodyFont}
              fontSize={9.5}
              fontWeight={400}
              textAnchor="middle"
              dominantBaseline="alphabetic"
            >
              {line}
            </text>
          ))}

          {/* Accent divider */}
          <line
            x1={cx - 24}
            y1={dividerY}
            x2={cx + 24}
            y2={dividerY}
            stroke={palette.innerAccentStroke ?? palette.lineRuleStroke}
            strokeWidth={0.85}
          />

          {/* To & From block */}
          <text
            x={textLeftX}
            y={toY}
            fill={palette.labelFill}
            fontFamily={palette.bodyFont}
            fontSize={8.5}
            fontWeight={700}
            textAnchor="start"
            dominantBaseline="alphabetic"
          >
            To:
          </text>
          {toValue ? (
            <text
              x={textLeftX + 20}
              y={toY}
              fill={palette.headingFill}
              fontFamily={palette.bodyFont}
              fontSize={9.2}
              fontWeight={400}
              textAnchor="start"
              dominantBaseline="alphabetic"
            >
              {toValue}
            </text>
          ) : (
            <line
              x1={textLeftX + 20}
              y1={toY + 1}
              x2={textRightX}
              y2={toY + 1}
              stroke={palette.lineRuleStroke}
              strokeWidth={0.65}
            />
          )}

          <text
            x={textLeftX}
            y={fromY}
            fill={palette.labelFill}
            fontFamily={palette.bodyFont}
            fontSize={8.5}
            fontWeight={700}
            textAnchor="start"
            dominantBaseline="alphabetic"
          >
            From:
          </text>
          {fromValue ? (
            <text
              x={textLeftX + 30}
              y={fromY}
              fill={palette.headingFill}
              fontFamily={palette.bodyFont}
              fontSize={9.2}
              fontWeight={400}
              textAnchor="start"
              dominantBaseline="alphabetic"
            >
              {fromValue}
            </text>
          ) : (
            <line
              x1={textLeftX + 30}
              y1={fromY + 1}
              x2={textRightX}
              y2={fromY + 1}
              stroke={palette.lineRuleStroke}
              strokeWidth={0.65}
            />
          )}
        </g>
      );
    });
  };

  const renderFolded2UpExterior = () => {
    const gapY = 16;
    const cardW = innerW;
    const cardH = (gridH - gapY) / 2;
    const halfW = cardW / 2;
    const frameInset = 11;

    return Array.from({ length: 2 }, (_, idx) => {
      const cardX = innerX;
      const cardY = innerY + idx * (cardH + gapY);
      const foldX = cardX + halfW;
      const backCx = cardX + halfW / 2;
      const frontCx = foldX + halfW / 2;

      const slot = slots[idx] ?? slots[0];
      const preset = FESTIVAL_PRESETS[slot.festival];
      const greetingText = slot.greeting.trim() || preset.defaultGreeting;
      const greetingLines = wrapText(greetingText, 19, 2);
      const greetingFontSize = greetingLines.length > 1 ? 17.5 : 20;
      const messageLines = wrapText(slot.message, 32, 3);
      const toValue = clampSingleLine(slot.to, 26);
      const fromValue = clampSingleLine(slot.from, 26);

      const frontEmblemCy = cardY + cardH * 0.27;
      const frontGreetingY = cardY + cardH * 0.48;
      const frontMsgY =
        frontGreetingY + (greetingLines.length > 1 ? 36 : 24);
      const frontDividerY = cardY + cardH - 58;
      const frontToY = cardY + cardH - 36;

      return (
        <g key={`folded-ext-${idx}`}>
          {/* Full exterior card fill */}
          <rect
            x={cardX}
            y={cardY}
            width={cardW}
            height={cardH}
            fill={palette.cardFill}
          />

          {/* Outer trim & center vertical fold guide */}
          {showCutGuides ? (
            <g>
              <rect
                x={cardX}
                y={cardY}
                width={cardW}
                height={cardH}
                fill="none"
                stroke={palette.cutGuideStroke}
                strokeWidth={0.6}
                strokeDasharray="3 3"
              />
              <CropTicks
                x={cardX}
                y={cardY}
                w={cardW}
                h={cardH}
                stroke={palette.cutGuideStroke}
              />
              <line
                x1={foldX}
                y1={cardY}
                x2={foldX}
                y2={cardY + cardH}
                stroke={palette.foldGuideStroke}
                strokeWidth={0.7}
                strokeDasharray="4 3"
              />
              <text
                x={foldX}
                y={cardY + 8.5}
                fill={palette.mutedMetaFill}
                fontFamily={palette.metaFont}
                fontSize={6}
                textAnchor="middle"
                dominantBaseline="alphabetic"
              >
                FOLD
              </text>
            </g>
          ) : null}

          {/* LEFT HALF: Subtle Back Cover */}
          <FestivalEmblem
            festival={slot.festival}
            cx={backCx}
            cy={cardY + cardH * 0.68}
            scale={0.62}
            palette={palette}
            isInkSaver={isInkSaver}
          />
          {fromValue ? (
            <g>
              <text
                x={backCx}
                y={cardY + cardH * 0.68 + 28}
                fill={palette.mutedMetaFill}
                fontFamily={palette.bodyFont}
                fontSize={7.8}
                textAnchor="middle"
                dominantBaseline="alphabetic"
              >
                Warm wishes from
              </text>
              <text
                x={backCx}
                y={cardY + cardH * 0.68 + 40}
                fill={palette.headingFill}
                fontFamily={palette.headingFont}
                fontSize={9.5}
                fontWeight={700}
                textAnchor="middle"
                dominantBaseline="alphabetic"
              >
                {fromValue}
              </text>
            </g>
          ) : null}

          {/* RIGHT HALF: Front Cover Frame & Artwork */}
          <rect
            x={foldX + frameInset}
            y={cardY + frameInset}
            width={halfW - frameInset * 2}
            height={cardH - frameInset * 2}
            rx={2}
            fill="none"
            stroke={palette.borderStroke}
            strokeWidth={palette.borderWidth}
          />

          <CornerOrnaments
            x={foldX + frameInset}
            y={cardY + frameInset}
            w={halfW - frameInset * 2}
            h={cardH - frameInset * 2}
            palette={palette}
          />

          <FestivalEmblem
            festival={slot.festival}
            cx={frontCx}
            cy={frontEmblemCy}
            scale={1.22}
            palette={palette}
            isInkSaver={isInkSaver}
          />

          {greetingLines.map((line, lineIdx) => (
            <text
              key={lineIdx}
              x={frontCx}
              y={frontGreetingY + lineIdx * 22}
              fill={palette.headingFill}
              fontFamily={palette.headingFont}
              fontSize={greetingFontSize}
              fontWeight={700}
              textAnchor="middle"
              dominantBaseline="alphabetic"
            >
              {line}
            </text>
          ))}

          {messageLines.map((line, lineIdx) => (
            <text
              key={lineIdx}
              x={frontCx}
              y={frontMsgY + lineIdx * 13.5}
              fill={palette.bodyFill}
              fontFamily={palette.bodyFont}
              fontSize={9.5}
              fontWeight={400}
              textAnchor="middle"
              dominantBaseline="alphabetic"
            >
              {line}
            </text>
          ))}

          <line
            x1={frontCx - 24}
            y1={frontDividerY}
            x2={frontCx + 24}
            y2={frontDividerY}
            stroke={palette.innerAccentStroke ?? palette.lineRuleStroke}
            strokeWidth={0.85}
          />

          {toValue ? (
            <text
              x={frontCx}
              y={frontToY}
              fill={palette.labelFill}
              fontFamily={palette.bodyFont}
              fontSize={9}
              fontWeight={700}
              textAnchor="middle"
              dominantBaseline="alphabetic"
            >
              {`For ${toValue}`}
            </text>
          ) : (
            <text
              x={frontCx}
              y={frontToY}
              fill={palette.mutedMetaFill}
              fontFamily={palette.metaFont}
              fontSize={7.8}
              letterSpacing={0.6}
              textAnchor="middle"
              dominantBaseline="alphabetic"
            >
              {preset.name.toUpperCase()}
            </text>
          )}
        </g>
      );
    });
  };

  const renderFolded2UpInside = () => {
    const gapY = 16;
    const cardW = innerW;
    const cardH = (gridH - gapY) / 2;
    const halfW = cardW / 2;

    return Array.from({ length: 2 }, (_, idx) => {
      const cardX = innerX;
      const cardY = innerY + idx * (cardH + gapY);
      const foldX = cardX + halfW;
      const leftCx = cardX + halfW / 2;
      const rightCx = foldX + halfW / 2;

      const slot = slots[idx] ?? slots[0];
      const preset = FESTIVAL_PRESETS[slot.festival];
      const insideBody = slot.insideMessage.trim() || preset.defaultInsideMessage;
      const bodyLines = wrapText(insideBody, 31, 6);
      const toValue = clampSingleLine(slot.to, 26);
      const fromValue = clampSingleLine(slot.from, 26);

      const contentBlockStartY =
        cardY + cardH * 0.34 - Math.min(bodyLines.length, 5) * 3.5;
      const salutationY = contentBlockStartY - 22;
      const signOffY =
        contentBlockStartY + bodyLines.length * 16 + 24;

      return (
        <g key={`folded-inside-${idx}`}>
          {/* Clean bright interior background */}
          <rect
            x={cardX}
            y={cardY}
            width={cardW}
            height={cardH}
            fill="#FFFFFF"
          />

          {showCutGuides ? (
            <g>
              <rect
                x={cardX}
                y={cardY}
                width={cardW}
                height={cardH}
                fill="none"
                stroke={palette.cutGuideStroke}
                strokeWidth={0.55}
                strokeDasharray="3 3"
              />
              <line
                x1={foldX}
                y1={cardY}
                x2={foldX}
                y2={cardY + cardH}
                stroke={palette.foldGuideStroke}
                strokeWidth={0.65}
                strokeDasharray="4 3"
              />
            </g>
          ) : null}

          {/* Inside Left Panel: open writing space with subtle bottom diamond mark */}
          <polygon
            points={`${leftCx},${cardY + cardH - 36} ${leftCx + 4},${cardY + cardH - 32} ${leftCx},${cardY + cardH - 28} ${leftCx - 4},${cardY + cardH - 32}`}
            fill="none"
            stroke={palette.lineRuleStroke}
            strokeWidth={0.75}
          />

          {/* Inside Right Panel: printed inside greeting */}
          {toValue ? (
            <text
              x={rightCx}
              y={salutationY}
              fill={palette.headingFill}
              fontFamily={palette.headingFont}
              fontSize={12.5}
              fontWeight={700}
              textAnchor="middle"
              dominantBaseline="alphabetic"
            >
              {`Dear ${toValue},`}
            </text>
          ) : null}

          {bodyLines.map((line, lineIdx) => (
            <text
              key={lineIdx}
              x={rightCx}
              y={contentBlockStartY + lineIdx * 16}
              fill={palette.bodyFill}
              fontFamily={palette.bodyFont}
              fontSize={10}
              fontWeight={400}
              textAnchor="middle"
              dominantBaseline="alphabetic"
            >
              {line}
            </text>
          ))}

          <line
            x1={rightCx - 22}
            y1={signOffY - 12}
            x2={rightCx + 22}
            y2={signOffY - 12}
            stroke={palette.innerAccentStroke ?? palette.lineRuleStroke}
            strokeWidth={0.75}
          />

          {fromValue ? (
            <g>
              <text
                x={rightCx}
                y={signOffY + 4}
                fill={palette.mutedMetaFill}
                fontFamily={palette.bodyFont}
                fontSize={8.5}
                textAnchor="middle"
                dominantBaseline="alphabetic"
              >
                Warmest wishes,
              </text>
              <text
                x={rightCx}
                y={signOffY + 20}
                fill={palette.headingFill}
                fontFamily={palette.headingFont}
                fontSize={12}
                fontWeight={700}
                textAnchor="middle"
                dominantBaseline="alphabetic"
              >
                {fromValue}
              </text>
            </g>
          ) : (
            <line
              x1={rightCx - 54}
              y1={signOffY + 18}
              x2={rightCx + 54}
              y2={signOffY + 18}
              stroke={palette.lineRuleStroke}
              strokeWidth={0.65}
            />
          )}
        </g>
      );
    });
  };

  return (
    <>
      {/* Page 1: Primary Multi-Up Sheet */}
      <div
        key={`${paper.id}-${layoutMode}-page-1`}
        className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
      >
        <svg
          ref={(el) => onRegisterSvg(0, el)}
          xmlns="http://www.w3.org/2000/svg"
          width={widthPt}
          height={heightPt}
          viewBox={`0 0 ${widthPt} ${heightPt}`}
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-auto block"
          role="img"
          aria-label={`Singapore Festive ${layoutMeta.name} - Page 1 of ${pageCount}`}
        >
          <rect x={0} y={0} width={widthPt} height={heightPt} fill={palette.pageFill} />

          {layoutMode === 'tags-8up'
            ? renderTags8Up()
            : layoutMode === 'flat-4up'
              ? renderFlat4Up()
              : renderFolded2UpExterior()}

          {renderFooter(1, pageCount === 2 ? 'Exterior' : undefined)}
        </svg>
      </div>

      {/* Optional Page 2: Inside Message Spread for 2-Up Folded Cards */}
      {pageCount === 2 ? (
        <div
          key={`${paper.id}-${layoutMode}-page-2`}
          className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
        >
          <svg
            ref={(el) => onRegisterSvg(1, el)}
            xmlns="http://www.w3.org/2000/svg"
            width={widthPt}
            height={heightPt}
            viewBox={`0 0 ${widthPt} ${heightPt}`}
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-auto block"
            role="img"
            aria-label={`Singapore Festive ${layoutMeta.name} Inside Spread - Page 2 of ${pageCount}`}
          >
            <rect x={0} y={0} width={widthPt} height={heightPt} fill="#FFFFFF" />
            {renderFolded2UpInside()}
            {renderFooter(2, 'Inside Spread')}
          </svg>
        </div>
      ) : null}
    </>
  );
}
