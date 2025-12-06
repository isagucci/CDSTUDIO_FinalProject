 
 //DEFAULT MODE & MODE SETUP
 
 let currentMode = "none"; 
 chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
  if (message.type === "SET_MODE") {
    currentMode = message.mode;
    console.log("Mode changed to:", currentMode);
    secondsOnPage = 0;
    evilSecondsOnPage = 0;
  }
});
 
// FUN MODE ----------

var timeLimitSeconds = 8;
var danceDurationSeconds = 10;
var colorFlashIntervalMs = 200;
var secondsOnPage = 0;
var overlay = null;
var colorIntervalId = null;
var sound = new Audio(chrome.runtime.getURL("sounds/ding.mp3"));
sound.loop = true; 
var audioUnlocked = false;

var dancerGifs = [
  chrome.runtime.getURL("images/dancer1.gif"),
  chrome.runtime.getURL("images/dancer2.gif"),
  chrome.runtime.getURL("images/dancer3.gif"),
  chrome.runtime.getURL("images/dancer4.gif")
];

chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
  if (message.type !== "SET_MODE") {
    return;
  }

  var requestedMode = message.mode || "none";
  console.log("SET_MODE received:", requestedMode, "evilLocked:", evilLocked);
  if (evilLocked) {
    currentMode = "evil";
    return;
  }
  if (currentMode === "fun" && requestedMode !== "fun") {
    stopFunMode();
  }
  if (currentMode === "evil" && requestedMode !== "evil") {
    stopEvilMode();
  }

  currentMode = requestedMode;
  secondsOnPage = 0;
  evilSecondsOnPage = 0;
});


document.addEventListener("click", function () {
  if (audioUnlocked) return;

  sound.play().then(function () {
    sound.pause();
    sound.currentTime = 0;
    audioUnlocked = true;
    console.log("Audio unlocked");
  }).catch(function (err) {
    console.log("Could not unlock audio:", err);
  });
});

const startDanceBreak = () => {
  if (overlay) {
    return;
  }

  // OVERLAY STYLING
  overlay = document.createElement("div");
  overlay.id = "fun-mode-overlay";
  overlay.style.position = "fixed";
  overlay.style.top = "0";
  overlay.style.left = "0";
  overlay.style.width = "100%";
  overlay.style.height = "100%";
  overlay.style.zIndex = "999999";
  overlay.style.display = "flex";
  overlay.style.flexDirection = "column";
  overlay.style.alignItems = "center";
  overlay.style.justifyContent = "flex-start";
  overlay.style.paddingTop = "24px";
  overlay.style.backgroundColor = "rgba(0, 0, 0, 0.8)";
  overlay.style.opacity = "1";
  overlay.style.transition = "opacity 0.6s ease-out";

  // DISCO BALL GIF 
  var discoImg = document.createElement("img");
  discoImg.src = chrome.runtime.getURL("images/discoball.gif");
  discoImg.alt = "Disco ball";
  discoImg.style.maxWidth = "25vw";
  discoImg.style.maxHeight = "25vh";
  discoImg.style.objectFit = "contain";

  // RANDOM DANCER GIF 
  var dancerImg = document.createElement("img");
  var randomIndex = Math.floor(Math.random() * dancerGifs.length);
  dancerImg.src = dancerGifs[randomIndex];
  dancerImg.alt = "Dance break!";
  dancerImg.style.marginTop = "50px";
  dancerImg.style.maxWidth = "40vw";
  dancerImg.style.maxHeight = "40vh";
  dancerImg.style.objectFit = "contain";
  dancerImg.style.pointerEvents = "none";
  
  overlay.appendChild(discoImg);
  overlay.appendChild(dancerImg);
  document.body.appendChild(overlay);

  // START COLOR FLASHING & SOUND
  startColorFlashing();
  sound.currentTime = 0;
  sound.play().catch(function (err) {
    console.log("Could not play sound:", err);
  });

  setTimeout(endDanceBreak, danceDurationSeconds * 1000);
};

const startColorFlashing = () => {
  if (!overlay) return;

  colorIntervalId = setInterval(function () {
    overlay.style.backgroundColor = randomColor(0.8);
  }, colorFlashIntervalMs);
};

const stopColorFlashing = () => {
  if (colorIntervalId != null) {
    clearInterval(colorIntervalId);
    colorIntervalId = null;
  }
};

const randomColor = (alpha) => {
  var r = Math.floor(Math.random() * 256);
  var g = Math.floor(Math.random() * 256);
  var b = Math.floor(Math.random() * 256);
  return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
};

const endDanceBreak = () => {
  if (!overlay) return;

  stopColorFlashing();
  sound.pause();
  sound.currentTime = 0;

  overlay.style.opacity = "0";
  setTimeout(() => {
    if (overlay && overlay.parentNode) {
      overlay.parentNode.removeChild(overlay);
    }
    overlay = null;
  }, 600);

  secondsOnPage = 0;
};

