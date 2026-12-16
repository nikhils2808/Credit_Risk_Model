const API_URL = "https://credit-risk-model-1-0l30.onrender.com/predict";
const GAUGE_ARC_LENGTH = 314.16;

// DOM Elements
const form = document.getElementById("riskForm");
const liveModeToggle = document.getElementById("liveModeToggle");
const incomeInput = document.getElementById("person_income");
const loanAmntInput = document.getElementById("loan_amnt");
const percentIncomeInput = document.getElementById("loan_percent_income");
const autoRatioTag = document.getElementById("autoRatioTag");

const submitBtn = document.getElementById("submitBtn");
const btnSpinner = document.getElementById("btnSpinner");
const resetBtn = document.getElementById("resetBtn");
const apiStatus = document.getElementById("apiStatus");

const emptyState = document.getElementById("emptyState");
const resultContent = document.getElementById("resultContent");
const errorBanner = document.getElementById("errorBanner");

const gaugeFill = document.getElementById("gaugeFill");
const thresholdLine = document.getElementById("thresholdLine");
const probValue = document.getElementById("probValue");
const verdictBox = document.getElementById("verdictBox");
const verdictText = document.getElementById("verdictText");
const verdictDesc = document.getElementById("verdictDesc");
const thresholdVal = document.getElementById("thresholdVal");
const binaryVal = document.getElementById("binaryVal");
const barThresholdLabel = document.getElementById("barThresholdLabel");
const comparisonFill = document.getElementById("comparisonFill");
const comparisonCutoff = document.getElementById("comparisonCutoff");

const sliders = document.querySelectorAll(".range-slider");
let autoCalculateRatio = true;
let lastDisplayedProb = 0;
let debounceTimer = null;

// Update slider track fill progress visually
function updateSliderFill(slider) {
    const min = parseFloat(slider.min) || 0;
    const max = parseFloat(slider.max) || 100;
    const val = parseFloat(slider.value) || 0;
    const percentage = Math.min(Math.max(((val - min) / (max - min)) * 100, 0), 100);
    slider.style.setProperty("--progress", `${percentage}%`);
}

// Sync every slider with its paired number input
sliders.forEach((slider) => {
    const targetId = slider.dataset.target;
    const numberInput = document.getElementById(targetId);

    updateSliderFill(slider);

    // Slider moved -> update number input
    slider.addEventListener("input", () => {
        numberInput.value = slider.value;
        updateSliderFill(slider);

        if (targetId === "person_income" || targetId === "loan_amnt") {
            updateLoanRatio();
        }
        if (targetId === "loan_percent_income") {
            autoCalculateRatio = false;
            autoRatioTag.textContent = "Manual";
        }
        triggerLivePrediction();
    });

    // Number input typed -> update slider
    numberInput.addEventListener("input", () => {
        if (numberInput.value !== "") {
            slider.value = numberInput.value;
            updateSliderFill(slider);
        }
        if (targetId === "loan_percent_income") {
            autoCalculateRatio = false;
            autoRatioTag.textContent = "Manual";
        }
        triggerLivePrediction();
    });

    // Clean leading zeros on blur (e.g., 05 -> 5)
    numberInput.addEventListener("blur", () => {
        if (numberInput.value !== "") {
            numberInput.value = Number(numberInput.value);
            slider.value = numberInput.value;
            updateSliderFill(slider);
        }
    });
});

// Listen to dropdown changes for Live Simulation
form.querySelectorAll("select").forEach((sel) => {
    sel.addEventListener("change", triggerLivePrediction);
});

liveModeToggle.addEventListener("change", () => {
    if (liveModeToggle.checked) {
        runPrediction();
    }
});

// Auto-calculate loan_percent_income and sync its slider
function updateLoanRatio() {
    if (!autoCalculateRatio) return;
    const income = parseFloat(incomeInput.value);
    const loan = parseFloat(loanAmntInput.value);

    if (income > 0 && loan >= 0) {
        const ratio = Math.min(loan / income, 1).toFixed(2);
        percentIncomeInput.value = ratio;
        const ratioSlider = document.querySelector('.range-slider[data-target="loan_percent_income"]');
        if (ratioSlider) {
            ratioSlider.value = ratio;
            updateSliderFill(ratioSlider);
        }
    }
}

incomeInput.addEventListener("input", updateLoanRatio);
loanAmntInput.addEventListener("input", updateLoanRatio);

function syncAllSliders() {
    sliders.forEach((slider) => {
        const numberInput = document.getElementById(slider.dataset.target);
        if (numberInput) {
            slider.value = numberInput.value;
            updateSliderFill(slider);
        }
    });
}

