
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime, timezone
from typing import Literal
import yfinance as yf
import pandas as pd
import math
import logging
import re

# API CONFIGURATION

app = FastAPI(
    title="QUANTIS Market Data API",
    description="Financial market data and quantitative analytics engine.",
    version="0.2.0"
)

logger = logging.getLogger(__name__)

# CORS CONFIGURATION

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"]
)

# SUPPORTED ASSETS

STOCKS = {
    "AAPL": "Apple",
    "NVDA": "Nvidia",
    "MSFT": "Microsoft",
    "TSLA": "Tesla",
    "AMZN": "Amazon"
}

MARKETS = {
    "^GSPC": "S&P 500",
    "^IXIC": "NASDAQ",
    "^FCHI": "CAC 40",
    "^GDAXI": "DAX",
    "BTC-USD": "Bitcoin"
}

Period = Literal["1mo", "3mo", "6mo", "1y", "2y", "5y"]

# UTILITY FUNCTIONS

def current_timestamp():
    return datetime.now(timezone.utc).isoformat()


def normalize_ticker(ticker):

    ticker = ticker.strip().upper()

    if not re.fullmatch(r"[A-Z0-9.^=-]{1,20}", ticker):
        raise HTTPException(
            status_code=400,
            detail="Invalid ticker format"
        )

    return ticker


def download_history(ticker, period):

    ticker = normalize_ticker(ticker)

    try:

        data = yf.Ticker(ticker).history(
            period=period,
            interval="1d",
            auto_adjust=False,
            actions=False,
            timeout=10,
            raise_errors=True
        )

    except Exception:

        logger.exception("Market data request failed: %s", ticker)

        raise HTTPException(
            status_code=502,
            detail=f"Market data provider unavailable for {ticker}"
        )

    if data.empty:

        raise HTTPException(
            status_code=404,
            detail=f"No market data found for {ticker}"
        )

    data = data.dropna(
        subset=["Open", "High", "Low", "Close"]
    ).sort_index()

    if data.empty:

        raise HTTPException(
            status_code=404,
            detail=f"No valid price data found for {ticker}"
        )

    return data


# QUOTE ENGINE

def get_quote(ticker, name=None):

    ticker = normalize_ticker(ticker)

    data = download_history(ticker, "5d")

    latest = data.iloc[-1]

    price = float(latest["Close"])

    if len(data) >= 2:

        previous_close = float(data.iloc[-2]["Close"])

        change = (
            (price - previous_close) / previous_close
        ) * 100 if previous_close != 0 else None

    else:

        previous_close = None
        change = None

    volume = latest["Volume"]

    return {
        "ticker": ticker,
        "name": name or STOCKS.get(ticker, ticker),
        "price": round(price, 2),
        "previous_close": (
            round(previous_close, 2)
            if previous_close is not None else None
        ),
        "change": (
            round(change, 2)
            if change is not None else None
        ),
        "open": round(float(latest["Open"]), 2),
        "high": round(float(latest["High"]), 2),
        "low": round(float(latest["Low"]), 2),
        "volume": int(volume) if pd.notna(volume) else None,
        "date": data.index[-1].strftime("%Y-%m-%d"),
        "retrieved_at": current_timestamp(),
        "source": "Yahoo Finance",
        "interval": "1d"
    }


# ROOT ENDPOINT

@app.get("/")
def root():

    return {
        "application": "QUANTIS",
        "service": "Market Data Engine",
        "version": "0.2.0",
        "status": "online"
    }


# HEALTH CHECK

@app.get("/api/health")
def health_check():

    return {
        "status": "healthy",
        "service": "QUANTIS Backend",
        "timestamp": current_timestamp()
    }


# INDIVIDUAL STOCK QUOTE

@app.get("/api/quote/{ticker}")
def quote(ticker: str):

    return get_quote(ticker)


# HISTORICAL OHLCV DATA

