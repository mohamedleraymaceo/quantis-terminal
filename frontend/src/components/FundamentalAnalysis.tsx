
import { useEffect, useState } from 'react'

import { getFundamentals } from '../services/marketApi'

import type { Fundamentals } from '../services/marketApi'

type Props = {
  ticker: string
  refreshKey: number
}

type MetricFormat =
  'money' | 'ratio' | 'percent' | 'percentRaw' | 'number'

type MetricDefinition = {
  label: string
  key: string
  format: MetricFormat
}

const groups: {
  title: string
  metrics: MetricDefinition[]
}[] = [

  {
    title: 'VALUATION',
    metrics: [
      { label: 'Market Cap', key: 'marketCap', format: 'money' },
      { label: 'Enterprise Value', key: 'enterpriseValue', format: 'money' },
      { label: 'Trailing P/E', key: 'trailingPE', format: 'ratio' },
      { label: 'Forward P/E', key: 'forwardPE', format: 'ratio' },
      { label: 'Price / Book', key: 'priceToBook', format: 'ratio' },
      { label: 'EV / EBITDA', key: 'enterpriseToEbitda', format: 'ratio' },
      { label: 'Price / Sales', key: 'priceToSales', format: 'ratio' },
    ],
  },

  {
    title: 'PROFITABILITY',
    metrics: [
      { label: 'Return on Equity', key: 'returnOnEquity', format: 'percent' },
      { label: 'Return on Assets', key: 'returnOnAssets', format: 'percent' },
      { label: 'Gross Margin', key: 'grossMargins', format: 'percent' },
      { label: 'Operating Margin', key: 'operatingMargins', format: 'percent' },
      { label: 'Net Margin', key: 'profitMargins', format: 'percent' },
    ],
  },

  {
    title: 'FINANCIAL HEALTH',
    metrics: [
      { label: 'Total Debt', key: 'totalDebt', format: 'money' },
      { label: 'Total Cash', key: 'totalCash', format: 'money' },
      { label: 'Net Debt', key: 'netDebt', format: 'money' },
      { label: 'Debt / Equity', key: 'debtToEquity', format: 'percentRaw' },
      { label: 'Current Ratio', key: 'currentRatio', format: 'ratio' },
      { label: 'Quick Ratio', key: 'quickRatio', format: 'ratio' },
    ],
  },

  {
    title: 'FINANCIAL RESULTS',
    metrics: [
      { label: 'Revenue', key: 'totalRevenue', format: 'money' },
      { label: 'EBITDA', key: 'ebitda', format: 'money' },
      { label: 'Net Income', key: 'netIncome', format: 'money' },
      { label: 'Free Cash Flow', key: 'freeCashflow', format: 'money' },
      { label: 'Operating Cash Flow', key: 'operatingCashflow', format: 'money' },
    ],
  },

  {
    title: 'GROWTH & EARNINGS',
    metrics: [
      { label: 'Revenue Growth', key: 'revenueGrowth', format: 'percent' },
      { label: 'Earnings Growth', key: 'earningsGrowth', format: 'percent' },
      { label: 'Trailing EPS', key: 'trailingEps', format: 'number' },
      { label: 'Forward EPS', key: 'forwardEps', format: 'number' },
      { label: 'Annual Dividend Rate', key: 'dividendRate', format: 'number' },
      { label: 'Beta', key: 'beta', format: 'number' },
    ],
  },

]

function formatCompact(value: number | null | undefined) {

  if (value == null || !Number.isFinite(value)) {
    return 'N/A'
  }

  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 2,
  }).format(value)
}

function formatMetric(
  value: number | null | undefined,
  format: MetricFormat
) {

  if (value == null || !Number.isFinite(value)) {
    return 'N/A'
  }

  if (format === 'money') {
    return formatCompact(value)
  }

  if (format === 'ratio') {
    return `${value.toFixed(2)}x`
  }

  if (format === 'percent') {
    return `${(value * 100).toFixed(2)}%`
  }

  if (format === 'percentRaw') {
    return `${value.toFixed(2)}%`
  }

  return value.toFixed(2)
}

