# Tab Dark Mode

A small Manifest V3 extension for Brave and other Chromium browsers. Its single
toggle temporarily darkens the active tab. The setting is intentionally not
stored: reloading or closing the page restores the original site.

## Load in Brave

1. Open `brave://extensions`.
2. Enable **Developer mode**.
3. Choose **Load unpacked** and select this repository folder.
4. Open an HTTP or HTTPS page, select the extension in the toolbar, and turn on
   **Use on this tab**.

To test it, try a light page, reload it to confirm the effect resets, then try a
page that is already dark. Brave internal pages such as `brave://settings` do
not allow extension injection.

## Development

Requires Node.js 18 or newer. There are no runtime or development dependencies.

```sh
npm test
npm run validate
npm run package
```

`npm run package` creates `tab-dark-mode.zip`, ready for extension-package
inspection or upload.

## How it works

The extension requests only `activeTab` and `scripting`. Opening the popup
injects a controller into the current page; no background service worker,
storage, browsing history, or persistent host access is used. When enabled, the
controller:

- samples visible page backgrounds and does nothing when the page is already
  predominantly dark;
- maps light element backgrounds, dark text, and light borders to dark-theme
  colors while retaining some original hue;
- leaves images, video, canvas, SVG, embeds, and background images intact;
- observes newly added page content; and
- records every inline change so switching off restores the original styles.

## Known limitations

- Heuristic color conversion cannot perfectly theme every site. Highly custom
  controls, pseudo-elements, closed shadow roots, and content inside cross-origin
  frames may retain their original colors.
- Sites that continuously rewrite inline styles can conflict with the temporary
  overrides.
- Dark-page detection is based on a viewport sample, so unusual mixed or
  split-color layouts can be classified imperfectly.
