/**
 * OpenType.js-based font renderer for 100% reliable Bengali font rendering
 * This bypasses browser font fallback completely by drawing glyph paths directly
 */
import opentype from "opentype.js";

// Cache loaded fonts to avoid re-fetching
const fontCache = new Map<string, opentype.Font>();

export interface TextRenderOptions {
  text: string;
  x: number;
  y: number;
  fontSize: number;
  fillColor: string;
  strokeColor?: string;
  strokeWidth?: number;
  textAlign?: "left" | "center" | "right";
  maxWidth?: number;
  lineHeight?: number;
}

/**
 * Load a font from URL using opentype.js
 */
export async function loadOpentypeFont(fontUrl: string): Promise<opentype.Font | null> {
  // Return cached font if available
  if (fontCache.has(fontUrl)) {
    return fontCache.get(fontUrl)!;
  }

  try {
    const response = await fetch(fontUrl);
    if (!response.ok) {
      console.error("Failed to fetch font:", fontUrl, response.status);
      return null;
    }

    const arrayBuffer = await response.arrayBuffer();
    const font = opentype.parse(arrayBuffer);

    // Cache the font
    fontCache.set(fontUrl, font);
    console.log("OpenType font loaded successfully:", fontUrl);

    return font;
  } catch (error) {
    console.error("Failed to load OpenType font:", error);
    return null;
  }
}

/**
 * Check if a font supports Bengali Unicode characters.
 *
 * NOTE: Some Bengali fonts may miss a few glyphs; we use a coverage-based check
 * instead of a strict all-or-nothing list.
 */
export function supportsBengali(font: opentype.Font): boolean {
  try {
    const sample = "বাংলাকখগচজটডঢণতদনপফবমযরলশসহংঃঁািুেো্";
    const glyphs = font.stringToGlyphs(sample);
    if (!glyphs || glyphs.length === 0) return false;

    const supported = glyphs.filter((g) => g && g.index !== 0).length;
    const coverage = supported / glyphs.length;

    // Require strong coverage; ANSI/non-Unicode fonts will fail hard here.
    return coverage >= 0.85 && supported >= 10;
  } catch {
    return false;
  }
}

/**
 * Measure text width using opentype.js
 */
export function measureText(font: opentype.Font, text: string, fontSize: number): number {
  return font.getAdvanceWidth(text, fontSize);
}

/**
 * Word-wrap text to fit within maxWidth
 */
export function wrapText(
  font: opentype.Font,
  text: string,
  fontSize: number,
  maxWidth: number
): string[] {
  const lines: string[] = [];
  const paragraphs = text.replace(/\r\n/g, "\n").trim().split("\n");

  for (const paragraph of paragraphs) {
    if (paragraph.trim() === "") {
      lines.push("");
      continue;
    }

    const words = paragraph.split(/(\s+)/).filter(Boolean);
    let currentLine = "";

    for (const word of words) {
      const testLine = currentLine + word;
      const testWidth = measureText(font, testLine, fontSize);

      if (testWidth <= maxWidth || currentLine.trim() === "") {
        currentLine = testLine;
      } else {
        if (currentLine.trim()) {
          lines.push(currentLine.trimEnd());
        }
        currentLine = word.trimStart();
      }
    }

    if (currentLine.trim()) {
      lines.push(currentLine.trimEnd());
    }
  }

  return lines;
}

/**
 * Draw text on canvas using opentype.js glyph paths
 * This is 100% reliable and bypasses browser font fallback
 */
export function drawTextWithOpentype(
  ctx: CanvasRenderingContext2D,
  font: opentype.Font,
  options: TextRenderOptions
): void {
  const {
    text,
    x,
    y,
    fontSize,
    fillColor,
    strokeColor,
    strokeWidth = 0,
    textAlign = "center",
    maxWidth,
    lineHeight = fontSize * 1.35,
  } = options;

  // Wrap text if maxWidth is provided
  const lines = maxWidth ? wrapText(font, text, fontSize, maxWidth) : [text];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;

    const lineY = y + i * lineHeight;

    // Calculate X position based on alignment
    let lineX = x;
    if (textAlign === "center") {
      const lineWidth = measureText(font, line, fontSize);
      lineX = x - lineWidth / 2;
    } else if (textAlign === "right") {
      const lineWidth = measureText(font, line, fontSize);
      lineX = x - lineWidth;
    }

    // Get the path for this line of text
    const path = font.getPath(line, lineX, lineY, fontSize);

    // Draw stroke first (if specified)
    if (strokeColor && strokeWidth > 0) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidth;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";

      ctx.beginPath();
      for (const cmd of path.commands) {
        switch (cmd.type) {
          case "M":
            ctx.moveTo(cmd.x, cmd.y);
            break;
          case "L":
            ctx.lineTo(cmd.x, cmd.y);
            break;
          case "C":
            ctx.bezierCurveTo(cmd.x1, cmd.y1, cmd.x2, cmd.y2, cmd.x, cmd.y);
            break;
          case "Q":
            ctx.quadraticCurveTo(cmd.x1, cmd.y1, cmd.x, cmd.y);
            break;
          case "Z":
            ctx.closePath();
            break;
        }
      }
      ctx.stroke();
    }

    // Draw fill
    ctx.fillStyle = fillColor;
    ctx.beginPath();
    for (const cmd of path.commands) {
      switch (cmd.type) {
        case "M":
          ctx.moveTo(cmd.x, cmd.y);
          break;
        case "L":
          ctx.lineTo(cmd.x, cmd.y);
          break;
        case "C":
          ctx.bezierCurveTo(cmd.x1, cmd.y1, cmd.x2, cmd.y2, cmd.x, cmd.y);
          break;
        case "Q":
          ctx.quadraticCurveTo(cmd.x1, cmd.y1, cmd.x, cmd.y);
          break;
        case "Z":
          ctx.closePath();
          break;
      }
    }
    ctx.fill();
  }
}

/**
 * Calculate total text block height
 */
export function calculateTextHeight(
  font: opentype.Font,
  text: string,
  fontSize: number,
  maxWidth: number,
  lineHeight: number
): number {
  const lines = wrapText(font, text, fontSize, maxWidth);
  return lines.length * lineHeight;
}
