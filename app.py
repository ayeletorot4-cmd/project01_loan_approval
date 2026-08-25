from flask import Flask, jsonify, render_template, request

from loan_predictor import load_loan_model, predict_loan


app = Flask(__name__)

# The raw inputs the /predict endpoint expects, in the exact key names it reads.
INPUT_FEATURES = [
    "Age",
    "Education",
    "Person Income",
    "Loan Amount",
    "Loan Intent",
    "Credit Score",
    "Previous Loan",
]

# Evaluation results from the held-out 20% stratified test split (9,000 records)
# used when the model was trained. The model file itself only stores the
# fitted pipeline and feature columns, not these evaluation figures, so they
# are recorded here alongside it.
MODEL_METRICS = {
    "accuracy": 0.8744,
    "test_size": 9000,
    "classes": [
        {"value": 0, "label": "Approved"},
        {"value": 1, "label": "Denied"},
    ],
    "confusion_matrix": {
        "labels": ["Approved", "Denied"],
        "matrix": [[6507, 493], [637, 1363]],
    },
    "classification_report": [
        {"class": 0, "label": "Approved", "precision": 0.91, "recall": 0.93, "f1_score": 0.92, "support": 7000},
        {"class": 1, "label": "Denied", "precision": 0.73, "recall": 0.68, "f1_score": 0.71, "support": 2000},
        {"label": "Macro avg", "precision": 0.82, "recall": 0.81, "f1_score": 0.81, "support": 9000},
        {"label": "Weighted avg", "precision": 0.87, "recall": 0.87, "f1_score": 0.87, "support": 9000},
    ],
}


@app.route("/")
def home():
    '''Render the main website page.'''
    return render_template("index.html")


@app.route("/model-info")
def model_info():
    '''Return model information and evaluation metrics.'''
    model_data = load_loan_model()
    svc = model_data["model"].named_steps["svc"]

    return jsonify({
        "algorithm": "Support Vector Classifier",
        "kernel": svc.kernel,
        "features": INPUT_FEATURES,
        "encoded_feature_count": len(model_data["feature_columns"]),
        **MODEL_METRICS,
    })


@app.route("/predict", methods=["POST"])
def predict():
    '''Receive application data and return a loan prediction.'''
    try:
        data = request.get_json()

        application = {
            "Age": float(data["Age"]),
            "Education": data["Education"],
            "Person Income": float(data["Person Income"]),
            "Loan Amount": float(data["Loan Amount"]),
            "Loan Intent": data["Loan Intent"],
            "Credit Score": float(data["Credit Score"]),
            "Previous Loan": data["Previous Loan"],
        }

        prediction = int(predict_loan(application))
        status = "Approved" if prediction == 0 else "Denied"

        return jsonify({"prediction": prediction, "status": status})
    except (KeyError, TypeError, ValueError) as error:
        return jsonify({"error": "Please provide valid values for every field."}), 400
    except Exception as error:
        app.logger.exception("Prediction failed")
        return jsonify({"error": "The prediction could not be completed."}), 500


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
