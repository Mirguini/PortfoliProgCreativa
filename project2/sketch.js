let speechRec;
let currentTranscript = ""; 
let systemLog = "SISTEMA INICIALITZAT";
let gameState = "LOCKED"; 
let ammo = 5;
let shieldActive = false;
let shieldTimer = 0;
let mic, micLevel = 0;
let canProcess = true; 

// Enemic i Balística
let enemyDist = 450; let enemyAngle = 0;
let torpedoDist = 0; let torpedoAngle = 0; let torpedoActive = false;
let pMissileDist = 0; let pMissileAngle = 0; let pMissileActive = false;

// Logística
let supplyDist = 0; let supplyAngle = 0; let supplyActive = false;
let nextSupplyFrame = 300; 
let droneDist = 0; let droneAngle = 0; let droneActive = false;
let droneState = "IDLE"; 

let particles = []; let shake = 0; let fadeAlpha = 255;

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont('Courier New');
  mic = new p5.AudioIn();
  
  window.SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (window.SpeechRecognition) {
    speechRec = new SpeechRecognition();
    speechRec.continuous = true;
    speechRec.interimResults = true; 
    speechRec.lang = 'en-US'; 
    speechRec.onresult = gotSpeech;
    speechRec.onend = () => { if(gameState !== "LOCKED") speechRec.start(); };
  }
  enemyAngle = random(TWO_PI);
}

function draw() {
  if (shake > 0) shake *= 0.9;
  push();
  translate(random(-shake, shake), random(-shake, shake));
  background(2, 12, 5);
  drawRadarGrid();

  if (gameState === "LOCKED") {
    drawStartScreen();
  } else {
    updateGame();
    updateProjectiles();
    updateLogistics();
    drawHUD();
    drawVoiceDebugger(); 
    drawControlsLegend(); 
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update(); particles[i].display();
    if (particles[i].isFinished()) particles.splice(i, 1);
  }
  pop();
  drawScanlines();
  handleTransitions();
}

function gotSpeech(event) {
  if (!canProcess) return; 
  let transcript = event.results[event.results.length - 1][0].transcript.toLowerCase().trim();
  currentTranscript = transcript;

  if (transcript.includes("fire")) { fireWeapon(); clearVoiceBuffer(); }
  else if (transcript.includes("ammo") || transcript.includes("reload")) { startSupplyMission(); clearVoiceBuffer(); }
  else if (transcript.includes("shield")) { activateShield(); clearVoiceBuffer(); }
}

function clearVoiceBuffer() {
  canProcess = false; 
  setTimeout(() => { currentTranscript = ""; canProcess = true; speechRec.stop(); }, 800); 
}

function updateProjectiles() {
  // El teu míssil (Triangle verd)
  if (pMissileActive) {
    pMissileDist += 6;
    let mx = width/2 + cos(pMissileAngle) * pMissileDist;
    let my = height/2 + sin(pMissileAngle) * pMissileDist;
    push(); translate(mx, my); rotate(pMissileAngle);
    fill(0, 255, 0); stroke(0, 255, 0); triangle(8, 0, -4, -3, -4, 3); pop();

    let d = dist(mx, my, width/2 + cos(enemyAngle)*enemyDist, height/2 + sin(enemyAngle)*enemyDist);
    if (d < 25) { 
      createExplosion(mx, my, color(255, 50, 0)); resetEnemy(); pMissileActive = false; systemLog = "TARGET NEUTRALIZED";
    }
    if (pMissileDist > 500) pMissileActive = false;
  }

  // Torpedo enemic (Triangle vermell)
  if (torpedoActive) {
    torpedoDist -= 4;
    let tx = width/2 + cos(torpedoAngle) * torpedoDist;
    let ty = height/2 + sin(torpedoAngle) * torpedoDist;
    push(); translate(tx, ty); rotate(torpedoAngle + PI);
    fill(255, 0, 0); stroke(255, 0, 0); triangle(6, 0, -3, -2, -3, 2); pop();

    if (torpedoDist < 60) {
      if (shieldActive) { createExplosion(tx, ty, color(0, 255, 255)); systemLog = "BLOCK SUCCESS"; }
      else { takeDamage(); systemLog = "HULL BREACH!"; }
      torpedoActive = false;
    }
  }
}

function updateLogistics() {
  if (!supplyActive && frameCount >= nextSupplyFrame) {
    supplyActive = true; supplyDist = 450; supplyAngle = random(TWO_PI);
    nextSupplyFrame = frameCount + floor(random(400, 800));
  }

  if (supplyActive) {
    supplyDist -= 0.5;
    let sx = width/2 + cos(supplyAngle) * supplyDist;
    let sy = height/2 + sin(supplyAngle) * supplyDist;
    let inRange = supplyDist < 250;
    stroke(inRange ? color(0, 200, 255) : color(80)); noFill(); rect(sx-10, sy-10, 20, 20);
    fill(inRange ? color(0, 200, 255) : color(80)); noStroke(); textSize(10);
    text(inRange ? "[ READY ] SUPPLY_UNIT_A12" : "[ TOO FAR ] SUPPLY_UNIT_A12", sx + 15, sy + 5);
    if (supplyDist < 30) supplyActive = false;
  }

  if (droneActive) {
    let dx = width/2 + cos(droneAngle) * droneDist;
    let dy = height/2 + sin(droneAngle) * droneDist;
    if (droneState === "FETCHING") {
      droneDist += 5; if (droneDist >= supplyDist) { droneState = "RETURNING"; supplyActive = false; }
    } else {
      droneDist -= 5; stroke(0, 200, 255); rect(dx-6, dy-6, 12, 12);
      if (droneDist <= 10) { ammo = 5; droneActive = false; systemLog = "RELOAD COMPLETE"; }
    }
    push(); translate(dx, dy); rotate(droneAngle); stroke(255); fill(0, 200, 255, 180);
    beginShape(); vertex(10, 0); vertex(0, 5); vertex(-10, 0); vertex(0, -5); endShape(CLOSE); pop();
  }
}

