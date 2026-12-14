import { performVehicleScan } from '../../lib/wank-game.js'

export async function onRequestPost(context) {
  const url = new URL(context.request.url)

  const isLocal =
    url.hostname === 'localhost' ||
    url.hostname === '127.0.0.1'

  if (!isLocal || context.env.WANK_DEV_TEST !== '1') {
    return new Response('Forbidden', { status: 403 })
  }

  const messageId =
    url.searchParams.get('id') || crypto.randomUUID()

  const result = await performVehicleScan(
    context.env.FISH_DB,
    'WankDuplicateTest',
    messageId
  )

  return Response.json(result)
}
