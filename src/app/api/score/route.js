import { NextResponse } from 'next/server';

async function getAccessToken() {
  const refreshToken = process.env.SAS_REFRESH_TOKEN;
  // Try to parse the base URL from the API URL, default to VFL-028 if not set
  let baseUrl = 'https://vfl-028.engage.sas.com';
  try {
    if (process.env.SAS_API_URL) {
      baseUrl = new URL(process.env.SAS_API_URL).origin;
    }
  } catch (e) {
    console.error("Invalid SAS_API_URL format");
  }

  // If no refresh token is configured, gracefully fall back to the static token
  if (!refreshToken) {
    return process.env.SAS_TOKEN;
  }

  const tokenUrl = `${baseUrl}/SASLogon/oauth/token`;
  
  try {
    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': 'Basic ' + Buffer.from('sas.cli:').toString('base64')
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken
      })
    });

    if (!response.ok) {
      console.error('Failed to automatically refresh token:', await response.text());
      return process.env.SAS_TOKEN; // Fallback
    }

    const data = await response.json();
    return data.access_token;
  } catch (error) {
    console.error('Error refreshing token:', error);
    return process.env.SAS_TOKEN; // Fallback
  }
}

export async function POST(request) {
  try {
    const data = await request.json();

    // Fill in placeholders for properties that may not exist if user selected "No Property"
    const hasProperty = data.has_property === 'Y';
    const propertyPrice = hasProperty ? Number(data.property_price) : 0;
    const propertyAge = hasProperty ? Number(data.property_age) : 0;
    const propertyLocation = hasProperty ? data.property_location : "URBAN";

    // 1. Calculate Pre-processing variables
    const dti = data.income_usd > 0 ? data.current_loan_expenses_usd / data.income_usd : 0;
    // If no property, LTV is 0
    const ltv = propertyPrice > 0 ? data.loan_amount_request_usd / propertyPrice : 0;

    let age_band = "50_PLUS";
    if (data.age >= 18 && data.age <= 25) age_band = "18_25";
    else if (data.age > 25 && data.age <= 35) age_band = "26_35";
    else if (data.age > 35 && data.age <= 50) age_band = "36_50";

    let dti_band = "VERY_HIGH_DTI";
    if (dti < 0.30) dti_band = "LOW_DTI";
    else if (dti < 0.50) dti_band = "MEDIUM_DTI";
    else if (dti < 0.70) dti_band = "HIGH_DTI";

    let ltv_band = "VERY_HIGH_LTV";
    if (ltv < 0.70) ltv_band = "SAFE_LTV";
    else if (ltv < 0.85) ltv_band = "MODERATE_LTV";
    else if (ltv < 0.90) ltv_band = "HIGH_LTV";

    let credit_band = "VERY_RISKY";
    if (data.credit_score >= 750) credit_band = "EXCELLENT";
    else if (data.credit_score >= 700) credit_band = "GOOD";
    else if (data.credit_score >= 650) credit_band = "AVERAGE";
    else if (data.credit_score >= 550) credit_band = "RISKY";

    let income_band = "HIGH_INCOME";
    if (data.income_usd < 30000) income_band = "LOW_INCOME";
    else if (data.income_usd < 70000) income_band = "MID_INCOME";

    // 2. Policy Rule Engine
    let policy_status = 'PASS';
    let policy_reason = 'ELIGIBLE';

    if (data.age < 18 || data.age > 75) {
      policy_status = 'REJECT';
      policy_reason = 'AGE NOT ELIGIBLE';
    } else if (data.income_usd <= 0) {
      policy_status = 'REJECT';
      policy_reason = 'INVALID INCOME (MUST BE > 0)';
    } else if (hasProperty && propertyPrice <= 0) {
      // Only reject for invalid property price if they claimed to have a property
      policy_status = 'REJECT';
      policy_reason = 'INVALID PROPERTY PRICE';
    } else if (data.loan_amount_request_usd <= 0) {
      policy_status = 'REJECT';
      policy_reason = 'INVALID LOAN REQUEST AMOUNT';
    } else if (data.credit_score < 550) {
      policy_status = 'REJECT';
      policy_reason = 'LOW CREDIT SCORE';
    } else if (dti > 0.70) {
      policy_status = 'REJECT';
      policy_reason = 'HIGH DEBT BURDEN';
    } else if (hasProperty && ltv > 0.90) {
      policy_status = 'REJECT';
      policy_reason = 'HIGH LOAN EXPOSURE';
    } else if (data.no_of_defaults >= 2) {
      policy_status = 'REJECT';
      policy_reason = 'HIGH DEFAULT HISTORY';
    }

    // 3. Underwriting Scorecard
    let underwriting_score = 0;
    
    // Credit Score
    if (data.credit_score >= 750) underwriting_score += 30;
    else if (data.credit_score >= 700) underwriting_score += 25;
    else if (data.credit_score >= 650) underwriting_score += 15;
    else if (data.credit_score >= 550) underwriting_score += 5;

    // Income Stability (Assuming placeholder LOW)
    underwriting_score += 5;

    // Default History
    if (data.no_of_defaults === 0) underwriting_score += 20;
    else if (data.no_of_defaults <= 2) underwriting_score += 10;

    // DTI
    if (dti < 0.30) underwriting_score += 20;
    else if (dti < 0.50) underwriting_score += 10;
    else if (dti < 0.70) underwriting_score += 5;

    // LTV & Property Check
    if (hasProperty) {
      if (ltv < 0.70) underwriting_score += 10;
      else if (ltv < 0.85) underwriting_score += 5;
    } else {
      // Penalty for not having collateral
      underwriting_score -= 15;
    }

    // 4. Final Risk Classification
    let risk_category = 'VERY_HIGH_RISK';
    if (underwriting_score >= 80) risk_category = 'LOW_RISK';
    else if (underwriting_score >= 65) risk_category = 'MEDIUM_RISK';
    else if (underwriting_score >= 50) risk_category = 'HIGH_RISK';

    let final_decision = 'MANUAL_REVIEW';
    if (policy_status === 'REJECT') final_decision = 'REJECT';
    else if (underwriting_score >= 80) final_decision = 'APPROVE';
    else if (underwriting_score >= 65) final_decision = 'CONDITIONAL_APPROVAL';

    // 5. Format payload for SAS Viya
    // We inject placeholders for removed UI fields to satisfy the 27 inputs
    const payload = {
      inputs: [
        { name: "age", value: data.age },
        { name: "age_band", value: age_band },
        { name: "co_applicant", value: Number(data.co_applicant) },
        { name: "credit_band", value: credit_band },
        { name: "credit_score", value: data.credit_score },
        { name: "current_loan_expenses_usd", value: data.current_loan_expenses_usd },
        { name: "dependents", value: data.dependents },
        { name: "dti", value: dti },
        { name: "dti_band", value: dti_band },
        { name: "expense_type_1", value: "N" },
        { name: "expense_type_2", value: "N" },
        { name: "gender", value: data.gender },
        { name: "has_active_credit_card", value: data.has_active_credit_card },
        { name: "income_stability", value: "LOW" },
        { name: "income_usd", value: data.income_usd },
        { name: "invalid_property", value: hasProperty ? 0 : 1 },
        { name: "invalid_sanction", value: 0 },
        { name: "loan_amount_request_usd", value: data.loan_amount_request_usd },
        { name: "ltv", value: ltv },
        { name: "ltv_band", value: ltv_band },
        { name: "no_of_defaults", value: data.no_of_defaults },
        { name: "profession", value: data.profession },
        { name: "property_age", value: propertyAge },
        { name: "property_location", value: propertyLocation },
        { name: "property_price", value: propertyPrice },
        { name: "property_type", value: 1 },
        { name: "type_of_employment", value: data.type_of_employment }
      ]
    };

    // 6. Make secure request to SAS Viya
    const token = await getAccessToken();
    const sasUrl = process.env.SAS_API_URL || 'https://vfl-028.engage.sas.com/microanalyticScore/modules/gradientboosting_otsi/steps/score';
    
    if (!token) {
      return NextResponse.json({ error: "SAS authentication credentials are not configured in .env.local" }, { status: 500 });
    }

    const sasResponse = await fetch(sasUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    if (!sasResponse.ok) {
      const errorText = await sasResponse.text();
      console.error("SAS API Error:", sasResponse.status, errorText);
      return NextResponse.json({ error: `SAS API Error: ${sasResponse.statusText}` }, { status: sasResponse.status });
    }

    const sasData = await sasResponse.json();
    
    // Extract predicted amount
    const predictionOutput = sasData.outputs?.find(o => o.name === 'P_Loan_Sanction_Amount_USD');
    let amount = predictionOutput ? predictionOutput.value : null;

    if (amount === null) {
      return NextResponse.json({ error: "Prediction output not found in SAS response" }, { status: 500 });
    }

    // Return the amount plus all the decision logic fields
    return NextResponse.json({ 
      amount,
      decision: final_decision,
      reason: policy_reason,
      score: underwriting_score,
      risk: risk_category
    });

  } catch (error) {
    console.error("Server Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
