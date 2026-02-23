# ChurnAI — AI Customer Churn Predictor 📉

A full-stack AI-powered churn prediction tool for SaaS startups. Uses a **Gradient Boosting Classifier** trained on synthetic SaaS metrics to predict customer churn probability in real time.

---

## Stack

| Layer     | Tech                                      |
|-----------|-------------------------------------------|
| Backend   | Python · Flask · scikit-learn · pandas    |
| Frontend  | React · Recharts                          |
| Model     | GradientBoostingClassifier (sklearn)      |

---

## Features

- **Single Predict** — adjust 10 customer metrics via sliders and get instant churn probability + risk level
- **Bulk Analysis** — run predictions on multiple customers at once, sorted by risk
- **Feature Insights** — horizontal bar chart showing which signals drive churn most
- No external AI API needed — model trains locally on startup

---

## Churn Signals Used

| Feature                  | Description                          |
|--------------------------|--------------------------------------|
| `monthly_recurring_revenue` | MRR in USD                        |
| `months_subscribed`      | Customer tenure                      |
| `logins_last_30_days`    | Product engagement indicator         |
| `features_used`          | Feature adoption breadth             |
| `support_tickets`        | Customer friction signals            |
| `nps_score`              | Net Promoter Score (0–10)            |
| `payment_failures`       | Billing health                       |
| `team_size`              | Organizational size                  |
| `integrations_enabled`   | Stickiness via integrations          |
| `days_since_last_login`  | Recency of engagement                |

---

## Setup

### Backend

```bash
pip install -r churn_requirements.txt
python churn_backend.py
```

Server runs at `http://localhost:5000`. The model trains automatically on first startup (~2 seconds).

### Frontend

Use the `ChurnPredictor.jsx` file in any React project (Create React App, Vite, etc.).

```bash
npm install recharts
```

Or paste the `.jsx` directly into Claude's artifact viewer for an instant preview.

---

## API Endpoints

### `POST /predict`
Predict churn for a single customer.
```json
{ "monthly_recurring_revenue": 1200, "logins_last_30_days": 5, ... }
```
Returns:
```json
{ "churn_probability": 0.73, "risk_level": "High", "top_factors": [...] }
```

### `POST /bulk_predict`
```json
{ "customers": [ { "id": "C001", "name": "Acme", ... } ] }
```

### `GET /feature_importance`
Returns ranked feature importances from the trained model.

### `GET /health`
Health check — confirms model is loaded.

---

## Extending with Real Data

To train on your own customer data, replace the `generate_saas_data()` function with:

```python
import pandas as pd
df = pd.read_csv("your_customers.csv")
```

Ensure your CSV has the same feature columns and a binary `churned` column (0 or 1).

---

## License

MIT
