const API_BASE_URL = "https://fedskillstest.coalitiontechnologies.workers.dev/";
const API_USERNAME = "coalition";
const API_PASSWORD = "skills-test";
const FOCUSED_PATIENT = "Jessica Taylor";

const patientListElement = document.querySelector(".patient-list");
const headerProfileImageElement = document.querySelector("#headerProfileImage");
const profilePictureElement = document.querySelector("#profilePicture");
const patientNameElement = document.querySelector("#patientName");
const dateOfBirthElement = document.querySelector("#dateOfBirth");
const genderElement = document.querySelector("#gender");
const phoneNumberElement = document.querySelector("#phoneNumber");
const emergencyContactElement = document.querySelector("#emergencyContact");
const insuranceTypeElement = document.querySelector("#insuranceType");
const diagnosticListElement = document.querySelector("#diagnosticList");
const labResultsElement = document.querySelector("#labResults");
const respiratoryRateValueElement = document.querySelector("#respiratoryRateValue");
const respiratoryRateLevelElement = document.querySelector("#respiratoryRateLevel");
const temperatureValueElement = document.querySelector("#temperatureValue");
const temperatureLevelElement = document.querySelector("#temperatureLevel");
const heartRateValueElement = document.querySelector("#heartRateValue");
const heartRateLevelElement = document.querySelector("#heartRateLevel");
const navItems = document.querySelectorAll(".nav-item");
const metricCards = document.querySelectorAll(".metric");

let chartInstance;
let allPatients = [];

function createPatientRow(patient) {
  const row = document.createElement("div");
  row.className = "patient-item";
  if (patient.name === FOCUSED_PATIENT) {
    row.classList.add("active");
  }
  row.setAttribute("role", "button");
  row.setAttribute("tabindex", "0");
  row.dataset.patientName = patient.name;

  const avatar = document.createElement("img");
  avatar.className = "avatar";
  avatar.src = patient.profile_picture;
  avatar.alt = patient.name;

  const info = document.createElement("div");
  info.className = "info";

  const name = document.createElement("p");
  name.className = "pname";
  name.textContent = patient.name;

  const meta = document.createElement("span");
  meta.textContent = `${patient.gender}, ${patient.age}`;

  info.append(name, meta);

  const dots = document.createElement("span");
  dots.className = "dots";
  dots.textContent = "⋮";

  row.append(avatar, info, dots);
  return row;
}

function setActivePatientRow(selectedName) {
  document.querySelectorAll(".patient-item").forEach((item) => {
    item.classList.toggle("active", item.dataset.patientName === selectedName);
  });
}

function updateProfile(patient) {
  headerProfileImageElement.src = patient.profile_picture;
  profilePictureElement.src = patient.profile_picture;
  profilePictureElement.alt = patient.name;
  patientNameElement.textContent = patient.name;
  dateOfBirthElement.textContent = patient.date_of_birth;
  genderElement.textContent = patient.gender;
  phoneNumberElement.textContent = patient.phone_number;
  emergencyContactElement.textContent = patient.emergency_contact;
  insuranceTypeElement.textContent = patient.insurance_type;
}

function renderDiagnosticList(items) {
  diagnosticListElement.innerHTML = "";
  items.forEach((item) => {
    const container = document.createElement("article");
    container.className = "diagnostic-item";
    container.innerHTML = `<p>${item.name}</p><span>${item.description} (${item.status})</span>`;
    diagnosticListElement.appendChild(container);
  });
}

function renderLabResults(items) {
  labResultsElement.innerHTML = "";
  items.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    labResultsElement.appendChild(li);
  });
}

function getLastDiagnosis(patient) {
  return patient.diagnosis_history[0];
}

function updateMetrics(latestDiagnosis) {
  respiratoryRateValueElement.textContent = `${latestDiagnosis.respiratory_rate.value} bpm`;
  respiratoryRateLevelElement.textContent = latestDiagnosis.respiratory_rate.levels;
  temperatureValueElement.textContent = `${latestDiagnosis.temperature.value}\u00B0F`;
  temperatureLevelElement.textContent = latestDiagnosis.temperature.levels;
  heartRateValueElement.textContent = `${latestDiagnosis.heart_rate.value} bpm`;
  heartRateLevelElement.textContent = latestDiagnosis.heart_rate.levels;
}

