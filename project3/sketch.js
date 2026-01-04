let targetWord = "";
let currentInput = "";
let score = 0;
let letterFragments = [];
let shake = 0;
let frameColor; // Variable per controlar el color del marc

let words = ["ANDROMEDA", "NEBULA", "PROTOCOL", "ENCRYPTION", "TELEMETRY", "XENOMORPH", "PULSAR", "QUANTUM", "TERMINAL", "STARDUST", "VOYAGER", "GALACTIC", "SUPERNOVA", "ORBITAL", "SIGNATURE"];
let wordQueue = [];

let fadeAlpha = 255;
let isExiting = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  barrejaParaules();
  escullNovaParaula();
  textFont('Courier New');
  textAlign(CENTER, CENTER);
  frameColor = color(0, 255, 0, 100); // Iniciem en verd tènue
}

function draw() {
  // Efecte de sacsejada (Shake)
  let tx = random(-shake, shake);
  let ty = random(-shake, shake);
  if (shake > 0) shake *= 0.9;

  push();
  translate(tx, ty);
  
  background(2, 15, 5); 
  drawRadarGrid();

  // Dibuix de les lletres que EXPLOTEN I REBOTEN
  for (let i = letterFragments.length - 1; i >= 0; i--) {
    letterFragments[i].update();
    letterFragments[i].display();
    if (letterFragments[i].isFinished()) letterFragments.splice(i, 1);
  }

  drawTerminalInterface();
  pop();
  
  drawScanlines();
  drawMenuButton();
  handleTransitions();
}

function completarParaula() {
  score += 128;
  shake = 20; 
  frameColor = color(0, 255, 0); // Marc verd brillant en encertar

  // EXPLOSIÓ DE LLETRES AMB REBOT
  for (let i = 0; i < targetWord.length; i++) {
    for (let j = 0; j < 8; j++) {
      letterFragments.push(new BouncingLetter(width / 2, height / 2, targetWord[i]));
    }
  }
  
  currentInput = "";
  setTimeout(escullNovaParaula, 500);
}

// --- CLASSE PER A LES LLETRES QUE REBOTEN ---
class BouncingLetter {
  constructor(x, y, char) {
    this.pos = createVector(x, y);
    this.char = char;
    this.vel = p5.Vector.random2D().mult(random(8, 20));
    this.life = 255;
    this.rot = random(TWO_PI);
    this.rotVel = random(-0.1, 0.1);
    this.size = random(20, 50);
  }

  update() {
    this.pos.add(this.vel);
    this.rot += this.rotVel;
    this.life -= 3;

    // Lògica de rebot contra les parets
    if (this.pos.x < 20 || this.pos.x > width - 20) {
      this.vel.x *= -1;
      this.pos.x = constrain(this.pos.x, 20, width - 20);
    }
    if (this.pos.y < 20 || this.pos.y > height - 20) {
      this.vel.y *= -1;
      this.pos.y = constrain(this.pos.y, 20, height - 20);
    }
  }

  display() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.rot);
    fill(0, 255, 100, this.life);
    noStroke();
    textSize(this.size);
    text(this.char, 0, 0);
    pop();
  }

  isFinished() { return this.life < 0; }
}

function drawTerminalInterface() {
  let fontSize = windowWidth * 0.08;
  
  // Dibuix del marc (Color dinàmic)
  stroke(frameColor);
  strokeWeight(3);
  noFill();
  rect(20, 20, width - 40, height - 40);
  
  // Tornar el color a verd tènue a poc a poc
  frameColor = lerpColor(frameColor, color(0, 255, 0, 50), 0.05);

  noStroke();
  fill(0, 255, 0);
  textSize(fontSize);
  text(currentInput, width / 2, height / 2);

  fill(0, 255, 0, 30);
  textSize(20);
  text("DECRYPTING_SIGNAL: " + targetWord, width / 2, height / 2 - 100);
}

function keyTyped() {
  if (isExiting) return;
  let nextLetter = targetWord[currentInput.length];
  
  if (key.toUpperCase() === nextLetter) {
    currentInput += key.toUpperCase();
    if (currentInput === targetWord) completarParaula();
  } else {
    // ERROR: Shake i Marc Vermell
    shake = 15;
    frameColor = color(255, 0, 0); 
  }
  return false;
}

// --- FUNCIONS ESTÀNDARD ---
function drawRadarGrid() {
  stroke(0, 255, 0, 15);
  for (let i = 0; i < width; i += 60) line(i, 0, i, height);
  for (let j = 0; j < height; j += 60) line(0, j, width, j);
}

function drawScanlines() {
  stroke(0, 0, 0, 50);
  for (let i = 0; i < height; i += 4) line(0, i, width, i);
}

function barrejaParaules() { wordQueue = shuffle([...words]); }
function escullNovaParaula() {
  if (wordQueue.length === 0) barrejaParaules();
  targetWord = wordQueue.pop();
}

function drawMenuButton() {
  let btnX = 50, btnY = height - 100;
  push();
  stroke(0, 255, 0, 100);
  noFill();
  if (mouseX > btnX && mouseX < btnX+150 && mouseY > btnY && mouseY < btnY+40) {
      fill(0, 255, 0, 40);
      if (mouseIsPressed) isExiting = true;
  }
  rect(btnX, btnY, 150, 40);
  fill(0, 255, 0);
  noStroke();
  textAlign(CENTER, CENTER);
  text("[ ABORT LINK ]", btnX + 75, btnY + 20);
  pop();
}

function handleTransitions() {
  if (!isExiting) { fadeAlpha = max(0, fadeAlpha - 5); } 
  else { 
      fadeAlpha += 5; 
      if (fadeAlpha >= 255) window.location.href = "../index.html"; 
  }
  fill(0, 0, 0, fadeAlpha);
  noStroke();
  rect(0, 0, width, height);
}

function windowResized() { resizeCanvas(windowWidth, windowHeight); }