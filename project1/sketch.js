let stars = [];
let speed = 2; 
let targetSpeed = 2; 
let maxStars = 5000; 

// Control de la palanca (Throttle)
let leverY, targetLeverY, leverX;
let leverH = 200;
let dragging = false;

// Variables de transició i fil conductor
let fadeAlpha = 255; 
let isExiting = false; 

function setup() {
  createCanvas(windowWidth, windowHeight);
  
  // Inicialització de la massa estel·lar
  for (let i = 0; i < maxStars; i++) {
    stars.push(new Star(random(width))); 
  }
  
  // Configuració de la palanca a la dreta
  leverX = width - 80;
  leverY = height / 2 + 50; 
  targetLeverY = leverY;
  
  colorMode(HSB, 360, 255, 255, 255);
}

function draw() {
  background(0); 

  // 1. EFECTE DE VIBRACIÓ (SHAKE)
  if (speed > 90) {
    let shake = map(speed, 90, 100, 0, 7);
    translate(random(-shake, shake), random(-shake, shake));
  }

  // 2. ACTUALITZACIÓ DE FÍSICA
  speed = lerp(speed, targetSpeed, 0.05); 
  leverY = lerp(leverY, targetLeverY, 0.1);

  // 3. DIBUIX DE LES ESTRELLES
  for (let i = 0; i < stars.length; i++) {
    stars[i].update();
    stars[i].show();
  }

  // 4. DIBUIX DE LA INTERFÍCIE (HUD i PALANCA)
  drawHUD();
  drawLever();
  drawMenuButton();

  // 5. SISTEMA DE TRANSICIÓ (FADE IN/OUT)
  handleTransitions();
}

// --- CLASSE STAR ---
class Star {
  constructor(z) {
    this.z = z;
    this.resetPos();
    this.hue = random(360); 
  }

  resetPos() {
    this.x = random(-width * 10, width * 10);
    this.y = random(-height * 10, height * 10);
    this.pz = this.z;
  }

  update() {
    this.z -= speed;
    if (this.z < 1) {
      this.z = width;
      this.resetPos();
      this.pz = this.z;
    }
  }

  show() {
    let fovMultiplier = map(speed, 2, 100, 1, 15); 
    
    let sx = map(this.x / (this.z * fovMultiplier), 0, 1, 0, width);
    let sy = map(this.y / (this.z * fovMultiplier), 0, 1, 0, height);
    let px = map(this.x / (this.pz * fovMultiplier), 0, 1, 0, width);
    let py = map(this.y / (this.pz * fovMultiplier), 0, 1, 0, height);
    
    this.pz = this.z;

    let sizeShrink = map(speed, 2, 100, 1, 0.15);
    let thickness = map(this.z, 0, width, 25, 2) * sizeShrink; 

    if (speed > 50) {
      stroke(this.hue, 200, 255, 150);
      strokeWeight(thickness);
    } else {
      stroke(180, 50, 255, 80); 
      strokeWeight(thickness * 0.4);
    }
    
    line(px + width / 2, py + height / 2, sx + width / 2, sy + height / 2);
  }
}

// --- ELEMENTS DEL COCKPIT (HUD) ---
function drawHUD() {
  push();
  let hudColor = speed > 90 ? color(0, 255, 255) : color(120, 200, 255); 
  stroke(hudColor);
  noFill();
  strokeWeight(1);
  
  let m = 40; 
  
  // --- HUD SUPERIOR ESQUERRA (NAVEGACIÓ) ---
  line(m, m, m + 60, m); line(m, m, m, m + 60); 
  noStroke();
  fill(hudColor);
  textSize(10);
  textAlign(LEFT);
  text("NAV-COMPUTER: ACTIVE", m + 10, m + 20);
  text("SECTOR: ORION-B", m + 10, m + 35);
  text("SENSORS: SCANNING...", m + 10, m + 50);

  // --- HUD INFERIOR ESQUERRA (ESTAT SISTEMA) ---
  text("ENGINE STATUS: " + (speed > 90 ? "OVERLOAD" : "STABLE"), m + 10, height - m - 65);
  text("WARP FACTOR: " + nf(map(speed, 0, 100, 0, 9.9), 1, 1), m + 10, height - m - 80);
  
  // --- HUD SUPERIOR DRETA ---
  stroke(hudColor, 100);
  line(width-m, m, width-m-60, m); line(width-m, m, width-m, m+60); 
  pop();
}

function handleTransitions() {
  if (!isExiting) {
    if (fadeAlpha > 0) fadeAlpha -= 5; 
  } else {
    fadeAlpha += 5;
    if (fadeAlpha >= 255) {
      window.location.href = "../index.html"; 
    }
  }
  fill(0, 0, 0, fadeAlpha);
  noStroke();
  rect(0, 0, width, height);
}

// --- INTERACCIÓ ---
function drawLever() {
  let baseY = height / 2 - leverH / 2;
  stroke(255, 50);
  strokeWeight(2);
  line(leverX, baseY, leverX, baseY + leverH);
  
  if (dragging) {
    targetLeverY = constrain(mouseY, baseY, baseY + leverH);
    targetSpeed = map(targetLeverY, baseY + leverH, baseY, 2, 100);
  }
  
  noStroke();
  fill(speed > 80 ? (frameCount % 360) : 0, speed > 80 ? 200 : 0, 255);
  ellipse(leverX, leverY, 35, 35);
  
  fill(255);
  textAlign(RIGHT);
  textSize(12);
  text(floor(speed) + "%", leverX - 30, leverY + 5);
}

function mousePressed() {
  let m = 40;
  let btnY = height - m - 40;

  // Drag de la palanca
  if (dist(mouseX, mouseY, leverX, leverY) < 40) dragging = true;
  
  // Botó Baix-Esquerra (ABORT MISSION)
  if (mouseX > m && mouseX < m + 120 && mouseY > btnY && mouseY < btnY + 40) {
    isExiting = true; 
  }
}

function mouseReleased() { 
  dragging = false; 
}

function drawMenuButton() {
  let m = 40;
  let btnX = m;
  let btnY = height - m - 40;

  push();
  fill(0, 0, 20, 200);
  stroke(120, 255, 255, 150);
  rect(btnX, btnY, 120, 40, 2);
  
  fill(255);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(11);
  text("ABORT MISSION", btnX + 60, btnY + 20);
  pop();
}

function keyPressed() {
  let baseY = height / 2 - leverH / 2;
  if (keyCode === UP_ARROW) {
    targetSpeed = constrain(targetSpeed + 10, 2, 100);
    targetLeverY = map(targetSpeed, 2, 100, baseY + leverH, baseY);
  } else if (keyCode === DOWN_ARROW) {
    targetSpeed = constrain(targetSpeed - 10, 2, 100);
    targetLeverY = map(targetSpeed, 2, 100, baseY + leverH, baseY);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  leverX = width - 80;
}