function renderPatientDetails(patient) {
  updateProfile(patient);
  renderDiagnosticList(patient.diagnostic_list);
  renderLabResults(patient.lab_results);
  updateMetrics(getLastDiagnosis(patient));
  renderBloodPressureChart(patient.diagnosis_history);
  setActivePatientRow(patient.name);
}

function setupNavClickability() {
  navItems.forEach((item) => {
    const setActiveTab = () => {
      navItems.forEach((nav) => nav.classList.remove("active"));
      item.classList.add("active");
    };

    item.addEventListener("click", setActiveTab);
    item.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setActiveTab();
      }
    });
  });
}

function setupMetricCardClickability() {
  metricCards.forEach((card) => {
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    const setActiveMetric = () => {
      metricCards.forEach((metric) => metric.classList.remove("active"));
      card.classList.add("active");
    };

    card.addEventListener("click", setActiveMetric);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setActiveMetric();
      }
    });
  });
}

function setupPatientClickability() {
  patientListElement.addEventListener("click", (event) => {
    const clickedRow = event.target.closest(".patient-item");
    if (!clickedRow) {
      return;
    }
    const patient = allPatients.find((item) => item.name === clickedRow.dataset.patientName);
    if (patient) {
      renderPatientDetails(patient);
    }
  });

  patientListElement.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }
    const row = event.target.closest(".patient-item");
    if (!row) {
      return;
    }
    event.preventDefault();
    const patient = allPatients.find((item) => item.name === row.dataset.patientName);
    if (patient) {
      renderPatientDetails(patient);
    }
  });
}

function renderBloodPressureChart(history) {
  const lastSix = [...history].slice(0, 6).reverse();
  const labels = lastSix.map((entry) => `${entry.month.slice(0, 3)} ${entry.year}`);
  const systolic = lastSix.map((entry) => entry.blood_pressure.systolic.value);
  const diastolic = lastSix.map((entry) => entry.blood_pressure.diastolic.value);

  const canvas = document.querySelector("#bpChart");
  if (chartInstance) {
    chartInstance.destroy();
  }

  chartInstance = new Chart(canvas, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Systolic",
          data: systolic,
          borderColor: "#e66fd2",
          backgroundColor: "#e66fd2",
          tension: 0.35,
          pointRadius: 4
        },
        {
          label: "Diastolic",
          data: diastolic,
          borderColor: "#7b63d8",
          backgroundColor: "#7b63d8",
          tension: 0.35,
          pointRadius: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "top",
          align: "end",
          labels: {
            boxWidth: 8,
            boxHeight: 8,
            usePointStyle: true
          }
        }
      },
      scales: {
        y: {
          beginAtZero: false,
          grid: {
            color: "#e3dfef"
          },
          ticks: {
            color: "#6b7280"
          }
        },
        x: {
          grid: {
            display: false
          },
          ticks: {
            color: "#6b7280"
          }
        }
      }
    }
  });
}

async function loadPatients() {
  patientListElement.textContent = "Loading patients...";

  try {
    // Skills-test API expects a plain GET to the base URL (no Action query params).
    const apiUrl = new URL(API_BASE_URL);
    apiUrl.search = "";

    const encodedAuth = btoa(`${API_USERNAME}:${API_PASSWORD}`);
    const response = await fetch(apiUrl.toString(), {
      method: "GET",
      headers: {
        Authorization: `Basic ${encodedAuth}`
      }
    });

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    const patients = await response.json();
    allPatients = patients;
    const jessica = patients.find((patient) => patient.name === FOCUSED_PATIENT);
    if (!jessica) {
      throw new Error("Jessica Taylor was not found in API response.");
    }

    patientListElement.innerHTML = "";
    patients.forEach((patient) => {
      patientListElement.appendChild(createPatientRow(patient));
    });

    renderPatientDetails(jessica);
    setupPatientClickability();
    setupNavClickability();
    setupMetricCardClickability();
  } catch (error) {
    patientListElement.textContent = "Unable to load patients.";
    console.error("Failed to load patient data:", error);
  }
}

loadPatients();