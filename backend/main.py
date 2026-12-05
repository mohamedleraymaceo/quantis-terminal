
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
