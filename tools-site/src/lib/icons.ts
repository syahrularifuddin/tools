// Icons for Svelte islands, as raw SVG strings. Each is a separate pure export so a
// bundle only carries the icons its component uses. Size them with CSS on the wrapper
// (default 1em via the svg width/height below).
import copyRaw from 'lucide-static/icons/copy.svg?raw';
import checkRaw from 'lucide-static/icons/check.svg?raw';
import downloadRaw from 'lucide-static/icons/download.svg?raw';
import xRaw from 'lucide-static/icons/x.svg?raw';
import plusRaw from 'lucide-static/icons/plus.svg?raw';
import trashRaw from 'lucide-static/icons/trash-2.svg?raw';
import refreshRaw from 'lucide-static/icons/refresh-cw.svg?raw';
import playRaw from 'lucide-static/icons/play.svg?raw';
import pauseRaw from 'lucide-static/icons/pause.svg?raw';
import swapRaw from 'lucide-static/icons/arrow-up-down.svg?raw';
import uploadRaw from 'lucide-static/icons/upload.svg?raw';
import cameraRaw from 'lucide-static/icons/camera.svg?raw';
import flagRaw from 'lucide-static/icons/flag.svg?raw';
import squareRaw from 'lucide-static/icons/square.svg?raw';
import volumeRaw from 'lucide-static/icons/volume-2.svg?raw';

/** Strip comments/whitespace and size to 1em so the icon follows the font size. */
function prep(svg: string): string {
  return svg.replace(/<!--[\s\S]*?-->/g, '').replace(/\n\s*/g, ' ').trim()
    .replace(/^<svg[^>]*>/, (o) => o.replace(/\s(width|height|class)="[^"]*"/g, '')
      .replace('<svg', '<svg width="1em" height="1em" aria-hidden="true" focusable="false"'));
}

export const iCopy = /* @__PURE__ */ prep(copyRaw);
export const iCheck = /* @__PURE__ */ prep(checkRaw);
export const iDownload = /* @__PURE__ */ prep(downloadRaw);
export const iX = /* @__PURE__ */ prep(xRaw);
export const iPlus = /* @__PURE__ */ prep(plusRaw);
export const iTrash = /* @__PURE__ */ prep(trashRaw);
export const iRefresh = /* @__PURE__ */ prep(refreshRaw);
export const iPlay = /* @__PURE__ */ prep(playRaw);
export const iPause = /* @__PURE__ */ prep(pauseRaw);
export const iSwap = /* @__PURE__ */ prep(swapRaw);
export const iUpload = /* @__PURE__ */ prep(uploadRaw);
export const iCamera = /* @__PURE__ */ prep(cameraRaw);
export const iFlag = /* @__PURE__ */ prep(flagRaw);
export const iStop = /* @__PURE__ */ prep(squareRaw);
export const iVolume = /* @__PURE__ */ prep(volumeRaw);