setInterval(function () {
  if (currentMode !== "fun") return;
  
  secondsOnPage = secondsOnPage + 1;
  if (secondsOnPage === timeLimitSeconds) {
    alert('Dance Break!');
    startDanceBreak();
  }
}, 1000);


//EVIL MODE ----------

// VARIABLES AND TIMER
var evilTimeLimitSeconds = 5; 
var evilSecondsOnPage = 0;
var evilOverlay = null;
var evilPlayingStage;

//TIMEOUT INTERVAL SETUP
setInterval(function () {
  if (currentMode !== "evil") return;   
  evilSecondsOnPage = evilSecondsOnPage + 1;
  if (evilSecondsOnPage === evilTimeLimitSeconds) {
    startEvilMode();
  }
}, 1000);

// ------------------------------------------------------
// Snake Game
// Source: https://codepen.io/CaioPaiola/pen/nojJmQ
// Adapted for Chrome Extension Evil Mode overlay --- I edited the score keeping so it would affect the locking and unlocking of the exitbutton element as well as made minimal changes on the styling of the elements of the canvas for aesthetic purposes.
// ------------------------------------------------------

var Game      = Game      || {};
var Keyboard  = Keyboard  || {}; 
var Component = Component || {};

/**
 * Keyboard Map
 */
Keyboard.Keymap = {
  37: 'left',
  38: 'up',
  39: 'right',
  40: 'down'
};

/**
 * Keyboard Events
 */
Keyboard.ControllerEvents = function() {
  var self      = this;
  this.pressKey = null;
  this.keymap   = Keyboard.Keymap;
  
  document.onkeydown = function(event) {
    self.pressKey = event.which;
  };
  
  this.getKey = function() {
    return this.keymap[this.pressKey];
  };
};

/**
 * Game Component Stage
 */
Component.Stage = function(canvas, conf) {  
  this.keyEvent  = new Keyboard.ControllerEvents();
  this.width     = canvas.width;
  this.height    = canvas.height;
  this.length    = [];
  this.food      = {};
  this.score     = 0;
  this.direction = 'right';
  this.conf      = {
    cw   : 20,
    size : 8,
    fps  : 100
  };
  
  if (typeof conf == 'object') {
    for (var key in conf) {
      if (conf.hasOwnProperty(key)) {
        this.conf[key] = conf[key];
      }
    }
  }
};

/**
 * Game Component Snake
 */
Component.Snake = function(canvas, conf) {
  this.stage = new Component.Stage(canvas, conf);
  
  this.initSnake = function() {
    for (var i = 0; i < this.stage.conf.size; i++) {
      this.stage.length.push({x: i, y:0});
    }
  };
  this.initSnake();
  
  this.initFood = function() {
    this.stage.food = {
      x: Math.round(Math.random() * (this.stage.width - this.stage.conf.cw) / this.stage.conf.cw), 
      y: Math.round(Math.random() * (this.stage.height - this.stage.conf.cw) / this.stage.conf.cw)
    };
  };
  this.initFood();
  
  this.restart = function() {
    this.stage.length            = [];
    this.stage.food              = {};
    this.stage.score             = 0;
    this.stage.direction         = 'right';
    this.stage.keyEvent.pressKey = null;
    this.initSnake();
    this.initFood();
  };
};

/**
 * Game Draw
 */
Game.Draw = function(context, snake) {
  this.drawStage = function() {
    var keyPress = snake.stage.keyEvent.getKey(); 
    if (typeof(keyPress) != 'undefined') {
      snake.stage.direction = keyPress;
    }
    
    context.fillStyle = "#000000";
    context.fillRect(0, 0, snake.stage.width, snake.stage.height);
    
    var nx = snake.stage.length[0].x;
    var ny = snake.stage.length[0].y;
    
    switch (snake.stage.direction) {
      case 'right': nx++; break;
      case 'left':  nx--; break;
      case 'up':    ny--; break;
      case 'down':  ny++; break;
    }
    
    if (this.collision(nx, ny) == true) {
      snake.restart();
      return;
    }
    
    // Logic of Snake food
    var tail;
    if (nx == snake.stage.food.x && ny == snake.stage.food.y) {
      tail = {x: nx, y: ny};
      snake.stage.score++;
      snake.initFood();

// UNLOCK EXIT BUTTON WHEN SCORE >= 5
      if (snake.stage.score >= 2) {
        var exitButton = document.getElementById("evil-exit-button");
        if (exitButton) {
          exitButton.disabled = false;
          exitButton.textContent = "Exit (unlocked!)";
          exitButton.style.backgroundColor = "#e80707ff";
        }
      }
    } else {
      tail = snake.stage.length.pop();
      tail.x = nx;
      tail.y = ny; 
    }
    snake.stage.length.unshift(tail);
    
    for (var i = 0; i < snake.stage.length.length; i++) {
      var cell = snake.stage.length[i];
      this.drawCell(cell.x, cell.y);
    }
    
    this.drawCell(snake.stage.food.x, snake.stage.food.y,true);
    
    context.fillText('Score: ' + snake.stage.score, 5, (snake.stage.height - 5));
  };
  
  this.drawCell = function(x, y, isFood) {
  const cw = snake.stage.conf.cw;
  const radius = cw * 0.42; 
  const cx = x * cw + cw / 2;
  const cy = y * cw + cw / 2;

  // STYLING OF THE FOD
  if (isFood) {
    context.fillStyle = "#ba0000ff";     
    context.shadowColor = "#ff8888ff";
    context.shadowBlur = 20;
  } else {
    context.fillStyle = "#025d1dff";     
    context.shadowColor = "#22fa30ff";
    context.shadowBlur = 12;
  }
  context.beginPath();
  context.arc(cx, cy, radius, 0, Math.PI * 2);
  context.fill();
  context.shadowBlur = 0;
  };
  
  this.collision = function(nx, ny) {  
    if (nx == -1 || nx == (snake.stage.width / snake.stage.conf.cw) ||
        ny == -1 || ny == (snake.stage.height / snake.stage.conf.cw)) {
      return true;
    }
    return false;    
  }
};

