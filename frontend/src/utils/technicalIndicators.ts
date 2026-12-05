
import type { Candle } from '../services/marketApi'

export type IndicatorPoint = {
  time: string
  value: number
}

// SIMPLE MOVING AVERAGE

export function calculateSMA(
  data: Candle[],
  period: number
): IndicatorPoint[] {

  const result: IndicatorPoint[] = []

  for (let i = period - 1; i < data.length; i++) {

    const window = data.slice(i - period + 1, i + 1)

    const average = window.reduce(
      (sum, candle) => sum + candle.close,
      0
    ) / period

    result.push({
      time: data[i].time,
      value: average,
    })

  }

  return result
}

// EXPONENTIAL MOVING AVERAGE

function calculateEMAValues(
  values: number[],
  period: number
): number[] {

  if (values.length < period) return []

  const multiplier = 2 / (period + 1)

  let previousEMA = values
    .slice(0, period)
    .reduce((sum, value) => sum + value, 0) / period

  const result = [previousEMA]

  for (let i = period; i < values.length; i++) {

    previousEMA =
      values[i] * multiplier +
      previousEMA * (1 - multiplier)

    result.push(previousEMA)

  }

  return result
}

export function calculateEMA(
  data: Candle[],
  period: number
): IndicatorPoint[] {

  const values = calculateEMAValues(
    data.map(candle => candle.close),
    period
  )

  return values.map((value, i) => ({
    time: data[i + period - 1].time,
    value,
  }))
}

// RELATIVE STRENGTH INDEX
// Wilder smoothing

export function calculateRSI(
  data: Candle[],
  period = 14
): IndicatorPoint[] {

  if (data.length <= period) return []

  let averageGain = 0
  let averageLoss = 0

  const result: IndicatorPoint[] = []

  for (let i = 1; i <= period; i++) {

    const change = data[i].close - data[i - 1].close

    averageGain += Math.max(change, 0)
    averageLoss += Math.max(-change, 0)

  }

  averageGain /= period
  averageLoss /= period

  function getRSI() {

    if (averageGain === 0 && averageLoss === 0) {
      return 50
    }

    if (averageLoss === 0) return 100

    const rs = averageGain / averageLoss

    return 100 - 100 / (1 + rs)
  }

  result.push({
    time: data[period].time,
    value: getRSI(),
  })

  for (let i = period + 1; i < data.length; i++) {

    const change = data[i].close - data[i - 1].close

    const gain = Math.max(change, 0)
    const loss = Math.max(-change, 0)

    averageGain =
      (averageGain * (period - 1) + gain) / period

    averageLoss =
      (averageLoss * (period - 1) + loss) / period

    result.push({
      time: data[i].time,
      value: getRSI(),
    })

  }

  return result
}

// BOLLINGER BANDS

export function calculateBollingerBands(
  data: Candle[],
  period = 20,
  multiplier = 2
) {

  const upper: IndicatorPoint[] = []
  const middle: IndicatorPoint[] = []
  const lower: IndicatorPoint[] = []

  for (let i = period - 1; i < data.length; i++) {

    const prices = data
      .slice(i - period + 1, i + 1)
      .map(candle => candle.close)

    const mean = prices.reduce(
      (sum, value) => sum + value,
      0
    ) / period

    const variance = prices.reduce(
      (sum, value) => sum + (value - mean) ** 2,
      0
    ) / period

    const deviation = Math.sqrt(variance)

    upper.push({
      time: data[i].time,
      value: mean + multiplier * deviation,
    })

    middle.push({
      time: data[i].time,
      value: mean,
    })

    lower.push({
      time: data[i].time,
      value: mean - multiplier * deviation,
    })

  }

  return { upper, middle, lower }
}

// MOVING AVERAGE CONVERGENCE DIVERGENCE

export function calculateMACD(data: Candle[]) {

  const fast = calculateEMA(data, 12)
  const slow = calculateEMA(data, 26)

  const fastMap = new Map(
    fast.map(point => [point.time, point.value])
  )

  const macd: IndicatorPoint[] = slow.map(point => ({
    time: point.time,
    value: (fastMap.get(point.time) ?? point.value)
      - point.value,
  }))

  const signalValues = calculateEMAValues(
    macd.map(point => point.value),
    9
  )

  const signal: IndicatorPoint[] =
    signalValues.map((value, i) => ({
      time: macd[i + 8].time,
      value,
    }))

  const macdMap = new Map(
    macd.map(point => [point.time, point.value])
  )

  const histogram = signal.map(point => ({
    time: point.time,
    value: (macdMap.get(point.time) ?? point.value)
      - point.value,
  }))

  return { macd, signal, histogram }
}
