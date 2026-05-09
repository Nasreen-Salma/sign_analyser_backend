import os
import joblib
import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from model_train import train

# Initialize FastAPI backend
app = FastAPI(title="Signature Verification API")

# Has CORS enabled for all origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variable for the model
model = None

# Loads model.pkl using joblib on startup
@app.on_event("startup")
def load_model():
    global model
    model_path = 'model.pkl'
    
    # If model.pkl does not exist, trains and saves it automatically
    if not os.path.exists(model_path):
        print("Model file not found. Running training process...")
        train()
        
    print(f"Loading model from {model_path}...")
    try:
        model = joblib.load(model_path)
        print("Model loaded successfully.")
    except Exception as e:
        print(f"Critical Error: Failed to load model: {e}")

class PredictRequest(BaseModel):
    # Pixels representing the signature draft
    pixels: list[float]

# Has a POST endpoint at /predict
@app.post("/predict")
async def predict(request: PredictRequest):
    """Predicts if a signature is Genuine or Forged."""
    if model is None:
        raise HTTPException(status_code=503, detail="Model is currently unavailable.")
    
    try:
        # Accepts input as JSON body
        # Reshape to 1 sample, 64 features
        data = np.array(request.pixels).reshape(1, -1)
        
        # Perform prediction
        prediction_val = int(model.predict(data)[0])
        result = "Genuine" if prediction_val == 0 else "Forged"
        
        # Get confidence if available
        if hasattr(model, "predict_proba"):
            probs = model.predict_proba(data)[0]
            confidence = float(np.max(probs))
        else:
            confidence = 1.0
            
        # Returns {"prediction": "<result>", "confidence": <float>}
        return {
            "prediction": result,
            "confidence": round(confidence, 4)
        }
    except Exception as e:
        print(f"Server prediction error: {e}")
        raise HTTPException(status_code=400, detail="Invalid data format.")

@app.get("/health")
def health():
    return {"status": "ok", "engine": "ready" if model else "initializing"}
