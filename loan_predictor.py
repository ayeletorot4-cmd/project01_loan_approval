import os

import joblib
import pandas as pd


# The model path is based on this file's location.
MODEL_PATH = os.path.join(os.path.dirname(__file__), "model", "loan_model.pkl")

# Cache of loaded model artifacts, keyed by the path they were loaded from,
# so the pickle is read from disk once per path instead of on every call.
_model_cache = {}


def load_loan_model(model_path=MODEL_PATH):
    """Load the trained model and its feature column names.

    The result is cached in memory per model_path, so repeated calls
    (e.g. one per prediction request) reuse the same in-memory object
    instead of reading the pickle from disk again.
    """
    if model_path not in _model_cache:
        _model_cache[model_path] = joblib.load(model_path)
    return _model_cache[model_path]


# Load the default model once at import time (i.e. once when the app
# starts) so it's already cached before the first prediction request.
load_loan_model()


def prepare_applications(applications, feature_columns):
    """Convert loan application data into the columns used during training."""
    if isinstance(applications, dict):
        applications = [applications]

    data = pd.DataFrame(applications)

    # Create all dummy columns. The reindex step below keeps only the same
    # columns that remained after drop_first=True was used during training.
    data = pd.get_dummies(
        data,
        columns=["Education", "Loan Intent", "Previous Loan"],
        dtype=int,
    )

    # Add missing columns, remove extra columns, and use the training order.
    data = data.reindex(columns=feature_columns, fill_value=0)
    return data


def predict_loans(applications, model_path=MODEL_PATH):
    """Predict several applications. 0 means Approved and 1 means Denied."""
    model_data = load_loan_model(model_path)
    model = model_data["model"]
    feature_columns = model_data["feature_columns"]

    prepared_data = prepare_applications(applications, feature_columns)
    predictions = model.predict(prepared_data)
    return predictions.tolist()


def predict_loan(application, model_path=MODEL_PATH):
    """Predict one application. 0 means Approved and 1 means Denied."""
    return predict_loans(application, model_path)[0]
