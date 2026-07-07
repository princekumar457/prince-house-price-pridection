# Project Documentation: House Price & Luxury Prediction Dashboard

This document provides a comprehensive overview of the **House Price & Luxury Prediction Dashboard** project. The project is created by **Prince Kumar**.

---

## 1. Project Overview & Objective

Traditional real estate valuation is a slow, manual, and subjective process. To solve this, this project implements a dual-model machine learning architecture that:
1.  **Estimates exact property value** (continuous numerical price) using **Multiple Linear Regression**.
2.  **Classifies properties into tiers** (Standard Class vs. Luxury Class) using **Logistic Regression** based on a threshold price of **$650,000** (representing the top 20% of properties).

The model is trained on the real **Kaggle King County Housing Dataset** (21,613 records) and runs completely in the web browser using a client-side JavaScript engine.

---

## 2. Dataset & Preprocessing

*   **Dataset Source**: Kaggle (King County House Sales, Washington State)
*   **Total Listings**: 21,613 records
*   **Features Selected**:
    1.  `sqft_living`: Continuous measurement of interior living space.
    2.  `bedrooms`: Total count of bedrooms.
    3.  `bathrooms`: Total count of bathrooms.
    4.  `floors`: Total floors / stories in the property.
    5.  `yr_built`: Year of construction (used to calculate depreciation).
    6.  `waterfront`: Binary flag (1 if waterfront view exists, 0 otherwise).

### Targets Engineered:
*   **Linear Regression target (`price`)**: The numerical price of the home.
*   **Logistic Regression target (`is_luxury`)**:
    $$is\_luxury = \begin{cases} 1 & \text{if price} \ge \$650,000 \\ 0 & \text{if price} < \$650,000 \end{cases}$$

---

## 3. Machine Learning Models & Mathematics

The models were programmatically fitted using Scikit-Learn on an 80/20 train-test split.

### Model 1: Multiple Linear Regression (Numerical Valuation)
Equation:
$$\text{Price} = 6,339,032.08 + 286.46(\text{Living Area}) - 59,759.01(\text{Bedrooms}) + 69,005.88(\text{Bathrooms}) + 55,850.29(\text{Floors}) - 3,261.47(\text{Yr Built}) + 701,322.44(\text{Waterfront})$$

*   **Area Premium**: +$286.46 per additional sq ft.
*   **Waterfront View Premium**: Adds a substantial +$701,322.44.
*   **Age Depreciation**: Deducts -$3,261.47 per year of house age since construction.

### Model 2: Logistic Regression (Luxury Tier Classification)
Equation:
$$z = 49.7402 + 0.0023(\text{Area}) - 0.3742(\text{Bedrooms}) + 0.4136(\text{Bathrooms}) + 0.6931(\text{Floors}) - 0.0288(\text{Yr Built}) + 1.7153(\text{Waterfront})$$
$$\text{Luxury Probability } (p) = \frac{1}{1 + e^{-z}}$$
*   **Decision Rule**: If $p \ge 0.50$, classify as **Luxury Class**; else, **Standard Class**.

### Model Coefficients Table:
| Feature | Linear Regression Coef. | Logistic Regression Coef. (Log-Odds) |
| :--- | :--- | :--- |
| **Intercept** | `6,339,032.0781` | `49.7402` |
| **Living Area (sq ft)** | `+286.4616` | `+0.0023` |
| **Bedrooms** | `-59,759.0148` | `-0.3742` |
| **Bathrooms** | `+69,005.8757` | `+0.4136` |
| **Floors** | `+55,850.2882` | `+0.6931` |
| **Year Built** | `-3,261.4654` | `-0.0288` |
| **Waterfront View** | `+701,322.4385` | `+1.7153` |

---

## 4. Model Performance & Evaluation Metrics

These metrics represent model performance validation on the test dataset split:

### Linear Regression Metrics:
*   **R-Squared ($R^2$) Score**: **0.5861** (Our features explain 58.6% of the price variance).
*   **Mean Absolute Error (MAE)**: **$161,083.15** (Average prediction deviation).

