# CKD Risk Prediction

A web-based Chronic Kidney Disease (CKD) screening dashboard built with `React`, `Vite`, `TypeScript`, `Tailwind CSS`, and a `FastAPI` backend.

The app lets you upload patient data in CSV format, run predictions through a saved machine learning model, and inspect both summary analytics and patient-level model explanations.

## Features

- CSV upload for batch patient screening
- CKD vs Not CKD prediction results
- Confidence and risk-level display
- Searchable patient table with filters and sorting
- Patient detail modal for uploaded clinical features
- Dashboard charts for cohort-level screening results
- Patient explorer with model-driven feature contribution charts
- PDF export for patient reports
- Dark mode support

## Project Structure

```text
CKD-RiskPrediction/
|- api.py
|- best_ckd_model.pkl
|- ckd_analysis.ipynb
|- Data/
|  |- ckd_dataset.csv
|- src/
|  |- components/
|  |- utils/
|  |- App.tsx
|- package.json
|- README.md
```

## Tech Stack

- Frontend: `React 19`, `TypeScript`, `Vite`, `Tailwind CSS`
- Backend: `FastAPI`, `Uvicorn`
- ML / Data: `scikit-learn`, `XGBoost`, `pandas`, `joblib`
- Utilities: `PapaParse`, `jsPDF`, `lucide-react`

## Requirements

- `Node.js` 20.19+ or 22.12+ recommended by Vite
- `Python` 3.10+ recommended
- Installed Python packages for the backend:
  - `fastapi`
  - `uvicorn`
  - `pandas`
  - `joblib`
  - `xgboost`
  - `python-multipart`

## Installation

### 1. Install frontend dependencies

```bash
npm install
```

### 2. Install backend dependencies

```bash
pip install fastapi uvicorn pandas joblib xgboost python-multipart
```

## Running the Project

You need both the frontend and backend running.

### Start the backend

```bash
python api.py
```

The API runs by default at:

```text
http://localhost:8000
```

### Start the frontend

```bash
npm run dev
```

The Vite development server will print the local URL in the terminal, usually:

```text
http://localhost:5173
```

## How It Works

1. Upload a CSV file from the UI.
2. The frontend sends the file to `POST /api/predict`.
3. The backend loads `best_ckd_model.pkl` and runs predictions.
4. The API returns:
   - patient name
   - prediction
   - confidence
   - risk level
   - original features
   - per-patient model contribution data when available
5. The frontend renders:
   - statistics cards
   - patient table
   - cohort charts
   - patient explorer and contribution charts

## API

### `POST /api/predict`

Accepts a CSV file upload and returns prediction results.

Response shape:

```json
{
  "predictions": [
    {
      "name": "Patient 1",
      "prediction": "CKD",
      "confidence": 99,
      "riskLevel": "High",
      "features": {
        "Age": "55",
        "SerumCreatinine": "1.8"
      },
      "modelContributions": {
        "bias": 0.123456,
        "features": [
          {
            "feature": "SerumCreatinine",
            "value": "1.8",
            "contribution": 0.842311
          }
        ]
      }
    }
  ]
}
```

## Model Notes

- The backend expects a trained model file named `best_ckd_model.pkl`.
- The current API also attempts to return per-patient XGBoost contribution values using `pred_contribs=True`.
- Contribution charts in the UI depend on the backend returning `modelContributions`.
- If you change the trained model schema, make sure your uploaded CSV columns still match what the model expects.

## CSV Notes

- The uploaded file should include patient feature columns.
- If a `name`-like column exists, it is used for patient identification.
- Target columns such as `class`, `ckd`, `target`, `classification`, or `diagnosis` are dropped before prediction.

## Build

To create a production build:

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

## Troubleshooting

### The UI cannot get predictions

- Make sure the backend is running on `http://localhost:8000`
- Make sure `best_ckd_model.pkl` exists in the project root
- Check that your CSV format matches the model’s expected columns

### Contribution charts are empty

- Confirm the backend is running the latest `api.py`
- Re-upload the file after restarting the backend
- Make sure the model can produce contribution values for the uploaded schema

### Vite warns about Node version

If you see a warning during `npm run build`, upgrade Node.js to a version recommended by Vite.

## Future Improvements

- Better schema validation before prediction
- Explicit frontend display of backend schema mismatches
- Waterfall chart for per-patient model contributions
- Improved export including model explanation charts

## License

This project currently does not define a license file.
