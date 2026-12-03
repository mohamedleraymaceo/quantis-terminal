
import './App.css'

function App() {

  const stocks = [
    { ticker: 'AAPL', name: 'Apple', price: 231.42, change: 1.24 },
    { ticker: 'NVDA', name: 'Nvidia', price: 142.85, change: 2.81 },
    { ticker: 'MSFT', name: 'Microsoft', price: 428.76, change: 0.73 },
    { ticker: 'TSLA', name: 'Tesla', price: 348.12, change: -1.42 },
    { ticker: 'AMZN', name: 'Amazon', price: 218.64, change: 1.09 },
  ]

  const markets = [
    { name: 'S&P 500', change: 0.82 },
    { name: 'NASDAQ', change: 1.25 },
    { name: 'CAC 40', change: -0.34 },
    { name: 'DAX', change: 0.47 },
    { name: 'BITCOIN', change: -1.42 },
  ]

  return (
    <div className="terminal">

      <header className="header">
        <h1>QUANTIS</h1>
        <span className="positive">● SYSTEM ONLINE</span>
      </header>

      <div className="command-bar">
        <span>COMMAND &gt;</span>
        <input placeholder="Enter command..." />
      </div>

      <nav className="navigation">
        <span>MARKETS</span>
        <span>EQUITIES</span>
        <span>FOREX</span>
        <span>CRYPTO</span>
        <span>ANALYTICS</span>
        <span>NEWS</span>
      </nav>

      <main className="dashboard">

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

        <section className="panel">
          <h2>MARKET OVERVIEW</h2>
          <p>ASSETS TRACKED</p>
          <h3>{stocks.length}</h3>
          <p>MARKET DATA</p>
          <span className="positive">SIMULATION MODE</span>
        </section>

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
                <tr key={stock.ticker}>
                  <td className="ticker">{stock.ticker}</td>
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

      <footer>
        QUANTIS V0.1 | SIMULATED DATA | ALL SYSTEMS OPERATIONAL
      </footer>

    </div>
  )
}

export default App
