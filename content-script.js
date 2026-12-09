(function installTabDarkMode() {
  "use strict";

  if (globalThis.__tabDarkModeController) return;

  const colors = globalThis.TabDarkModeColors;
  const root = document.documentElement;
  const mediaTags = new Set([
    "IMG",
    "VIDEO",
    "PICTURE",
    "CANVAS",
    "SVG",
    "IFRAME",
    "OBJECT",
    "EMBED",
  ]);
  const changed = [];
  let processed = new WeakSet();
  let observer = null;
  let enabled = false;
  let nativeDark = false;
  let queuedFrame = 0;

  function pageCanvasColor() {
    const rootColor = colors.parseColor(getComputedStyle(root).backgroundColor);
    if (rootColor && rootColor.a > 0.1) return rootColor;

    const bodyColor =
      document.body &&
      colors.parseColor(getComputedStyle(document.body).backgroundColor);
    return bodyColor && bodyColor.a > 0.1
      ? bodyColor
      : { r: 255, g: 255, b: 255, a: 1 };
  }

  function effectiveBackground(element) {
    let current = element;
    while (current) {
      const color = colors.parseColor(getComputedStyle(current).backgroundColor);
      if (color && color.a > 0.1) return color;
      current = current.parentElement;
    }
    return pageCanvasColor();
  }

  function pageIsAlreadyDark() {
    const points = [];
    const columns = 5;
    const rows = 5;

    for (let x = 0; x < columns; x += 1) {
      for (let y = 0; y < rows; y += 1) {
        const element = document.elementFromPoint(
          ((x + 0.5) * innerWidth) / columns,
          ((y + 0.5) * innerHeight) / rows,
        );
        if (element) points.push(colors.luminance(effectiveBackground(element)));
      }
    }

    if (!points.length) {
      return colors.luminance(effectiveBackground(document.body || root)) < 0.28;
    }

    const darkSamples = points.filter((value) => value < 0.28).length;
    const average = points.reduce((sum, value) => sum + value, 0) / points.length;
    return darkSamples / points.length >= 0.6 && average < 0.3;
  }

  function saveAndSet(element, property, value) {
    const previousValue = element.style.getPropertyValue(property);
    const previousPriority = element.style.getPropertyPriority(property);
    element.style.setProperty(property, value, "important");
    changed.push({ element, property, previousValue, previousPriority });
  }

  function transformElement(element) {
    if (!(element instanceof HTMLElement) || processed.has(element)) return;
    processed.add(element);
    if (mediaTags.has(element.tagName)) return;

    const style = getComputedStyle(element);
    if (style.display === "none") return;

    const background = colors.parseColor(style.backgroundColor);
    if (
      background &&
      background.a > 0.1 &&
      colors.luminance(background) > 0.42
    ) {
      saveAndSet(element, "background-color", colors.darkBackground(background));
    }

    const foreground = colors.parseColor(style.color);
    if (
      foreground &&
      foreground.a > 0.1 &&
      colors.luminance(foreground) < 0.36
    ) {
      saveAndSet(element, "color", colors.lightText(foreground));
    }

    const border = colors.parseColor(style.borderTopColor);
    if (
      style.borderTopStyle !== "none" &&
      border &&
      border.a > 0.1 &&
      colors.luminance(border) > 0.45
    ) {
      saveAndSet(element, "border-color", "hsl(0 0% 34%)");
    }
  }

  function transformTree(node) {
    if (!(node instanceof Element)) return;
    transformElement(node);
    node.querySelectorAll("*").forEach(transformElement);
  }

  function watchForChanges() {
    observer = new MutationObserver((mutations) => {
      if (queuedFrame) return;
      queuedFrame = requestAnimationFrame(() => {
        queuedFrame = 0;
        mutations.forEach((mutation) => {
          mutation.addedNodes.forEach(transformTree);
        });
      });
    });
    observer.observe(root, { childList: true, subtree: true });
  }

  function enable() {
    if (enabled) return status();
    nativeDark = pageIsAlreadyDark();
    if (nativeDark) return status();

    enabled = true;
    root.dataset.tabDarkMode = "on";
    if (colors.luminance(pageCanvasColor()) > 0.42) {
      saveAndSet(root, "background-color", "hsl(0 0% 8%)");
    }
    transformTree(root);
    watchForChanges();
    return status();
  }

  function disable() {
    if (!enabled) return status();
    enabled = false;
    observer?.disconnect();
    observer = null;
    if (queuedFrame) cancelAnimationFrame(queuedFrame);
    queuedFrame = 0;

    for (let index = changed.length - 1; index >= 0; index -= 1) {
      const record = changed[index];
      if (record.previousValue) {
        record.element.style.setProperty(
          record.property,
          record.previousValue,
          record.previousPriority,
        );
      } else {
        record.element.style.removeProperty(record.property);
      }
    }
    changed.length = 0;
    processed = new WeakSet();
    root.removeAttribute("data-tab-dark-mode");
    return status();
  }

  function status() {
    return { enabled, nativeDark };
  }

  function inspect() {
    if (!enabled) nativeDark = pageIsAlreadyDark();
    return status();
  }

  globalThis.__tabDarkModeController = { enable, disable, inspect, status };
})();
