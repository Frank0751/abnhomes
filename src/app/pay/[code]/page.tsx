import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { formatMinor } from '@/lib/core/money'
import { onlinePaymentsAvailable } from '@/lib/payments/gateway'
import { chargeRate } from '@/lib/payments/charge-rate'
import { formatDate } from '@/lib/core/dates'
import { PayForm } from './pay-form'

export const dynamic = 'force-dynamic'

/**
 * The guest payment page. Booking code in the URL is the capability — no
 * login required, but the code is unguessable. Shows exactly what is owed
 * and lets the guest pay in full or just the deposit, by MoMo or card.
 */
export default async function PayPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const reservation = await db.reservation.findUnique({
    where: { code: code.toUpperCase() },
    include: {
      unit: { include: { property: { select: { name: true, addressLine: true, city: true } } } },
      guest: { select: { name: true, email: true, phone: true } },
    },
  })
  if (!reservation) notFound()

  const paid = await db.allocation.aggregate({
    where: {
      chargeId: { in: (await db.charge.findMany({ where: { reservationId: reservation.id }, select: { id: true } })).map((c) => c.id) },
      payment: { status: 'CONFIRMED' },
    },
    _sum: { amountMinor: true },
  })
  const paidMinor = paid._sum.amountMinor ?? 0
  const balanceMinor = Math.max(reservation.totalMinor - paidMinor, 0)

  const alreadyPaid = balanceMinor <= 0 || ['CANCELLED'].includes(reservation.status)
  const rate = reservation.currency === 'GHS' ? null : await chargeRate()
  // Closed until a payment account is connected and, for dollar prices, a
  // real exchange rate has been entered.
  const canPayOnline = onlinePaymentsAvailable() && (reservation.currency === 'GHS' || rate !== null)

  return (
    <div className="min-h-dvh bg-[#eff3f0] bg-[radial-gradient(1100px_420px_at_50%_-120px,rgba(0,168,120,0.1),transparent)] py-10 px-4">
      <div className="mx-auto max-w-lg">
        <a href="/" className="mb-8 flex items-center justify-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/logo/abn-badge.png" alt="" className="size-7" />
          <span className="font-serif text-lg tracking-tight text-[#0c1a16]">ABN Homes</span>
        </a>

        <div className="rounded-2xl border border-black/[0.08] bg-white shadow-lifted">
          <div className="border-b border-black/[0.06] px-6 py-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8a93a5]">
              Booking {reservation.code}
            </p>
            <h1 className="mt-1 font-serif text-xl tracking-tight text-[#0c1a16]">
              {reservation.unit.name} · {reservation.unit.property.name}
            </h1>
            <p className="mt-1 text-sm text-[#5b6472]">
              {formatDate(reservation.checkIn)} → {formatDate(reservation.checkOut)} · {reservation.nights} night{reservation.nights === 1 ? '' : 's'} · {reservation.adults} guest{reservation.adults === 1 ? '' : 's'}
            </p>
          </div>

          {alreadyPaid ? (
            <div className="px-6 py-10 text-center">
              <p className="font-serif text-lg text-[#0c1a16]">This booking is settled in full. 🎉</p>
              <p className="mx-auto mt-2 max-w-sm text-sm text-[#5b6472]">
                Thank you — your receipt is in your guest portal. We look forward to welcoming you.
              </p>
              <a
                href="/portal"
                className="mt-5 inline-block rounded-lg bg-[#0c1a16] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#1a2233]"
              >
                Open my portal
              </a>
            </div>
          ) : !canPayOnline ? (
            <div className="px-6 py-10 text-center">
              <p className="font-serif text-lg text-[#0c1a16]">Pay {formatMinor(balanceMinor, reservation.currency)} with our team</p>
              <p className="mx-auto mt-2 max-w-sm text-sm text-[#5b6472]">
                Online payment is not open yet. Call or WhatsApp us with your booking code{' '}
                <strong className="text-[#0c1a16]">{reservation.code}</strong> and we will arrange it by Mobile Money or
                bank transfer.
              </p>
              <a
                href={`https://wa.me/233541704048?text=${encodeURIComponent(`Hello ABN Homes, I would like to pay for booking ${reservation.code}.`)}`}
                className="mt-5 inline-block rounded-lg bg-[#00a878] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#00916a]"
              >
                Message us on WhatsApp
              </a>
            </div>
          ) : (
            <PayForm
              rate={rate}
              reservationId={reservation.id}
              currency={reservation.currency}
              balanceMinor={balanceMinor}
              depositMinor={paidMinor > 0 ? 0 : Math.min(reservation.depositMinor, balanceMinor)}
              needsPhone={reservation.guest.phone ? false : true}
              suggestedPhone={reservation.guest.phone ?? ''}
            />
          )}

          <div className="border-t border-black/[0.06] px-6 py-4">
            <p className="text-center text-xs text-[#8a93a5]">
              Total {formatMinor(reservation.totalMinor, reservation.currency)} · Paid so far {formatMinor(paidMinor, reservation.currency)}
              {canPayOnline && ' · Secure payment powered by Paystack'}
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-[#8a93a5]">
          Questions? Call or WhatsApp +233 54 170 4048 — we reply fast.
        </p>
      </div>
    </div>
  )
}