@app.get("/api/history/{ticker}")
def history(
    ticker: str,
    period: Period = Query(default="3mo")
):

    ticker = normalize_ticker(ticker)

    data = download_history(ticker, period)

    candles = []

    for date, row in data.iterrows():

        prices = [
            float(row["Open"]),
            float(row["High"]),
            float(row["Low"]),
            float(row["Close"])
        ]

        if not all(math.isfinite(p) for p in prices):
            continue

        volume = row["Volume"]

        candles.append({
            "time": date.strftime("%Y-%m-%d"),
            "open": round(prices[0], 2),
            "high": round(prices[1], 2),
            "low": round(prices[2], 2),
            "close": round(prices[3], 2),
            "volume": int(volume) if pd.notna(volume) else None
        })

    if not candles:

        raise HTTPException(
            status_code=404,
            detail="No valid historical data found"
        )

    return {
        "ticker": ticker,
        "period": period,
        "interval": "1d",
        "source": "Yahoo Finance",
        "retrieved_at": current_timestamp(),
        "count": len(candles),
        "data": candles
    }


# MULTIPLE ASSET QUOTES

def get_asset_quotes(assets):

    results = []
    errors = []

    for ticker, name in assets.items():

        try:

            results.append(get_quote(ticker, name))

        except HTTPException as error:

            errors.append({
                "ticker": ticker,
                "detail": error.detail
            })

    if not results:

        raise HTTPException(
            status_code=502,
            detail={
                "message": "No market data available",
                "errors": errors
            }
        )

    return {
        "source": "Yahoo Finance",
        "retrieved_at": current_timestamp(),
        "count": len(results),
        "data": results,
        "errors": errors
    }


# EQUITY MONITOR

@app.get("/api/stocks")
def stocks():

    return get_asset_quotes(STOCKS)


# GLOBAL MARKET MONITOR

@app.get("/api/markets")
def markets():

    return get_asset_quotes(MARKETS)



# FUNDAMENTAL ANALYSIS

def safe_number(value):

    try:

        number = float(value)

        if math.isfinite(number):
            return number

    except (TypeError, ValueError):
        pass

    return None


