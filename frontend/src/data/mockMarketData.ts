
export type MarketCandle = {
  time: string
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export const stocks = [
  { ticker: 'AAPL', name: 'Apple', price: 231.42, change: 1.24 },
  { ticker: 'NVDA', name: 'Nvidia', price: 142.85, change: 2.81 },
  { ticker: 'MSFT', name: 'Microsoft', price: 428.76, change: 0.73 },
  { ticker: 'TSLA', name: 'Tesla', price: 348.12, change: -1.42 },
  { ticker: 'AMZN', name: 'Amazon', price: 218.64, change: 1.09 },
]

export const markets = [
  { name: 'S&P 500', change: 0.82 },
  { name: 'NASDAQ', change: 1.25 },
  { name: 'CAC 40', change: -0.34 },
  { name: 'DAX', change: 0.47 },
  { name: 'BITCOIN', change: -1.42 },
]

function createRandom(seed: number) {
  let state = seed

  return () => {
    state = (state * 16807) % 2147483647
    return (state - 1) / 2147483646
  }
}

export function generateMarketData(
  ticker: string,
  days: number = 252
): MarketCandle[] {

  const stock = stocks.find(s => s.ticker === ticker)

  if (!stock) return []

  const seed = ticker.split('').reduce(
    (value, letter) => value * 31 + letter.charCodeAt(0),
    1
  ) % 2147483646 + 1

  const random = createRandom(seed)

  const candles: MarketCandle[] = []

  const date = new Date()
  date.setUTCHours(0, 0, 0, 0)
  date.setUTCDate(date.getUTCDate() - 1)

  const dates: string[] = []

  while (dates.length < days) {
    const weekday = date.getUTCDay()

    if (weekday !== 0 && weekday !== 6) {
      dates.unshift(date.toISOString().split('T')[0])
    }

    date.setUTCDate(date.getUTCDate() - 1)
  }

  let previousClose = stock.price * 0.8

  for (let i = 0; i < days; i++) {

    const open = previousClose * (1 + (random() - 0.5) * 0.015)

    const close = open * (1 + (random() - 0.48) * 0.045)

    const high = Math.max(open, close) * (1 + random() * 0.015)

    const low = Math.min(open, close) * (1 - random() * 0.015)

    const volume = Math.floor(
      10000000 + random() * 90000000
    )

    candles.push({
      time: dates[i],
      open,
      high,
      low,
      close,
      volume,
    })

    previousClose = close
  }

  const last = candles[candles.length - 1]

  if (!last) return []

  const factor = stock.price / last.close

  const adjusted = candles.map(candle => ({
    ...candle,
    open: Number((candle.open * factor).toFixed(2)),
    high: Number((candle.high * factor).toFixed(2)),
    low: Number((candle.low * factor).toFixed(2)),
    close: Number((candle.close * factor).toFixed(2)),
  }))

  // Make the last daily return consistent with the displayed quote.

  if (adjusted.length >= 2) {
    const lastCandle = adjusted[adjusted.length - 1]
    const previous = adjusted[adjusted.length - 2]

    previous.close = Number(
      (stock.price / (1 + stock.change / 100)).toFixed(2)
    )

    previous.high = Math.max(
      previous.high, previous.open, previous.close
    )

    previous.low = Math.min(
      previous.low, previous.open, previous.close
    )

    lastCandle.close = stock.price
  }

  return adjusted
}