function updateGame() {
  enemyDist -= 0.6;
  let ex = width/2 + cos(enemyAngle) * enemyDist;
  let ey = height/2 + sin(enemyAngle) * enemyDist;
  
  if (enemyDist > 45) {
    push(); translate(ex, ey); rotate(enemyAngle + PI);
    stroke(255, 0, 0); fill(255, 0, 0, 50); triangle(15, 0, -10, -10, -10, 10); pop();
    fill(255, 0, 0); noStroke(); textSize(10); text("[!] UNRECOGNIZED_HOSTILE", ex + 20, ey + 5);

    if (!torpedoActive && random(1) < 0.01) {
      torpedoActive = true; torpedoDist = enemyDist; torpedoAngle = enemyAngle; systemLog = "TORPEDO LOCK!";
    }
  } else { if (!shieldActive) takeDamage(); resetEnemy(); }
  
  if (shieldActive) {
    shieldTimer--; if (shieldTimer <= 0) shieldActive = false;
    stroke(0, 255, 255, 150); noFill(); ellipse(width/2, height/2, 130 + random(5));
  }
}

function startSupplyMission() {
  if (supplyActive && supplyDist < 250 && !droneActive) {
    droneActive = true; droneState = "FETCHING"; droneDist = 20; droneAngle = supplyAngle;
  } else { systemLog = "REQUEST DENIED: CHECK RANGE"; }
}

function fireWeapon() {
  if (ammo > 0 && !pMissileActive) {
    ammo--; pMissileActive = true; pMissileDist = 40; pMissileAngle = enemyAngle; systemLog = "FOX TWO!";
  } else { systemLog = "FIRE ERROR"; }
}

function activateShield() { shieldActive = true; shieldTimer = 100; systemLog = "SHIELD UP"; }
function resetEnemy() { enemyDist = 450; enemyAngle = random(TWO_PI); torpedoActive = false; }
function takeDamage() { shake = 30; background(255, 0, 0, 100); }
function createExplosion(x, y, col) { for (let i = 0; i < 20; i++) particles.push(new Fragment(x, y, col)); }

class Fragment {
  constructor(x, y, col) { this.pos = createVector(x, y); this.vel = p5.Vector.random2D().mult(random(2, 6)); this.life = 255; this.col = col; }
  update() { this.pos.add(this.vel); this.life -= 10; }
  display() { stroke(this.col.levels[0], this.col.levels[1], this.col.levels[2], this.life); point(this.pos.x, this.pos.y); }
  isFinished() { return this.life < 0; }
}

function drawRadarGrid() {
  stroke(0, 255, 0, 15); noFill(); for(let i=1; i<=3; i++) ellipse(width/2, height/2, i*200);
}

function drawHUD() {
  stroke(0, 255, 0, 80); noFill(); rect(20, 20, width-40, height-40);
  fill(0, 255, 0); textSize(12); text("ORDNANCE: " + "▮".repeat(ammo), 45, 55);
  if (torpedoActive) { fill(255, 0, 0); text("!! INCOMING !!", width/2 - 50, height - 60); }
}

function drawVoiceDebugger() {
  let pX = width - 260; fill(0, 20, 0, 200); stroke(0, 255, 0, 100); rect(pX, 40, 220, 100);
  noStroke(); fill(0, 255, 0); textSize(10); text("> " + currentTranscript.toUpperCase(), pX + 10, 80, 200);
  fill(0, 255, 0, 120); text(systemLog.toUpperCase(), pX + 10, 120);
}

function drawControlsLegend() {
  fill(0, 20, 0, 180); rect(40, height - 120, 200, 80);
  fill(0, 255, 0); textSize(10); text("🗣 'FIRE'   -> ATAC", 55, height - 95);
  text("🗣 'AMMO'   -> DRON", 55, height - 75); text("🗣 'SHIELD' -> ESCUT", 55, height - 55);
}

function drawStartScreen() {
  textAlign(CENTER); fill(0, 255, 0); textSize(20); text("TACTICAL RADAR UNIT", width/2, height/2 - 20);
  rect(width/2-80, height/2+10, 160, 40); fill(0); text("BOOT", width/2, height/2+37);
}

function handleTransitions() { fadeAlpha = max(0, fadeAlpha - 5); fill(0, 0, 0, fadeAlpha); rect(0, 0, width, height); }
function mousePressed() { if (gameState === "LOCKED") { userStartAudio(); mic.start(); if(speechRec) speechRec.start(); gameState = "SCANNING"; } }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function drawScanlines() { stroke(0, 0, 0, 50); for (let i = 0; i < height; i += 4) line(0, i, width, i); }