export default function FundamentalAnalysis({
  ticker,
  refreshKey,
}: Props) {

  const [data, setData] =
    useState<Fundamentals | null>(null)

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')

  const [showDescription, setShowDescription] =
    useState(false)

  const [localRefresh, setLocalRefresh] = useState(0)

  useEffect(() => {

    const controller = new AbortController()

    async function loadFundamentals() {

      setLoading(true)
      setError('')
      setData(null)

      try {

        const response = await getFundamentals(
          ticker,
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
              : 'Unable to load fundamental data'
          )

        }

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false)
        }

      }

    }

    void loadFundamentals()

    return () => controller.abort()

  }, [ticker, refreshKey, localRefresh])

  const annual = data?.annualFinancials ?? []

  const allValues = annual.flatMap(item => [
    item.revenue ?? 0,
    item.netIncome ?? 0,
  ])

  const maxValue = Math.max(1, ...allValues)

  const minValue = Math.min(0, ...allValues)

  const range = maxValue - minValue

  const chartHeight = 210

  const y = (value: number) =>
    15 + ((maxValue - value) / range) * chartHeight

  const zeroY = y(0)

  return (

    <div className="fundamental-module">

      <div className="chart-toolbar">

        <span className="chart-symbol">
          {ticker} US EQUITY — FUNDAMENTAL ANALYSIS
        </span>

        <button
          type="button"
          className="refresh-button"
          disabled={loading}
          onClick={() =>
            setLocalRefresh(previous => previous + 1)
          }
        >
          {loading ? 'LOADING...' : 'REFRESH'}
        </button>

      </div>

      {loading && (
        <p className="loading-message">
          LOADING FUNDAMENTAL DATA...
        </p>
      )}

      {error && (
        <p className="error-message">{error}</p>
      )}

      {data && (

        <>

          {/* COMPANY PROFILE */}

          <div className="company-profile">

            <h3>{data.name}</h3>

            <p>
              {data.sector ?? 'Unknown sector'}
              {' / '}
              {data.industry ?? 'Unknown industry'}
            </p>

            <div className="company-details">

              <span>
                COUNTRY: {data.country ?? 'N/A'}
              </span>

              <span>
                EMPLOYEES: {
                  data.employees?.toLocaleString('en-US')
                    ?? 'N/A'
                }
              </span>

              <span>
                TRADING CURRENCY: {
                  data.currency ?? 'N/A'
                }
              </span>

              <span>
                REPORTING CURRENCY: {
                  data.financialCurrency ?? 'N/A'
                }
              </span>

            </div>

            {data.description && (

              <>

                <button
                  type="button"
                  className="refresh-button"
                  onClick={() =>
                    setShowDescription(previous => !previous)
                  }
                >
                  {showDescription
                    ? 'HIDE COMPANY PROFILE'
                    : 'SHOW COMPANY PROFILE'}
                </button>

                {showDescription && (
                  <p className="company-description">
                    {data.description}
                  </p>
                )}

              </>

            )}

          </div>

          {/* FINANCIAL RATIOS */}

          <div className="fundamental-grid">

            {groups.map(group => (

              <div
                key={group.title}
                className="fundamental-card"
              >

                <h4>{group.title}</h4>

                {group.metrics.map(metric => (

                  <div
                    className="fundamental-row"
                    key={metric.key}
                  >

                    <span>{metric.label}</span>

                    <strong>
                      {formatMetric(
                        data.metrics[metric.key],
                        metric.format
                      )}
                    </strong>

                  </div>

                ))}

              </div>

            ))}

          </div>

          {/* ANNUAL FINANCIAL CHART */}

          {annual.length > 0 && (

            <div className="annual-financials">

              <h4>
                ANNUAL REVENUE & NET INCOME
                {' — '}
                {data.financialCurrency ?? 'N/A'}
              </h4>

              <div className="annual-chart-legend">

                <span className="revenue-legend">
                  ■ REVENUE
                </span>

                <span className="income-legend">
                  ■ NET INCOME
                </span>

              </div>

              <svg
                viewBox="0 0 760 280"
                className="annual-financial-chart"
                role="img"
                aria-label="Annual revenue and net income"
              >

                {[0, 1, 2, 3, 4].map(index => {

                  const value =
                    minValue + range * index / 4

                  return (

                    <g key={index}>

                      <line
                        x1="75"
                        x2="745"
                        y1={y(value)}
                        y2={y(value)}
                        stroke="#333333"
                        strokeDasharray="4 4"
                      />

                      <text
                        x="65"
                        y={y(value) + 4}
                        fill="#888888"
                        fontSize="11"
                        textAnchor="end"
                      >
                        {formatCompact(value)}
                      </text>

                    </g>

                  )

                })}

                <line
                  x1="75"
                  x2="745"
                  y1={zeroY}
                  y2={zeroY}
                  stroke="#777777"
                />

                {annual.map((item, index) => {

                  const width = 660 / annual.length

                  const center =
                    75 + width * (index + 0.5)

                  const barWidth =
                    Math.min(35, width * 0.3)

                  return (

                    <g key={item.date}>

                      {item.revenue !== null && (

                        <rect
                          x={center - barWidth - 3}
                          y={Math.min(y(item.revenue), zeroY)}
                          width={barWidth}
                          height={Math.abs(
                            y(item.revenue) - zeroY
                          )}
                          fill="#ff9900"
                        >
                          <title>
                            Revenue: {
                              formatCompact(item.revenue)
                            }
                          </title>
                        </rect>

                      )}

                      {item.netIncome !== null && (

                        <rect
                          x={center + 3}
                          y={Math.min(y(item.netIncome), zeroY)}
                          width={barWidth}
                          height={Math.abs(
                            y(item.netIncome) - zeroY
                          )}
                          fill="#00d084"
                        >
                          <title>
                            Net Income: {
                              formatCompact(item.netIncome)
                            }
                          </title>
                        </rect>

                      )}

                      <text
                        x={center}
                        y="250"
                        fill="#aaaaaa"
                        textAnchor="middle"
                        fontSize="11"
                      >
                        {item.date.slice(0, 4)}
                      </text>

                    </g>

                  )

                })}

              </svg>

              <div className="financial-table">

                <table>

                  <thead>
                    <tr>
                      <th>FISCAL YEAR END</th>
                      <th>REVENUE</th>
                      <th>GROSS PROFIT</th>
                      <th>OPERATING INCOME</th>
                      <th>EBITDA</th>
                      <th>NET INCOME</th>
                    </tr>
                  </thead>

                  <tbody>

                    {annual.map(item => (

                      <tr key={item.date}>

                        <td>{item.date}</td>
                        <td>{formatCompact(item.revenue)}</td>
                        <td>{formatCompact(item.grossProfit)}</td>
                        <td>{formatCompact(item.operatingIncome)}</td>
                        <td>{formatCompact(item.ebitda)}</td>
                        <td>{formatCompact(item.netIncome)}</td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            </div>

          )}

          {data.warnings.map(warning => (
            <p key={warning} className="error-message">
              {warning}
            </p>
          ))}

          <div className="chart-footer">

            <span>
              SOURCE: {data.source.toUpperCase()}
              {' | '}
              PROVIDER-REPORTED METRICS
            </span>

            <span>
              FETCHED: {
                new Date(data.retrieved_at).toLocaleString()
              }
            </span>

          </div>

        </>

      )}

    </div>

  )
}
