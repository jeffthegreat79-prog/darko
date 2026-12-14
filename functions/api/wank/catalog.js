import { vehicleTable } from '../../lib/wank.js'

export async function onRequestGet() {
  return Response.json({
    success: true,
    vehicles: vehicleTable
  }, {
    headers: { 'Cache-Control': 'no-store' }
  })
}
