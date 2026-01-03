let boles = [];
let puntuacio = 0;
let speech;
let paraulaDetectada = "Waiting for click...";
let jocIniciat = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  for (let i = 0; i < 15; i++) {
    afegirBola();
  }
}

function draw() {
  background(15, 15, 25);

  if (!jocIniciat) {
    drawStartScreen();
    return;
  }

  let bolaObjectiu = trobarBolaMesBaixa();

  for (let i = boles.length - 1; i >= 0; i--) {
    boles[i].update();
    if (boles[i] === bolaObjectiu) boles[i].marcarComObjectiu();
    boles[i].display();

    if (boles[i].y > height + 20) {
      boles.splice(i, 1);
      afegirBola();
      puntuacio = max(0, puntuacio - 5);
    }
  }
  dibuixarInterficie(bolaObjectiu);
}

function mousePressed() {
  if (!jocIniciat) {
    userStartAudio(); // Activa l'àudio a Chrome/Safari
    
    // Inicialització correcta amb p5.SpeechRec
    speech = new p5.SpeechRec('en-US', gotSpeech);
    speech.continuous = true; 
    speech.interimResults = false;
    speech.start();
    
    jocIniciat = true;
    paraulaDetectada = "Listening...";
  }
}

function gotSpeech() {
  if (speech.resultValue) {
    let text = speech.resultString.toLowerCase();
    paraulaDetectada = text;
    
    let bolaActual = trobarBolaMesBaixa();
    if (!bolaActual) return;

    if (text.includes("red") && bolaActual.nomColor === 'RED') explotarBola(bolaActual);
    else if (text.includes("green") && bolaActual.nomColor === 'GREEN') explotarBola(bolaActual);
    else if (text.includes("blue") && bolaActual.nomColor === 'BLUE') explotarBola(bolaActual);
  }
}

function trobarBolaMesBaixa() {
  let mesBaixa = null; let yMax = -1;
  for (let b of boles) { if (b.y > yMax) { yMax = b.y; mesBaixa = b; } }
  return mesBaixa;
}

function explotarBola(bola) {
  let index = boles.indexOf(bola);
  if (index > -1) { boles.splice(index, 1); afegirBola(); puntuacio += 10; }
}

function afegirBola() {
  let tipus = random(['RED', 'GREEN', 'BLUE']);
  let yInic = boles.length > 0 ? boles[0].y - 50 : -50;
  boles.unshift(new Bola(width / 2, yInic, tipus));
}

function drawStartScreen() {
  fill(255); textAlign(CENTER); textSize(28);
  text("BALL ATTACK: VOICE CONTROL", width/2, height/2 - 40);
  fill(100, 255, 100); rect(width/2 - 110, height/2, 220, 60, 15);
  fill(0); textSize(20); text("CLICK TO START", width/2, height/2 + 37);
}

function dibuixarInterficie(bolaObj) {
  fill(255); textAlign(LEFT); text("Score: " + puntuacio, 30, 40);
  textAlign(CENTER); fill(100, 255, 100); text("He entès: " + paraulaDetectada, width / 2, height - 80);
  if (bolaObj) { textAlign(RIGHT); fill(255); text("SAY: " + bolaObj.nomColor, width - 30, 40); }
}

class Bola {
  constructor(x, y, nomColor) {
    this.x = x; this.y = y; this.nomColor = nomColor;
    this.offset = random(100); this.esObjectiu = false;
  }
  update() {
    // --- VELOCITAT MOLT LENTA (0.5) ---
    this.y += 0.5; 
    this.x = (width / 2) + sin(frameCount * 0.03 + this.offset) * 60;
    this.esObjectiu = false; 
  }
  marcarComObjectiu() { this.esObjectiu = true; }
  display() {
    push();
    if (this.nomColor === 'RED') fill(214, 93, 69);
    else if (this.nomColor === 'GREEN') fill(106, 199, 122);
    else fill(74, 144, 226);
    if (this.esObjectiu) { stroke(255); strokeWeight(4); } else { noStroke(); }
    ellipse(this.x, this.y, 42);
    pop();
  }
}