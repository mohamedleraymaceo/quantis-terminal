
import { useEffect, useMemo, useRef, useState } from 'react'

import {
  createChart,
  CandlestickSeries,
  LineSeries,
  HistogramSeries,
  ColorType,
} from 'lightweight-charts'

import { getHistory } from '../services/marketApi'
import type { Candle } from '../services/marketApi'

import {
  calculateSMA,
  calculateEMA,
  calculateRSI,
  calculateMACD,
  calculateBollingerBands,
} from '../utils/technicalIndicators'

type Props = {
  ticker: string
  refreshKey: number
}

const indicatorOptions = [
  { name: 'SMA 20', color: '#ff9900' },
  { name: 'SMA 50', color: '#559fff' },
  { name: 'SMA 200', color: '#bc90ff' },
  { name: 'EMA 20', color: '#f4e05c' },
  { name: 'BB', color: '#aaaaaa' },
  { name: 'RSI', color: '#bc90ff' },
  { name: 'MACD', color: '#559fff' },
]

const periods = {
  '1M': 21,
  '3M': 63,
  '6M': 126,
  '1Y': 252,
}

type DisplayPeriod = keyof typeof periods

const chartOptions = {
  autoSize: true,

  layout: {
    background: {
      type: ColorType.Solid as const,
      color: '#101010',
    },
    textColor: '#aaaaaa',
    fontFamily: 'Consolas, monospace',
    fontSize: 11,
    attributionLogo: true,
  },

  grid: {
    vertLines: { color: '#202020' },
    horzLines: { color: '#202020' },
  },

  rightPriceScale: {
    borderColor: '#333333',
  },

  timeScale: {
    borderColor: '#333333',
  },
}

