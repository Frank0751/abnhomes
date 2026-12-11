/**
 * How money is taken.
 *
 * There is no online payment: guests pay on arrival, or as arranged with the
 * team, and staff record each payment against the booking. This module lists
 * the ways money is accepted and reverses a payment that is handed back.
 */

import type { PaymentChannel, Currency } from '@prisma/client'
import { db } from '@/lib/db'
import { reverseEntry } from '@/lib/core/ledger'
import { notifyRefundProcessed } from '@/lib/notify'
import { raiseAlert } from '@/lib/alerts/dispatch'
import { formatMinor } from '@/lib/core/money'

export type SupportedChannel = {
  channel: PaymentChannel
  label: string
  description: string
  currencies: Currency[]
}

export function supportedChannels(): SupportedChannel[] {
  return [
    { channel: 'CASH', label: 'Cash', description: 'Paid to an ABN Homes officer against a numbered receipt', currencies: ['GHS', 'USD'] },
    { channel: 'MOMO_MTN', label: 'MTN MoMo', description: 'Sent to the office, then recorded by staff', currencies: ['GHS'] },
    { channel: 'MOMO_TELECEL', label: 'Telecel Cash', description: 'Sent to the office, then recorded by staff', currencies: ['GHS'] },
    { channel: 'MOMO_AIRTELTIGO', label: 'AirtelTigo Money', description: 'Sent to the office, then recorded by staff', currencies: ['GHS'] },
    { channel: 'BANK_TRANSFER', label: 'Bank transfer', description: 'Transfer to the ABN Homes account and send us the reference', currencies: ['GHS', 'USD'] },
  ]
}

/**
 * Reverse a recorded payment in the books. The money itself is handed or sent
 * back by staff. Idempotent: a ledger entry can only be reversed once.
 */
export async function refundPayment(args: {
  paymentId: string
  amountMinor?: number
  reason: string
  actorUserId?: string | null
}): Promise<{ ok: boolean; error?: string }> {
  const payment = await db.payment.findUnique({
    where: { id: args.paymentId },
    include: { ledgerEntries: true },
  })
  if (!payment) return { ok: false, error: 'Payment not found.' }
  if (payment.status !== 'CONFIRMED') return { ok: false, error: 'Only confirmed payments can be refunded.' }

  const amountMinor = Math.min(args.amountMinor ?? payment.amountMinor, payment.amountMinor)

  const creditEntry = payment.ledgerEntries.find((e) => e.kind === 'PAYMENT' && e.direction === 'CREDIT' && !e.reversesId)
  if (creditEntry) {
    await reverseEntry(creditEntry.id, { reason: args.reason, actorUserId: args.actorUserId })
  }
  await db.payment.update({ where: { id: payment.id }, data: { status: 'REVERSED' } })

  await raiseAlert('refund.processed', {
    title: `Refund recorded — ${payment.receiptNumber ?? payment.id.slice(0, 8)}`,
    body: `${formatMinor(amountMinor, payment.currency)} to be returned to ${payment.payerName ?? 'the payer'}.`,
    link: '/admin/money',
    propertyId: payment.propertyId,
    metadata: { ref: payment.receiptNumber ?? payment.id, amountMinor, currency: payment.currency },
  })

  await notifyRefundProcessed({
    partyId: payment.partyId,
    amountMinor,
    currency: payment.currency,
    receiptNumber: payment.receiptNumber,
    reference: payment.reference ?? payment.id,
  })

  return { ok: true }
}
