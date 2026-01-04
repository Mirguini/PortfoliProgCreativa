let cells = [];
let trail = [];
let pathogens = []; 
let leukocytes = []; 
let resolution = 14;
let cols, rows;
let threatLevel = 0;
let isShuttingDown = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  initSimulation();
  createGameHUD();
}

function initSimulation() {
  cols = floor(width / resolution);
  rows = floor(height / resolution);
  pathogens = [];
  leukocytes = [];
  cells = [];
  trail = [];
  isShuttingDown = false;
  
  for (let i = 0; i < cols; i++) {
    cells[i] = [];
    trail[i] = [];
    for (let j = 0; j < rows; j++) {
      cells[i][j] = random(1) < 0.1 ? 1 : 0;
      trail[i][j] = 0;
    }
  }
  // El patogen comença en la seva forma més petita al centre
  spawnPathogen(cols/2, rows/2, 40, 0.5);
}

function draw() {
  if (isShuttingDown) {
    background(0, 15); // Efecte de fosa a negre en sortir
    return;
  }

  background(2, 8, 5);
  
  // Joc de la vida
  if (frameCount % 6 == 0) updateConwayLife();
  
  // Nivell d'amenaça basat en la massa total
  threatLevel = pathogens.reduce((acc, p) => acc + p.sizeMult, 0);
  let isAlertMode = threatLevel > 45;

  checkImmuneGenesis(isAlertMode); 

  // Gestió de Patògens
  for (let i = pathogens.length - 1; i >= 0; i--) {
    let p = pathogens[i];
    p.update();
    p.display();
    
    // La Reina (isSettled) NO es defensa, és vulnerable
    if (!p.isSettled) {
      p.attackLeukocytes(leukocytes, isAlertMode);
    }

    if (p.health <= 0 || p.sizeMult < 0.3) {
      pathogens.splice(i, 1);
    } else if (p.readyToHatch) {
      hatchPathogen(p);
      pathogens.splice(i, 1);
    }
  }

  // Gestió de Glòbuls Blancs
  for (let i = leukocytes.length - 1; i >= 0; i--) {
    let l = leukocytes[i];
    l.hunt(pathogens, isAlertMode);
    l.display(isAlertMode);
    if (l.health <= 0) {
      injectLifeArea(l.pos.x, l.pos.y, 2); 
      leukocytes.splice(i, 1);
    }
  }
  
  drawBiosphere();
  drawHUDCanvas(isAlertMode);

  // Dibuix manual de biomassa
  if (mouseIsPressed && mouseX > 220) {
    let i = floor(mouseX / resolution);
    let j = floor(mouseY / resolution);
    if (i >= 0 && i < cols && j >= 0 && j < rows) {
      cells[i][j] = 1;
      trail[i][j] = 255;
    }
  }
}

