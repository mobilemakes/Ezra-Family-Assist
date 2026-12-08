// Juice droplets (instanced) and the 2D swipe trail.
import * as THREE from 'three';

export class Droplets {
  constructor(scene, max = 900) {
    this.max = max;
    const geo = new THREE.IcosahedronGeometry(1, 0);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0 });
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
    this.p = []; // {x,y,z,vx,vy,vz,life,size,color}
    this.m = new THREE.Matrix4();
    this.q = new THREE.Quaternion();
    this.s = new THREE.Vector3();
    this.v = new THREE.Vector3();
    this.floorY = -10;
  }
  burst(pos, color, count, { speed = 4, up = 2, dir = null, size = 0.06 } = {}) {
    const c = new THREE.Color(color);
    for (let i = 0; i < count; i++) {
      if (this.p.length >= this.max) this.p.shift();
      const a = Math.random() * Math.PI * 2, b = Math.acos(Math.random() * 2 - 1);
      let vx = Math.sin(b) * Math.cos(a) * speed * Math.random();
      let vy = Math.cos(b) * speed * Math.random() + up;
      let vz = Math.sin(b) * Math.sin(a) * speed * Math.random();
      if (dir) { const k = (Math.random() < 0.5 ? -1 : 1) * speed * (0.5 + Math.random()); vx += dir.x * k; vy += dir.y * k; vz += dir.z * k; }
      const shade = 0.75 + Math.random() * 0.4;
      this.p.push({ x: pos.x, y: pos.y, z: pos.z, vx, vy, vz, life: 0.6 + Math.random() * 0.8,
        size: size * (0.5 + Math.random()), color: c.clone().multiplyScalar(shade) });
    }
  }
  update(dt) {
    const g = -16;
    let n = 0;
    for (let i = this.p.length - 1; i >= 0; i--) {
      const d = this.p[i];
      d.life -= dt;
      d.vy += g * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      if (d.y < this.floorY) { d.y = this.floorY; d.vy *= -0.2; d.vx *= 0.5; d.vz *= 0.5; }
      if (d.life <= 0) { this.p.splice(i, 1); }
    }
    for (const d of this.p) {
      const sc = d.size * Math.min(1, d.life * 3);
      this.s.set(sc, sc, sc);
      this.m.compose(this.v.set(d.x, d.y, d.z), this.q, this.s);
      this.mesh.setMatrixAt(n, this.m);
      this.mesh.setColorAt(n, d.color);
      n++;
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  clear() { this.p.length = 0; this.mesh.count = 0; }
}

export class Trail {
  constructor(canvas) {
    this.c = canvas; this.g = canvas.getContext('2d');
    this.pts = []; this.dpr = 1;
  }
  resize(w, h, dpr) {
    this.dpr = dpr; this.c.width = w * dpr; this.c.height = h * dpr;
    this.c.style.width = w + 'px'; this.c.style.height = h + 'px';
  }
  add(x, y) { this.pts.push({ x, y, t: performance.now() }); }
  draw() {
    const g = this.g, now = performance.now();
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, this.c.width, this.c.height);
    this.pts = this.pts.filter((p) => now - p.t < 220);
    if (this.pts.length < 2) return;
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 1; i < this.pts.length; i++) {
        const a = this.pts[i - 1], b = this.pts[i];
        const k = 1 - (now - b.t) / 220;
        g.strokeStyle = pass === 0 ? `rgba(255,200,90,${0.35 * k})` : `rgba(255,255,255,${0.95 * k})`;
        g.lineWidth = (pass === 0 ? 16 : 5) * k + 1;
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      }
    }
  }
}