export default function TechnicalAnalysis({
  ticker,
  refreshKey,
}: Props) {

  const priceRef = useRef<HTMLDivElement>(null)
  const rsiRef = useRef<HTMLDivElement>(null)
  const macdRef = useRef<HTMLDivElement>(null)

  const [data, setData] = useState<Candle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [period, setPeriod] =
    useState<DisplayPeriod>('6M')

  const [active, setActive] = useState([
    'SMA 20',
    'SMA 50',
    'RSI',
    'MACD',
  ])

  // DOWNLOAD HISTORICAL DATA

  useEffect(() => {

    const controller = new AbortController()

    async function loadData() {

      setLoading(true)
      setError('')
      setData([])

      try {

        const response = await getHistory(
          ticker,
          '2y',
          controller.signal
        )

        if (!controller.signal.aborted) {
          setData(response.data)
        }

      } catch (err) {

        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load technical data'
          )
        }

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false)
        }

      }

    }

    void loadData()

    return () => controller.abort()

  }, [ticker, refreshKey])

  // CALCULATE ALL TECHNICAL INDICATORS

  const indicators = useMemo(() => ({
    sma20: calculateSMA(data, 20),
    sma50: calculateSMA(data, 50),
    sma200: calculateSMA(data, 200),
    ema20: calculateEMA(data, 20),
    bollinger: calculateBollingerBands(data),
    rsi: calculateRSI(data),
    macd: calculateMACD(data),
  }), [data])

  const visibleData = useMemo(
    () => data.slice(-periods[period]),
    [data, period]
  )

  // PRICE CHART

  useEffect(() => {

    if (!priceRef.current || visibleData.length === 0) {
      return
    }

    const firstDate = visibleData[0].time

    const chart = createChart(
      priceRef.current,
      chartOptions
    )

    const candles = chart.addSeries(
      CandlestickSeries,
      {
        upColor: '#00d084',
        downColor: '#ff4444',
        borderVisible: false,
        wickUpColor: '#00d084',
        wickDownColor: '#ff4444',
      }
    )

    candles.setData(
      visibleData.map(candle => ({
        time: candle.time,
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
      }))
    )

    function addLine(
      name: string,
      color: string,
      values: { time: string; value: number }[]
    ) {

      const series = chart.addSeries(
        LineSeries,
        {
          title: name,
          color,
          lineWidth: 1,
          priceLineVisible: false,
        }
      )

      series.setData(
        values.filter(point => point.time >= firstDate)
      )

    }

    if (active.includes('SMA 20')) {
      addLine('SMA 20', '#ff9900', indicators.sma20)
    }

    if (active.includes('SMA 50')) {
      addLine('SMA 50', '#559fff', indicators.sma50)
    }

    if (active.includes('SMA 200')) {
      addLine('SMA 200', '#bc90ff', indicators.sma200)
    }

    if (active.includes('EMA 20')) {
      addLine('EMA 20', '#f4e05c', indicators.ema20)
    }

    if (active.includes('BB')) {

      addLine('BB Upper', '#999999',
        indicators.bollinger.upper)

      addLine('BB Middle', '#cccccc',
        indicators.bollinger.middle)

      addLine('BB Lower', '#999999',
        indicators.bollinger.lower)

    }

    chart.timeScale().fitContent()

    return () => chart.remove()

  }, [visibleData, indicators, active])

  // RSI CHART

  useEffect(() => {

    if (
      !rsiRef.current ||
      !active.includes('RSI') ||
      visibleData.length === 0
    ) return

    const firstDate = visibleData[0].time

    const chart = createChart(
      rsiRef.current,
      chartOptions
    )

    const series = chart.addSeries(
      LineSeries,
      {
        color: '#bc90ff',
        lineWidth: 2,
        title: 'RSI 14',
        priceLineVisible: false,

        autoscaleInfoProvider: () => ({
          priceRange: {
            minValue: 0,
            maxValue: 100,
          },
        }),
      }
    )

    series.setData(
      indicators.rsi.filter(
        point => point.time >= firstDate
      )
    )

    series.createPriceLine({
      price: 70,
      color: '#ff4444',
      lineWidth: 1,
      axisLabelVisible: true,
      title: '70',
    })

    series.createPriceLine({
      price: 30,
      color: '#00d084',
      lineWidth: 1,
      axisLabelVisible: true,
      title: '30',
    })

    chart.timeScale().fitContent()

    return () => chart.remove()

  }, [visibleData, indicators, active])

  // MACD CHART

  useEffect(() => {

    if (
      !macdRef.current ||
      !active.includes('MACD') ||
      visibleData.length === 0
    ) return

    const firstDate = visibleData[0].time

    const chart = createChart(
      macdRef.current,
      chartOptions
    )

    const histogram = chart.addSeries(
      HistogramSeries,
      {
        priceLineVisible: false,
        lastValueVisible: false,
      }
    )

    histogram.setData(
      indicators.macd.histogram
        .filter(point => point.time >= firstDate)
        .map(point => ({
          ...point,
          color: point.value >= 0
            ? '#00a368'
            : '#bd4444',
        }))
    )

    const macd = chart.addSeries(
      LineSeries,
      {
        title: 'MACD',
        color: '#559fff',
        lineWidth: 2,
        priceLineVisible: false,
      }
    )

    macd.setData(
      indicators.macd.macd.filter(
        point => point.time >= firstDate
      )
    )

    const signal = chart.addSeries(
      LineSeries,
      {
        title: 'Signal',
        color: '#ff9900',
        lineWidth: 1,
        priceLineVisible: false,
      }
    )

    signal.setData(
      indicators.macd.signal.filter(
        point => point.time >= firstDate
      )
    )

    chart.timeScale().fitContent()

    return () => chart.remove()

  }, [visibleData, indicators, active])

  function toggleIndicator(name: string) {

    setActive(previous =>
      previous.includes(name)
        ? previous.filter(item => item !== name)
        : [...previous, name]
    )

  }

  function formatValue(value?: number) {
    return value == null ? 'N/A' : value.toFixed(2)
  }

  const latestRSI = indicators.rsi.at(-1)?.value

  return (

    <div className="technical-module">

      <div className="chart-toolbar">

        <span className="chart-symbol">
          {ticker} US EQUITY — TECHNICAL ANALYSIS
        </span>

        <div className="period-selector">

          {(Object.keys(periods) as DisplayPeriod[])
            .map(item => (

              <button
                key={item}
                type="button"
                className={
                  period === item ? 'active-period' : ''
                }
                onClick={() => setPeriod(item)}
              >
                {item}
              </button>

          ))}

        </div>

      </div>

      <div className="comparison-assets">

        {indicatorOptions.map(item => (

          <label
            key={item.name}
            style={{ color: item.color }}
          >

            <input
              type="checkbox"
              checked={active.includes(item.name)}
              onChange={() => toggleIndicator(item.name)}
            />

            {item.name}

          </label>

        ))}

      </div>

      {loading && (
        <p className="loading-message">
          LOADING TECHNICAL INDICATORS...
        </p>
      )}

      {error && (
        <p className="error-message">{error}</p>
      )}

      <div className="technical-summary">

        <div>
          <span>SMA 20</span>
          <strong>
            {formatValue(indicators.sma20.at(-1)?.value)}
          </strong>
        </div>

        <div>
          <span>SMA 50</span>
          <strong>
            {formatValue(indicators.sma50.at(-1)?.value)}
          </strong>
        </div>

        <div>
          <span>SMA 200</span>
          <strong>
            {formatValue(indicators.sma200.at(-1)?.value)}
          </strong>
        </div>

        <div>
          <span>EMA 20</span>
          <strong>
            {formatValue(indicators.ema20.at(-1)?.value)}
          </strong>
        </div>

        <div>
          <span>RSI 14</span>
          <strong>
            {formatValue(latestRSI)}
          </strong>
        </div>

        <div>
          <span>MACD</span>
          <strong>
            {formatValue(indicators.macd.macd.at(-1)?.value)}
          </strong>
        </div>

      </div>

      <div
        ref={priceRef}
        className="technical-price-chart"
      />

      {active.includes('RSI') && (

        <div className="indicator-panel">

          <h4>RSI (14) — {formatValue(latestRSI)}</h4>

          <div
            ref={rsiRef}
            className="indicator-chart"
          />

        </div>

      )}

      {active.includes('MACD') && (

        <div className="indicator-panel">

          <h4>MACD (12, 26, 9)</h4>

          <div
            ref={macdRef}
            className="indicator-chart"
          />

        </div>

      )}

      <div className="chart-footer">

        <span>
          DAILY DATA | YAHOO FINANCE | TECHNICAL ANALYSIS
        </span>

        <a
          href="https://www.tradingview.com/"
          target="_blank"
          rel="noreferrer"
        >
          Charts by TradingView
        </a>

      </div>

    </div>

  )
}
