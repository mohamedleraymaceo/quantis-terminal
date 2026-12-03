
import { useState } from 'react'
import './App.css'

function App() {

  // INTERACTIVE STATES

  const [command, setCommand] = useState('')
  const [selectedTicker, setSelectedTicker] = useState('AAPL')
  const [message, setMessage] = useState(
    'Ready. Type HELP for available commands.'
  )

  // SIMULATED STOCK DATA

  const stocks = [
    { ticker: 'AAPL', name: 'Apple', price: 231.42, change: 1.24 },
    { ticker: 'NVDA', name: 'Nvidia', price: 142.85, change: 2.81 },
    { ticker: 'MSFT', name: 'Microsoft', price: 428.76, change: 0.73 },
    { ticker: 'TSLA', name: 'Tesla', price: 348.12, change: -1.42 },
    { ticker: 'AMZN', name: 'Amazon', price: 218.64, change: 1.09 },
  ]

  // SIMULATED GLOBAL MARKET DATA

  const markets = [
    { name: 'S&P 500', change: 0.82 },
    { name: 'NASDAQ', change: 1.25 },
    { name: 'CAC 40', change: -0.34 },
    { name: 'DAX', change: 0.47 },
    { name: 'BITCOIN', change: -1.42 },
  ]

  // SECURITY SELECTION

  function selectStock(ticker: string) {
    setSelectedTicker(ticker)
    setMessage(`${ticker} selected successfully.`)
  }

  // COMMAND ENGINE

  function executeCommand() {
    const cmd = command.trim().toUpperCase()

    if (cmd === '') return

    if (cmd === 'HELP') {
      setMessage(
        'Available commands: AAPL, NVDA, MSFT, TSLA, AMZN, HELP, CLEAR'
      )
    }
    else if (cmd === 'CLEAR') {
      setMessage('')
    }
    else if (stocks.some(stock => stock.ticker === cmd)) {
      selectStock(cmd)
    }
    else {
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

      {/* HEADER */}

      <header className="header">
        <h1>QUANTIS</h1>
        <span className="positive">● SYSTEM ONLINE</span>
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
          placeholder="Enter command..."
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
        <span>MARKETS</span>
        <span>EQUITIES</span>
        <span>FOREX</span>
        <span>CRYPTO</span>
        <span>ANALYTICS</span>
        <span>NEWS</span>
      </nav>

      {/* MAIN DASHBOARD */}

      <main className="dashboard">

        {/* GLOBAL MARKETS */}

        <section className="panel">

          <h2>GLOBAL MARKETS</h2>

          {markets.map(market => (
            <div className="market-row" key={market.name}>

              <span>{market.name}</span>

              <span className={
                market.change >= 0 ? 'positive' : 'negative'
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

          <p>{selectedStock?.name}</p>

          <h3>{selectedTicker} US EQUITY</h3>

          <p>LAST PRICE (USD)</p>

          <h3>{selectedStock?.price.toFixed(2)}</h3>

          <span className={
            (selectedStock?.change ?? 0) >= 0
              ? 'positive'
              : 'negative'
          }>
            {(selectedStock?.change ?? 0) > 0 ? '+' : ''}
            {selectedStock?.change.toFixed(2)}%
          </span>

          <p>DATA SOURCE: SIMULATION</p>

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
                    stock.change >= 0 ? 'positive' : 'negative'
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
        QUANTIS V0.2 | SIMULATED DATA | ALL SYSTEMS OPERATIONAL
      </footer>

    </div>
  )
}

export default App
