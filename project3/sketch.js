let particles = [];
let targetWord = "";
let currentInput = "";
let words = ["ALGORITHM", "GENERATIVE", "RECURSION", "PARTICLE", "CYBERNETIC", "INTERACTION", "DYNAMICS", "ABSTRACT", "VORTEX", "SYSTEM"];
let score = 0;
let currentPalette;
let bgFlash = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  escullNovaParaula();
  textFont('Courier New');
  currentPalette = [color(100, 255, 255), color(255, 100, 255), color(100, 100, 255)];
}

function draw() {
  // Trail artístic
  background(bgFlash * 0.1, bgFlash * 0.1, bgFlash * 0.3 + 10, 30);
  if (bgFlash > 0) bgFlash -= 4; 

  // Gestió de partícules
  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update();
    particles[i].display();
    if (particles[i].isFinished()) {
      particles.splice(i, 1);
    }
  }

  drawInterface();
  drawMenuButton(); // Dibuixem el botó de tornada
}

function keyTyped() {
  let nextLetter = targetWord[currentInput.length];
  let userKey = key.toUpperCase();

  if (userKey === nextLetter) {
    currentInput += userKey;
    for (let i = 0; i < 8; i++) {
      particles.push(new Particle(width / 2, height / 2 + 50, userKey, false));
    }
    if (currentInput === targetWord) {
      completarParaula();
    }
  } else {
    bgFlash = 40;
  }
  return false;
}

function completarParaula() {
  score += 50;
  bgFlash = 180;
  for (let i = 0; i < 120; i++) {
    particles.push(new Particle(width / 2, height / 2, random(targetWord), true));
  }
  currentInput = "";
  setTimeout(escullNovaParaula, 800);
}

function escullNovaParaula() {
  targetWord = random(words);
  currentPalette = [
    color(random(100, 255), random(100, 255), 255),
    color(255, random(100, 255), random(100, 255)),
    color(random(100, 255), 255, random(100, 255))
  ];
}

function drawInterface() {
  textAlign(CENTER, CENTER);
  let fontSize = windowWidth * 0.07;
  
  // PARAULA OBJECTIU (DALT)
  fill(80);
  textSize(fontSize * 0.6);
  text(targetWord, width / 2, height / 2 - fontSize);
  
  // PARAULA ESCRITA (CENTRE)
  fill(currentPalette[0]);
  textSize(fontSize);
  text(currentInput, width / 2, height / 2 + 20);

  // INDICADOR DE PROPERA LLETRA
  if (targetWord.length > currentInput.length) {
    let cursorAlpha = map(sin(frameCount * 0.1), -1, 1, 50, 255);
    fill(255, cursorAlpha);
    let startX = (width / 2) - (textWidth(currentInput) / 2) + (textWidth(currentInput));
    text("_", startX + 20, height / 2 + 20);
  }
  
  textAlign(LEFT);
  textSize(18);
  fill(255, 100);
  text("SCORE: " + score, 40, height - 40);
}

// Funció per dibuixar el botó de menú
function drawMenuButton() {
  push();
  let btnX = 30;
  let btnY = 30;
  let btnW = 100;
  let btnH = 40;
  
  // Detectar si el ratolí està a sobre
  let hover = mouseX > btnX && mouseX < btnX + btnW && mouseY > btnY && mouseY < btnY + btnH;
  
  fill(hover ? 100 : 50, 150);
  stroke(255, 50);
  rect(btnX, btnY, btnW, btnH, 5);
  
  fill(255);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(16);
  text("← MENU", btnX + btnW/2, btnY + btnH/2);
  pop();
}

function mousePressed() {
  // Comprovar si s'ha clicat el botó de menú
  if (mouseX > 30 && mouseX < 130 && mouseY > 30 && mouseY < 70) {
    window.location.href = "../index.html";
  }
}

class Particle {
  constructor(x, y, char, isVortex) {
    this.pos = createVector(x, y);
    this.char = char;
    this.isVortex = isVortex;
    
    if (this.isVortex) {
      this.vel = p5.Vector.random2D().mult(random(10, 22));
      this.life = 280;
      this.size = random(30, 80);
    } else {
      this.vel = createVector(random(-4, 4), random(-10, -5));
      this.life = 150;
      this.size = random(20, 35);
    }
    
    this.acc = createVector(0, 0.08); 
    this.col = random(currentPalette);
    this.angle = 0;
    this.rotSpeed = random(-0.1, 0.1);
  }

  update() {
    this.vel.add(this.acc);
    this.pos.add(this.vel);
    this.life -= (this.isVortex) ? 2.5 : 5;

    if (this.pos.x < 0 || this.pos.x > width) {
      this.vel.x *= -0.9;
      this.pos.x = constrain(this.pos.x, 0, width);
    }
    if (this.pos.y < 0 || this.pos.y > height) {
      this.vel.y *= -0.9;
      this.pos.y = constrain(this.pos.y, 0, height);
    }
  }

  display() {
    push();
    translate(this.pos.x, this.pos.y);
    this.angle += this.rotSpeed;
    rotate(this.angle);
    let alpha = map(this.life, 0, 280, 0, 255);
    fill(red(this.col), green(this.col), blue(this.col), alpha);
    noStroke();
    textSize(this.size);
    text(this.char, 0, 0);
    pop();
  }

  isFinished() {
    return this.life < 0;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}