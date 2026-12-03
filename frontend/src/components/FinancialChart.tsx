
import { useEffect, useMemo, useRef, useState } from 'react'

import {
  createChart,
  CandlestickSeries,
  HistogramSeries,
  ColorType,
  CrosshairMode,
} from 'lightweight-charts'

import { generateMarketData } from '../data/mockMarketData'
import type { MarketCandle } from '../data/mockMarketData'

type FinancialChartProps = {
  ticker: string
}

type Period = '1M' | '3M' | '6M' | '1Y'

const periods: Record<Period, number> = {
  '1M': 21,
  '3M': 63,
  '6M': 126,
  '1Y': 252,
}

export default function FinancialChart({
  ticker,
}: FinancialChartProps) {

  const chartContainer = useRef<HTMLDivElement>(null)

  const [period, setPeriod] = useState<Period>('3M')

  const [hoveredCandle, setHoveredCandle] =
    useState<MarketCandle | null>(null)

  const allData = useMemo(
    () => generateMarketData(ticker, 252),
    [ticker]
  )

  const data = useMemo(
    () => allData.slice(-periods[period]),
    [allData, period]
  )

  const candle =
    hoveredCandle ?? data[data.length - 1]

  useEffect(() => {

    const container = chartContainer.current

    if (!container) return

    // CREATE THE CHART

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

    // CANDLESTICK SERIES

    const candlestickSeries = chart.addSeries(
      CandlestickSeries,
      {
        upColor: '#00d084',
        downColor: '#ff4444',
        borderVisible: false,
        wickUpColor: '#00d084',
        wickDownColor: '#ff4444',
      }
    )

    candlestickSeries.setData(
      data.map(item => ({
        time: item.time,
        open: item.open,
        high: item.high,
        low: item.low,
        close: item.close,
      }))
    )

    // VOLUME SERIES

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
      data.map(item => ({
        time: item.time,
        value: item.volume,
        color: item.close >= item.open
          ? '#205b43'
          : '#663333',
      }))
    )

    // DISPLAY OHLC ON MOUSE MOVEMENT

    chart.subscribeCrosshairMove(param => {

      if (!param.time || !param.point) {
        setHoveredCandle(null)
        return
      }

      const selected = data.find(
        item => item.time === param.time
      )

      setHoveredCandle(selected ?? null)

    })

    chart.timeScale().fitContent()

    // CLEANUP

    return () => {
      chart.remove()
    }

  }, [data])

  return (

    <div className="financial-chart">

      <div className="chart-toolbar">

        <span className="chart-symbol">
          {ticker} US EQUITY
        </span>

        <div className="period-selector">

          {(Object.keys(periods) as Period[]).map(item => (

            <button
              key={item}
              type="button"
              className={
                period === item ? 'active-period' : ''
              }
              onClick={() => {
                setHoveredCandle(null)
                setPeriod(item)
              }}
            >
              {item}
            </button>

          ))}

        </div>

      </div>

      {candle && (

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
              {(candle.volume / 1000000).toFixed(2)}M
            </strong>
          </span>

        </div>

      )}

      <div
        ref={chartContainer}
        className="chart-container"
      />

      <div className="chart-footer">

        <span>DAILY OHLCV | SIMULATED DATA | USD</span>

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
