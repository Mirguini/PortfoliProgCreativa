let stars = [];
let planets = [];
let shipPos;
let shipAngle = 0;
let shipSpeed = 0;
let selectedIndex = 0; // Per al selector del HUD
let targetPlanet = null;
let isAutopilot = false;

// Variables per a la càmera orbital
let camDist = 600;
let camRotX = -0.3;
let camRotY = 0;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  shipPos = createVector(0, 0, 0);
  
  // Generar fons d'estrelles
  for (let i = 0; i < 1000; i++) {
    stars.push(createVector(random(-3000, 3000), random(-2000, 2000), random(-3000, 3000)));
  }

  // Planetes
  let names = ["ALPHA-7", "PROXIMA", "XENO-9", "TITAN-X", "KRYPTON", "EDEN", "VULCAN"];
  for (let i = 0; i < names.length; i++) {
    planets.push({
      pos: createVector(random(-1500, 1500), random(-300, 300), random(-1500, 1500)),
      size: random(40, 70),
      color: color(random(100, 255), random(100, 255), 255),
      name: names[i]
    });
  }

  // Crear el HUD compacte
  createCompactHUD();
}

function draw() {
  background(2, 5, 12);

  // --- LÒGICA DE NAVEGACIÓ ---
  if (isAutopilot && targetPlanet) {
    let dir = p5.Vector.sub(targetPlanet.pos, shipPos);
    let distance = dir.mag();
    if (distance > 120) {
      shipAngle = atan2(dir.x, dir.z);
      shipSpeed = lerp(shipSpeed, 12, 0.05);
      shipPos.add(dir.copy().normalize().mult(shipSpeed));
    } else {
      isAutopilot = false;
      shipSpeed = 0;
    }
  }

  // --- VISTA ORBITAL DINÀMICA ---
  // Permet rotar amb el ratolí si es prem
  if (mouseIsPressed && mouseX > 250) { // No rotar si cliquem el HUD
    camRotY += movedX * 0.01;
    camRotX -= movedY * 0.01;
  }
  
  // Posicionar la càmera relativa a la nau
  let cx = shipPos.x + camDist * cos(camRotX) * sin(camRotY);
  let cy = shipPos.y + camDist * sin(camRotX);
  let cz = shipPos.z + camDist * cos(camRotX) * cos(camRotY);
  camera(cx, cy, cz, shipPos.x, shipPos.y, shipPos.z, 0, 1, 0);

  // --- RENDER 3D ---
  drawStars();
  drawPlanets();
  drawShip();
  
  // Dibuixar només la línia del destí seleccionat (previsualització o viatge)
  drawCurrentRoute();
}

function drawCurrentRoute() {
  let previewPlanet = planets[selectedIndex];
  let active = isAutopilot;
  stroke(active ? color(0, 255, 255) : color(0, 255, 100, 100));
  strokeWeight(active ? 4 : 1);
  line(shipPos.x, shipPos.y, shipPos.z, previewPlanet.pos.x, previewPlanet.pos.y, previewPlanet.pos.z);
}

function drawStars() {
  stroke(255);
  strokeWeight(1);
  for (let s of stars) point(s.x, s.y, s.z);
}

function drawPlanets() {
  for (let p of planets) {
    push();
    translate(p.pos.x, p.pos.y, p.pos.z);
    noStroke();
    fill(p.color);
    sphere(p.size);
    // Anell si és el seleccionat al HUD
    if (planets[selectedIndex] === p) {
      noFill(); stroke(255, 255, 0, 150);
      ellipse(0, 0, p.size * 2.5);
    }
    pop();
  }
}

function drawShip() {
  push();
  translate(shipPos.x, shipPos.y, shipPos.z);
  rotateY(shipAngle);
  
  stroke(0, 255, 150);
  fill(15, 30, 45);
  box(20, 10, 60); // Fusellatge
  
  push();
  translate(0, 2, -5);
  fill(30, 60, 80);
  box(80, 4, 20); // Ales
  pop();

  if (shipSpeed > 1) {
    push(); translate(0, 0, -35); fill(0, 255, 255, 180); noStroke();
    cone(12, 40); // Estela motor
    pop();
  }
  pop();
}

// --- CREACIÓ DEL HUD COMPACTE (HTML) ---

function createCompactHUD() {
  let hud = createDiv('');
  hud.style('position', 'absolute');
  hud.style('top', '20px');
  hud.style('left', '20px');
  hud.style('width', '240px');
  hud.style('background', 'rgba(5, 15, 10, 0.85)');
  hud.style('border', '1px solid #00ff96');
  hud.style('border-radius', '10px');
  hud.style('padding', '20px');
  hud.style('color', '#00ff96');
  hud.style('font-family', 'monospace');
  hud.style('text-align', 'center');
  hud.style('user-select', 'none');

  let label = createP('TARGET DESTINATION');
  label.parent(hud);
  label.style('font-size', '10px');
  label.style('margin', '0 0 10px 0');

  // FILA DEL SELECTOR (Fletxes + Nom)
  let selectorRow = createDiv('');
  selectorRow.parent(hud);
  selectorRow.style('display', 'flex');
  selectorRow.style('justify-content', 'space-between');
  selectorRow.style('align-items', 'center');

  let prevBtn = createButton('<');
  prevBtn.parent(selectorRow);
  styleArrow(prevBtn);
  prevBtn.mousePressed(() => {
    selectedIndex = (selectedIndex - 1 + planets.length) % planets.length;
    updateTargetDisplay();
  });

  let nameDisp = createSpan(planets[selectedIndex].name);
  nameDisp.id('planet-name');
  nameDisp.parent(selectorRow);
  nameDisp.style('font-size', '18px');
  nameDisp.style('font-weight', 'bold');

  let nextBtn = createButton('>');
  nextBtn.parent(selectorRow);
  styleArrow(nextBtn);
  nextBtn.mousePressed(() => {
    selectedIndex = (selectedIndex + 1) % planets.length;
    updateTargetDisplay();
  });

  // BOTÓ DE VIATGE
  let engageBtn = createButton('ENGAGE HYPERDRIVE');
  engageBtn.parent(hud);
  engageBtn.style('width', '100%');
  engageBtn.style('margin-top', '20px');
  engageBtn.style('background', '#00ff96');
  engageBtn.style('color', '#000');
  engageBtn.style('border', 'none');
  engageBtn.style('padding', '12px');
  engageBtn.style('font-weight', 'bold');
  engageBtn.style('cursor', 'pointer');
  
  engageBtn.mousePressed(() => {
    targetPlanet = planets[selectedIndex];
    isAutopilot = true;
  });

  // BOTÓ SORTIDA
  let exit = createA('../index.html', 'EXIT NAV_OS');
  exit.parent(hud);
  exit.style('display', 'block');
  exit.style('margin-top', '15px');
  exit.style('color', '#ff4444');
  exit.style('text-decoration', 'none');
  exit.style('font-size', '11px');
}

function updateTargetDisplay() {
  select('#planet-name').html(planets[selectedIndex].name);
}

function styleArrow(btn) {
  btn.style('background', 'none');
  btn.style('color', '#00ff96');
  btn.style('border', '1px solid #00ff96');
  btn.style('padding', '5px 10px');
  btn.style('cursor', 'pointer');
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function mouseWheel(event) {
  camDist += event.delta;
  camDist = constrain(camDist, 200, 1500);
}