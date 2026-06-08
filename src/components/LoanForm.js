"use client";

import { useState } from 'react';

export default function LoanForm() {
  const [formData, setFormData] = useState({
    age: "",
    co_applicant: 1,
    credit_score: "",
    current_loan_expenses_usd: "",
    dependents: "",
    gender: "F",
    has_active_credit_card: "UNPOSSESSED",
    income_usd: "",
    loan_amount_request_usd: "",
    no_of_defaults: "",
    profession: "",
    type_of_employment: "",
    has_property: "Y",
    property_age: "",
    property_location: "URBAN",
    property_price: "",
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? Number(value) : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        throw new Error(`Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(err.message || 'An error occurred while predicting the loan amount.');
    } finally {
      setLoading(false);
    }
  };

  // Helper to stagger animation delay
  const animationDelay = (index) => ({ animationDelay: `${index * 0.05}s` });

  return (
    <div className="glass-panel">
      <form onSubmit={handleSubmit} className="form-grid">
        
        <div className="input-group" style={animationDelay(1)}>
          <label>Age</label>
          <input type="number" name="age" value={formData.age} onChange={handleChange} required min="18" placeholder="e.g. 35" />
        </div>

        <div className="input-group" style={animationDelay(2)}>
          <label>Gender</label>
          <select name="gender" value={formData.gender} onChange={handleChange}>
            <option value="M">Male</option>
            <option value="F">Female</option>
          </select>
        </div>

        <div className="input-group" style={animationDelay(3)}>
          <label>Dependents</label>
          <input type="number" name="dependents" value={formData.dependents} onChange={handleChange} required min="0" placeholder="e.g. 2" />
        </div>

        <div className="input-group" style={animationDelay(4)}>
          <label>Co-Applicant</label>
          <select name="co_applicant" value={formData.co_applicant} onChange={handleChange}>
            <option value={1}>Yes</option>
            <option value={0}>No</option>
          </select>
        </div>

        <div className="input-group" style={animationDelay(5)}>
          <label>Income (USD)</label>
          <input type="number" name="income_usd" value={formData.income_usd} onChange={handleChange} required min="0" step="0.01" placeholder="e.g. 50000" />
        </div>

        <div className="input-group" style={animationDelay(6)}>
          <label>Profession</label>
          <input type="text" name="profession" value={formData.profession} onChange={handleChange} required placeholder="e.g. Software Engineer" />
        </div>

        <div className="input-group" style={animationDelay(7)}>
          <label>Employment Type</label>
          <input type="text" name="type_of_employment" value={formData.type_of_employment} onChange={handleChange} required placeholder="e.g. Full-Time" />
        </div>

        <div className="input-group" style={animationDelay(8)}>
          <label>Credit Score</label>
          <input type="number" name="credit_score" value={formData.credit_score} onChange={handleChange} required min="300" max="850" placeholder="e.g. 720" />
        </div>

        <div className="input-group" style={animationDelay(9)}>
          <label>Active Credit Card</label>
          <select name="has_active_credit_card" value={formData.has_active_credit_card} onChange={handleChange}>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="UNPOSSESSED">Unpossessed</option>
          </select>
        </div>

        <div className="input-group" style={animationDelay(10)}>
          <label>Defaults Count</label>
          <input type="number" name="no_of_defaults" value={formData.no_of_defaults} onChange={handleChange} required min="0" placeholder="e.g. 0" />
        </div>

        <div className="input-group" style={animationDelay(11)}>
          <label>Current Expenses (USD)</label>
          <input type="number" name="current_loan_expenses_usd" value={formData.current_loan_expenses_usd} onChange={handleChange} required min="0" step="0.01" placeholder="e.g. 1500" />
        </div>

        <div className="input-group" style={animationDelay(12)}>
          <label>Requested Loan Amount (USD)</label>
          <input type="number" name="loan_amount_request_usd" value={formData.loan_amount_request_usd} onChange={handleChange} required min="0" step="0.01" placeholder="e.g. 200000" />
        </div>

        <div className="input-group" style={animationDelay(13)}>
          <label>Has Property?</label>
          <select name="has_property" value={formData.has_property} onChange={handleChange}>
            <option value="Y">Yes</option>
            <option value="N">No</option>
          </select>
        </div>

        {formData.has_property === 'Y' && (
          <>
            <div className="input-group" style={animationDelay(14)}>
              <label>Property Price (USD)</label>
              <input type="number" name="property_price" value={formData.property_price} onChange={handleChange} required min="0" step="0.01" placeholder="e.g. 350000" />
            </div>

            <div className="input-group" style={animationDelay(15)}>
              <label>Property Location</label>
              <select name="property_location" value={formData.property_location} onChange={handleChange}>
                <option value="URBAN">Urban</option>
                <option value="SEMI-URBAN">Semi-Urban</option>
                <option value="RURAL">Rural</option>
              </select>
            </div>

            <div className="input-group" style={animationDelay(16)}>
              <label>Property Age (Years)</label>
              <input type="number" name="property_age" value={formData.property_age} onChange={handleChange} required min="0" placeholder="e.g. 15" />
            </div>
          </>
        )}

        <button type="submit" className="submit-btn" disabled={loading} style={animationDelay(20)}>
          {loading ? <span className="spinner"></span> : "Apply"}
        </button>
      </form>

      {error && (
        <div className="result-container error">
          <div className="result-title">Error</div>
          <div className="result-amount">{error}</div>
        </div>
      )}

      {result !== null && (
        <div className={`result-container ${result.decision}`}>
          <div className="decision-badge">{result.decision.replace('_', ' ')}</div>
          <div className="result-title">
            {result.decision === 'REJECT' ? 'Application Rejected' : 'Predicted Loan Sanction Amount'}
          </div>
          <div className="result-amount">
            {result.decision === 'REJECT' ? 'DECLINED' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(result.amount)}
          </div>
          
          <div className="result-reason">
            Reason: {result.reason}
          </div>

          {result.decision === 'REJECT' && result.amount > 0 && (
            <div className="rejection-caveat">
              Note: If your application had met our basic policy criteria, the machine learning model predicted you would have been sanctioned <strong>{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(result.amount)}</strong>.
            </div>
          )}

          <div className="score-metrics">
            <div className="metric-box">
              <div className="metric-label">Underwriting Score</div>
              <div className="metric-value">{result.score}/100</div>
            </div>
            <div className="metric-box">
              <div className="metric-label">Risk Category</div>
              <div className="metric-value">{result.risk.replace('_', ' ')}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
