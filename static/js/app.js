const form = document.getElementById("eligibilityForm");
const result = document.getElementById("result");
const submitButton = form.querySelector("button[type='submit']");

const sliderSettings = [
    { id: "age", output: "ageOutput", format: value => `${value} years` },
    { id: "income", output: "incomeOutput", format: value => `$${Number(value).toLocaleString()}` },
    { id: "amount", output: "amountOutput", format: value => `$${Number(value).toLocaleString()}` },
    { id: "credit", output: "creditOutput", format: value => value }
];

sliderSettings.forEach(setting => {
    const slider = document.getElementById(setting.id);
    const output = document.getElementById(setting.output);

    function updateSlider() {
        output.textContent = setting.format(slider.value);
        const progress = ((slider.value - slider.min) / (slider.max - slider.min)) * 100;
        slider.style.background = `linear-gradient(to right, #111313 ${progress}%, #d8dbd4 ${progress}%)`;
    }

    slider.addEventListener("input", updateSlider);
    updateSlider();
});

function hideResult() {
    result.hidden = true;
    result.classList.remove("error");
}

document.getElementById("resultClose").addEventListener("click", hideResult);
document.getElementById("checkAnother").addEventListener("click", hideResult);

form.addEventListener("submit", async event => {
    event.preventDefault();
    submitButton.disabled = true;
    submitButton.querySelector("span").textContent = "Analyzing application...";

    const formData = new FormData(form);
    const application = Object.fromEntries(formData.entries());

    try {
        const response = await fetch("/predict", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(application)
        });
        const data = await response.json();

        if (!response.ok) throw new Error(data.error || "Prediction failed");

        const approved = data.prediction === 0;
        result.classList.remove("error");
        document.getElementById("resultIcon").className = `result-icon ${approved ? "approved" : "denied"}`;
        document.getElementById("resultIcon").textContent = approved ? "✓" : "×";
        document.getElementById("resultStatus").textContent = data.status;
        document.getElementById("resultCode").textContent = `Prediction ${data.prediction} · ${approved ? "Eligible for approval" : "Not eligible for approval"}`;
        result.hidden = false;
    } catch (error) {
        result.classList.add("error");
        document.getElementById("resultIcon").className = "result-icon";
        document.getElementById("resultIcon").textContent = "!";
        document.getElementById("resultStatus").textContent = "Unable to predict";
        document.getElementById("resultCode").textContent = error.message || "The API did not respond. Check your connection and try again.";
        result.hidden = false;
    } finally {
        submitButton.disabled = false;
        submitButton.querySelector("span").textContent = "Check Loan Eligibility";
    }
});

// ---- Dashboard: fetched from /model-info -------------------------------

let modelInfo = null;

function drawChart() {
    if (!modelInfo) return;

    const canvas = document.getElementById("metricsChart");
    const box = canvas.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = box.width * ratio;
    canvas.height = box.height * ratio;

    const context = canvas.getContext("2d");
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.scale(ratio, ratio);
    const width = box.width;
    const height = box.height;
    const padding = { top: 18, right: 10, bottom: 42, left: 42 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    const labels = ["Precision", "Recall", "F1 score"];

    const report = modelInfo.classification_report || [];
    const approvedRow = report.find(row => row.label === "Approved") || {};
    const deniedRow = report.find(row => row.label === "Denied") || {};
    const approved = [approvedRow.precision, approvedRow.recall, approvedRow.f1_score];
    const denied = [deniedRow.precision, deniedRow.recall, deniedRow.f1_score];

    context.font = "11px DM Sans, sans-serif";
    context.textAlign = "right";
    context.textBaseline = "middle";
    for (let value = 0; value <= 1; value += 0.2) {
        const y = padding.top + chartHeight - value * chartHeight;
        context.strokeStyle = "#e3e5df";
        context.lineWidth = 1;
        context.beginPath(); context.moveTo(padding.left, y); context.lineTo(width - padding.right, y); context.stroke();
        context.fillStyle = "#888d87";
        context.fillText(value.toFixed(1), padding.left - 8, y);
    }

    const groupWidth = chartWidth / labels.length;
    const barWidth = Math.min(34, groupWidth * 0.24);
    labels.forEach((label, index) => {
        const center = padding.left + groupWidth * (index + 0.5);
        [[approved[index], "#b7f34b", -barWidth], [denied[index], "#ff695e", 0]].forEach(([value, color, offset]) => {
            const barHeight = (value || 0) * chartHeight;
            context.fillStyle = color;
            context.fillRect(center + offset, padding.top + chartHeight - barHeight, barWidth - 3, barHeight);
            context.fillStyle = "#343834";
            context.font = "600 10px DM Sans, sans-serif";
            context.textAlign = "center";
            context.fillText((value || 0).toFixed(2), center + offset + (barWidth - 3) / 2, padding.top + chartHeight - barHeight - 9);
        });
        context.fillStyle = "#666b65";
        context.font = "11px DM Sans, sans-serif";
        context.textAlign = "center";
        context.fillText(label, center - 2, height - 15);
    });
}

let resizeTimer;
window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(drawChart, 120);
});

