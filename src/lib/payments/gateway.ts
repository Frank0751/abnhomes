/**
 * The payment seam.
 *
 * Every rail the business takes money on goes through here, so the ledger
 * never learns which provider was used. That is the point: PayPal is unproven
 * for a Ghanaian merchant, and if it turns out ABN can receive through it, or
 * through Flutterwave, or a bank API, adding it means writing one adapter —
 * not touching a single line of the money code.
 */

import type { Currency, PaymentChannel } from '@prisma/client'
import { db } from '@/lib/db'
import { recordPayment, reverseEntry } from '@/lib/core/ledger'
import { shortCode } from '@/lib/core/ids'
import { afterPaymentRecorded } from './after-payment'
import { notifyRefundProcessed } from '@/lib/notify'
import { chargeRate, toPesewas } from './charge-rate'
import * as paystack from './paystack'
import { raiseAlert } from '@/lib/alerts/dispatch'
import { formatMinor } from '@/lib/core/money'
import { siteUrl } from '@/lib/site-url'

const NOT_OPEN = 'Online payment is not open yet. Call or WhatsApp 054 170 4048 and we will arrange it.'

export const onlinePaymentsAvailable = paystack.onlinePaymentsAvailable

export type SupportedChannel = {
  channel: PaymentChannel
  label: string
  description: string
  currencies: Currency[]
  available: boolean
  note?: string
}

/**
 * What ABN can actually accept today. `available: false` entries are shown in
 * the interface as unavailable rather than hidden, so nobody wonders whether
 * the option was forgotten.
 */
export function supportedChannels(): SupportedChannel[] {
  return [
    {
      channel: 'MOMO_MTN',
      label: 'MTN MoMo',
      description: 'Approve the prompt on your handset',
      currencies: ['GHS'],
      available: true,
    },
    {
      channel: 'MOMO_TELECEL',
      label: 'Telecel Cash',
      description: 'Approve the prompt on your handset',
      currencies: ['GHS'],
      available: true,
    },
    {
      channel: 'MOMO_AIRTELTIGO',
      label: 'AirtelTigo Money',
      description: 'Approve the prompt on your handset',
      currencies: ['GHS'],
      available: true,
    },
    {
      channel: 'CARD',
      label: 'Visa or Mastercard',
      description: 'Pay by debit or credit card, including from abroad',
      currencies: ['GHS', 'USD'],
      available: true,
    },
    {
      channel: 'BANK_TRANSFER',
      label: 'Bank transfer',
      description: 'Transfer to the ABN Homes account and send us the reference',
      currencies: ['GHS', 'USD'],
      available: true,
    },
    {
      channel: 'CASH',
      label: 'Cash',
      description: 'Paid to an ABN Homes officer against a numbered receipt',
      currencies: ['GHS', 'USD'],
      available: true,
    },
    {
      channel: 'PAYPAL',
      label: 'PayPal',
      description: 'For guests paying from outside Ghana',
      currencies: ['USD'],
      available: false,
      note:
        'Not enabled. PayPal has historically been send-only for Ghanaian accounts — confirm with PayPal that ABN Homes can receive and withdraw before switching this on.',
    },
  ]
}

export function isChannelAvailable(channel: PaymentChannel): boolean {
  return supportedChannels().find((c) => c.channel === channel)?.available ?? false
}

export type StartPaymentArgs = {
  propertyId: string
  partyId: string
  amountMinor: number
  currency: Currency
  channel: PaymentChannel
  email?: string | null
  phone?: string | null
  callbackUrl?: string
  /** What this payment is for, carried through to the webhook. */
  metadata?: Record<string, unknown>
}

export type StartPaymentResult = {
  reference: string
  redirectUrl: string
  simulated: boolean
}

export type PaymentIntent = {
  propertyId: string
  partyId: string
  amountMinor: number
  currency: Currency
  /** Set when the amount was converted: what the provider was asked to take. */
  chargedMinor?: number
  chargedCurrency?: Currency
  rate?: number
  channel: PaymentChannel
  reservationId?: string
  email?: string | null
}

