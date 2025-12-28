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

// Emoji regex pattern to detect emoji characters
const emojiRegex = /(\p{Emoji_Presentation}|\p{Emoji}\uFE0F)/gu;

/**
 * Check if a character/segment is an emoji
 */
export function isEmoji(str: string): boolean {
  return emojiRegex.test(str);
}

/**
 * Split text into segments of text and emojis
 */
export function splitTextAndEmoji(text: string): Array<{ type: "text" | "emoji"; content: string }> {
  const segments: Array<{ type: "text" | "emoji"; content: string }> = [];
  let lastIndex = 0;

  // Reset regex
  emojiRegex.lastIndex = 0;

  let match;
  while ((match = emojiRegex.exec(text)) !== null) {
    // Add text before emoji
    if (match.index > lastIndex) {
      segments.push({ type: "text", content: text.slice(lastIndex, match.index) });
    }
    // Add emoji
    segments.push({ type: "emoji", content: match[0] });
    lastIndex = match.index + match[0].length;
  }

  // Add remaining text
  if (lastIndex < text.length) {
    segments.push({ type: "text", content: text.slice(lastIndex) });
  }

  return segments;
}

/**
 * Measure text width using opentype.js (for non-emoji text)
 */
export function measureText(font: opentype.Font, text: string, fontSize: number): number {
  return font.getAdvanceWidth(text, fontSize);
}

/**
 * Measure mixed text (text + emoji) width
 */
export function measureMixedText(
  ctx: CanvasRenderingContext2D,
  font: opentype.Font,
  text: string,
  fontSize: number
): number {
  const segments = splitTextAndEmoji(text);
  let totalWidth = 0;

  for (const segment of segments) {
    if (segment.type === "emoji") {
      // Use canvas to measure emoji
      ctx.font = `${fontSize}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
      totalWidth += ctx.measureText(segment.content).width;
    } else {
      totalWidth += measureText(font, segment.content, fontSize);
    }
  }

  return totalWidth;
}

/**
 * Word-wrap text to fit within maxWidth (supports emoji and Bengali)
 * Improved algorithm to prevent gaps and breaking
 */
export function wrapText(
  font: opentype.Font,
  text: string,
  fontSize: number,
  maxWidth: number,
  ctx?: CanvasRenderingContext2D
): string[] {
  const lines: string[] = [];
  const paragraphs = text.replace(/\r\n/g, "\n").trim().split("\n");

  for (const paragraph of paragraphs) {
    if (paragraph.trim() === "") {
      lines.push("");
      continue;
    }

    // Split by spaces but keep words together
    const words = paragraph.split(/\s+/).filter(Boolean);
    let currentLine = "";

    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      const testLine = currentLine ? currentLine + " " + word : word;
      
      // Use mixed measurement if ctx available, otherwise fall back to font-only
      const testWidth = ctx 
        ? measureMixedText(ctx, font, testLine, fontSize)
        : measureText(font, testLine, fontSize);

      if (testWidth <= maxWidth) {
        currentLine = testLine;
      } else {
        // If current line has content, push it
        if (currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          // Word is too long by itself - try character-level breaking
          let charLine = "";
          for (const char of word) {
            const charTest = charLine + char;
            const charWidth = ctx 
              ? measureMixedText(ctx, font, charTest, fontSize)
              : measureText(font, charTest, fontSize);
            
            if (charWidth <= maxWidth) {
              charLine = charTest;
            } else {
              if (charLine) {
                lines.push(charLine);
              }
              charLine = char;
            }
          }
          currentLine = charLine;
        }
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines;
}

/**
 * Draw text on canvas using opentype.js glyph paths for Bengali
 * and native canvas for emojis - this ensures both render correctly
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
  const lines = maxWidth ? wrapText(font, text, fontSize, maxWidth, ctx) : [text];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;

    const lineY = y + i * lineHeight;

    // Calculate total line width for alignment
    const lineWidth = measureMixedText(ctx, font, line, fontSize);
    
    let startX = x;
    if (textAlign === "center") {
      startX = x - lineWidth / 2;
    } else if (textAlign === "right") {
      startX = x - lineWidth;
    }

    // Split line into text and emoji segments
    const segments = splitTextAndEmoji(line);
    let currentX = startX;

    for (const segment of segments) {
      if (segment.type === "emoji") {
        // Draw emoji using native canvas (system emoji font)
        ctx.font = `${fontSize}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = fillColor;
        ctx.fillText(segment.content, currentX, lineY);
        currentX += ctx.measureText(segment.content).width;
      } else {
        // Draw Bengali text using opentype.js glyph paths
        const path = font.getPath(segment.content, currentX, lineY, fontSize);

        // Draw stroke first (if specified)
        if (strokeColor && strokeWidth > 0) {
          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = strokeWidth;
          ctx.lineJoin = "round";
          ctx.lineCap = "round";
          drawPath(ctx, path);
          ctx.stroke();
        }

        // Draw fill
        ctx.fillStyle = fillColor;
        drawPath(ctx, path);
        ctx.fill();

        currentX += measureText(font, segment.content, fontSize);
      }
    }
  }
}

/**
 * Helper function to draw opentype path commands
 */
function drawPath(ctx: CanvasRenderingContext2D, path: opentype.Path): void {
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
}

/**
 * Calculate total text block height
 */
export function calculateTextHeight(
  font: opentype.Font,
  text: string,
  fontSize: number,
  maxWidth: number,
  lineHeight: number,
  ctx?: CanvasRenderingContext2D
): number {
  const lines = wrapText(font, text, fontSize, maxWidth, ctx);
  return lines.length * lineHeight;
}
