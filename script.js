// Keep this URL aligned with the host/port where your FastAPI app is running.
const API_URL = "http://127.0.0.1:8000/predict";

const form = document.getElementById("riskForm");
const submitBtn = document.getElementById("submitBtn");
const formError = document.getElementById("formError");
const resultCard = document.getElementById("resultCard");
const resultEmpty = document.getElementById("resultEmpty");
const resultContent = document.getElementById("resultContent");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  formError.textContent = "";

  if (!form.reportValidity()) return;

  const formData = new FormData(form);
  const payload = {
    person_age: Number(formData.get("person_age")),
    person_income: Number(formData.get("person_income")),
    person_home_ownership: formData.get("person_home_ownership"),
    person_emp_length: Number(formData.get("person_emp_length")),
    loan_intent: formData.get("loan_intent"),
    loan_grade: formData.get("loan_grade"),
    loan_amnt: Number(formData.get("loan_amnt")),
    loan_int_rate: Number(formData.get("loan_int_rate")),
    loan_percent_income: Number(formData.get("loan_percent_income")),
    cb_person_default_on_file: formData.get("cb_person_default_on_file"),
    cb_person_cred_hist_length: Number(formData.get("cb_person_cred_hist_length"))
  };

  setLoading(true);
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = typeof data.detail === "string" ? data.detail : "The API rejected the submitted values.";
      throw new Error(detail);
    }
    renderResult(data);
  } catch (error) {
    formError.textContent = error.message.includes("Failed to fetch")
      ? "Could not connect to the API. Start your FastAPI server and check API_URL in script.js."
      : `Prediction failed: ${error.message}`;
  } finally {
    setLoading(false);
  }
});

function setLoading(loading) {
  submitBtn.disabled = loading;
  submitBtn.querySelector(".btn-label").textContent = loading ? "Analysing profile..." : "Analyse credit risk";
  submitBtn.querySelector(".btn-arrow").textContent = loading ? "…" : "↗";
}

function renderResult(data) {
  const probability = Number(data.default_probability);
  const threshold = Number(data.threshold);
  if (!Number.isFinite(probability) || !Number.isFinite(threshold)) {
    throw new Error("The API response is missing a valid default_probability or threshold.");
  }

  const percent = Math.max(0, Math.min(100, probability * 100));
  const thresholdPercent = Math.max(0, Math.min(100, threshold * 100));
  const isHigh = Number(data.default_prediction) === 1 || data.Result === "High Risk";

  resultEmpty.classList.add("hidden");
  resultContent.classList.remove("hidden");
  resultCard.classList.add("has-result");
  resultContent.classList.toggle("risk-high", isHigh);
  resultContent.classList.toggle("risk-low", !isHigh);

  document.getElementById("riskIcon").textContent = isHigh ? "!" : "✓";
  document.getElementById("riskTitle").textContent = data.Result || (isHigh ? "High Risk" : "Low Risk");
  document.getElementById("riskSubtitle").textContent = isHigh
    ? "Higher estimated default risk"
    : "Lower estimated default risk";
  document.getElementById("probabilityValue").textContent = `${percent.toFixed(1)}%`;
  document.getElementById("thresholdValue").textContent = `${(threshold * 100).toFixed(1)}%`;
  document.getElementById("decisionValue").textContent = isHigh ? "Default risk flagged" : "Below risk threshold";
  document.getElementById("thresholdMarker").style.left = `${thresholdPercent}%`;
  document.getElementById("meterFill").style.width = `${percent}%`;
  document.getElementById("resultNote").textContent =
    `The model classified this application as ${isHigh ? "High Risk" : "Low Risk"} by comparing its estimated default probability with the configured threshold. This is an analytical estimate, not a lending decision.`;

  resultCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

document.getElementById("resetBtn").addEventListener("click", () => {
  form.reset();
  formError.textContent = "";
  resultContent.classList.add("hidden");
  resultEmpty.classList.remove("hidden");
  resultCard.classList.remove("has-result");
  document.getElementById("meterFill").style.width = "0%";
  window.scrollTo({ top: 0, behavior: "smooth" });
});
