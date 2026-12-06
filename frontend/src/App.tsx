import { useEffect, useState } from 'react'

import FinancialChart from './components/FinancialChart'

import ComparisonChart from './components/ComparisonChart'

import TechnicalAnalysis from './components/TechnicalAnalysis'

import FundamentalAnalysis from './components/FundamentalAnalysis'

import RiskAnalytics from './components/RiskAnalytics'

import {
  getStocks,
  getMarkets,
} from './services/marketApi'

import type { Quote } from './services/marketApi'

import './App.css'

const availableTickers = [
  'AAPL',
  'NVDA',
  'MSFT',
  'TSLA',
  'AMZN',
]

function formatNumber(
  value: number | null | undefined
) {
  return value == null
    ? 'N/A'
    : value.toFixed(2)
}

function formatChange(
  value: number | null | undefined
) {

  if (value == null) return 'N/A'

  return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`
}

function changeColor(
  value: number | null | undefined
) {

  if (value == null) return ''

  return value >= 0 ? 'positive' : 'negative'
}

function App() {

  // TERMINAL STATES

  const [command, setCommand] = useState('')

  const [selectedTicker, setSelectedTicker] =
    useState('AAPL')

  const [message, setMessage] = useState(
    'Ready. Type HELP for available commands.'
  )

  // MARKET DATA STATES

  const [stocks, setStocks] = useState<Quote[]>([])

  const [markets, setMarkets] = useState<Quote[]>([])

  const [loading, setLoading] = useState(true)

  const [connection, setConnection] = useState<
    'connecting' | 'connected' | 'partial' | 'offline'
  >('connecting')

  const [error, setError] = useState('')

  const [lastUpdated, setLastUpdated] = useState('')

  const [refreshKey, setRefreshKey] = useState(0)

  // AUTOMATIC DATA REFRESH

  useEffect(() => {

    const controller = new AbortController()

    let inProgress = false

    async function loadMarketData() {

      if (inProgress) return

      inProgress = true

      setLoading(true)
      setError('')

      try {

        const results = await Promise.allSettled([
          getStocks(controller.signal),
          getMarkets(controller.signal),
        ])

        if (controller.signal.aborted) return

        const stockResult = results[0]
        const marketResult = results[1]

        const errors: string[] = []

        let successfulRequests = 0

        if (stockResult.status === 'fulfilled') {

          setStocks(stockResult.value.data)

          successfulRequests++

          for (const item of stockResult.value.errors) {
            errors.push(`${item.ticker}: ${item.detail}`)
          }

        } else {

          errors.push('Equity data unavailable')

        }

        if (marketResult.status === 'fulfilled') {

          setMarkets(marketResult.value.data)

          successfulRequests++

          for (const item of marketResult.value.errors) {
            errors.push(`${item.ticker}: ${item.detail}`)
          }

        } else {

          errors.push('Global market data unavailable')

        }

        if (successfulRequests === 0) {

          setConnection('offline')

        } else {

          setConnection(
            errors.length > 0
              ? 'partial'
              : 'connected'
          )

          setLastUpdated(new Date().toISOString())

        }

        setError(errors.join(' | '))

      } finally {

        inProgress = false

        if (!controller.signal.aborted) {
          setLoading(false)
        }

      }

    }

    void loadMarketData()

    const interval = window.setInterval(
      () => void loadMarketData(),
      60000
    )

    return () => {

      controller.abort()

      window.clearInterval(interval)

    }

  }, [refreshKey])

  // MANUAL REFRESH

  function refreshMarketData() {

    setRefreshKey(previous => previous + 1)

    setMessage('Refreshing market data...')

  }

  // SECURITY SELECTION

  function selectStock(ticker: string) {

    setSelectedTicker(ticker)

    setMessage(`${ticker} selected successfully.`)

  }

  // COMMAND ENGINE

  function executeCommand() {

    const cmd = command.trim().toUpperCase()

    if (!cmd) return

    const parts = cmd.split(/\s+/)

    const ticker = parts[0]

    const action = parts[1]

    if (cmd === 'HELP') {

      setMessage(
        'Commands: AAPL, NVDA, MSFT, TSLA, AMZN, TICKER GP, TICKER FA, GP, RISK, REFRESH, HELP, CLEAR'
      )

    } else if (cmd === 'CLEAR') {

      setMessage('')

    } else if (cmd == 'RISK') {

      setMessage('Quantitative risk analytics displayed.')

      requestAnimationFrame(() => {

        document
        .getElementById('risk-analytics')
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        })

      })

    } else if (cmd === 'REFRESH') {

      refreshMarketData()

    } else if (cmd === 'GP') {

      setMessage(
        `${selectedTicker} historical price chart displayed.`
      )

    } else if (
      availableTickers.includes(ticker)
      && (
        parts.length === 1 ||
        (parts.length === 2 &&
           (action === 'GP' || action === 'FA'))
      )
    ) {

      selectStock(ticker)
    
      if (action === 'FA') {

         setMessage(`${ticker} fundamental analysis displayed.`)

         requestAnimationFrame(() => {

           document
             .getElementById('fundamental-analysis')
             ?.scrollIntoView({
               behavior: 'smooth',
               block: 'start',
            })

        })

      }

    } else {

      setMessage(`Unknown command: ${cmd}`)

    }

    setCommand('')

  }

  const selectedStock = stocks.find(
    stock => stock.ticker === selectedTicker
  )

  // TERMINAL INTERFACE

  return (

    <div className="terminal">

      <header className="header">

        <div>

          <h1>QUANTIS</h1>

          <span className="subtitle">
            QUANTITATIVE FINANCIAL TERMINAL
          </span>

        </div>

        <div className="system-status">

          <span className={
            connection === 'connected'
              ? 'positive'
              : connection === 'offline'
                ? 'negative'
                : 'simulation-label'
          }>
            ● API {connection.toUpperCase()}
          </span>

          <span className="simulation-label">
            DAILY MARKET DATA
          </span>

        </div>

      </header>

      {/* COMMAND BAR */}

      <form
        className="command-bar"
        onSubmit={event => {
          event.preventDefault()
          executeCommand()
        }}
      >

        <span>COMMAND &gt;</span>

        <input
          placeholder="Enter command... (e.g. NVDA GP)"
          value={command}
          onChange={event => setCommand(event.target.value)}
          aria-label="Terminal command"
          autoComplete="off"
          spellCheck={false}
        />

        <button type="submit">GO</button>

      </form>

      <div className="command-message">
        {message}
      </div>

      {/* NAVIGATION */}

      <nav className="navigation">

        <span className="active-nav">MARKETS</span>
        <span>EQUITIES</span>
        <span>FOREX</span>
        <span>CRYPTO</span>
        <span>ANALYTICS</span>
        <span>NEWS</span>

      </nav>

      {/* DATA STATUS */}

      <div className="data-status-bar">

        <div>

          <span>YAHOO FINANCE | DAILY DATA</span>

          <span className="last-updated">
            {lastUpdated
              ? `LAST SUCCESSFUL FETCH: ${
                  new Date(lastUpdated).toLocaleString()
                }`
              : 'WAITING FOR DATA'}
          </span>

        </div>

        <button
          type="button"
          className="refresh-button"
          onClick={refreshMarketData}
          disabled={loading}
        >
          {loading ? 'LOADING...' : '↻ REFRESH'}
        </button>

      </div>

      {error && (

        <div className="error-message">
          {error}. Previously retrieved data may be stale.
        </div>

      )}

      <main className="dashboard">

        {/* GLOBAL MARKETS */}

        <section className="panel">

          <h2>GLOBAL MARKETS</h2>

          {markets.length === 0 && (
            <p>
              {loading ? 'Loading...' : 'No data available'}
            </p>
          )}

          {markets.map(market => (

            <div
              className="market-row"
              key={market.ticker}
            >

              <span>{market.name}</span>

              <span>
                {formatNumber(market.price)}
              </span>

              <span className={
                changeColor(market.change)
              }>
                {formatChange(market.change)}
              </span>

            </div>

          ))}

        </section>

        {/* SELECTED SECURITY */}

        <section className="panel">

          <h2>SELECTED SECURITY</h2>

          <p>{selectedStock?.name}</p>

          <h3>{selectedTicker} US EQUITY</h3>

          <p>LAST PRICE (USD)</p>

          <h3 className="security-price">
            {formatNumber(selectedStock?.price)}
          </h3>

          <span className={
            changeColor(selectedStock?.change)
          }>
            {formatChange(selectedStock?.change)}
          </span>

          <div className="security-details">

            <div>
              <span>OPEN</span>
              <strong>
                {formatNumber(selectedStock?.open)}
              </strong>
            </div>

            <div>
              <span>HIGH</span>
              <strong>
                {formatNumber(selectedStock?.high)}
              </strong>
            </div>

            <div>
              <span>LOW</span>
              <strong>
                {formatNumber(selectedStock?.low)}
              </strong>
            </div>

            <div>
              <span>PREV CLOSE</span>
              <strong>
                {formatNumber(selectedStock?.previous_close)}
              </strong>
            </div>

            <div>
              <span>VOLUME</span>
              <strong>
                {selectedStock?.volume != null
                  ? `${(
                      selectedStock.volume / 1000000
                    ).toFixed(2)}M`
                  : 'N/A'}
              </strong>
            </div>

            <div>
              <span>SESSION</span>
              <strong>
                {selectedStock?.date ?? 'N/A'}
              </strong>
            </div>

          </div>

          <p>DATA SOURCE: YAHOO FINANCE</p>

        </section>

        {/* HISTORICAL PRICE CHART */}

        <section className="panel full-width">

          <h2>GP — HISTORICAL PRICE & VOLUME</h2>

          <FinancialChart
            key={selectedTicker}
            ticker={selectedTicker}
            refreshKey={refreshKey}
          />

        </section>
        
        {/* TECHNICAL ANALYSIS */}

         <section className="panel full-width">

           <h2>TA — TECHNICAL ANALYSIS</h2>

           <TechnicalAnalysis
             key={selectedTicker}
             ticker={selectedTicker}
             refreshKey={refreshKey}
           />

        </section>

        {/* MULTI-ASSET COMPARISON */}

        {/* FUNDAMENTAL ANALYSIS */}

         <section
           className="panel full-width"
           id="fundamental-analysis"
         >

           <h2>FA — FUNDAMENTAL ANALYSIS</h2>

           <FundamentalAnalysis
             key={selectedTicker}
             ticker={selectedTicker}
             refreshKey={refreshKey}
            />

          </section>

         <section className="panel full-width">

           <h2>COMP — MULTI-ASSET COMPARISON</h2>

           <ComparisonChart />

        </section>

        {/* QUANTITATIVE RISK ANALYTICS */}

        <section
          className="panel full-width"
          id="risk-analytics"
        >
          <h2>RISK — QUANTITATIVE RISK ANALYTICS</h2>

          <RiskAnalytics
             ticker={selectedTicker}
             refreshKey={refreshKey}
          />

        </section>

        {/* EQUITY MONITOR */}

        <section className="panel full-width">

          <h2>EQUITY MONITOR</h2>

          <table>

            <thead>
              <tr>
                <th>TICKER</th>
                <th>COMPANY</th>
                <th>PRICE (USD)</th>
                <th>CHANGE (%)</th>
                <th>VOLUME</th>
                <th>DATE</th>
              </tr>
            </thead>

            <tbody>

              {stocks.map(stock => (

                <tr
                  key={stock.ticker}
                  className={
                    selectedTicker === stock.ticker
                      ? 'selected-row'
                      : ''
                  }
                  onClick={() => selectStock(stock.ticker)}
                >

                  <td className="ticker">

                    <button
                      type="button"
                      className="ticker-button"
                      onClick={event => {
                        event.stopPropagation()
                        selectStock(stock.ticker)
                      }}
                    >
                      {stock.ticker}
                    </button>

                  </td>

                  <td>{stock.name}</td>

                  <td>{formatNumber(stock.price)}</td>

                  <td className={
                    changeColor(stock.change)
                  }>
                    {formatChange(stock.change)}
                  </td>

                  <td>
                    {stock.volume == null
                      ? 'N/A'
                      : `${(
                          stock.volume / 1000000
                        ).toFixed(2)}M`}
                  </td>

                  <td>{stock.date}</td>

                </tr>

              ))}

            </tbody>

          </table>

        </section>

      </main>

      <footer>
        QUANTIS V0.10 | YAHOO FINANCE |
        DAILY DATA | NOT GUARANTEED REAL-TIME
      </footer>

    </div>

  )
}

export default App
