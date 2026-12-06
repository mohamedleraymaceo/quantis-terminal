
import { useEffect, useState } from 'react'

import { getRiskAnalytics } from '../services/marketApi'

import type { RiskResponse } from '../services/marketApi'

type Props = {
  ticker: string
  refreshKey: number
}

function format(
  value: number | null | undefined,
  suffix = ''
) {

  return value == null
    ? 'N/A'
    : `${value.toFixed(2)}${suffix}`

}

function correlationColor(value: number | null) {

  if (value === null) return '#222222'

  if (value >= 0) {

    return `rgba(0, 190, 120, ${value * 0.8})`

  }

  return `rgba(255, 68, 68, ${Math.abs(value) * 0.8})`

}

export default function RiskAnalytics({
  ticker,
  refreshKey,
}: Props) {

  const [data, setData] =
    useState<RiskResponse | null>(null)

  const [period, setPeriod] = useState('1y')

  const [confidence, setConfidence] =
    useState(0.95)

  const [riskFreeRate, setRiskFreeRate] =
    useState(3)

  const [capital, setCapital] =
    useState(10000)

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')

  const [matrixType, setMatrixType] =
    useState<'correlation' | 'covariance'>(
      'correlation'
    )

  const [localRefresh, setLocalRefresh] =
    useState(0)

  // FETCH QUANTITATIVE DATA

  useEffect(() => {

    const controller = new AbortController()

    async function loadRiskData() {

      setLoading(true)
      setError('')
      setData(null)

      try {

        const response = await getRiskAnalytics(
          period,
          confidence,
          riskFreeRate / 100,
          controller.signal
        )

        if (!controller.signal.aborted) {
          setData(response)
        }

      } catch (err) {

        if (!controller.signal.aborted) {

          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load risk data'
          )

        }

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false)
        }

      }

    }

    void loadRiskData()

    return () => controller.abort()

  }, [
    period,
    confidence,
    riskFreeRate,
    refreshKey,
    localRefresh,
  ])

  const report = data?.reports.find(
    item => item.ticker === ticker
  )

  const metrics = [

    {
      label: 'SHARPE RATIO',
      value: format(report?.sharpeRatio),
    },

    {
      label: 'SORTINO RATIO',
      value: format(report?.sortinoRatio),
    },

    {
      label: 'MARKET BETA',
      value: format(report?.beta),
    },

    {
      label: 'ANN. VOLATILITY',
      value: format(
        report?.annualizedVolatility,
        '%'
      ),
    },

    {
      label: `VaR ${confidence * 100}%`,
      value: format(report?.valueAtRisk, '%'),
    },

    {
      label: 'EXPECTED SHORTFALL',
      value: format(
        report?.expectedShortfall,
        '%'
      ),
    },

    {
      label: 'MAX DRAWDOWN',
      value: format(
        report?.maximumDrawdown,
        '%'
      ),
    },

    {
      label: 'CUMULATIVE RETURN',
      value: format(
        report?.cumulativeReturn,
        '%'
      ),
    },

    {
      label: 'ANN. RETURN ESTIMATE',
      value: format(
        report?.annualizedReturn,
        '%'
      ),
    },

  ]

  const varAmount =
    report?.valueAtRisk == null
      ? null
      : capital * report.valueAtRisk / 100

  const esAmount =
    report?.expectedShortfall == null
      ? null
      : capital * report.expectedShortfall / 100

  function formatCurrency(value: number | null) {

    if (value === null) return 'N/A'

    return value.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
    })

  }

  return (

    <div className="risk-module">

      <div className="chart-toolbar">

        <span className="chart-symbol">
          {ticker} — QUANTITATIVE RISK ANALYTICS
        </span>

        <button
          type="button"
          className="refresh-button"
          disabled={loading}
          onClick={() =>
            setLocalRefresh(previous => previous + 1)
          }
        >
          REFRESH
        </button>

      </div>

      {/* PARAMETERS */}

      <div className="risk-controls">

        <label>

          HISTORICAL PERIOD

          <select
            value={period}
            onChange={event =>
              setPeriod(event.target.value)
            }
          >
            <option value="3mo">3 MONTHS</option>
            <option value="6mo">6 MONTHS</option>
            <option value="1y">1 YEAR</option>
            <option value="2y">2 YEARS</option>
            <option value="5y">5 YEARS</option>
          </select>

        </label>

        <label>

          CONFIDENCE LEVEL

          <select
            value={confidence}
            onChange={event =>
              setConfidence(Number(event.target.value))
            }
          >
            <option value={0.95}>95%</option>
            <option value={0.99}>99%</option>
          </select>

        </label>

        <label>

          RISK-FREE RATE

          <select
            value={riskFreeRate}
            onChange={event =>
              setRiskFreeRate(Number(event.target.value))
            }
          >
            {[0, 1, 2, 3, 4, 5, 6].map(rate => (
              <option key={rate} value={rate}>
                {rate}%
              </option>
            ))}
          </select>

        </label>

        <label>

          POSITION VALUE (USD)

          <input
            type="number"
            min="0"
            value={capital}
            onChange={event =>
              setCapital(
                Math.max(0, Number(event.target.value))
              )
            }
          />

        </label>

      </div>

      {loading && (
        <p className="loading-message">
          CALCULATING RISK METRICS...
        </p>
      )}

      {error && (
        <p className="error-message">{error}</p>
      )}

      {/* METRIC CARDS */}

      <div className="risk-metrics-grid">

        {metrics.map(metric => (

          <div
            className="risk-metric"
            key={metric.label}
          >

            <span>{metric.label}</span>

            <strong>{metric.value}</strong>

          </div>

        ))}

      </div>

      {/* RISK EXPOSURE */}

      <div className="risk-exposure">

        <div>

          <span>
            ESTIMATED ONE-DAY VaR
          </span>

          <strong className="negative">
            {formatCurrency(varAmount)}
          </strong>

        </div>

        <div>

          <span>
            ONE-DAY EXPECTED SHORTFALL
          </span>

          <strong className="negative">
            {formatCurrency(esAmount)}
          </strong>

        </div>

      </div>

      {data && (

        <>

          {/* RISK COMPARISON TABLE */}

          <h4 className="risk-heading">
            CROSS-ASSET RISK COMPARISON
          </h4>

          <div className="financial-table">

            <table>

              <thead>

                <tr>
                  <th>TICKER</th>
                  <th>SHARPE</th>
                  <th>SORTINO</th>
                  <th>VOLATILITY</th>
                  <th>VaR</th>
                  <th>ES</th>
                  <th>BETA</th>
                  <th>MAX DD</th>
                </tr>

              </thead>

              <tbody>

                {data.reports.map(item => (

                  <tr
                    key={item.ticker}
                    className={
                      item.ticker === ticker
                        ? 'selected-row'
                        : ''
                    }
                  >

                    <td className="ticker">
                      {item.ticker}
                    </td>

                    <td>{format(item.sharpeRatio)}</td>

                    <td>{format(item.sortinoRatio)}</td>

                    <td>
                      {format(item.annualizedVolatility, '%')}
                    </td>

                    <td>
                      {format(item.valueAtRisk, '%')}
                    </td>

                    <td>
                      {format(item.expectedShortfall, '%')}
                    </td>

                    <td>{format(item.beta)}</td>

                    <td className="negative">
                      {format(item.maximumDrawdown, '%')}
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

          {/* CORRELATION / COVARIANCE MATRIX */}

          <div className="chart-toolbar">

            <h4 className="risk-heading">
              CROSS-ASSET MATRIX
            </h4>

            <div className="period-selector">

              <button
                type="button"
                className={
                  matrixType === 'correlation'
                    ? 'active-period'
                    : ''
                }
                onClick={() =>
                  setMatrixType('correlation')
                }
              >
                CORRELATION
              </button>

              <button
                type="button"
                className={
                  matrixType === 'covariance'
                    ? 'active-period'
                    : ''
                }
                onClick={() =>
                  setMatrixType('covariance')
                }
              >
                COVARIANCE
              </button>

            </div>

          </div>

          <div className="financial-table">

            <table className="risk-matrix">

              <thead>

                <tr>

                  <th />

                  {data.matrices.tickers.map(asset => (

                    <th key={asset}>{asset}</th>

                  ))}

                </tr>

              </thead>

              <tbody>

                {data.matrices[matrixType].map(
                  (row, i) => (

                    <tr key={data.matrices.tickers[i]}>

                      <th>
                        {data.matrices.tickers[i]}
                      </th>

                      {row.map((value, j) => (

                        <td
                          key={data.matrices.tickers[j]}
                          style={{
                            background:
                              matrixType === 'correlation'
                                ? correlationColor(value)
                                : '#181818',
                          }}
                        >

                          {value === null
                            ? 'N/A'
                            : value.toFixed(
                                matrixType === 'correlation'
                                  ? 2
                                  : 4
                              )
                          }

                        </td>

                      ))}

                    </tr>

                  )
                )}

              </tbody>

            </table>

          </div>

          <p>
            MATRIX OBSERVATIONS:
            {' '}{data.matrices.observations}
          </p>

          <p>
            BENCHMARK: S&P 500 | DAILY RETURNS
          </p>

          <div className="chart-footer">

            <span>
              HISTORICAL RISK ESTIMATES |
              {' '}252 TRADING DAYS
            </span>

            <span>
              FETCHED: {
                new Date(
                  data.retrieved_at
                ).toLocaleString()
              }
            </span>

          </div>

        </>

      )}

    </div>

  )
}
