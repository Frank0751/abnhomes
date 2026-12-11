'use client'

import { useEffect, useState } from 'react'

/**
 * A figure that counts up to its value when the page opens. The server and
 * the first paint already show the real number, so nothing is ever wrong or
 * missing; the animation is only decoration, and is skipped for people who
 * ask for reduced motion.
 */
export function CountUp({ value }: { value: string }) {
  const [shown, setShown] = useState(value)

  useEffect(() => {
    const match = value.match(/^([^\d-]*)(-?\d[\d,]*(?:\.\d+)?)(.*)$/)
    let frame = 0
    if (!match || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      frame = requestAnimationFrame(() => setShown(value))
      return () => cancelAnimationFrame(frame)
    }
    const [, before, digits, after] = match
    const target = Number(digits.replace(/,/g, ''))
    const decimals = digits.split('.')[1]?.length ?? 0
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 700)
      const current = target * (1 - Math.pow(1 - t, 3))
      setShown(
        t === 1
          ? value
          : `${before}${current.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${after}`
      )
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value])

  return <>{shown}</>
}
