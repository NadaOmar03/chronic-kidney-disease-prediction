from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import argparse
import io
import os

import joblib
import pandas as pd
import uvicorn
import xgboost as xgb

app = FastAPI()

# Enable CORS (allow the Vite dev server)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow all origins for dev
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load the trained model.
# Make sure to run your `ckd_analysis.ipynb` notebook to generate these files first!
try:
    model = joblib.load("best_ckd_model.pkl")
except Exception as e:
    model = None
    print(f"Warning: Model not loaded. {e}")


def _format_feature_name(raw_name: str) -> str:
    name = raw_name.split("__", 1)[-1]
    return name


def _build_feature_contributions(model_pipeline, X: pd.DataFrame):
    try:
        preprocessor = model_pipeline.named_steps.get("preprocessor")
        classifier = model_pipeline.named_steps.get("classifier")
        if preprocessor is None or classifier is None or not hasattr(classifier, "get_booster"):
            return [None] * len(X)

        transformed = preprocessor.transform(X)
        feature_names = list(preprocessor.get_feature_names_out())
        booster = classifier.get_booster()
        matrix = xgb.DMatrix(transformed, feature_names=feature_names)
        contributions = booster.predict(matrix, pred_contribs=True)

        results = []
        for row_index, row in enumerate(contributions):
            feature_rows = []
            for feature_name, contribution in zip(feature_names, row[:-1]):
                raw_value = X.iloc[row_index].get(_format_feature_name(feature_name))
                feature_rows.append({
                    "feature": _format_feature_name(feature_name),
                    "value": None if pd.isna(raw_value) else str(raw_value),
                    "contribution": round(float(contribution), 6),
                })

            results.append({
                "bias": round(float(row[-1]), 6),
                "features": feature_rows,
            })

        return results
    except Exception:
        return [None] * len(X)

@app.post("/api/predict")
async def predict_ckd(file: UploadFile = File(...)):
    if not model:
        raise HTTPException(status_code=500, detail="Machine Learning model not found on server. Please run the notebook to train and save the model.")
    
    try:
        # Read the uploaded CSV file
        contents = await file.read()
        df = pd.read_csv(io.StringIO(contents.decode('utf-8')))
        
        if df.empty:
            raise HTTPException(status_code=400, detail="Uploaded CSV is empty.")
            
        # Optional: Try to identify an ID/name column before dropping
        id_like_cols = [col for col in df.columns if col.lower() in ["id", "patientid", "patient_id", "name"]]
        names = df[id_like_cols[0]] if id_like_cols else [f"Patient {i+1}" for i in range(len(df))]
        
        # Prepare Features X
        # Drop ID columns and target columns if they exist in the incoming data
        cols_to_drop = id_like_cols + [col for col in ["class", "ckd", "Class", "CKD", "target", "Target", "classification", "Diagnosis", "diagnosis"] if col in df.columns]
        X = df.drop(columns=cols_to_drop, errors="ignore")
        
        # Get Predictions & Probabilities
        predictions = model.predict(X)
        feature_contributions = _build_feature_contributions(model, X)
        try:
            probabilities = model.predict_proba(X)[:, 1]
        except:
            # Fallback if probability is not available
            probabilities = [1.0 if p == 1 else 0.0 for p in predictions]
            
        # Format the results
        results = []
        for i in range(len(predictions)):
            is_ckd = bool(predictions[i] == 1)
            conf = int(probabilities[i] * 100) if is_ckd else int((1 - probabilities[i]) * 100)
            
            results.append({
                "name": str(names[i] if isinstance(names, pd.Series) else names[i]),
                "prediction": "CKD" if is_ckd else "Not CKD",
                "confidence": conf,
                "riskLevel": "High" if is_ckd else "Low",
                # Include original features if you want to display them in the modal
                "features": {col: str(val) for col, val in df.iloc[i].items()},
                "modelContributions": feature_contributions[i],
            })
            
        return {"predictions": results}
        
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

def main() -> None:
    parser = argparse.ArgumentParser(description="CKD prediction API")
    parser.add_argument("--host", default=os.getenv("HOST", "0.0.0.0"))
    parser.add_argument("--port", type=int, default=int(os.getenv("PORT", "8000")))
    args = parser.parse_args()

    uvicorn.run(app, host=args.host, port=args.port)


if __name__ == "__main__":
    main()
