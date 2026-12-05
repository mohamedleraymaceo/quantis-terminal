
import type { Candle } from '../services/marketApi'

// NORMALIZED PERFORMANCE — BASE 100

export function normalizePrices(data: Candle[]) {

  if (data.length === 0 || data[0].close <= 0) {
    return []
  }

  const initialPrice = data[0].close

  return data.map(candle => ({
    time: candle.time,
    value: (candle.close / initialPrice) * 100,
  }))
}

// DAILY RETURNS

export function calculateDailyReturns(
  data: Candle[]
): number[] {

  const returns: number[] = []

  for (let i = 1; i < data.length; i++) {

    const previous = data[i - 1].close
    const current = data[i].close

    if (previous > 0) {
      returns.push(current / previous - 1)
    }

  }

  return returns
}

// CUMULATIVE RETURN

export function calculateCumulativeReturn(
  data: Candle[]
): number | null {

  if (data.length < 2 || data[0].close <= 0) {
    return null
  }

  const firstPrice = data[0].close
  const lastPrice = data[data.length - 1].close

  return (lastPrice / firstPrice - 1) * 100
}

// ANNUALIZED VOLATILITY

export function calculateVolatility(
  data: Candle[]
): number | null {

  const returns = calculateDailyReturns(data)

  if (returns.length < 2) {
    return null
  }

  const mean = returns.reduce(
    (sum, value) => sum + value,
    0
  ) / returns.length

  const variance = returns.reduce(
    (sum, value) => sum + (value - mean) ** 2,
    0
  ) / (returns.length - 1)

  return Math.sqrt(variance) * Math.sqrt(252) * 100
}

// MAXIMUM DRAWDOWN

export function calculateMaxDrawdown(
  data: Candle[]
): number | null {

  if (data.length < 2 || data[0].close <= 0) {
    return null
  }

  let peak = data[0].close
  let maxDrawdown = 0

  for (const candle of data) {

    peak = Math.max(peak, candle.close)

    const drawdown = candle.close / peak - 1

    maxDrawdown = Math.min(maxDrawdown, drawdown)

  }

  return maxDrawdown * 100
}

// COMMON TRADING DATES

export function alignHistories(
  histories: Record<string, Candle[]>
): Record<string, Candle[]> {

  const tickers = Object.keys(histories)

  if (tickers.length === 0) {
    return {}
  }

  const dateSets = tickers.map(ticker =>
    new Set(histories[ticker].map(candle => candle.time))
  )

  const commonDates = histories[tickers[0]]
    .map(candle => candle.time)
    .filter(date =>
      dateSets.every(set => set.has(date))
    )

  const commonSet = new Set(commonDates)

  return Object.fromEntries(
    tickers.map(ticker => [
      ticker,
      histories[ticker]
        .filter(candle => commonSet.has(candle.time))
        .sort((a, b) => a.time.localeCompare(b.time)),
    ])
  )
}