function animateNumber(el, target, suffix = "") {
    const duration = 900;
    const start = performance.now();
    function tick(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = (target * eased).toFixed(2) + suffix;
        if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
}

function renderDashboard(data) {
    modelInfo = data;

    const accuracyPct = data.accuracy * 100;
    const accuracyEl = document.getElementById("accuracyValue");
    accuracyEl.innerHTML = "";
    const strongValue = document.createElement("span");
    const small = document.createElement("small");
    small.textContent = "%";
    accuracyEl.appendChild(strongValue);
    accuracyEl.appendChild(small);
    animateNumber(strongValue, accuracyPct);

    document.getElementById("testRecords").textContent = data.test_size.toLocaleString();
    document.getElementById("kernelTag").textContent = data.kernel.toUpperCase();
    document.getElementById("algoValue").textContent = data.algorithm;
    document.getElementById("kernelValue").textContent = `${data.kernel.toUpperCase()} kernel`;
    document.getElementById("featureCountValue").textContent = `${data.features.length} selected inputs`;
    document.getElementById("featuresHeading").innerHTML = `${data.features.length} inputs. One clear decision.`;

    // Confusion matrix
    const [approvedLabel, deniedLabel] = data.confusion_matrix.labels;
    const [[tp, fn], [fp, tn]] = data.confusion_matrix.matrix;
    const matrixEl = document.getElementById("confusionMatrix");
    matrixEl.innerHTML = "";
    const cells = [
        { value: tp, caption: `True ${approvedLabel.toLowerCase()}`, cls: "strong" },
        { value: fn, caption: `False ${deniedLabel.toLowerCase()}`, cls: "" },
        { value: fp, caption: `False ${approvedLabel.toLowerCase()}`, cls: "" },
        { value: tn, caption: `True ${deniedLabel.toLowerCase()}`, cls: "strong alt" },
    ];
    cells.forEach(cell => {
        const div = document.createElement("div");
        div.className = `matrix-cell ${cell.cls}`.trim();
        div.innerHTML = `<strong>${cell.value.toLocaleString()}</strong><span>${cell.caption}</span>`;
        matrixEl.appendChild(div);
    });
    document.getElementById("matrixTotal").textContent = `n = ${data.test_size.toLocaleString()}`;

    // Classification report
    const tbody = document.getElementById("classificationReportBody");
    tbody.innerHTML = "";
    data.classification_report.forEach(row => {
        const tr = document.createElement("tr");
        if (row.class === undefined) {
            tr.className = "summary-row";
            tr.innerHTML = `<td>${row.label}</td><td>${row.precision.toFixed(2)}</td><td>${row.recall.toFixed(2)}</td><td>${row.f1_score.toFixed(2)}</td><td>${row.support.toLocaleString()}</td>`;
        } else {
            const dotClass = row.label === "Approved" ? "approved" : "denied";
            tr.innerHTML = `<td><span class="status-dot ${dotClass}"></span>${row.class} · ${row.label}</td><td>${row.precision.toFixed(2)}</td><td>${row.recall.toFixed(2)}</td><td>${row.f1_score.toFixed(2)}</td><td>${row.support.toLocaleString()}</td>`;
        }
        tbody.appendChild(tr);
    });

    const weighted = data.classification_report.find(row => row.label === "Weighted avg");
    document.getElementById("reportBadge").textContent = weighted ? `${Math.round(weighted.f1_score * 100)}% weighted F1` : "";

    // Feature chips
    const featureList = document.getElementById("featureList");
    featureList.innerHTML = "";
    data.features.forEach((feature, index) => {
        const chip = document.createElement("div");
        chip.className = "feature-chip";
        chip.innerHTML = `<span>${String(index + 1).padStart(2, "0")}</span><strong>${feature}</strong>`;
        featureList.appendChild(chip);
    });

    drawChart();
}

async function loadDashboard() {
    const grid = document.getElementById("performanceGrid");
    const errorBox = document.getElementById("dashboardError");
    errorBox.hidden = true;
    grid.hidden = false;
    grid.classList.add("is-loading");

    try {
        const response = await fetch("/model-info");
        if (!response.ok) throw new Error("Model info request failed");
        const data = await response.json();
        renderDashboard(data);
        grid.classList.remove("is-loading");
    } catch (error) {
        grid.hidden = true;
        errorBox.hidden = false;
    }
}

document.getElementById("retryDashboard").addEventListener("click", loadDashboard);

document.fonts.ready.then(() => {
    loadDashboard();
});