/**
 * Persist everything a callback, webhook or simulated checkout needs to
 * settle this reference later. IdempotencyRecord is a key→JSON store we
 * already trust for webhook dedupe; a payment intent belongs there too.
 */
async function storeIntent(reference: string, intent: PaymentIntent): Promise<void> {
  await db.idempotencyRecord.upsert({
    where: { key: `payint:${reference}` },
    create: { key: `payint:${reference}`, endpoint: 'payment.intent', statusCode: 0, response: intent },
    update: { response: intent },
  })
}

export async function loadIntent(reference: string): Promise<PaymentIntent | null> {
  const row = await db.idempotencyRecord.findUnique({ where: { key: `payint:${reference}` } })
  return (row?.response as PaymentIntent) ?? null
}

/**
 * Begin an online payment. Nothing is written to the ledger here — money is
 * only recorded once the provider confirms it, in `settleFromProvider`.
 */
export async function startPayment(args: StartPaymentArgs): Promise<StartPaymentResult> {
  if (!isChannelAvailable(args.channel)) {
    const channel = supportedChannels().find((c) => c.channel === args.channel)
    throw new Error(channel?.note ?? `${args.channel} is not enabled.`)
  }

  if (args.channel === 'CASH') {
    throw new Error('Cash is recorded directly by staff, not through the gateway.')
  }

  if (!paystack.onlinePaymentsAvailable()) throw new Error(NOT_OPEN)

  // The account is a Ghanaian one: it takes cedis. A dollar price is converted
  // at the rate under Settings, and the books stay in dollars.
  let converted: { chargedMinor: number; chargedCurrency: Currency; rate: number } | null = null
  if (args.currency !== 'GHS') {
    const rate = await chargeRate()
    if (!rate) {
      console.error('[payments] no exchange rate entered under Settings; online payment refused')
      throw new Error(NOT_OPEN)
    }
    converted = { chargedMinor: toPesewas(args.amountMinor, rate), chargedCurrency: 'GHS', rate }
  }
  const chargeMinor = converted?.chargedMinor ?? args.amountMinor
  const chargeCurrency: Currency = converted?.chargedCurrency ?? args.currency

  const reference = `ABN${Date.now().toString(36).toUpperCase()}${shortCode(4)}`

  const party = await db.party.findUniqueOrThrow({ where: { id: args.partyId } })
  const email = args.email ?? party.email ?? `${party.id}@guests.abnhomesltd.com`

  await storeIntent(reference, {
    propertyId: args.propertyId,
    partyId: args.partyId,
    amountMinor: args.amountMinor,
    currency: args.currency,
    channel: args.channel,
    reservationId: (args.metadata?.reservationId as string | undefined) ?? undefined,
    email,
    ...(converted ?? {}),
  })

  const callbackUrl = args.callbackUrl ?? `${siteUrl()}/payments/callback?reference=${encodeURIComponent(reference)}`

  // Simulation mode: our own test checkout page carries the full context, so
  // the demo flow settles exactly like the real one will.
  if (paystack.isSimulated()) {
    const params = new URLSearchParams({
      reference,
      amount: String(args.amountMinor),
      currency: args.currency,
      channel: args.channel,
    })
    return {
      reference,
      redirectUrl: `/payments/simulate?${params.toString()}`,
      simulated: true,
    }
  }

  const result = await paystack.initialisePayment({
    amountMinor: chargeMinor,
    currency: chargeCurrency,
    email,
    channel: args.channel,
    reference,
    phone: args.phone ?? party.phone,
    callbackUrl,
    metadata: {
      ...args.metadata,
      propertyId: args.propertyId,
      partyId: args.partyId,
      ...(converted ? { priceMinor: args.amountMinor, priceCurrency: args.currency, rate: converted.rate } : {}),
    },
  })

  return {
    reference: result.reference,
    redirectUrl: result.authorizationUrl,
    simulated: false,
  }
}

/**
 * Record a payment the provider has confirmed.
 *
 * Idempotent on the provider reference, because a webhook and a callback will
 * both arrive for the same transaction, sometimes at the same moment, and
 * sometimes more than once.
 */
