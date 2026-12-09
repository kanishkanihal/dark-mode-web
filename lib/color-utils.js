(function initColorUtils(root) {
  "use strict";

  function parseColor(value) {
    if (!value || value === "transparent") return null;

    const match = value.match(
      /^rgba?\(\s*([\d.]+)\s*[, ]\s*([\d.]+)\s*[, ]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i,
    );
    if (!match) return null;

    const alpha = match[4]
      ? match[4].endsWith("%")
        ? Number.parseFloat(match[4]) / 100
        : Number.parseFloat(match[4])
      : 1;

    return {
      r: Math.min(255, Number.parseFloat(match[1])),
      g: Math.min(255, Number.parseFloat(match[2])),
      b: Math.min(255, Number.parseFloat(match[3])),
      a: Math.max(0, Math.min(1, alpha)),
    };
  }

  function luminance({ r, g, b }) {
    const linear = [r, g, b].map((channel) => {
      const value = channel / 255;
      return value <= 0.04045
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  }

  function rgbToHsl({ r, g, b }) {
    const red = r / 255;
    const green = g / 255;
    const blue = b / 255;
    const max = Math.max(red, green, blue);
    const min = Math.min(red, green, blue);
    const delta = max - min;
    let hue = 0;

    if (delta) {
      if (max === red) hue = ((green - blue) / delta) % 6;
      else if (max === green) hue = (blue - red) / delta + 2;
      else hue = (red - green) / delta + 4;
      hue = Math.round(hue * 60);
      if (hue < 0) hue += 360;
    }

    const lightness = (max + min) / 2;
    const saturation =
      delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
    return { h: hue, s: saturation * 100, l: lightness * 100 };
  }

  function darkBackground(color) {
    const { h, s, l } = rgbToHsl(color);
    const targetLightness = Math.max(8, Math.min(22, 8 + (100 - l) * 0.18));
    return `hsl(${h} ${Math.min(s, 45).toFixed(1)}% ${targetLightness.toFixed(1)}%)`;
  }

  function lightText(color) {
    const { h, s, l } = rgbToHsl(color);
    const targetLightness = Math.max(78, Math.min(94, 78 + (50 - l) * 0.25));
    return `hsl(${h} ${Math.min(s, 55).toFixed(1)}% ${targetLightness.toFixed(1)}%)`;
  }

  const api = { parseColor, luminance, darkBackground, lightText };
  root.TabDarkModeColors = api;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis === "undefined" ? this : globalThis);
