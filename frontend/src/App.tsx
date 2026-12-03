
import { useState } from 'react'

import FinancialChart from './components/FinancialChart'

import { stocks, markets } from './data/mockMarketData'

import './App.css'

function App() {

  // TERMINAL STATES

  const [command, setCommand] = useState('')

  const [selectedTicker, setSelectedTicker] =
    useState('AAPL')

  const [message, setMessage] = useState(
    'Ready. Type HELP for available commands.'
  )

  // SECURITY SELECTION

  function selectStock(ticker: string) {

    setSelectedTicker(ticker)

    setMessage(`${ticker} selected successfully.`)

  }

  // COMMAND ENGINE

  function executeCommand() {

    const cmd = command.trim().toUpperCase()

    if (cmd === '') return

    const parts = cmd.split(/\s+/)

    const ticker = parts[0]

    const action = parts[1]

    if (cmd === 'HELP') {

      setMessage(
        'Commands: AAPL, NVDA, MSFT, TSLA, AMZN, TICKER GP, GP, HELP, CLEAR'
      )

    } else if (cmd === 'CLEAR') {

      setMessage('')

    } else if (cmd === 'GP') {

      setMessage(
        `${selectedTicker} historical price chart displayed.`
      )

    } else if (
      stocks.some(stock => stock.ticker === ticker)
      && (
        parts.length === 1 ||
        (parts.length === 2 && action === 'GP')
      )
    ) {

      selectStock(ticker)

      if (action === 'GP') {
        setMessage(`${ticker} historical price chart displayed.`)
      }

    } else {

      setMessage(`Unknown command: ${cmd}`)

    }

    setCommand('')

  }

  const selectedStock = stocks.find(
    stock => stock.ticker === selectedTicker
  ) ?? stocks[0]

  // TERMINAL INTERFACE

  return (

    <div className="terminal">

      {/* HEADER */}

      <header className="header">

        <div>
          <h1>QUANTIS</h1>
          <span className="subtitle">
            QUANTITATIVE FINANCIAL TERMINAL
          </span>
        </div>

        <div className="system-status">

          <span className="positive">
            ● SYSTEM ONLINE
          </span>

          <span className="simulation-label">
            SIMULATION MODE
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

      <div className="command-message" aria-live="polite">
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

      {/* MAIN WORKSPACE */}

      <main className="dashboard">

        {/* GLOBAL MARKETS */}

        <section className="panel">

          <h2>GLOBAL MARKETS</h2>

          {markets.map(market => (

            <div
              className="market-row"
              key={market.name}
            >

              <span>{market.name}</span>

              <span className={
                market.change >= 0
                  ? 'positive'
                  : 'negative'
              }>
                {market.change > 0 ? '+' : ''}
                {market.change.toFixed(2)}%
              </span>

            </div>

          ))}

        </section>

        {/* SELECTED SECURITY */}

        <section className="panel">

          <h2>SELECTED SECURITY</h2>

          <p>{selectedStock.name}</p>

          <h3>{selectedTicker} US EQUITY</h3>

          <p>LAST PRICE (USD)</p>

          <h3 className="security-price">
            {selectedStock.price.toFixed(2)}
          </h3>

          <span className={
            selectedStock.change >= 0
              ? 'positive'
              : 'negative'
          }>
            {selectedStock.change > 0 ? '+' : ''}
            {selectedStock.change.toFixed(2)}%
          </span>

          <p>DATA SOURCE: SIMULATION</p>

        </section>

        {/* FINANCIAL CHART */}

        <section className="panel full-width">

          <h2>GP — HISTORICAL PRICE & VOLUME</h2>

          <FinancialChart
            key={selectedTicker}
            ticker={selectedTicker}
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

                  <td>{stock.price.toFixed(2)}</td>

                  <td className={
                    stock.change >= 0
                      ? 'positive'
                      : 'negative'
                  }>
                    {stock.change > 0 ? '+' : ''}
                    {stock.change.toFixed(2)}%
                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </section>

      </main>

      {/* FOOTER */}

      <footer>
        QUANTIS V0.3 | SIMULATED DATA | ALL SYSTEMS OPERATIONAL
      </footer>

    </div>

  )
}

export default App
