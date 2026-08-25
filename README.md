# Loan Approval Prediction

This project is a machine learning application for predicting loan approval status.

The model was trained using a Support Vector Classifier (SVC) with an RBF kernel.

## Features

The model uses 7 input features:

- Age
- Education
- Person Income
- Loan Amount
- Loan Intent
- Credit Score
- Previous Loan

## Model

- Algorithm: Support Vector Classifier (SVC)
- Kernel: RBF
- Test Accuracy: 87.44%
- Output:
  - 0 = Approved
  - 1 = Denied

The preprocessing and the trained model are saved together in a Pipeline.

## Project Structure

- `notebooke/loan_model.ipynb` - data analysis and model training
- `model/loan_model.pkl` - saved trained model
- `loan_predictor.py` - functions for preparing data and making predictions
- `app.py` - Flask server and REST API
- `templates/` - HTML page
- `static/` - CSS and JavaScript files
- `data/` - dataset used for the project
- `requirements.txt` - required Python packages

## REST API

The application provides endpoints for:

- Getting model information
- Making loan predictions

## Website

The website displays model information and evaluation results, including:

- Accuracy
- Precision, Recall and F1-score
- Confusion Matrix
- Classification Report
- Model features

It also allows the user to enter loan application information and receive an Approved or Denied prediction.

## Run the Project

Install the required packages:

`pip install -r requirements.txt`

Run the application:

`python app.py`

Then open:

`http://127.0.0.1:5000`