@app.get("/api/fundamentals/{ticker}")
def fundamentals(ticker: str):

    ticker = normalize_ticker(ticker)

    try:

        asset = yf.Ticker(ticker)

        info = asset.info

        if not info or not info.get("shortName"):

            raise HTTPException(
                status_code=404,
                detail="Company information unavailable"
            )

    except HTTPException:

        raise

    except Exception:

        logger.exception(
            "Fundamental data request failed: %s", ticker
        )

        raise HTTPException(
            status_code=502,
            detail="Fundamental data provider unavailable"
        )

    # FINANCIAL RATIOS

    fields = {
        "marketCap": "marketCap",
        "enterpriseValue": "enterpriseValue",
        "trailingPE": "trailingPE",
        "forwardPE": "forwardPE",
        "priceToBook": "priceToBook",
        "enterpriseToEbitda": "enterpriseToEbitda",
        "priceToSales": "priceToSalesTrailing12Months",
        "returnOnEquity": "returnOnEquity",
        "returnOnAssets": "returnOnAssets",
        "grossMargins": "grossMargins",
        "operatingMargins": "operatingMargins",
        "profitMargins": "profitMargins",
        "totalRevenue": "totalRevenue",
        "ebitda": "ebitda",
        "netIncome": "netIncomeToCommon",
        "totalCash": "totalCash",
        "totalDebt": "totalDebt",
        "debtToEquity": "debtToEquity",
        "currentRatio": "currentRatio",
        "quickRatio": "quickRatio",
        "freeCashflow": "freeCashflow",
        "operatingCashflow": "operatingCashflow",
        "dividendRate": "dividendRate",
        "trailingEps": "trailingEps",
        "forwardEps": "forwardEps",
        "revenueGrowth": "revenueGrowth",
        "earningsGrowth": "earningsGrowth",
        "beta": "beta",
    }

    metrics = {
        name: safe_number(info.get(source))
        for name, source in fields.items()
    }

    debt = metrics["totalDebt"]
    cash = metrics["totalCash"]

    metrics["netDebt"] = (
        debt - cash
        if debt is not None and cash is not None
        else None
    )

    # ANNUAL FINANCIAL STATEMENTS

    annual_financials = []
    warnings = []

    try:

        income = asset.income_stmt

        if income.empty:
            warnings.append(
                "Annual income statement unavailable"
            )

        else:

            for date in income.columns:

                column = income[date]

                annual_financials.append({
                    "date": date.strftime("%Y-%m-%d"),
                    "revenue": safe_number(
                        column.get("Total Revenue")
                    ),
                    "grossProfit": safe_number(
                        column.get("Gross Profit")
                    ),
                    "operatingIncome": safe_number(
                        column.get("Operating Income")
                    ),
                    "ebitda": safe_number(
                        column.get("EBITDA")
                    ),
                    "netIncome": safe_number(
                        column.get("Net Income")
                    ),
                })

            annual_financials.sort(
                key=lambda item: item["date"]
            )

    except Exception:

        logger.exception(
            "Annual financials unavailable: %s", ticker
        )

        warnings.append(
            "Annual financial statements unavailable"
        )

    # API RESPONSE

    return {
        "ticker": ticker,
        "name": info.get("longName")
            or info.get("shortName")
            or ticker,
        "sector": info.get("sector"),
        "industry": info.get("industry"),
        "country": info.get("country"),
        "website": info.get("website"),
        "description": info.get("longBusinessSummary"),
        "currency": info.get("currency"),
        "financialCurrency": info.get("financialCurrency"),
        "employees": safe_number(
            info.get("fullTimeEmployees")
        ),
        "metrics": metrics,
        "annualFinancials": annual_financials,
        "warnings": warnings,
        "source": "Yahoo Finance",
        "retrieved_at": current_timestamp()
    }



# QUANTITATIVE RISK ANALYTICS

from risk_metrics import (
    calculate_risk_report,
    calculate_matrices
)


def get_risk_prices(ticker, period):

    history = download_history(
        ticker,
        period
    )

    prices = history["Close"].copy()

    prices.index = pd.to_datetime(
        prices.index.strftime("%Y-%m-%d")
    )

    prices = prices.sort_index()

    prices = prices[
        ~prices.index.duplicated(keep="last")
    ]

    prices = prices.dropna()

    return prices[prices > 0]


@app.get("/api/risk")
def risk_analytics(

    period: Literal[
        "3mo", "6mo", "1y", "2y", "5y"
    ] = "1y",

    confidence: float = Query(
        default=0.95,
        ge=0.90,
        le=0.99
    ),

    risk_free_rate: float = Query(
        default=0.03,
        ge=0,
        le=0.20
    )

):

    tickers = [
        "AAPL",
        "NVDA",
        "MSFT",
        "TSLA",
        "AMZN"
    ]

    benchmark = "^GSPC"

    benchmark_prices = get_risk_prices(
        benchmark,
        period
    )

    price_data = {}

    reports = []

    for ticker in tickers:

        prices = get_risk_prices(
            ticker,
            period
        )

        price_data[ticker] = prices

        try:

            metrics = calculate_risk_report(
                prices,
                benchmark_prices,
                confidence,
                risk_free_rate
            )

        except ValueError as exc:

            raise HTTPException(
                status_code=422,
                detail=str(exc)
            )

        reports.append({

            "ticker": ticker,

            **metrics

        })

    try:

        matrices = calculate_matrices(
            price_data
        )

    except ValueError as exc:

        raise HTTPException(
            status_code=422,
            detail=str(exc)
        )

    return {

        "period": period,

        "confidence": confidence,

        "riskFreeRate": risk_free_rate,

        "benchmark": benchmark,

        "reports": reports,

        "matrices": matrices,

        "source": "Yahoo Finance",

        "retrieved_at": current_timestamp()

    }
