/**
 * Turning a dollar price into the cedis actually charged.
 *
 * Rooms are priced in US dollars; a Ghana payment account charges cedis. The
 * rate is the newest one entered under Settings. The placeholder rate that
 * came with the system is refused: charging real money at an invented rate is
 * worse than not charging online at all.
 */

import { db } from '@/lib/db'

export async function chargeRate(now: Date = new Date()): Promise<number | null> {
  const row = await db.fxRate.findFirst({
    where: { from: 'USD', to: 'GHS', asOf: { lte: now }, NOT: { source: 'seed' } },
    orderBy: { asOf: 'desc' },
  })
  const rate = row ? Number(row.rate) : null
  return rate && rate > 0 ? rate : null
}

/** Pesewas for a number of US cents at this rate. */
export function toPesewas(usdMinor: number, rate: number): number {
  return Math.round(usdMinor * rate)
}
