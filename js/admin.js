const ADMIN_CREDENTIALS = {
  username: "admin",
  password: "nielit@123"
};

const adminLoginCard = document.getElementById("adminLoginCard");
const adminDashboardCard = document.getElementById("adminDashboardCard");
const adminUsernameInput = document.getElementById("adminUsername");
const adminPasswordInput = document.getElementById("adminPassword");
const adminLoginError = document.getElementById("adminLoginError");
const adminLoginBtn = document.getElementById("adminLoginBtn");
const adminLogoutBtn = document.getElementById("adminLogoutBtn");
const adminStatsGrid = document.getElementById("adminStatsGrid");
const adminSearchInput = document.getElementById("adminSearchInput");
const adminSubjectFilter = document.getElementById("adminSubjectFilter");
const clearAllRecordsBtn = document.getElementById("clearAllRecordsBtn");
const adminRecordsBody = document.getElementById("adminRecordsBody");

let allRecords = [];
let isAuthenticated = false;

function formatDuration(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function escapeHtml(rawValue) {
  return String(rawValue)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderAdminPanel() {
  if (!isAuthenticated) return;

  const totalAttempts = allRecords.length;
  const avgScore = totalAttempts
    ? (allRecords.reduce((sum, r) => sum + (r.score || 0), 0) / totalAttempts).toFixed(1)
    : "0.0";
  const avgTime = totalAttempts
    ? formatDuration(Math.round(allRecords.reduce((sum, r) => sum + (r.timeTakenSec || 0), 0) / totalAttempts))
    : "00:00";

  adminStatsGrid.innerHTML = `
    <div class="stat-box">
      <div class="stat-label">Total Test Attempts</div>
      <div class="stat-value">${totalAttempts}</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">Average Score</div>
      <div class="stat-value">${avgScore}</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">Average Time</div>
      <div class="stat-value">${avgTime}</div>
    </div>
  `;

  const searchQuery = adminSearchInput.value.trim().toLowerCase();
  const subjectFilter = adminSubjectFilter.value;

  const filtered = allRecords
    .filter((rec) => {
      const matchSubject = subjectFilter === "all" || rec.subject === subjectFilter;
      const matchText =
        !searchQuery ||
        (rec.name || "").toLowerCase().includes(searchQuery) ||
        (rec.rollNumber || "").toLowerCase().includes(searchQuery);
      return matchSubject && matchText;
    })
    .sort((a, b) => (b.submittedAt || 0) - (a.submittedAt || 0));

  if (!filtered.length) {
    adminRecordsBody.innerHTML = `<tr><td colspan="8" class="center-text">Koi matching record nahi mila.</td></tr>`;
    return;
  }

  adminRecordsBody.innerHTML = filtered
    .map((rec, idx) => {
      const dateLabel = rec.submittedAt ? new Date(rec.submittedAt).toLocaleString("en-IN") : "-";
      return `
        <tr>
          <td>${idx + 1}</td>
          <td>${escapeHtml(rec.name || "-")}</td>
          <td>${escapeHtml(rec.rollNumber || "-")}</td>
          <td>${escapeHtml(rec.subjectLabel || rec.subject || "-")}</td>
          <td>${rec.score} / ${rec.total}</td>
          <td>${escapeHtml(rec.timeTakenFormatted || formatDuration(rec.timeTakenSec || 0))}</td>
          <td>${escapeHtml(dateLabel)}</td>
          <td>
            <button type="button" class="btn danger small" onclick="window.deleteAdminRecord('${rec.id}')">Delete</button>
          </td>
        </tr>
      `;
    })
    .join("");
}

window.deleteAdminRecord = async function (recordId) {
  if (!isAuthenticated) return;
  if (confirm("Kya aap is student record ko delete karna chahte hain?")) {
    await window.firebaseQuizAPI.deleteStudentResult(recordId);
  }
};

adminLoginBtn.addEventListener("click", () => {
  const user = adminUsernameInput.value.trim();
  const pass = adminPasswordInput.value;

  if (user === ADMIN_CREDENTIALS.username && pass === ADMIN_CREDENTIALS.password) {
    isAuthenticated = true;
    adminLoginError.textContent = "";
    adminLoginCard.classList.add("hidden");
    adminDashboardCard.classList.remove("hidden");
    renderAdminPanel();
  } else {
    adminLoginError.textContent = "Galat username ya password!";
  }
});

adminLogoutBtn.addEventListener("click", () => {
  isAuthenticated = false;
  adminPasswordInput.value = "";
  adminDashboardCard.classList.add("hidden");
  adminLoginCard.classList.remove("hidden");
});

adminSearchInput.addEventListener("input", renderAdminPanel);
adminSubjectFilter.addEventListener("change", renderAdminPanel);

clearAllRecordsBtn.addEventListener("click", async () => {
  if (!isAuthenticated) return;
  if (confirm("Kya aap saare student records permanently delete karna chahte hain?")) {
    await window.firebaseQuizAPI.deleteAllStudentResults();
  }
});

function initAdminRealtimeSync() {
  if (window.firebaseQuizAPI && typeof window.firebaseQuizAPI.listenToQuizResults === "function") {
    window.firebaseQuizAPI.listenToQuizResults((records) => {
      allRecords = records;
      if (isAuthenticated) {
        renderAdminPanel();
      }
    });
  } else {
    setTimeout(initAdminRealtimeSync, 100);
  }
}

initAdminRealtimeSync();