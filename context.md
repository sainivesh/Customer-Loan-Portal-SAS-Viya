# Customer Loan Portal - Project Context

## Overview
The goal is to build a frontend web portal (using Next.js) that collects customer loan details, pre-processes the data into specific derived fields, and scores the data against a SAS Viya Micro Analytic Service (MAS) model (`gradientboosting_otsi`) to display a predicted loan sanction amount.

## SAS MAS API Details
- **Endpoint**: `POST https://vfl-028.engage.sas.com/microanalyticScore/modules/gradientboosting_otsi/steps/score`
- **Headers Required**:
  ```http
  Authorization: Bearer <SAS_VIYA_ACCESS_TOKEN>
  Content-Type: application/json
  ```

## Model Inputs & Variable Mapping
The model expects exactly 27 inputs in an array format. Note that some raw dataset variables (like INR) must be mapped to USD variables for the model.

### Pre-processing Requirements
The frontend must calculate these fields before sending to the API:
- `dti` = `current_loan_expenses_usd` / `income_usd`
- `ltv` = `loan_amount_request_usd` / `property_price`
- **Banding Variables**: `age_band`, `dti_band`, `ltv_band`, and `credit_band` (Logic TBD).
- **Default Hardcodes**: `invalid_property = 0`, `invalid_sanction = 0`.

### Required API Payload Structure
```json
{
  "inputs": [
    { "name": "age", "value": 47 },
    { "name": "age_band", "value": "36_50" },
    { "name": "co_applicant", "value": 1 },
    { "name": "credit_band", "value": "EXCELLENT" },
    { "name": "credit_score", "value": 799.14 },
    { "name": "current_loan_expenses_usd", "value": 396.72 },
    { "name": "dependents", "value": 2 },
    { "name": "dti", "value": 0.11424 },
    { "name": "dti_band", "value": "LOW_DTI" },
    { "name": "expense_type_1", "value": "N" },
    { "name": "expense_type_2", "value": "N" },
    { "name": "gender", "value": "F" },
    { "name": "has_active_credit_card", "value": "UNPOSSESSED" },
    { "name": "income_stability", "value": "LOW" },
    { "name": "income_usd", "value": 3472.69 },
    { "name": "invalid_property", "value": 0 },
    { "name": "invalid_sanction", "value": 0 },
    { "name": "loan_amount_request_usd", "value": 137088.98 },
    { "name": "ltv", "value": 0.5793 },
    { "name": "ltv_band", "value": "SAFE_LTV" },
    { "name": "no_of_defaults", "value": 0 },
    { "name": "profession", "value": "COMMERCIAL ASSOCIATE" },
    { "name": "property_age", "value": 3472.69 },
    { "name": "property_location", "value": "URBAN" },
    { "name": "property_price", "value": 236644.5 },
    { "name": "property_type", "value": 2 },
    { "name": "type_of_employment", "value": "MANAGERS" }
  ]
}
```

## Output Expectations
The API responds with:
```json
{
  "outputs": [
    { "name": "EM_PREDICTION", "value": 90801.254949 },
    { "name": "P_Loan_Sanction_Amount_USD", "value": 90801.254949 }
  ]
}
```
The frontend should extract and prominently display `P_Loan_Sanction_Amount_USD`.
