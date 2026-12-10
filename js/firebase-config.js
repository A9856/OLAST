import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-analytics.js";
import {
  getDatabase,
  ref,
  push,
  onValue,
  remove
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyClY_9UeNsVho_ZA-AxheB69LzVpzlEL-Y",
  authDomain: "nielit-89774.firebaseapp.com",
  databaseURL: "https://nielit-89774-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "nielit-89774",
  storageBucket: "nielit-89774.firebasestorage.app",
  messagingSenderId: "70541942096",
  appId: "1:70541942096:web:fed1d8f95cccd157732055",
  measurementId: "G-VBG38929BN"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const database = getDatabase(app);

const QUIZ_RECORDS_NODE = "nielitQuizResults";

async function saveStudentResult(resultPayload) {
  const recordsRef = ref(database, QUIZ_RECORDS_NODE);
  return push(recordsRef, {
    name: resultPayload.name,
    rollNumber: resultPayload.rollNumber,
    subject: resultPayload.subject,
    subjectLabel: resultPayload.subjectLabel,
    score: resultPayload.score,
    total: resultPayload.total,
    timeTakenSec: resultPayload.timeTakenSec,
    timeTakenFormatted: resultPayload.timeTakenFormatted,
    submittedAt: Date.now()
  });
}

function listenToQuizResults(onDataCallback) {
  const recordsRef = ref(database, QUIZ_RECORDS_NODE);
  onValue(recordsRef, (snapshot) => {
    const entries = [];
    snapshot.forEach((childSnapshot) => {
      entries.push({
        id: childSnapshot.key,
        ...childSnapshot.val()
      });
    });
    onDataCallback(entries);
  });
}

async function deleteStudentResult(recordId) {
  return remove(ref(database, `${QUIZ_RECORDS_NODE}/${recordId}`));
}

async function deleteAllStudentResults() {
  return remove(ref(database, QUIZ_RECORDS_NODE));
}

window.firebaseQuizAPI = {
  saveStudentResult,
  listenToQuizResults,
  deleteStudentResult,
  deleteAllStudentResults
};