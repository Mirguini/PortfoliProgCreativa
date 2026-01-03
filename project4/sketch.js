let ball;
let trail = [];
let walls = [];
let goal;
let levelCount = 1;
let sensorStarted = false; // Control de permisos per a mòbil

function setup() {
  createCanvas(windowWidth, windowHeight);
  ball = new Ball();
  generarNivell();
  colorMode(HSB, 360, 255, 255, 255);
  textFont('Courier New');
}

function draw() {
  background(230, 50, 20, 40);

  // PANTALLA D'INICI PER A MÒBIL (OBLIGATÒRIA PER A PERMISOS)
  if (!sensorStarted) {
    drawStartScreen();
    return;
  }

  // LÒGICA DE MOVIMENT
  let gravityX, gravityY;
  
  // Si hi ha sensor de moviment (Mòbil HTTPS)
  if (abs(rotationX) > 0.1 || abs(rotationY) > 0.1) {
    gravityX = map(rotationY, -25, 25, -1.8, 1.8);
    gravityY = map(rotationX, -25, 25, -1.8, 1.8);
  } else {
    // Mode seguretat (Ratolí/Mac)
    gravityX = map(mouseX, 0, width, -1.5, 1.5);
    gravityY = map(mouseY, 0, height, -1.5, 1.5);
  }

  ball.applyForce(gravityX, gravityY);

  // DIBUIXAR ELEMENTS
  drawTrail();
  drawGoal();
  for (let w of walls) {
    w.display();
    ball.checkCollision(w);
  }

  ball.update();
  ball.display();
  drawUI();
}

function drawStartScreen() {
  fill(0, 0, 255);
  textAlign(CENTER, CENTER);
  textSize(24);
  text("PROJECTE 4: GRAVITY MAZE", width / 2, height / 2 - 40);
  textSize(16);
  fill(0, 0, 200);
  text("CLICA AQUÍ PER ACTIVAR EL SENSOR\nI COMENÇAR A JUGAR", width / 2, height / 2 + 20);
}

function generarNivell() {
  walls = [];
  trail = [];
  let numWalls = floor(random(5, 9));
  
  for (let i = 0; i < numWalls; i++) {
    let w, h;
    if (random() > 0.5) { w = 20; h = random(100, 250); } 
    else { w = random(100, 250); h = 20; }
    
    // Evitem que les parets surtin on neix la bola (zona 0,0)
    let x = random(width * 0.2, width - 100);
    let y = random(height * 0.2, height - 100);
    walls.push(new Wall(x, y, w, h));
  }
  
  // Meta en un quadrant diferent a l'inici
  goal = createVector(random(width * 0.6, width - 50), random(height * 0.6, height - 50));
}

function drawTrail() {
  noFill();
  strokeWeight(6);
  for (let i = 0; i < trail.length - 1; i++) {
    let p1 = trail[i];
    let p2 = trail[i+1];
    let alpha = map(i, 0, trail.length, 0, 200);
    stroke(p1.c, 200, 255, alpha);
    line(p1.x, p1.y, p2.x, p2.y);
  }
}

function drawGoal() {
  fill(50, 200, 255, 150);
  ellipse(goal.x, goal.y, 60 + sin(frameCount * 0.1) * 15);
  fill(0, 0, 255);
  textSize(14);
  text("META", goal.x, goal.y);
}

function drawUI() {
  // Botó de menú
  push();
  let hover = mouseX > 20 && mouseX < 120 && mouseY > 20 && mouseY < 60;
  fill(200, 100, 50, hover ? 255 : 180);
  rect(20, 20, 100, 40, 5);
  fill(0, 0, 255);
  textAlign(CENTER, CENTER);
  text("← MENU", 70, 40);
  pop();

  // Info Nivell
  fill(0, 0, 255);
  textAlign(RIGHT);
  text("NIVELL: " + levelCount, width - 40, 40);
}

function mousePressed() {
  // 1. Activar sensors (Molt important per a mòbil)
  if (!sensorStarted) {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission()
        .then(response => {
          if (response == 'granted') {
            sensorStarted = true;
          }
        })
        .catch(console.error);
    } else {
      // Per a dispositius que no necessiten permís explícit
      sensorStarted = true;
    }
  }

  // 2. Botó de menú
  if (mouseX > 20 && mouseX < 120 && mouseY > 20 && mouseY < 60) {
    window.location.href = "../index.html"; 
  }
}

class Ball {
  constructor() {
    this.reset();
    this.r = 15;
    this.hue = 0;
  }
  reset() {
    this.pos = createVector(40, 40); // Inici fix a la cantonada
    this.vel = createVector(0, 0);
    this.acc = createVector(0, 0);
  }
  applyForce(x, y) { this.acc.add(x, y); }
  update() {
    this.vel.add(this.acc);
    this.vel.mult(0.96); 
    this.pos.add(this.vel);
    this.acc.mult(0);
    this.hue = (this.hue + 2) % 360;
    trail.push({x: this.pos.x, y: this.pos.y, c: this.hue});
    if (trail.length > 35) trail.shift();

    if (this.pos.x < this.r || this.pos.x > width - this.r) this.vel.x *= -0.7;
    if (this.pos.y < this.r || this.pos.y > height - this.r) this.vel.y *= -0.7;
    this.pos.x = constrain(this.pos.x, this.r, width - this.r);
    this.pos.y = constrain(this.pos.y, this.r, height - this.r);

    if (dist(this.pos.x, this.pos.y, goal.x, goal.y) < 35) {
      levelCount++;
      this.reset();
      generarNivell();
    }
  }
  display() {
    fill(0, 0, 255);
    ellipse(this.pos.x, this.pos.y, this.r * 2);
  }
  checkCollision(wall) {
    if (this.pos.x + this.r > wall.x && this.pos.x - this.r < wall.x + wall.w &&
        this.pos.y + this.r > wall.y && this.pos.y - this.r < wall.y + wall.h) {
      this.vel.mult(-0.8);
      this.pos.add(this.vel);
    }
  }
}

class Wall {
  constructor(x, y, w, h) {
    this.x = x; this.y = y; this.w = w; this.h = h;
    this.c = random(180, 260);
  }
  display() {
    fill(this.c, 120, 120);
    rect(this.x, this.y, this.w, this.h, 10);
  }
}

function windowResized() { resizeCanvas(windowWidth, windowHeight); }