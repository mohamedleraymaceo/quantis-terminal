
import numpy as np
import pandas as pd

TRADING_DAYS = 252


# SAFE NUMERIC CONVERSION

def safe_float(value):

    if value is None:
        return None

    value = float(value)

    return value if np.isfinite(value) else None


# DAILY RETURNS

def daily_returns(prices):

    return (
        prices
        .pct_change(fill_method=None)
        .replace([np.inf, -np.inf], np.nan)
        .dropna()
    )


# ANNUALIZED VOLATILITY

def annualized_volatility(returns):

    return returns.std(ddof=1) * np.sqrt(TRADING_DAYS)


# ANNUALIZED RETURN

def annualized_return(returns):

    return returns.mean() * TRADING_DAYS


# SHARPE RATIO

def sharpe_ratio(returns, risk_free_rate=0.03):

    daily_rf = risk_free_rate / TRADING_DAYS

    excess_returns = returns - daily_rf

    volatility = annualized_volatility(returns)

    if volatility <= 0:
        return None

    return (
        excess_returns.mean() * TRADING_DAYS
    ) / volatility


# SORTINO RATIO

def sortino_ratio(returns, risk_free_rate=0.03):

    daily_rf = risk_free_rate / TRADING_DAYS

    excess_returns = returns - daily_rf

    downside = np.minimum(excess_returns, 0)

    downside_deviation = (
        np.sqrt(np.mean(downside ** 2))
        * np.sqrt(TRADING_DAYS)
    )

    if downside_deviation <= 0:
        return None

    return (
        excess_returns.mean() * TRADING_DAYS
    ) / downside_deviation


# HISTORICAL VALUE AT RISK

def historical_var(returns, confidence=0.95):

    quantile = np.quantile(
        returns,
        1 - confidence
    )

    return -quantile


# EXPECTED SHORTFALL

def expected_shortfall(returns, confidence=0.95):

    losses = np.sort(
        -returns.to_numpy()
    )[::-1]

    tail_size = len(losses) * (1 - confidence)

    if tail_size <= 0:
        return None

    whole = int(np.floor(tail_size))
    fraction = tail_size - whole

    tail_sum = losses[:whole].sum()

    if fraction > 0 and whole < len(losses):

        tail_sum += fraction * losses[whole]

    return tail_sum / tail_size


# MAXIMUM DRAWDOWN

def maximum_drawdown(prices):

    running_maximum = prices.cummax()

    drawdowns = prices / running_maximum - 1

    return drawdowns.min()


# MARKET BETA

def calculate_beta(returns, benchmark_returns):

    aligned = pd.concat(
        [returns, benchmark_returns],
        axis=1
    ).dropna()

    if len(aligned) < 2:
        return None

    asset = aligned.iloc[:, 0]
    market = aligned.iloc[:, 1]

    variance = market.var(ddof=1)

    if variance <= 0:
        return None

    return asset.cov(market) / variance


# COMPLETE ASSET RISK REPORT

def calculate_risk_report(
    prices,
    benchmark_prices,
    confidence=0.95,
    risk_free_rate=0.03
):

    returns = daily_returns(prices)

    benchmark_returns = daily_returns(
        benchmark_prices
    )

    if len(returns) < 20:

        raise ValueError(
            "Not enough historical observations"
        )

    cumulative_return = (
        prices.iloc[-1] / prices.iloc[0] - 1
    )

    return {

        "observations": len(returns),

        "annualizedReturn": safe_float(
            annualized_return(returns) * 100
        ),

        "cumulativeReturn": safe_float(
            cumulative_return * 100
        ),

        "annualizedVolatility": safe_float(
            annualized_volatility(returns) * 100
        ),

        "sharpeRatio": safe_float(
            sharpe_ratio(
                returns,
                risk_free_rate
            )
        ),

        "sortinoRatio": safe_float(
            sortino_ratio(
                returns,
                risk_free_rate
            )
        ),

        "valueAtRisk": safe_float(
            historical_var(
                returns,
                confidence
            ) * 100
        ),

        "expectedShortfall": safe_float(
            expected_shortfall(
                returns,
                confidence
            ) * 100
        ),

        "maximumDrawdown": safe_float(
            maximum_drawdown(prices) * 100
        ),

        "beta": safe_float(
            calculate_beta(
                returns,
                benchmark_returns
            )
        ),

    }


# CORRELATION AND COVARIANCE MATRICES

def calculate_matrices(price_data):

    prices = pd.DataFrame(price_data)

    returns = (
        prices.sort_index()
        .pct_change(fill_method=None)
        .replace([np.inf, -np.inf], np.nan)
        .dropna()
    )

    if len(returns) < 20:

        raise ValueError(
            "Not enough common observations"
        )

    correlation = returns.corr()

    covariance = (
        returns.cov() * TRADING_DAYS
    )

    return {

        "tickers": list(returns.columns),

        "observations": len(returns),

        "correlation": [
            [safe_float(value) for value in row]
            for row in correlation.to_numpy()
        ],

        "covariance": [
            [safe_float(value) for value in row]
            for row in covariance.to_numpy()
        ],

    }