// --- LÒGICA DEL PATOGEN ---
function spawnPathogen(x, y, hp, sz) {
  pathogens.push({
    x: x, y: y, health: hp, sizeMult: sz,
    isShell: false, shellTimer: 0, readyToHatch: false,
    isSettled: false, nutrients: 0,
    angle: random(TWO_PI),
    spawnTimer: 0,
    stealthTimer: 0,

    update: function() {
      if (this.isShell) {
        if (++this.shellTimer > 150) this.readyToHatch = true;
        return; 
      }

      // El patogen s'assenta i es torna indetectable per 5 segons
      if (this.sizeMult > 3.0 && !this.isSettled) {
        this.isSettled = true;
        this.stealthTimer = 300; 
      }

      if (this.isSettled) {
        if (this.stealthTimer > 0) this.stealthTimer--;
        
        // Generació automàtica de súbdits (només si té mida suficient)
        this.spawnTimer++;
        if (this.spawnTimer > 150 && pathogens.length < 35 && this.sizeMult > 1.5) {
          spawnPathogen(this.x + random(-1,1), this.y + random(-1,1), 30, 0.5);
          this.spawnTimer = 0;
          this.sizeMult -= 0.2; // La Reina s'encongeix per crear súbdits
        }
        
        // Consum passiu d'energia
        this.sizeMult -= 0.002;
        if (this.nutrients > 2) { this.sizeMult += 0.5; this.nutrients = 0; }
        if (this.sizeMult > 8.5) this.isShell = true;
        
      } else {
        // Lògica de Súbdit: Caça o porta menjar a la Reina
        let queen = pathogens.find(p => p.isSettled);
        if (this.nutrients > 2 && queen && this !== queen) {
          this.goTo(queen.x, queen.y, 0.08);
          if (dist(this.x, this.y, queen.x, queen.y) < 1.5) {
            queen.nutrients += this.nutrients;
            this.nutrients = 0;
          }
        } else {
          this.huntFood();
        }
      }
      this.health = min(this.health + 0.05, 100);
    },

    huntFood: function() {
      let closestFood = null; let minDist = 15; 
      for (let i = -12; i <= 12; i++) {
        for (let j = -12; j <= 12; j++) {
          let cx = (floor(this.x) + i + cols) % cols;
          let cy = (floor(this.y) + j + rows) % rows;
          if (cells[cx][cy] == 1) {
            let d = dist(this.x, this.y, cx, cy);
            if (d < minDist) { minDist = d; closestFood = {x: cx, y: cy}; }
          }
        }
      }
      if (closestFood) {
        this.goTo(closestFood.x, closestFood.y, 0.18);
        if (minDist < 1.2) {
          cells[closestFood.x][closestFood.y] = 0;
          this.nutrients++;
          this.sizeMult += 0.05; 
        }
      } else {
        this.angle += random(-0.1, 0.1);
        this.x = (this.x + cos(this.angle) * 0.5 + cols) % cols;
        this.y = (this.y + sin(this.angle) * 0.5 + rows) % rows;
      }
    },

    goTo: function(tx, ty, speed) {
      let dx = tx - this.x; let dy = ty - this.y;
      if (abs(dx) > cols/2) dx = -Math.sign(dx) * (cols - abs(dx));
      if (abs(dy) > rows/2) dy = -Math.sign(dy) * (rows - abs(dy));
      this.x = (this.x + dx * speed + cols) % cols;
      this.y = (this.y + dy * speed + rows) % rows;
    },

    attackLeukocytes: function(list, alert) {
      for (let l of list) {
        let d = dist(this.x, this.y, l.pos.x, l.pos.y);
        if (d < this.sizeMult + 1) {
          l.health -= (alert ? 0.6 : 1.5);
          this.nutrients += 0.1;
        }
      }
    },

    display: function() {
      push(); translate(this.x * resolution, this.y * resolution);
      if (this.isSettled) {
        let alpha = this.stealthTimer > 0 ? 100 : 255;
        fill(100, 0, 50, alpha); stroke(200, 0, 100, alpha); strokeWeight(3);
        ellipse(0, 0, resolution * this.sizeMult);
        if (this.stealthTimer > 0) {
          noFill(); stroke(0, 255, 255, 150); 
          arc(0, 0, resolution * this.sizeMult + 8, resolution * this.sizeMult + 8, 0, map(this.stealthTimer, 0, 300, 0, TWO_PI));
        }
      } else {
        fill(255, 50, 50); noStroke();
        ellipse(0, 0, resolution * this.sizeMult);
      }
      pop();
    }
  });
}

// --- GLÒBULS BLANCS ---
class Leukocyte {
  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = createVector(random(-1, 1), random(-1, 1));
    this.health = 75;
  }

  hunt(targets, alert) {
    // Els glòbuls ignoren Reines en mode Stealth
    let active = targets.filter(t => !t.isShell && (t.stealthTimer <= 0 || !t.isSettled));
    
    let searchRadius = alert ? 25 : 8;
    let currentSpeed = alert ? 0.3 : 0.08;
    
    let closest = null; let minDist = searchRadius;
    for (let p of active) {
      let d = dist(this.pos.x, this.pos.y, p.x, p.y);
      let weight = p.isSettled ? 0.5 : 1.0; 
      if (d * weight < minDist) { minDist = d * weight; closest = p; }
    }

    if (closest) {
      let force = p5.Vector.sub(createVector(closest.x, closest.y), this.pos);
      if (force.mag() < 1.2) {
        closest.health -= (alert ? 5.0 : 1.2);
        this.health -= (closest.isSettled ? 0 : 0.5); 
      } else {
        force.normalize().mult(currentSpeed); this.vel.add(force).limit(alert ? 0.6 : 0.18);
      }
    }
    this.pos.add(this.vel);
    this.pos.x = (this.pos.x + cols) % cols; this.pos.y = (this.pos.y + rows) % rows;
  }

  display(alert) {
    push(); translate(this.pos.x * resolution, this.pos.y * resolution);
    if (alert) { fill(255, 255, 150); stroke(255); strokeWeight(2); } 
    else { fill(100, 255, 255, 180); noStroke(); }
    ellipse(0, 0, resolution * 1.5);
    pop();
  }
}

