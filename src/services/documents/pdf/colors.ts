/** Conversion des couleurs oklch (Tailwind v4) en rgb, indispensable à html2canvas. */
const tempCanvas = typeof document !== "undefined" ? document.createElement("canvas") : null;
const tempCtx = tempCanvas ? tempCanvas.getContext("2d") : null;

function parseComponent(val: string, maxVal: number): number {
  if (!val || val === "none") return 0;
  if (val.endsWith("%")) {
    return (parseFloat(val) / 100) * (maxVal === 360 ? 360 : 1);
  }
  if (val.endsWith("deg")) {
    return parseFloat(val);
  }
  return parseFloat(val);
}

function gammaCorrect(c: number): number {
  const absC = c < 0 ? 0 : c;
  const corrected = absC <= 0.0031308 ? 12.92 * absC : 1.055 * Math.pow(absC, 1 / 2.4) - 0.055;
  return Math.min(255, Math.max(0, Math.round(corrected * 255)));
}

/**
 * Converts an oklch(...) string into a standard rgb(...) or rgba(...) string
 */
export function oklchToRgbString(oklchMatch: string): string {
  try {
    // 1. Try browser canvas 2d parsing if supported natively
    if (tempCtx) {
      try {
        tempCtx.fillStyle = "#123456";
        tempCtx.fillStyle = oklchMatch;
        if (tempCtx.fillStyle && tempCtx.fillStyle !== "#123456") {
          return tempCtx.fillStyle;
        }
      } catch {
        // Fallback to JS math
      }
    }

    // 2. Pure JS Math Fallback for OKLCH
    const match = oklchMatch.match(/oklch\(\s*([\s\S]+?)\s*\)/i);
    if (!match) return "#000000";
    const inner = match[1].trim();

    const [colorPart, alphaPart] = inner.split("/");
    const parts = colorPart.trim().split(/\s+/);
    if (parts.length < 3) return "#000000";

    let l = parseComponent(parts[0], 1);
    let c = parseComponent(parts[1], 1);
    let h = parseComponent(parts[2], 360);

    if (isNaN(l)) l = 0;
    if (isNaN(c)) c = 0;
    if (isNaN(h)) h = 0;

    let a = 1;
    if (alphaPart) {
      a = parseComponent(alphaPart.trim(), 1);
      if (isNaN(a)) a = 1;
    }

    const hRad = (h * Math.PI) / 180;
    const aComp = c * Math.cos(hRad);
    const bComp = c * Math.sin(hRad);

    const l_ = l + 0.3963377774 * aComp + 0.2158037573 * bComp;
    const m_ = l - 0.1055613458 * aComp - 0.0638541728 * bComp;
    const s_ = l - 0.0894841775 * aComp - 1.291485548 * bComp;

    const l3 = l_ * l_ * l_;
    const m3 = m_ * m_ * m_;
    const s3 = s_ * s_ * s_;

    const rLinear = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
    const gLinear = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
    const bLinear = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3;

    const r = gammaCorrect(rLinear);
    const g = gammaCorrect(gLinear);
    const b = gammaCorrect(bLinear);

    if (a < 1) {
      return `rgba(${r}, ${g}, ${b}, ${Number(a.toFixed(3))})`;
    }
    return `rgb(${r}, ${g}, ${b})`;
  } catch {
    return "#000000";
  }
}

/**
 * Converts any CSS oklch() or oklab() color strings into standard hex/rgb color strings
 */
export function convertOklchToRgb(colorStr: string): string {
  if (!colorStr || typeof colorStr !== "string" || (!colorStr.includes("oklch") && !colorStr.includes("oklab"))) {
    return colorStr || "";
  }

  return colorStr.replace(/oklch\([\s\S]*?\)/gi, (m) => oklchToRgbString(m)).replace(/oklab\([\s\S]*?\)/gi, "#000000");
}

/**
 * Temporarily replaces all oklch() color functions inside all <style> tags in document.head
 * so that html2canvas can safely read document.styleSheets without crashing on unsupported CSS color functions.
 */
export function sanitizeMainDocumentStylesForHtml2Canvas(): () => void {
  const styles = Array.from(document.querySelectorAll("style"));
  const originalContents: { el: HTMLStyleElement; content: string }[] = [];

  styles.forEach((style) => {
    if (style.textContent && (style.textContent.includes("oklch") || style.textContent.includes("oklab"))) {
      originalContents.push({ el: style, content: style.textContent });
      style.textContent = convertOklchToRgb(style.textContent);
    }
  });

  return () => {
    originalContents.forEach(({ el, content }) => {
      try {
        el.textContent = content;
      } catch {
        // Ignore if element removed
      }
    });
  };
}

/**
 * Cleans all cloned DOM elements, style tags, and inline styles before html2canvas renders
 * to guarantee that no unsupported oklch() CSS color functions reach html2canvas.
 */
export function sanitizeClonedDocForCanvas(clonedDoc: Document, forceLightTheme = false) {
  try {
    if (forceLightTheme) {
      const root = clonedDoc.documentElement;
      root.setAttribute("data-theme", "light");
      root.style.setProperty("color-scheme", "light");
      root.style.setProperty("background", "#ffffff");
      clonedDoc.querySelectorAll<HTMLElement>("[data-theme]").forEach((el) => {
        el.setAttribute("data-theme", "light");
      });

      const body = clonedDoc.body;
      if (body) {
        body.setAttribute("data-theme", "light");
        body.style.setProperty("background", "#ffffff");
        body.style.setProperty("color", "#0f172a");
        body.style.setProperty("color-scheme", "light");
      }
    }

    // 1. Sanitize all <style> blocks
    const styleEls = clonedDoc.querySelectorAll("style");
    styleEls.forEach((s) => {
      if (s.textContent && (s.textContent.includes("oklch") || s.textContent.includes("oklab"))) {
        s.textContent = convertOklchToRgb(s.textContent);
      }
    });

    // 2. Traverse all elements and explicitly set inline RGB/HEX properties
    const allElements = clonedDoc.querySelectorAll<HTMLElement>("*");
    allElements.forEach((el) => {
      try {
        const comp = clonedDoc.defaultView?.getComputedStyle(el) || window.getComputedStyle(el);
        if (comp) {
          const propsToFix = [
            "color",
            "backgroundColor",
            "borderColor",
            "borderTopColor",
            "borderRightColor",
            "borderBottomColor",
            "borderLeftColor",
            "outlineColor",
            "fill",
            "stroke",
            "boxShadow",
            "backgroundImage",
          ] as const;

          propsToFix.forEach((prop) => {
            const val = comp.getPropertyValue(prop) || (comp as any)[prop];
            if (val && (val.includes("oklch") || val.includes("oklab"))) {
              const cleaned = convertOklchToRgb(val);
              el.style.setProperty(prop, cleaned, "important");
            }
          });
        }

        const rawStyle = el.getAttribute("style");
        if (rawStyle && (rawStyle.includes("oklch") || rawStyle.includes("oklab"))) {
          el.setAttribute("style", convertOklchToRgb(rawStyle));
        }
      } catch {
        // Continue on individual element errors
      }
    });
  } catch (err) {
    console.warn("Color sanitization warning:", err);
  }
}
