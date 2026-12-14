export function authorizeOverlay(request, env) {
  const expected = env.OVERLAY_ACCESS_KEY
  const supplied = request.headers.get('X-Darko-Overlay-Key')

  if (!expected || !supplied || supplied !== expected) {
    return Response.json({
      success: false,
      error: 'Unauthorized overlay'
    }, {
      status: 403,
      headers: { 'Cache-Control': 'no-store' }
    })
  }

  return null
}
