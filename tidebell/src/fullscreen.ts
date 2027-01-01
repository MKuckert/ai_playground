import { Sound } from './audio.ts';

// iPhones have no full screen for pages.
export const canFullscreen = !!(document.fullscreenEnabled && document.documentElement.requestFullscreen);

export const isFullscreen = () => !!document.fullscreenElement;

async function toggleNow() {
  try {
    if (isFullscreen()) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  } catch {
    Sound.fx('no');
  }
}

// Browsers only open full screen while a tap counts as finished, so a running tap has to end first.
export function toggleFullscreen() {
  if (isFullscreen() || (navigator.userActivation?.isActive ?? true)) toggleNow();
  else addEventListener('pointerup', toggleNow, { once: true, capture: true });
}
