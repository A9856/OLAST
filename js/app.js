const studentSetupCard = document.getElementById("studentSetupCard");
const studentNameInput = document.getElementById("studentName");
const studentRollInput = document.getElementById("studentRoll");
const subjectSelect = document.getElementById("subjectSelect");
const questionCountSelect = document.getElementById("questionCountSelect");
const setupError = document.getElementById("setupError");
const startQuizBtn = document.getElementById("startQuizBtn");

const quizWorkspace = document.getElementById("quizWorkspace");
const studentBadge = document.getElementById("studentBadge");
const timerDisplay = document.getElementById("timerDisplay");
const questionProgress = document.getElementById("questionProgress");
const liveScoreDisplay = document.getElementById("liveScoreDisplay");
const questionText = document.getElementById("questionText");
const optionsList = document.getElementById("optionsList");
const questionJumpBar = document.getElementById("questionJumpBar");
const answerFeedback = document.getElementById("answerFeedback");
const prevQuestionBtn = document.getElementById("prevQuestionBtn");
const nextQuestionBtn = document.getElementById("nextQuestionBtn");
const submitQuizBtn = document.getElementById("submitQuizBtn");

const resultCard = document.getElementById("resultCard");
const resultSummary = document.getElementById("resultSummary");
const answerReviewList = document.getElementById("answerReviewList");
const retakeBtn = document.getElementById("retakeBtn");

let currentStudent = { name: "", rollNumber: "", subject: "writer", subjectLabel: "" };
let selectedQuestionSet = [];
let userAnswers = [];
let currentQuestionIndex = 0;
let currentScore = 0;
let isOptionLocked = false;
let elapsedSeconds = 0;
let timerId = null;

