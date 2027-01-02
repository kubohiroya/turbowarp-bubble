import type { BubbleStyleInput } from "./composition.js";
import { bubbleBodySizeForContent, renderBubbleSvg } from "./bubble-svg.js";
import { wrapText } from "./text-layout.js";

export const speechKey = Symbol.for("@kubohiroya/turbowarp-bubble/speech/v1");

/** A plain-text snapshot. It neither claims the sprite's drawable nor plays assets. */
function snapshot(style: BubbleStyleInput) {
  const visual =
    style.visualStyle ?? (style.name === "think" ? "THINKING" : "NORMAL");
  const fontFamily = "Noto Sans JP, sans-serif";
  const fontSize = 14;
  return (
    text: string,
    maxWidth: number,
    measure: (text: string, font: string) => number,
  ) => {
    // The canonical SVG reserves 24 units on each side for the outline and tail.
    const wrapped = wrapText({
      text,
      maxWidth: Math.max(
        1,
        Math.min(style.maxWidth ?? maxWidth, maxWidth - 48),
      ),
      measureText: (line) => measure(line, `${fontSize}px ${fontFamily}`),
      locale: style.textLocale ?? "ja",
    });
    const size = bubbleBodySizeForContent({
      styles: [visual],
      contentWidth: Math.ceil(wrapped.maxLineWidth),
      contentHeight: Math.ceil(wrapped.lines.length * fontSize * 1.35),
    });
    const svg = renderBubbleSvg({
      ...size,
      style: visual,
      lines: wrapped.lines.map((line) => line.text),
      fontFamily,
      fontSize,
      tailDirection: 180,
      tailLength: Math.min(style.tailLength ?? 18, 20),
      ...(style.fillColor && { fillColor: style.fillColor }),
      ...(style.borderColor && { borderColor: style.borderColor }),
    });
    return { ...size, svg };
  };
}

/** The VM keeps the port across projects but its style map is reset on project change. */
export function installSpeech(
  runtime: object,
  styles: ReadonlyMap<string, BubbleStyleInput>,
) {
  const port = Object.freeze({
    get(name: string) {
      const style = styles.get(name);
      return style && snapshot(style);
    },
  });
  if (
    !Object.isExtensible(runtime) ||
    Object.getOwnPropertyDescriptor(runtime, speechKey)?.configurable === false
  )
    return;
  Object.defineProperty(runtime, speechKey, {
    value: port,
    configurable: true,
  });
  return () => {
    if (Reflect.get(runtime, speechKey) === port)
      Reflect.deleteProperty(runtime, speechKey);
  };
}
