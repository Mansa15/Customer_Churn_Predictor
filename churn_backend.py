from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
import joblib
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

# -------------------------------------------
# 🔹 Train a demo model on synthetic SaaS data
# -------------------------------------------
def generate_saas_data(n=1000):
    np.random.seed(42)
    df = pd.DataFrame({
        "monthly_recurring_revenue":  np.random.uniform(50, 5000, n),
        "months_subscribed":          np.random.randint(1, 60, n),
        "logins_last_30_days":        np.random.randint(0, 100, n),
        "features_used":              np.random.randint(1, 20, n),
        "support_tickets":            np.random.randint(0, 15, n),
        "nps_score":                  np.random.randint(0, 10, n),
        "payment_failures":           np.random.randint(0, 5, n),
        "team_size":                  np.random.randint(1, 50, n),
        "integrations_enabled":       np.random.randint(0, 10, n),
        "days_since_last_login":      np.random.randint(0, 90, n),
    })
    # Churn logic: high tickets, low logins, payment failures, low nps → more likely to churn
    churn_score = (
        - df["logins_last_30_days"] * 0.03
        + df["support_tickets"] * 0.1
        + df["payment_failures"] * 0.2
        - df["nps_score"] * 0.05
        + df["days_since_last_login"] * 0.02
        - df["months_subscribed"] * 0.01
        + np.random.normal(0, 0.3, n)
    )
    df["churned"] = (churn_score > churn_score.median()).astype(int)
    return df

def train_model():
    df = generate_saas_data()
    features = [c for c in df.columns if c != "churned"]
    X, y = df[features], df["churned"]
    pipeline = Pipeline([
        ("scaler", StandardScaler()),
        ("clf", GradientBoostingClassifier(n_estimators=200, max_depth=4, random_state=42))
    ])
    pipeline.fit(X, y)
    return pipeline, features

MODEL, FEATURES = train_model()

# -------------------------------------------
# 🔹 Endpoints
# -------------------------------------------

@app.route("/predict", methods=["POST"])
def predict():
    """Predict churn probability for a single customer."""
    data = request.json
    try:
        row = pd.DataFrame([{f: float(data.get(f, 0)) for f in FEATURES}])
        prob = MODEL.predict_proba(row)[0][1]
        risk = "High" if prob >= 0.7 else "Medium" if prob >= 0.4 else "Low"

        # Feature importance insight
        clf = MODEL.named_steps["clf"]
        importances = clf.feature_importances_
        top_idx = np.argsort(importances)[::-1][:3]
        top_factors = [{"feature": FEATURES[i], "importance": round(float(importances[i]), 3)} for i in top_idx]

        return jsonify({
            "churn_probability": round(float(prob), 4),
            "risk_level": risk,
            "top_factors": top_factors
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 400


@app.route("/bulk_predict", methods=["POST"])
def bulk_predict():
    """Predict churn for a list of customers."""
    data = request.json.get("customers", [])
    results = []
    for customer in data:
        row = pd.DataFrame([{f: float(customer.get(f, 0)) for f in FEATURES}])
        prob = MODEL.predict_proba(row)[0][1]
        risk = "High" if prob >= 0.7 else "Medium" if prob >= 0.4 else "Low"
        results.append({
            "id": customer.get("id", "unknown"),
            "name": customer.get("name", "Unknown"),
            "churn_probability": round(float(prob), 4),
            "risk_level": risk
        })
    results.sort(key=lambda x: x["churn_probability"], reverse=True)
    return jsonify({"predictions": results})


@app.route("/feature_importance", methods=["GET"])
def feature_importance():
    clf = MODEL.named_steps["clf"]
    importance_data = [
        {"feature": f, "importance": round(float(v), 4)}
        for f, v in zip(FEATURES, clf.feature_importances_)
    ]
    importance_data.sort(key=lambda x: x["importance"], reverse=True)
    return jsonify({"feature_importance": importance_data})


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "model": "GradientBoostingClassifier", "features": FEATURES})


# -------------------------------------------
# 🔹 Run
# -------------------------------------------
if __name__ == "__main__":
    app.run(port=5000, debug=True)