function formatDuration(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function getQuestionsForSubject(subjectKey) {
  const writerList = Array.isArray(window.writerQuestions) ? window.writerQuestions : [];
  const calcList = Array.isArray(window.calcQuestions) ? window.calcQuestions : [];
  const impressList = Array.isArray(window.impressQuestions) ? window.impressQuestions : [];

  if (subjectKey === "writer") return writerList;
  if (subjectKey === "calc") return calcList;
  if (subjectKey === "impress") return impressList;
  return [...writerList, ...calcList, ...impressList];
}

// Supports both index answer (0, 1, 2, 3) and text answer ("Word Processor")
function resolveCorrectAnswer(optionsArr, answerField) {
  if (!Array.isArray(optionsArr) || !optionsArr.length) return "";

  if (typeof answerField === "number" && Number.isInteger(answerField)) {
    return String(optionsArr[answerField] ?? "").trim();
  }

  const strVal = String(answerField ?? "").trim();
  if (/^[0-9]+$/.test(strVal) && Number(strVal) < optionsArr.length) {
    return String(optionsArr[Number(strVal)] ?? "").trim();
  }

  const matched = optionsArr.find(
    (opt) => String(opt ?? "").trim().toLowerCase() === strVal.toLowerCase()
  );
  return matched ? String(matched).trim() : strVal;
}

function startQuizTimer() {
  stopQuizTimer();
  elapsedSeconds = 0;
  timerDisplay.textContent = "Time Taken: 00:00";
  timerId = setInterval(() => {
    elapsedSeconds++;
    timerDisplay.textContent = `Time Taken: ${formatDuration(elapsedSeconds)}`;
  }, 1000);
}

function stopQuizTimer() {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
}

function beginTest() {
  const name = studentNameInput.value.trim();
  const rollNumber = studentRollInput.value.trim();
  const subject = subjectSelect.value;
  const subjectLabel = subjectSelect.options[subjectSelect.selectedIndex].text;
  const countLimit = parseInt(questionCountSelect.value, 10) || 100;

  if (!name || !rollNumber) {
    setupError.textContent = "Kripya Student Name aur Roll Number dono bharein.";
    return;
  }

  const questionPool = getQuestionsForSubject(subject);
  if (!questionPool.length) {
    setupError.textContent = "Is subject ke questions load nahi hue hain.";
    return;
  }

  setupError.textContent = "";
  currentStudent = { name, rollNumber, subject, subjectLabel };

  // Keep exact sequence given in your question arrays
  selectedQuestionSet = questionPool
    .slice(0, Math.min(countLimit, questionPool.length))
    .map((q) => {
      const safeOptions = Array.isArray(q.options) ? q.options.map((o) => String(o).trim()) : [];
      const resolvedAnswer = resolveCorrectAnswer(safeOptions, q.answer);
      return {
        id: q.id,
        question: String(q.question || "").trim(),
        options: safeOptions,
        resolvedAnswer
      };
    });

  userAnswers = new Array(selectedQuestionSet.length).fill(null);
  currentQuestionIndex = 0;
  currentScore = 0;

  studentSetupCard.classList.add("hidden");
  resultCard.classList.add("hidden");
  quizWorkspace.classList.remove("hidden");

  studentBadge.textContent = `${name} (${rollNumber}) | ${subjectLabel}`;
  startQuizTimer();
  displayQuestion();
}

function renderJumpButtons() {
  questionJumpBar.innerHTML = "";

  selectedQuestionSet.forEach((_, idx) => {
    const qBtn = document.createElement("button");
    qBtn.type = "button";
    qBtn.className = "q-num-btn";
    qBtn.textContent = String(idx + 1);

    if (userAnswers[idx]) {
      qBtn.classList.add("answered");
    }
    if (idx === currentQuestionIndex) {
      qBtn.classList.add("active");
    }

    qBtn.addEventListener("click", () => {
      currentQuestionIndex = idx;
      displayQuestion();
    });

    questionJumpBar.appendChild(qBtn);
  });
}

function displayQuestion() {
  const questionObj = selectedQuestionSet[currentQuestionIndex];
  if (!questionObj) return;

  const savedAnswer = userAnswers[currentQuestionIndex];
  isOptionLocked = Boolean(savedAnswer);

  questionProgress.textContent = `Question ${currentQuestionIndex + 1} / ${selectedQuestionSet.length}`;
  liveScoreDisplay.textContent = `Score: ${currentScore}`;
  questionText.textContent = questionObj.question;
  optionsList.innerHTML = "";

  prevQuestionBtn.disabled = currentQuestionIndex === 0;
  nextQuestionBtn.disabled = currentQuestionIndex === selectedQuestionSet.length - 1;
  submitQuizBtn.classList.remove("hidden");

  const normalizedRight = questionObj.resolvedAnswer.toLowerCase();

  questionObj.options.forEach((optionText) => {
    const optionButton = document.createElement("button");
    optionButton.type = "button";
    optionButton.className = "option-btn";
    optionButton.textContent = optionText;

    if (savedAnswer) {
      optionButton.disabled = true;
      const normalizedOpt = optionText.toLowerCase();
      const normalizedSaved = savedAnswer.selectedOption.toLowerCase();

      if (normalizedRight && normalizedOpt === normalizedRight) {
        optionButton.classList.add("correct");
      }
      if (!savedAnswer.isCorrect && normalizedOpt === normalizedSaved) {
        optionButton.classList.add("wrong");
      }
    }

    optionButton.addEventListener("click", () =>
      handleOptionClick(optionText, questionObj.resolvedAnswer)
    );
    optionsList.appendChild(optionButton);
  });

  if (savedAnswer) {
    if (savedAnswer.isCorrect) {
      answerFeedback.textContent = "Correct Answer !";
      answerFeedback.style.color = "#16a34a";
    } else {
      answerFeedback.textContent = `Wrong Answer! Correct Answer: ${questionObj.resolvedAnswer}`;
      answerFeedback.style.color = "#dc2626";
    }
  } else {
    answerFeedback.textContent = "";
  }

  renderJumpButtons();
}

function handleOptionClick(chosenOption, rightAnswer) {
  if (isOptionLocked || userAnswers[currentQuestionIndex]) return;
  isOptionLocked = true;

  const isCorrect =
    String(chosenOption).trim().toLowerCase() === String(rightAnswer).trim().toLowerCase();

  userAnswers[currentQuestionIndex] = {
    selectedOption: String(chosenOption).trim(),
    isCorrect
  };

  if (isCorrect) {
    currentScore++;
    liveScoreDisplay.textContent = `Score: ${currentScore}`;
  }

  displayQuestion();
}

function renderAnswerReview() {
  answerReviewList.innerHTML = selectedQuestionSet
    .map((q, idx) => {
      const saved = userAnswers[idx];

      let cardClass = "review-unanswered";
      let tagClass = "tag-unanswered";
      let statusLabel = "Unanswered";
      let userChoiceText = "Koi option select nahi kiya gaya";

      if (saved) {
        userChoiceText = saved.selectedOption;
        if (saved.isCorrect) {
          cardClass = "review-correct";
          tagClass = "tag-correct";
          statusLabel = "Sahi (Correct)";
        } else {
          cardClass = "review-wrong";
          tagClass = "tag-wrong";
          statusLabel = "Galat (Wrong)";
        }
      }

      return `
        <div class="review-item ${cardClass}">
          <div class="review-q-header">
            <span>Q${idx + 1}. ${escapeHtml(q.question)}</span>
            <span class="review-tag ${tagClass}">${statusLabel}</span>
          </div>
          <div><strong>Aapka Jawab:</strong> ${escapeHtml(userChoiceText)}</div>
          <div><strong>Sahi Uttar:</strong> ${escapeHtml(q.resolvedAnswer)}</div>
        </div>
      `;
    })
    .join("");
}

async function persistResultWithRetry(payload, attempts = 8) {
  for (let i = 0; i < attempts; i++) {
    if (window.firebaseQuizAPI && typeof window.firebaseQuizAPI.saveStudentResult === "function") {
      await window.firebaseQuizAPI.saveStudentResult(payload);
      return true;
    }
    await new Promise((res) => setTimeout(res, 150));
  }
  return false;
}

async function finishTest() {
  stopQuizTimer();
  quizWorkspace.classList.add("hidden");
  resultCard.classList.remove("hidden");

  const formattedTime = formatDuration(elapsedSeconds);
  const attemptedCount = userAnswers.filter(Boolean).length;
  const wrongCount = attemptedCount - currentScore;
  const accuracyPct = selectedQuestionSet.length
    ? ((currentScore / selectedQuestionSet.length) * 100).toFixed(1)
    : "0.0";

  resultSummary.innerHTML = `
    <p><strong>Student Name:</strong> ${escapeHtml(currentStudent.name)}</p>
    <p><strong>Roll Number:</strong> ${escapeHtml(currentStudent.rollNumber)}</p>
    <p><strong>Subject:</strong> ${escapeHtml(currentStudent.subjectLabel)}</p>
    <p><strong>Attempted:</strong> ${attemptedCount} / ${selectedQuestionSet.length} | <strong>Sahi:</strong> ${currentScore} | <strong>Galat:</strong> ${wrongCount}</p>
    <p><strong>Score:</strong> ${currentScore} / ${selectedQuestionSet.length} (${accuracyPct}%)</p>
    <p><strong>Time Taken:</strong> ${formattedTime}</p>
    <p id="saveStatusNote" class="sub-note">Firebase mein record save ho raha hai...</p>
  `;

  renderAnswerReview();

  const statusNote = document.getElementById("saveStatusNote");
  try {
    const savedOk = await persistResultWithRetry({
      name: currentStudent.name,
      rollNumber: currentStudent.rollNumber,
      subject: currentStudent.subject,
      subjectLabel: currentStudent.subjectLabel,
      score: currentScore,
      total: selectedQuestionSet.length,
      timeTakenSec: elapsedSeconds,
      timeTakenFormatted: formattedTime
    });
    if (statusNote) {
      statusNote.textContent = savedOk
        ? "Record Firebase Realtime Database mein save ho gaya hai."
        : "Firebase API load nahi ho saki; kripya database rules/network check karein.";
    }
  } catch (error) {
    console.error("Firebase save error:", error);
    if (statusNote) {
      statusNote.textContent = `Save error: ${error.message || "Firebase write failed"}`;
    }
  }
}

function escapeHtml(rawValue) {
  return String(rawValue)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

startQuizBtn.addEventListener("click", beginTest);

prevQuestionBtn.addEventListener("click", () => {
  if (currentQuestionIndex > 0) {
    currentQuestionIndex--;
    displayQuestion();
  }
});

nextQuestionBtn.addEventListener("click", () => {
  if (currentQuestionIndex < selectedQuestionSet.length - 1) {
    currentQuestionIndex++;
    displayQuestion();
  }
});

submitQuizBtn.addEventListener("click", finishTest);

retakeBtn.addEventListener("click", () => {
  stopQuizTimer();
  resultCard.classList.add("hidden");
  quizWorkspace.classList.add("hidden");
  studentSetupCard.classList.remove("hidden");
});