// --- CONWAY LIFE & UTILS ---
function updateConwayLife() {
  let next = [];
  for (let i = 0; i < cols; i++) {
    next[i] = [];
    for (let j = 0; j < rows; j++) {
      let n = countNeighbors(cells, i, j);
      if (cells[i][j] == 0 && n == 3) next[i][j] = 1;
      else if (cells[i][j] == 1 && (n == 2 || n == 3)) next[i][j] = 1;
      else next[i][j] = 0;
      if (next[i][j] == 1) trail[i][j] = 255; else trail[i][j] = max(0, trail[i][j] - 15);
    }
  }
  cells = next;
}

function countNeighbors(grid, x, y) {
  let sum = 0;
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      sum += grid[(x+i+cols)%cols][(y+j+rows)%rows];
    }
  }
  return sum - grid[x][y];
}

function injectLifeArea(x, y, radius) {
  for (let i = -radius; i <= radius; i++) {
    for (let j = -radius; j <= radius; j++) {
      if ((i + j) % 2 == 0 && random(1) < 0.6) {
        let cx = (floor(x)+i+cols)%cols;
        let cy = (floor(y)+j+rows)%rows;
        cells[cx][cy] = 1;
      }
    }
  }
}

function checkImmuneGenesis(alert) {
  let limit = alert ? 14 : 6;
  if (frameCount % (alert ? 40 : 120) == 0 && leukocytes.length < limit) {
    for (let i = 2; i < cols-2; i++) {
      for (let j = 2; j < rows-2; j++) {
        if (cells[i][j] && cells[i+1][j] && cells[i][j+1]) {
           leukocytes.push(new Leukocyte(i, j));
           cells[i][j]=0; return;
        }
      }
    }
  }
}

function hatchPathogen(p) {
  for (let i = 0; i < 10; i++) spawnPathogen(p.x+random(-3,3), p.y+random(-3,3), 40, 0.6);
}

function drawBiosphere() {
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      if (trail[i][j] > 10) {
        fill(0, 180, 80, trail[i][j] * 0.1); noStroke();
        rect(i * resolution, j * resolution, resolution, resolution);
      }
      if (cells[i][j] == 1) {
        fill(220, 255, 240); rect(i * resolution+2, j * resolution+2, resolution-4, resolution-4);
      }
    }
  }
}

function createGameHUD() {
  let menu = createDiv('<strong>BIOLAB TERMINAL</strong>');
  menu.style('position', 'absolute'); menu.style('top', '20px'); menu.style('left', '20px');
  menu.style('width', '180px'); menu.style('background', 'rgba(0,10,5,0.95)');
  menu.style('border', '2px solid #00ff96'); menu.style('padding', '15px');
  menu.style('color', '#00ff96'); menu.style('font-family', 'monospace');

  // Accions de simulació
  createButton('INJECT PATHOGEN').parent(menu).style('width', '100%').style('margin-bottom', '8px').mousePressed(() => spawnPathogen(random(cols), random(rows), 40, 0.5));
  createButton('INJECT BIOMASS').parent(menu).style('width', '100%').style('margin-bottom', '20px').mousePressed(() => injectLifeArea(random(cols), random(rows), 10));

  // Botons de sistema
  let btnR = createButton('RESET SYSTEM');
  btnR.parent(menu); btnR.style('width', '100%'); btnR.style('margin-bottom', '8px'); btnR.style('background', '#220000'); btnR.style('color', '#ff4444');
  btnR.mousePressed(() => initSimulation());

  let btnExit = createButton('PROJECT SELECTION');
  btnExit.parent(menu); btnExit.style('width', '100%'); btnExit.style('background', '#333'); btnExit.style('color', '#fff');
  btnExit.mousePressed(() => {
    isShuttingDown = true;
    setTimeout(() => { window.location.href = '../index.html'; }, 500);
  });
}

function drawHUDCanvas(alert) {
  fill(alert ? 255 : 0, 255, 150); textSize(12); textFont('monospace');
  text("BIO-THREAT: " + floor(threatLevel), 215, 35);
  text("STATUS: " + (alert ? "CRITICAL ALERT" : "NOMINAL"), 215, 55);
}

function windowResized() { resizeCanvas(windowWidth, windowHeight); initSimulation(); }