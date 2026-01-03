let elements = [];
let shockwaves = [];
let speech;
let paraulaDetectada = "WAITING...";
let jocIniciat = false;
let puntuacio = 0;
let feedbackColor;

function setup() {
  createCanvas(windowWidth, windowHeight);
  feedbackColor = color(255);
}

function draw() {
  background(20, 20, 30);

  if (!jocIniciat) {
    drawStartScreen();
    return;
  }

  // Generació automàtica (un cada 2 segons aprox)
  if (frameCount % 120 === 0) {
    afegirElement();
  }

  // Actualitzar i dibuixar Shockwaves (Millora visual)
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    shockwaves[i].update();
    shockwaves[i].display();
    if (shockwaves[i].finished()) shockwaves.splice(i, 1);
  }

  // Actualitzar i dibuixar elements (Pedra, Paper, Tisores)
  for (let i = elements.length - 1; i >= 0; i--) {
    elements[i].update();
    elements[i].display();

    if (elements[i].y > height) {
      elements.splice(i, 1);
      puntuacio = max(0, puntuacio - 5);
      feedbackColor = color(255, 50, 50); // Flash vermell si perdem
    }
  }

  drawUI();
}

function mousePressed() {
  if (!jocIniciat) {
    userStartAudio();
    speech = new p5.SpeechRec('en-US', gotSpeech);
    speech.continuous = true;
    speech.interimResults = false;
    speech.start();
    jocIniciat = true;
    feedbackColor = color(100, 255, 100);
  }
}

function gotSpeech() {
  if (speech.resultValue) {
    let text = speech.resultString.toLowerCase();
    paraulaDetectada = text;
    processarAtac(text);
  }
}

function processarAtac(comanda) {
  let objectiu = "";
  // Lògica inversa: Digues el que GUANYA a l'objectiu
  if (comanda.includes("rock")) objectiu = "SCISSORS";
  if (comanda.includes("paper")) objectiu = "ROCK";
  if (comanda.includes("scissors")) objectiu = "PAPER";

  let encert = false;
  for (let i = elements.length - 1; i >= 0; i--) {
    if (elements[i].tipus === objectiu) {
      // Millora: Ona expansiva des de la posició de l'element eliminat
      shockwaves.push(new Shockwave(elements[i].x, elements[i].y));
      elements.splice(i, 1);
      puntuacio += 10;
      encert = true;
    }
  }

  if (encert) feedbackColor = color(100, 255, 100);
  else feedbackColor = color(255, 150, 0);
}

function afegirElement() {
  let tipus = random(["ROCK", "PAPER", "SCISSORS"]);
  elements.push(new ElementRPS(random(100, width - 100), -50, tipus));
}

// --- CLASSES ---

class ElementRPS {
  constructor(x, y, tipus) {
    this.x = x;
    this.y = y;
    this.tipus = tipus;
    this.vel = 1.5; // Velocitat lenta per començar
    this.emoji = { "ROCK": "🪨", "PAPER": "📄", "SCISSORS": "✂️" }[tipus];
  }
  update() { this.y += this.vel; }
  display() {
    push();
    textAlign(CENTER);
    textSize(50);
    text(this.emoji, this.x, this.y);
    pop();
  }
}

class Shockwave {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.r = 10; this.opacity = 255;
  }
  update() { this.r += 10; this.opacity -= 10; }
  display() {
    noFill();
    stroke(100, 255, 100, this.opacity);
    strokeWeight(4);
    ellipse(this.x, this.y, this.r);
  }
  finished() { return this.opacity < 0; }
}

// --- INTERFÍCIE ---

function drawStartScreen() {
  fill(255);
  textAlign(CENTER);
  textSize(32);
  text("RPS ELEMENTAL DEFENSE", width/2, height/2 - 40);
  textSize(18);
  fill(150);
  text("Destroy Scissors saying 'ROCK'\nDestroy Rock saying 'PAPER'\nDestroy Paper saying 'SCISSORS'", width/2, height/2 + 20);
  fill(100, 255, 100);
  rect(width/2 - 100, height/2 + 80, 200, 50, 10);
  fill(0);
  text("START", width/2, height/2 + 112);
}

function drawUI() {
  fill(255);
  textAlign(LEFT);
  textSize(22);
  text("SCORE: " + puntuacio, 30, 40);
  
  textAlign(CENTER);
  fill(feedbackColor);
  textSize(18);
  text("COMMAND HEARD: " + paraulaDetectada.toUpperCase(), width/2, height - 40);
}