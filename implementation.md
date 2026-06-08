# Customer Loan Portal Implementation Plan

This plan outlines the architecture, design, and logic for building a frontend portal that collects customer data, performs necessary preprocessing (like calculating DTI and LTV bands), and securely interacts with the SAS Viya `gradientboosting_otsi` Micro Analytic Service (MAS) to display the predicted loan sanction amount.

## Architecture & Technology Stack

- **Framework**: **Next.js** (App Router). 
  - *Why?* We must keep your SAS Viya API token secure. By using Next.js API Routes, we can handle the SAS MAS API request securely on the server-side, avoiding CORS issues and preventing token exposure in the browser.
- **Styling**: **Vanilla CSS**. We will implement a modern, premium UI featuring a glassmorphism aesthetic, sleek micro-animations, and dynamic interactions to provide a "WOW" factor.
- **Location**: All project code will be generated in `Customer Loan Portal`.

---

## User Review Required

> [!IMPORTANT]
> The SAS MAS API requires an `Authorization: Bearer <token>` to work. Because the token changes frequently, the web app will be configured to read this token from an `.env.local` file. 
> You will need to paste a valid SAS token into that file whenever you run the portal.

---

## Open Questions

> [!WARNING]
> To properly pre-process the inputs before sending them to the model, I need to know the specific categorical "bins" (thresholds) the model was trained on. Please provide the logic for the following derived fields, or let me know if I should use standard/default assumptions:

1. **`age_band`**: What are the age ranges? (e.g., `< 35` = `18_35`, `36 to 50` = `36_50`)
2. **`dti_band`**: How is Debt-to-Income (DTI = `current_loan_expenses / income`) categorized? (e.g., what is considered `LOW_DTI` vs `HIGH_DTI`?)
3. **`ltv_band`**: How is Loan-to-Value (LTV = `loan_amount / property_price`) categorized? (e.g., what is `SAFE_LTV` vs `HIGH_LTV`?)
4. **`credit_band`**: What are the score cutoffs for `POOR`, `FAIR`, `GOOD`, and `EXCELLENT`?

---

## Proposed Changes

### 1. Project Initialization & Setup
- Use `npx create-next-app` to scaffold the project.
- Clean up default boilerplate and establish a clean directory structure for components, styles, and API routes.

### 2. The Frontend UI (Client Side)
- **Design System**: Create `globals.css` with a vibrant, premium color palette, modern typography (Google Inter/Outfit), and glassmorphism utilities.
- **Form Component**: Build a dynamic React form collecting only the raw user variables:
  - Age, Income, Co-Applicant, Credit Score, Current Loan Expenses, Dependents, Expense Types, Gender, Active Credit Card, Income Stability, Loan Amount Request, Defaults, Profession, Property details, and Employment Type.
- **Pre-processing Logic**: Before submission, the frontend (or backend route) will automatically calculate:
  - `dti` = `current_loan_expenses_usd` / `income_usd`
  - `ltv` = `loan_amount_request_usd` / `property_price`
  - Banding for `age_band`, `dti_band`, `ltv_band`, and `credit_band`.
  - Hardcode technical defaults: `invalid_property = 0`, `invalid_sanction = 0`.
- **Result Display**: A beautiful modal or expanding section displaying the `P_Loan_Sanction_Amount_USD` with a premium animation.

### 3. The API Route (Server Side)
- Create `app/api/score/route.js`.
- This route will receive the pre-processed JSON payload from the frontend.
- It will inject the `Authorization: Bearer` token from `process.env.SAS_TOKEN`.
- It will make a `POST` request to `https://vfl-028.engage.sas.com/microanalyticScore/modules/gradientboosting_otsi/steps/score`.
- It will parse the response and return just the `P_Loan_Sanction_Amount_USD` to the frontend.

---

## Verification Plan

### Manual Verification
1. Run the local development server (`npm run dev`).
2. Open the UI in a browser and verify the premium aesthetics.
3. Add your active SAS token to the `.env.local` file.
4. Fill out the form with dummy data (e.g., Age 47, Income 3500) and click "Predict Loan Sanction".
5. Verify that the UI displays the correct predicted amount without CORS errors or exposed tokens.