/**
 * Game Snake
 */
Game.Snake = function(elementId, conf) {
  var canvas   = document.getElementById(elementId);
  var context  = canvas.getContext("2d");
  var snake    = new Component.Snake(canvas, conf);
  var gameDraw = new Game.Draw(context, snake);
  context.canvas.fillStyle ="#000000";
  
  setInterval(function() { gameDraw.drawStage(); }, snake.stage.conf.fps);
};

// ------------------------------------------------------
// Snake Game
// Source: https://codepen.io/CaioPaiola/pen/nojJmQ
// Adapted for Chrome Extension Evil Mode overlay --- I edited the score keeping so it would affect the locking and unlocking of the exitbutton element as well as made minimal changes on the styling of the elements of the canvas for aesthetic purposes.
// ------------------------------------------------------



//INITSNAKEGME
const initSnakeGame = () => {
  window.evilSnakeGame = new Game.Snake("stage", {
    fps: 100,
    size: 4
  });
};

// START EVIL MODE
const startEvilMode = () => {
  if (evilOverlay !== null) {
    return;
  }

// OVERALAY
  evilOverlay = document.createElement("div");
  evilOverlay.id = "evil-mode-overlay";
  evilOverlay.style.position = "fixed";
  evilOverlay.style.top = "0";
  evilOverlay.style.left = "0";
  evilOverlay.style.width = "100%";
  evilOverlay.style.height = "100%";
  evilOverlay.style.zIndex = "999999";
  evilOverlay.style.display = "flex";
  evilOverlay.style.flexDirection = "column";
  evilOverlay.style.alignItems = "center";
  evilOverlay.style.justifyContent = "center";
  evilOverlay.style.gap = "12px";
  evilOverlay.style.backgroundImage = "linear-gradient(to bottom, #DF0C0C, #000000)";
  evilOverlay.style.backgroundSize = "cover";
  evilOverlay.style.backgroundRepeat = "no-repeat";
  evilOverlay.style.opacity = "1";
  evilOverlay.style.transition = "opacity 0.3s ease-out";

// CANVAS
  evilPlayingStage = document.createElement("canvas");
  evilPlayingStage.id = "stage";
  evilPlayingStage.width = 800;   
  evilPlayingStage.height = 600;
  evilPlayingStage.style.backgroundColor = "#000000";
  evilPlayingStage.style.border = "2px solid white";

// EXIT BUTTON
  var exitButton = document.createElement("button");
  exitButton.id = "evil-exit-button";
  exitButton.textContent = "Exit (get 5 points to unlock)";
  exitButton.style.color ="#ffffff";
  exitButton.disabled = true;
  exitButton.style.padding = "8px 16px";
  exitButton.style.fontSize = "14px";
  exitButton.style.cursor = "pointer";
  exitButton.style.backgroundColor = "#686666ff";

  exitButton.addEventListener("click", function () {
    if (!exitButton.disabled) {
      endEvilMode();
    }
  });
  evilOverlay.appendChild(evilPlayingStage);
  evilOverlay.appendChild(exitButton);
  document.body.appendChild(evilOverlay);
  alert("Oopsie, you can't leave until you score 5 or more 🐍");
  initSnakeGame();
};

// END EVIL MODE
const endEvilMode = () => {
  if (evilOverlay && evilOverlay.parentNode) {
    evilOverlay.parentNode.removeChild(evilOverlay);
  }
  evilOverlay = null;
  evilSecondsOnPage = 0;
  var canvas = document.getElementById("stage");
  if (canvas && canvas.parentNode) {
    canvas.parentNode.removeChild(canvas);
  }
  document.onkeydown = null;
  console.log("Evil Mode fully cleared.");
};
