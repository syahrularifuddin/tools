// Icons for Svelte islands, as raw SVG strings. Each re-export is its own module, so a bundle
// only carries the icons it uses. astro.config.mjs (plugin "lucide-icons") strips comments and
// sizes them to 1em at build time; size them with CSS on the wrapper.
export { default as iCopy } from 'lucide-static/icons/copy.svg?raw';
export { default as iCheck } from 'lucide-static/icons/check.svg?raw';
export { default as iDownload } from 'lucide-static/icons/download.svg?raw';
export { default as iX } from 'lucide-static/icons/x.svg?raw';
export { default as iPlus } from 'lucide-static/icons/plus.svg?raw';
export { default as iTrash } from 'lucide-static/icons/trash-2.svg?raw';
export { default as iRefresh } from 'lucide-static/icons/refresh-cw.svg?raw';
export { default as iPlay } from 'lucide-static/icons/play.svg?raw';
export { default as iPause } from 'lucide-static/icons/pause.svg?raw';
export { default as iSwap } from 'lucide-static/icons/arrow-up-down.svg?raw';
export { default as iUpload } from 'lucide-static/icons/upload.svg?raw';
export { default as iCamera } from 'lucide-static/icons/camera.svg?raw';
export { default as iFlag } from 'lucide-static/icons/flag.svg?raw';
export { default as iStop } from 'lucide-static/icons/square.svg?raw';
export { default as iVolume } from 'lucide-static/icons/volume-2.svg?raw';
