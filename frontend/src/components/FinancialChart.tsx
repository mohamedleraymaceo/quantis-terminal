
import { useEffect, useRef, useState } from 'react'

import {
  createChart,
  CandlestickSeries,
  HistogramSeries,
  ColorType,
  CrosshairMode,
} from 'lightweight-charts'

import { getHistory } from '../services/marketApi'

import type {
  Candle,
  Period,
  HistoryResponse,
} from '../services/marketApi'

type FinancialChartProps = {
  ticker: string
  refreshKey: number
}

const periods: { label: string; value: Period }[] = [
  { label: '1M', value: '1mo' },
  { label: '3M', value: '3mo' },
  { label: '6M', value: '6mo' },
  { label: '1Y', value: '1y' },
]

export default function FinancialChart({
  ticker,
  refreshKey,
}: FinancialChartProps) {

  const chartContainer = useRef<HTMLDivElement>(null)

  const [period, setPeriod] = useState<Period>('3mo')

  const [history, setHistory] =
    useState<HistoryResponse | null>(null)

  const [hoveredCandle, setHoveredCandle] =
    useState<Candle | null>(null)

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')

  // FETCH REAL HISTORICAL DATA

  useEffect(() => {

    const controller = new AbortController()

    async function loadHistory() {

      setLoading(true)
      setError('')
      setHoveredCandle(null)

      try {

        const response = await getHistory(
          ticker,
          period,
          controller.signal
        )

        if (!controller.signal.aborted) {
          setHistory(response)
        }

      } catch (err) {

        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load historical data'
          )
        }

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false)
        }

      }
    }

    void loadHistory()

    return () => controller.abort()

  }, [ticker, period, refreshKey])

  const validHistory =
    history?.ticker === ticker &&
    history.period === period
      ? history
      : null

  const candle =
    hoveredCandle ??
    validHistory?.data.at(-1)

  // CREATE FINANCIAL CHART

  useEffect(() => {

    const container = chartContainer.current

    if (!container || !history || error) return

    if (
      history.ticker !== ticker ||
      history.period !== period
    ) return

    const data = history.data

    const chart = createChart(container, {

      autoSize: true,

      layout: {
        background: {
          type: ColorType.Solid,
          color: '#101010',
        },

        textColor: '#aaaaaa',
        fontFamily: 'Consolas, monospace',
        fontSize: 11,
        attributionLogo: true,
      },

      grid: {
        vertLines: {
          color: '#202020',
        },

        horzLines: {
          color: '#202020',
        },
      },

      crosshair: {
        mode: CrosshairMode.Normal,

        vertLine: {
          color: '#ff9900',
          labelBackgroundColor: '#805000',
        },

        horzLine: {
          color: '#ff9900',
          labelBackgroundColor: '#805000',
        },
      },

      rightPriceScale: {
        borderColor: '#333333',

        scaleMargins: {
          top: 0.1,
          bottom: 0.25,
        },
      },

      timeScale: {
        borderColor: '#333333',
        timeVisible: false,
      },

    })

    // CANDLESTICKS

    const candleSeries = chart.addSeries(
      CandlestickSeries,
      {
        upColor: '#00d084',
        downColor: '#ff4444',
        borderVisible: false,
        wickUpColor: '#00d084',
        wickDownColor: '#ff4444',
      }
    )

    candleSeries.setData(
      data.map(item => ({
        time: item.time,
        open: item.open,
        high: item.high,
        low: item.low,
        close: item.close,
      }))
    )

    // VOLUME

    const volumeSeries = chart.addSeries(
      HistogramSeries,
      {
        priceFormat: {
          type: 'volume',
        },

        priceScaleId: '',
        priceLineVisible: false,
        lastValueVisible: false,
      }
    )

    volumeSeries.priceScale().applyOptions({
      scaleMargins: {
        top: 0.8,
        bottom: 0,
      },
    })

    volumeSeries.setData(
      data
        .filter(item => item.volume !== null)
        .map(item => ({
          time: item.time,
          value: item.volume ?? 0,
          color: item.close >= item.open
            ? '#205b43'
            : '#663333',
        }))
    )

    // INTERACTIVE OHLC DISPLAY

    chart.subscribeCrosshairMove(param => {

      if (!param.time || !param.point) {
        setHoveredCandle(null)
        return
      }

      const selected = param.seriesData.get(
        candleSeries
      )

      if (selected && 'open' in selected) {

        const matching = data.find(
          item =>
            item.open === selected.open &&
            item.high === selected.high &&
            item.low === selected.low &&
            item.close === selected.close
        )

        setHoveredCandle(matching ?? null)

      } else {
        setHoveredCandle(null)
      }

    })

    chart.timeScale().fitContent()

    return () => chart.remove()

  }, [history, ticker, period, error])

  return (

    <div className="financial-chart">

      <div className="chart-toolbar">

        <span className="chart-symbol">
          {ticker} US EQUITY
        </span>

        <div className="period-selector">

          {periods.map(item => (

            <button
              key={item.value}
              type="button"
              className={
                period === item.value
                  ? 'active-period'
                  : ''
              }
              onClick={() => {
                setHoveredCandle(null)
                setPeriod(item.value)
              }}
            >
              {item.label}
            </button>

          ))}

        </div>

      </div>

      {loading && (
        <p className="loading-message">
          LOADING MARKET DATA...
        </p>
      )}

      {error && (
        <p className="error-message">
          {error}
        </p>
      )}

      {!error && candle && (

        <div className="ohlc-bar">

          <span>
            O <strong>{candle.open.toFixed(2)}</strong>
          </span>

          <span>
            H <strong>{candle.high.toFixed(2)}</strong>
          </span>

          <span>
            L <strong>{candle.low.toFixed(2)}</strong>
          </span>

          <span>
            C <strong>{candle.close.toFixed(2)}</strong>
          </span>

          <span>
            VOL <strong>
              {candle.volume === null
                ? 'N/A'
                : `${(candle.volume / 1000000).toFixed(2)}M`}
            </strong>
          </span>

        </div>

      )}

      <div
        ref={chartContainer}
        className="chart-container"
      />

      <div className="chart-footer">

        <span>
          DAILY OHLCV | YAHOO FINANCE | USD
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
