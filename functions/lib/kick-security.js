let cachedPublicKey = null
let cacheExpiresAt = 0

async function getKickPublicKey() {
  if (cachedPublicKey && Date.now() < cacheExpiresAt) {
    return cachedPublicKey
  }

  const response = await fetch(
    'https://api.kick.com/public/v1/public-key'
  )

  if (!response.ok) {
    throw new Error('Kick public key request failed')
  }

  const text = await response.text()

  let pem = text.trim()

  if (!pem.startsWith('-----BEGIN PUBLIC KEY-----')) {
    const result = JSON.parse(text)
    pem = result.data?.public_key ?? result.public_key
  }

  if (typeof pem !== 'string') {
    throw new Error('Invalid Kick public key')
  }

  const keyBytes = Uint8Array.from(
    atob(
      pem
        .replace(/-----BEGIN PUBLIC KEY-----/g, '')
        .replace(/-----END PUBLIC KEY-----/g, '')
        .replace(/\s/g, '')
    ),
    char => char.charCodeAt(0)
  )

  cachedPublicKey = await crypto.subtle.importKey(
    'spki',
    keyBytes,
    {
      name: 'RSASSA-PKCS1-v1_5',
      hash: 'SHA-256'
    },
    false,
    ['verify']
  )

  cacheExpiresAt = Date.now() + 3600000

  return cachedPublicKey
}

export async function verifyKickSignature(request, rawBody) {
  const messageId = request.headers.get(
    'Kick-Event-Message-Id'
  )

  const timestamp = request.headers.get(
    'Kick-Event-Message-Timestamp'
  )

  const signature = request.headers.get(
    'Kick-Event-Signature'
  )

  const eventTime = Date.parse(timestamp)

  if (!Number.isFinite(eventTime) ||
      Math.abs(Date.now() - eventTime) > 900000) {
    return false
  }

  if (!messageId || !timestamp || !signature) {
    return false
  }

  try {
    const publicKey = await getKickPublicKey()

    const signedData = new TextEncoder().encode(
      `${messageId}.${timestamp}.${rawBody}`
    )

    const signatureBytes = Uint8Array.from(
      atob(signature),
      char => char.charCodeAt(0)
    )

    return await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      publicKey,
      signatureBytes,
      signedData
    )

  } catch (error) {
    console.error('Kick verification failed:', error)
    return false
  }
}

export async function verifyWankEvent(request, rawBody, body) {
  if (
    request.headers.get('Kick-Event-Type') !==
    'chat.message.sent'
  ) {
    return false
  }

  if (
    body.broadcaster?.channel_slug?.toLowerCase() !==
    'darkovision'
  ) {
    return false
  }

  if (!body.sender?.username || !body.message_id) {
    return false
  }

  return await verifyKickSignature(request, rawBody)
}