export async function settleFromProvider(args: {
  reference: string
  propertyId: string
  partyId: string
  notes?: string | null
}): Promise<{ recorded: boolean; paymentId?: string; reason?: string }> {
  const verified = await paystack.verifyPayment(args.reference)

  if (verified.status !== 'success') {
    return { recorded: false, reason: `Payment is ${verified.status}.` }
  }

  const existing = await db.payment.findFirst({
    where: { OR: [{ providerRef: verified.providerRef }, { reference: args.reference }] },
  })
  if (existing) {
    return { recorded: false, paymentId: existing.id, reason: 'Already recorded.' }
  }

  // A converted charge is recorded in the currency the booking is priced in,
  // so it settles that booking. Short payment counts only for what arrived.
  let amountMinor = verified.amountMinor
  let currency = verified.currency
  let conversionNote: string | null = null
  const intent = await loadIntent(args.reference)
  if (intent?.chargedMinor && intent.rate && verified.currency === intent.chargedCurrency) {
    currency = intent.currency
    amountMinor =
      verified.amountMinor >= intent.chargedMinor
        ? intent.amountMinor
        : Math.floor(verified.amountMinor / intent.rate)
    conversionNote = `Charged ${formatMinor(verified.amountMinor, verified.currency)} at 1 USD = ${intent.rate} GHS`
  }

  const { payment } = await recordPayment({
    propertyId: args.propertyId,
    partyId: args.partyId,
    amountMinor,
    currency,
    channel: paystack.channelFromPaystack(verified.channel, verified.payerPhone),
    receivedAt: verified.paidAt ?? new Date(),
    reference: args.reference,
    providerRef: verified.providerRef,
    payerName: verified.payerName,
    payerPhone: verified.payerPhone,
    status: 'CONFIRMED',
    notes: [args.notes, conversionNote].filter(Boolean).join(' · ') || null,
    idempotencyKey: `provider:${verified.providerRef}`,
  })

  // Receipt to the guest and, when the payment settles a booking, the
  // instant-book confirmation. Idempotent — safe under webhook retries.
  await afterPaymentRecorded(payment.id)

  return { recorded: true, paymentId: payment.id }
}

export const verifyWebhookSignature = paystack.verifyWebhookSignature
export const gatewayIsSimulated = paystack.isSimulated

/**
 * Refund a recorded payment through the original rail and reverse it in the
 * ledger. Idempotent: a ledger entry can only be reversed once.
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
  if (payment.status !== 'CONFIRMED') {
    return { ok: false, error: 'Only confirmed payments can be refunded.' }
  }

  const amountMinor = Math.min(args.amountMinor ?? payment.amountMinor, payment.amountMinor)

  if (payment.providerRef && !payment.providerRef.startsWith('sim_')) {
    try {
      // The provider holds cedis for a converted charge: refund the same
      // share of what was taken, at the rate it was taken at.
      const intent = payment.reference ? await loadIntent(payment.reference) : null
      if (intent?.chargedMinor && intent.chargedCurrency) {
        const share = Math.round((amountMinor / intent.amountMinor) * intent.chargedMinor)
        await paystack.refundPayment(payment.providerRef, share, intent.chargedCurrency)
      } else {
        await paystack.refundPayment(payment.providerRef, amountMinor, payment.currency)
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      return { ok: false, error: `The gateway refused the refund: ${message}` }
    }
  } else {
    console.info(`[refund:simulated] ${payment.reference} — ${amountMinor} minor`)
  }

  const creditEntry = payment.ledgerEntries.find(
    (e) => e.kind === 'PAYMENT' && e.direction === 'CREDIT' && !e.reversesId
  )
  if (creditEntry) {
    await reverseEntry(creditEntry.id, { reason: args.reason, actorUserId: args.actorUserId })
  }

  await db.payment.update({ where: { id: payment.id }, data: { status: 'REVERSED' } })

  await raiseAlert('refund.processed', {
    title: `Refund issued — ${payment.receiptNumber ?? payment.id.slice(0, 8)}`,
    body: `${formatMinor(amountMinor, payment.currency)} back to ${payment.payerName ?? 'the payer'}.`,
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
