console.log("This is a popup!");

var funToggle;
var evilToggle;
var bodyElement;
var statusText;
var cardTitle;
var cardSubtitle;
var evilLocked = false;

document.addEventListener("DOMContentLoaded", function () {
  funToggle = document.getElementById("funMode");
  evilToggle = document.getElementById("evilMode");
  bodyElement = document.querySelector("body");
  statusText = document.getElementById("statusText");
  cardTitle = document.getElementById("cardTitle");
  cardSubtitle = document.getElementById("cardSubtitle");

  chrome.storage.sync.get(["mode", "evilLocked"], function (result) {
    var mode = result.mode || "none";
    evilLocked = !!result.evilLocked;

    if (evilLocked) {
      mode = "evil";
    }
    updateUIForMode(mode, evilLocked, true);
    sendModeToActiveTab(mode);
  });

  funToggle.addEventListener("change", function () {
    if (evilLocked) {
      funToggle.checked = false;
      return;
    }

    if (funToggle.checked) {
      updateUIForMode("fun", false, false);
    } else {
      updateUIForMode("none", false, false);
    }
  });

  evilToggle.addEventListener("change", function () {
    if (evilLocked) {
      evilToggle.checked = true;
      return;
    }

    if (evilToggle.checked) {
      lockIntoEvil();
    } else {
      updateUIForMode("none", false, false);
    }
  });
});

function updateUIForMode(mode, isLocked, fromInit) {
  evilLocked = isLocked;


  setBodyModeClass(mode);
  funToggle.disabled = evilLocked;
  evilToggle.disabled = evilLocked;
  funToggle.checked = false;
  evilToggle.checked = false;

  if (mode === "fun") {
    funToggle.checked = true;
  } else if (mode === "evil") {
    evilToggle.checked = true;
  }

  if (evilLocked && mode === "evil") {
    if (cardTitle) cardTitle.textContent = "EVIL MODE LOCKED";
    if (cardSubtitle) cardSubtitle.textContent = "No going back now.";
    if (statusText) statusText.textContent = "Evil mode is locked in. 🐍";
  } else if (mode === "fun") {
    if (cardTitle) cardTitle.textContent = "Party mode ready!";
    if (cardSubtitle) cardSubtitle.textContent = "Dance break incoming.";
    if (statusText) {
      statusText.textContent =
        "Party mode: the page becomes a dance floor.";
    }
  } else if (mode === "evil") {
    if (cardTitle) cardTitle.textContent = "Snake trap armed.";
    if (cardSubtitle) cardSubtitle.textContent = "Beat the game to escape.";
    if (statusText) {
      statusText.textContent =
        "Snake mode: screen locks into Snake. Win to go back.";
    }
  } else {
    if (cardTitle) cardTitle.textContent = "Hey! It's time to play!";
    if (cardSubtitle) cardSubtitle.textContent = "Select a Game Mode";
    if (statusText) {
      statusText.textContent =
        "Party: dance breaks. Snake: beat the trap.";
    }
  }

  if (!fromInit) {
    chrome.storage.sync.set(
      { mode: mode, evilLocked: evilLocked },
      function () {
        console.log("Saved mode:", mode, "evilLocked:", evilLocked);
      }
    );

    sendModeToActiveTab(mode);
  }
}

function lockIntoEvil() {
  updateUIForMode("evil", true, false);
}

function setBodyModeClass(mode) {
  if (!bodyElement) return;
  if (!bodyElement.classList.contains("popup")) {
    bodyElement.classList.add("popup");
  }

  bodyElement.classList.remove("fun", "evil");

  if (mode === "fun") {
    bodyElement.classList.add("fun");
  } else if (mode === "evil") {
    bodyElement.classList.add("evil");
  }
}
 
function sendModeToActiveTab(mode) {
  chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    if (!tabs[0]) return;

    chrome.tabs.sendMessage(tabs[0].id, {
      type: "SET_MODE",
      mode: mode
    });
  });
}