### Logistic Regression Metrics (Luxury Class Threshold = $650,000):
*   **Classification Accuracy**: **84.62%** (Correctly predicts tier class in 84.6% of cases).
*   **Precision Score**: **77.65%** (Proportion of predicted luxury houses that are actually luxury).
*   **Recall (Sensitivity)**: **56.51%** (Proportion of actual luxury houses detected by the model).
*   **ROC AUC Score**: **0.8924** (Model has an 89.2% discrimination ability).
*   **Confusion Matrix**:
    *   *True Negatives (TN)*: 3,029 (Standard correctly predicted)
    *   *True Positives (TP)*: 629 (Luxury correctly predicted)
    *   *False Negatives (FN)*: 484 (Luxury incorrectly predicted as Standard)
    *   *False Positives (FP)*: 181 (Standard incorrectly predicted as Luxury)

---

## 5. Web Interface Architecture & JS Logic

The dashboard is built on a single-page architecture utilizing vanilla JavaScript and custom CSS styling.

### Key Javascript Functions in `app.js`:
1.  **`runPredictions()`**:
    *   Reads the slider inputs (Area, Bedrooms, Bathrooms, Floors, Year, Waterfront).
    *   Calculates the continuous price estimate using the Linear Regression equation.
    *   Calculates the logit $z$ and luxury probability using the Logistic sigmoid function.
    *   Triggers the counter animation, updates the HTML badges, and updates the house graphics.
2.  **`animateCounter()`**:
    *   Animates the pricing counter dynamically using `requestAnimationFrame()` for smooth numeric scrolling.
3.  **`updateHouseVisualizer()`**:
    *   Adjusts CSS variables in real-time. Width changes based on Area, floors stack based on stories, windows generate dynamically based on rooms, and a glowing river visualizer renders at the base if Waterfront View is selected.
    *   Glow properties and color grids swap between gold gradients (Luxury) and teal/purple gradients (Standard).
4.  **`drawScatterPlot()`**:
    *   Generates interactive SVG scatter plots with tooltips showing actual vs predicted value distributions.
5.  **`initHeatmap()` & `initConfusionMatrix()`**:
    *   Dynamically builds the correlation matrix heatmap using HSL color scales and binds the 2x2 confusion matrix grid representation.

---

## 6. Slide-by-Slide Presentation Structure

*   **Slide 1: Title Slide**: Title, subtitle (Dual-Model Prediction), presenter credentials (**Prince Kumar**).
*   **Slide 2: Objectives**: System problems, proposed regression & classification solutions, and interactive dashboard benefits.
*   **Slide 3: Preprocessing**: King County dataset structure, categorical encoding via One-Hot Encoding, 80/20 train-test partitions.
*   **Slide 4: Mathematical Equations**: Mathematical coefficient weights, intercepts, and Sigmoid probability mappings.
*   **Slide 5: Evaluation Metrics**: $R^2$, MAE, Classification accuracy, Precision/Recall, and Confusion Matrix results.
*   **Slide 6: Simulator Features**: Input range sliders, waterfront settings, dynamic 2D vector graphics, interactive SVG plots, and replica notebooks.

---

## 7. Faculty Viva Voce Q&A Preparation

#### Q1: Why did you use both Linear and Logistic regression models?
*   **Answer**: *"Linear Regression predicts continuous values (exact house price). However, real estate investors also need categorical decisions. So, we added Logistic Regression to classify properties into Standard or Luxury tiers, giving the project dual ML capabilities."*

#### Q2: What does a negative Bedroom coefficient mean?
*   **Answer**: *"The bedroom coefficient is -59,759.01. This occurs when house size (square footage) is held constant. Splitting the same space into more bedrooms results in smaller, cramped rooms, which buyers value less than open, spacious layouts."*

#### Q3: What is the purpose of the Sigmoid function in Logistic Regression?
*   **Answer**: *"The sigmoid function maps the linear logit score $z$ (which can be any number) into a probability value between 0 and 1: $p = 1 / (1 + e^{-z})$. This gives us the exact percentage probability of a property being luxury."*

---

## 8. Sharing and Deployment
*   **Local Address**: `http://localhost`
*   **Network Address**: `http://10.89.72.115` (Accessible by any device on your Wi-Fi network).
*   **Internet Deployment**: Upload `house_price_prediction_project.zip` to Netlify Drop (`https://app.netlify.com/drop`) for lifetime free deployment.
