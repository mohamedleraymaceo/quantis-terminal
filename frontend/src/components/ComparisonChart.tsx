
import { useEffect, useRef, useState } from 'react'

import {
  createChart,
  LineSeries,
  ColorType,
} from 'lightweight-charts'

import { getHistory } from '../services/marketApi'

import type {
  Candle,
  Period,
} from '../services/marketApi'

import {
  normalizePrices,
  calculateCumulativeReturn,
  calculateVolatility,
  calculateMaxDrawdown,
  alignHistories,
} from '../utils/financialMetrics'

const assets = [
  { ticker: 'AAPL', color: '#ff9900' },
  { ticker: 'NVDA', color: '#00d084' },
  { ticker: 'MSFT', color: '#559fff' },
  { ticker: 'TSLA', color: '#ec6a9c' },
  { ticker: 'AMZN', color: '#ba91ff' },
]

const periods: { label: string; value: Period }[] = [
  { label: '1M', value: '1mo' },
  { label: '3M', value: '3mo' },
  { label: '6M', value: '6mo' },
  { label: '1Y', value: '1y' },
]

function formatPercent(value: number | null) {

  if (value === null) return 'N/A'

  return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`

}

export default function ComparisonChart() {

  const chartContainer = useRef<HTMLDivElement>(null)

  const [selectedAssets, setSelectedAssets] =
    useState<string[]>(['AAPL', 'NVDA', 'MSFT'])

  const [period, setPeriod] =
    useState<Period>('1y')

  const [histories, setHistories] =
    useState<Record<string, Candle[]>>({})

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')

  const [refreshKey, setRefreshKey] = useState(0)

  function toggleAsset(ticker: string) {

    setSelectedAssets(previous =>
      previous.includes(ticker)
        ? previous.filter(item => item !== ticker)
        : [...previous, ticker]
    )

  }

  // FETCH HISTORICAL DATA

  useEffect(() => {

    const controller = new AbortController()

    async function loadData() {

      setLoading(true)
      setError('')
      setHistories({})

      try {

        if (selectedAssets.length === 0) {
          return
        }

        const responses = await Promise.all(
          selectedAssets.map(ticker =>
            getHistory(
              ticker,
              period,
              controller.signal
            )
          )
        )

        if (controller.signal.aborted) return

        const rawData: Record<string, Candle[]> = {}

        for (const response of responses) {
          rawData[response.ticker] = response.data
        }

        const aligned = alignHistories(rawData)

        if (
          Object.values(aligned).some(
            data => data.length < 2
          )
        ) {
          throw new Error(
            'Not enough common trading dates.'
          )
        }

        setHistories(aligned)

      } catch (err) {

        if (!controller.signal.aborted) {

          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load comparison data'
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

  }, [selectedAssets, period, refreshKey])

  // CREATE COMPARISON CHART

  useEffect(() => {

    const container = chartContainer.current

    if (
      !container ||
      Object.keys(histories).length === 0 ||
      loading ||
      error
    ) return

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

      rightPriceScale: {
        borderColor: '#333333',
      },

      timeScale: {
        borderColor: '#333333',
      },

    })

    for (const asset of assets) {

      const data = histories[asset.ticker]

      if (!data) continue

      const series = chart.addSeries(
        LineSeries,
        {
          color: asset.color,
          lineWidth: 2,
          title: asset.ticker,
          priceLineVisible: false,
        }
      )

      series.setData(
        normalizePrices(data)
      )

    }

    chart.timeScale().fitContent()

    return () => chart.remove()

  }, [histories, loading, error])

  return (

    <div className="comparison-module">

      <div className="chart-toolbar">

        <span className="chart-symbol">
          MULTI-ASSET PERFORMANCE — BASE 100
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
              onClick={() => setPeriod(item.value)}
            >
              {item.label}
            </button>

          ))}

        </div>

      </div>

      {/* ASSET SELECTOR */}

      <div className="comparison-assets">

        {assets.map(asset => (

          <label
            key={asset.ticker}
            style={{ color: asset.color }}
          >

            <input
              type="checkbox"
              checked={
                selectedAssets.includes(asset.ticker)
              }
              onChange={() =>
                toggleAsset(asset.ticker)
              }
            />

            {asset.ticker}

          </label>

        ))}

        <button
          type="button"
          className="refresh-button"
          disabled={loading}
          onClick={() =>
            setRefreshKey(previous => previous + 1)
          }
        >
          REFRESH
        </button>

      </div>

      {loading && (
        <p className="loading-message">
          LOADING COMPARISON DATA...
        </p>
      )}

      {error && (
        <p className="error-message">
          {error}
        </p>
      )}

      {selectedAssets.length === 0 && (
        <p>Select at least one asset.</p>
      )}

      <div
        ref={chartContainer}
        className="comparison-chart"
      />

      <div className="chart-footer">

        <span>
          BASE 100 | DAILY CLOSE | COMMON TRADING DATES
        </span>

        <a
          href="https://www.tradingview.com/"
          target="_blank"
          rel="noreferrer"
        >
          Charts by TradingView
        </a>

      </div>

      {/* FINANCIAL METRICS */}

      <div className="comparison-metrics">

        <table>

          <thead>
            <tr>
              <th>TICKER</th>
              <th>CUM. RETURN</th>
              <th>ANN. VOLATILITY</th>
              <th>MAX DRAWDOWN</th>
              <th>SESSIONS</th>
            </tr>
          </thead>

          <tbody>

            {assets.map(asset => {

              const data = histories[asset.ticker]

              if (!data) return null

              const performance =
                calculateCumulativeReturn(data)

              const volatility =
                calculateVolatility(data)

              const drawdown =
                calculateMaxDrawdown(data)

              return (

                <tr key={asset.ticker}>

                  <td style={{ color: asset.color }}>
                    {asset.ticker}
                  </td>

                  <td className={
                    performance === null
                      ? ''
                      : performance >= 0
                        ? 'positive'
                        : 'negative'
                  }>
                    {formatPercent(performance)}
                  </td>

                  <td>
                    {volatility === null
                      ? 'N/A'
                      : `${volatility.toFixed(2)}%`}
                  </td>

                  <td className="negative">
                    {formatPercent(drawdown)}
                  </td>

                  <td>
                    {data.length}
                  </td>

                </tr>

              )

            })}

          </tbody>

        </table>

      </div>

    </div>

  )

}
