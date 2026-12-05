
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# API CONFIGURATION

app = FastAPI(
    title="QUANTIS Market Data API",
    description="Financial market data and quantitative analytics engine.",
    version="0.1.0"
)

# CROSS-ORIGIN RESOURCE SHARING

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

# ROOT ENDPOINT

@app.get("/")
def root():
    return {
        "application": "QUANTIS",
        "service": "Market Data Engine",
        "version": "0.1.0",
        "status": "online"
    }

# HEALTH CHECK

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "QUANTIS Backend"
    }
