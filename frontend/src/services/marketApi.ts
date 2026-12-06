
const API_URL = 'http://127.0.0.1:8000'

// MARKET DATA TYPES

export type Quote = {
  ticker: string
  name: string
  price: number
  previous_close: number | null
  change: number | null
  open: number
  high: number
  low: number
  volume: number | null
  date: string
  retrieved_at: string
  source: string
  interval: string
}

export type Candle = {
  time: string
  open: number
  high: number
  low: number
  close: number
  volume: number | null
}

export type Period =
  '1mo' | '3mo' | '6mo' | '1y' | '2y' | '5y'

export type QuoteResponse = {
  source: string
  retrieved_at: string
  count: number
  data: Quote[]
  errors: {
    ticker: string
    detail: string
  }[]
}

export type HistoryResponse = {
  ticker: string
  period: Period
  interval: string
  source: string
  retrieved_at: string
  count: number
  data: Candle[]
}

// GENERIC API REQUEST

async function request<T>(
  endpoint: string,
  signal?: AbortSignal
): Promise<T> {

  const response = await fetch(
    `${API_URL}${endpoint}`,
    { signal }
  )

  if (!response.ok) {
    throw new Error(
      `API request failed: HTTP ${response.status}`
    )
  }

  return response.json() as Promise<T>
}

// MARKET DATA SERVICES

export function getQuote(
  ticker: string,
  signal?: AbortSignal
) {
  return request<Quote>(
    `/api/quote/${encodeURIComponent(ticker)}`,
    signal
  )
}

export function getStocks(signal?: AbortSignal) {
  return request<QuoteResponse>(
    '/api/stocks',
    signal
  )
}

export function getMarkets(signal?: AbortSignal) {
  return request<QuoteResponse>(
    '/api/markets',
    signal
  )
}

export function getHistory(
  ticker: string,
  period: Period = '3mo',
  signal?: AbortSignal
) {
  return request<HistoryResponse>(
    `/api/history/${encodeURIComponent(ticker)}?period=${period}`,
    signal
  )
}

export function getHealth(signal?: AbortSignal) {
  return request<{ status: string }>(
    '/api/health',
    signal
  )
}



// FUNDAMENTAL DATA TYPES

export type AnnualFinancial = {
  date: string
  revenue: number | null
  grossProfit: number | null
  operatingIncome: number | null
  ebitda: number | null
  netIncome: number | null
}

export type Fundamentals = {
  ticker: string
  name: string
  sector: string | null
  industry: string | null
  country: string | null
  website: string | null
  description: string | null
  currency: string | null
  financialCurrency: string | null
  employees: number | null
  metrics: Record<string, number | null>
  annualFinancials: AnnualFinancial[]
  warnings: string[]
  source: string
  retrieved_at: string
}

export function getFundamentals(
  ticker: string,
  signal?: AbortSignal
) {

  return request<Fundamentals>(
    `/api/fundamentals/${encodeURIComponent(ticker)}`,
    signal
  )

}



// QUANTITATIVE RISK ANALYTICS

export type RiskReport = {
  ticker: string
  observations: number
  annualizedReturn: number | null
  cumulativeReturn: number | null
  annualizedVolatility: number | null
  sharpeRatio: number | null
  sortinoRatio: number | null
  valueAtRisk: number | null
  expectedShortfall: number | null
  maximumDrawdown: number | null
  beta: number | null
}

export type RiskResponse = {
  period: string
  confidence: number
  riskFreeRate: number
  benchmark: string
  reports: RiskReport[]

  matrices: {
    tickers: string[]
    observations: number
    correlation: (number | null)[][]
    covariance: (number | null)[][]
  }

  source: string
  retrieved_at: string
}

export function getRiskAnalytics(
  period: string,
  confidence: number,
  riskFreeRate: number,
  signal?: AbortSignal
) {

  const params = new URLSearchParams({
    period,
    confidence: String(confidence),
    risk_free_rate: String(riskFreeRate),
  })

  return request<RiskResponse>(
    `/api/risk?${params.toString()}`,
    signal
  )

}