// Reset Handler
resetBtn.addEventListener("click", (e) => {
    e.preventDefault();
    form.reset();
    autoCalculateRatio = true;
    autoRatioTag.textContent = "Auto";
    updateLoanRatio();
    syncAllSliders();
    lastDisplayedProb = 0;

    errorBanner.classList.add("hidden");
    resultContent.classList.add("hidden");
    emptyState.classList.remove("hidden");
});

// Smooth Number Counter Animation
function animateCounter(element, targetPercent, duration = 650) {
    const startTime = performance.now();
    const startVal = lastDisplayedProb;

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const ease = 1 - Math.pow(1 - progress, 3);
        const current = startVal + (targetPercent - startVal) * ease;
        element.textContent = `${current.toFixed(1)}%`;

        if (progress < 1) {
            requestAnimationFrame(update);
        } else {
            lastDisplayedProb = targetPercent;
        }
    }
    requestAnimationFrame(update);
}

// Render Prediction Result
function renderPrediction(result) {
    const prob = Number(result.default_probability);
    const threshold = Number(result.threshold);
    const isHighRisk = result.default_prediction === 1;

    const probPercent = Math.min(Math.max(prob * 100, 0), 100);
    const thresholdPercent = Math.min(Math.max(threshold * 100, 0), 100);

    const wasHidden = resultContent.classList.contains("hidden");
    emptyState.classList.add("hidden");
    errorBanner.classList.add("hidden");
    resultContent.classList.remove("hidden");

    if (wasHidden) {
        resultContent.classList.remove("result-reveal");
        void resultContent.offsetWidth;
        resultContent.classList.add("result-reveal");
    }

    const activeColor = isHighRisk ? "var(--risk-high)" : "var(--risk-low)";
    gaugeFill.style.stroke = activeColor;
    comparisonFill.style.backgroundColor = activeColor;

    const offset = GAUGE_ARC_LENGTH * (1 - prob);
    gaugeFill.style.strokeDashoffset = offset;

    const angle = -90 + (threshold * 180);
    thresholdLine.style.transform = `rotate(${angle}deg)`;

    animateCounter(probValue, probPercent);

    verdictBox.classList.toggle("high-risk", isHighRisk);
    verdictText.textContent = result.Result;
    verdictDesc.textContent = isHighRisk
        ? `Default risk exceeds the ${thresholdPercent.toFixed(1)}% policy cutoff.`
        : `Default risk is safely below the ${thresholdPercent.toFixed(1)}% policy cutoff.`;

    thresholdVal.textContent = `${thresholdPercent.toFixed(2)}%`;
    binaryVal.textContent = `${result.default_prediction} (${isHighRisk ? "Decline / Review" : "Approve"})`;
    barThresholdLabel.textContent = `Policy Cutoff (${thresholdPercent.toFixed(0)}%)`;

    comparisonFill.style.width = `${probPercent}%`;
    comparisonCutoff.style.left = `${thresholdPercent}%`;
}

// Debounced Live Simulation trigger
function triggerLivePrediction() {
    if (!liveModeToggle.checked) return;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
        runPrediction();
    }, 180);
}

// Execute API Request
async function runPrediction() {
    const payload = {
        person_age: parseInt(document.getElementById("person_age").value, 10) || 18,
        person_income: parseFloat(document.getElementById("person_income").value) || 0,
        person_home_ownership: document.getElementById("person_home_ownership").value,
        person_emp_length: parseFloat(document.getElementById("person_emp_length").value) || 0,
        loan_intent: document.getElementById("loan_intent").value,
        loan_grade: document.getElementById("loan_grade").value,
        loan_amnt: parseFloat(document.getElementById("loan_amnt").value) || 0,
        loan_int_rate: parseFloat(document.getElementById("loan_int_rate").value) || 0,
        loan_percent_income: parseFloat(document.getElementById("loan_percent_income").value) || 0,
        cb_person_default_on_file: document.getElementById("cb_person_default_on_file").value,
        cb_person_cred_hist_length: parseInt(document.getElementById("cb_person_cred_hist_length").value, 10) || 0
    };

    submitBtn.disabled = true;
    btnSpinner.classList.remove("hidden");

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.detail ? JSON.stringify(errData.detail) : `Server responded with ${response.status}`);
        }

        const data = await response.json();
        apiStatus.textContent = "Engine Connected";
        apiStatus.classList.remove("error");
        renderPrediction(data);
    } catch (error) {
        apiStatus.textContent = "Disconnected";
        apiStatus.classList.add("error");
        errorBanner.textContent = `Unable to reach FastAPI backend at ${API_URL}. Ensure Uvicorn is running. (${error.message})`;
        errorBanner.classList.remove("hidden");
    } finally {
        submitBtn.disabled = false;
        btnSpinner.classList.add("hidden");
    }
}

form.addEventListener("submit", (e) => {
    e.preventDefault();
    runPrediction();
});
