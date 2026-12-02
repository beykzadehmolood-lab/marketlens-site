// MarketLens - the chatbot page (chat.html)

// Where is the brain? config.js sets window.MARKETLENS_API.
// "" means: the same address this page came from.
var API = (window.MARKETLENS_API || "").replace(/\/+$/, "");

var questionBox = document.getElementById("question");
var yearSelect = document.getElementById("year");
var sendButton = document.getElementById("send");
var statusBox = document.getElementById("status");
var statusText = document.getElementById("status-text");
var offlineBox = document.getElementById("offline");
var resultBox = document.getElementById("result");
var answerBox = document.getElementById("answer");
var sourcesList = document.getElementById("sources");
var timeText = document.getElementById("time");
var chosenTicker = "";

// 1) Is the brain awake? Ask /health
function checkServer() {
  fetch(API + "/health")
    .then(function (response) {
      if (!response.ok) { throw new Error("HTTP " + response.status); }
      statusBox.className = "status ready";
      statusText.textContent = "Ready";
      offlineBox.hidden = true;
    })
    .catch(function () {
      statusBox.className = "status offline";
      statusText.textContent = "Assistant offline";
      offlineBox.hidden = false;
    });
}

// 2) Company chips: only one can be chosen
function chooseCompany(ticker) {
  chosenTicker = ticker || "";
  document.querySelectorAll("#companies .chip").forEach(function (chip) {
    chip.classList.toggle("active", chip.dataset.ticker === chosenTicker);
  });
}
document.querySelectorAll("#companies .chip").forEach(function (chip) {
  chip.addEventListener("click", function () {
    chooseCompany(chip.dataset.ticker);
  });
});

// 3) Send the question to POST /ask and show the answer
function ask() {
  var question = questionBox.value.trim();
  if (!question) {
    questionBox.focus();
    questionBox.classList.add("shake");
    setTimeout(function () { questionBox.classList.remove("shake"); }, 450);
    return;
  }

  var body = { question: question };
  if (chosenTicker) { body.ticker = chosenTicker; }
  if (yearSelect.value) { body.year = yearSelect.value; }

  sendButton.disabled = true;
  resultBox.hidden = false;
  resultBox.classList.add("loading");
  answerBox.textContent = "Reading the filings... this can take a minute.";
  sourcesList.innerHTML = "";
  timeText.textContent = "";
  var started = Date.now();

  fetch(API + "/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  })
    .then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok) {
          var detail = typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail);
          throw new Error(detail || ("HTTP " + response.status));
        }
        return data;
      });
    })
    .then(function (data) {
      answerBox.textContent = data.answer || "(no answer)";
      (data.sources || []).forEach(function (source) {
        var item = document.createElement("li");
        item.textContent = source;
        sourcesList.appendChild(item);
      });
      timeText.textContent = ((Date.now() - started) / 1000).toFixed(1) + " s";
    })
    .catch(function (error) {
      answerBox.textContent = "Nothing answered at this address. (" + error.message + ")";
      checkServer();
    })
    .then(function () {
      sendButton.disabled = false;
      resultBox.classList.remove("loading");
    });
}

// 4) Buttons and keys
sendButton.addEventListener("click", ask);
questionBox.addEventListener("keydown", function (e) {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    ask();
  }
});
document.querySelectorAll(".example").forEach(function (button) {
  button.addEventListener("click", function () {
    questionBox.value = button.dataset.question;
    chooseCompany(button.dataset.ticker);
    ask();
  });
});

checkServer();