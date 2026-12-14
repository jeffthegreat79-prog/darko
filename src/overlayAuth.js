export function getOverlayKey() {
  return new URLSearchParams(
    window.location.hash.slice(1)
  ).get('overlayKey') || ''
}

export function hasOverlayKey() {
  return Boolean(getOverlayKey())
}

export function overlayHeaders() {
  return {
    'Content-Type': 'application/json',
    'X-Darko-Overlay-Key': getOverlayKey()
  }
}
