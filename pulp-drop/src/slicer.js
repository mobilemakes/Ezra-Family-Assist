// Plane slicing of closed, (near-)convex triangle meshes.
// Mesh data: { p: positions[9/tri], n: normals[9/tri], f: fruit-space pos[9/tri], m: material[1/tri] }
// material 0 = skin, 1 = flesh (cut faces).
import * as THREE from 'three';

const EPS = 1e-6;

export const emptyData = () => ({ p: [], n: [], f: [], m: [] });

export function geometryToData(geo, fposOf, mat = 0) {
  const P = geo.attributes.position, N = geo.attributes.normal;
  const d = emptyData();
  for (let i = 0; i < P.count; i++) {
    d.p.push(P.getX(i), P.getY(i), P.getZ(i));
    d.n.push(N.getX(i), N.getY(i), N.getZ(i));
    d.f.push(...fposOf(i));
    if (i % 3 === 0) d.m.push(mat);
  }
  return d;
}

function vert(src, t, k) {
  const i = t * 9 + k * 3;
  return [src.p[i], src.p[i + 1], src.p[i + 2], src.n[i], src.n[i + 1], src.n[i + 2], src.f[i], src.f[i + 1], src.f[i + 2]];
}

function lerpV(a, b, t) {
  const r = new Array(9);
  for (let i = 0; i < 9; i++) r[i] = a[i] + (b[i] - a[i]) * t;
  const l = Math.hypot(r[3], r[4], r[5]) || 1;
  r[3] /= l; r[4] /= l; r[5] /= l;
  return r;
}

function pushTri(dst, a, b, c, m) {
  dst.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  dst.n.push(a[3], a[4], a[5], b[3], b[4], b[5], c[3], c[4], c[5]);
  dst.f.push(a[6], a[7], a[8], b[6], b[7], b[8], c[6], c[7], c[8]);
  dst.m.push(m);
}

function copyTri(src, t, dst) {
  const i = t * 9;
  for (let k = 0; k < 9; k++) { dst.p.push(src.p[i + k]); dst.n.push(src.n[i + k]); dst.f.push(src.f[i + k]); }
  dst.m.push(src.m[t]);
}

function clipTri(v, dist, s, dst, m, cap) {
  const out = [];
  for (let i = 0; i < 3; i++) {
    const j = (i + 2) % 3;
    const cur = v[i], prv = v[j];
    const dc = s * dist[i], dp = s * dist[j];
    if (dc >= 0) {
      if (dp < 0) { const x = lerpV(prv, cur, dp / (dp - dc)); out.push(x); cap && cap.push(x); }
      out.push(cur);
      if (cap && Math.abs(dc) <= EPS) cap.push(cur);
    } else if (dp >= 0) {
      const x = lerpV(prv, cur, dp / (dp - dc)); out.push(x); cap && cap.push(x);
    }
  }
  for (let j = 1; j + 1 < out.length; j++) pushTri(dst, out[0], out[j], out[j + 1], m);
}

// Slice by plane n·x + d = 0. Returns { a, b, capCenter } (a: n·x+d >= 0) or null if the plane misses.
export function sliceData(src, nx, ny, nz, d) {
  const A = emptyData(), B = emptyData(), cap = [];
  const tris = src.m.length;
  const dist = [0, 0, 0];
  for (let t = 0; t < tris; t++) {
    const o = t * 9;
    let pos = 0, neg = 0;
    for (let k = 0; k < 3; k++) {
      const i = o + k * 3;
      const s = nx * src.p[i] + ny * src.p[i + 1] + nz * src.p[i + 2] + d;
      dist[k] = s;
      if (s > EPS) pos++; else if (s < -EPS) neg++;
    }
    if (neg === 0 && pos === 3) { copyTri(src, t, A); continue; }
    if (pos === 0 && neg === 3) { copyTri(src, t, B); continue; }
    const v = [vert(src, t, 0), vert(src, t, 1), vert(src, t, 2)];
    if (neg === 0) { copyTri(src, t, A); for (let k = 0; k < 3; k++) if (Math.abs(dist[k]) <= EPS) cap.push(v[k]); continue; }
    if (pos === 0) { copyTri(src, t, B); for (let k = 0; k < 3; k++) if (Math.abs(dist[k]) <= EPS) cap.push(v[k]); continue; }
    clipTri(v, dist, 1, A, src.m[t], cap);
    clipTri(v, dist, -1, B, src.m[t], null);
  }
  if (!A.m.length || !B.m.length) return null;

  // Dedupe cap points.
  const seen = new Map(), pts = [];
  for (const q of cap) {
    const key = Math.round(q[0] * 1e4) + ',' + Math.round(q[1] * 1e4) + ',' + Math.round(q[2] * 1e4);
    if (!seen.has(key)) { seen.set(key, 1); pts.push(q); }
  }
  if (pts.length < 3) return null;

  const c = new Array(9).fill(0);
  for (const q of pts) for (let i = 0; i < 9; i++) c[i] += q[i];
  for (let i = 0; i < 9; i++) c[i] /= pts.length;

  const n = new THREE.Vector3(nx, ny, nz).normalize();
  const u = Math.abs(n.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  u.sub(n.clone().multiplyScalar(u.dot(n))).normalize();
  const w = new THREE.Vector3().crossVectors(n, u);
  const ang = (q) => {
    const x = q[0] - c[0], y = q[1] - c[1], z = q[2] - c[2];
    return Math.atan2(x * w.x + y * w.y + z * w.z, x * u.x + y * u.y + z * u.z);
  };
  pts.sort((p1, p2) => ang(p1) - ang(p2));

  const withN = (q, s) => [q[0], q[1], q[2], s * n.x, s * n.y, s * n.z, q[6], q[7], q[8]];
  const cA = withN(c, -1), cB = withN(c, 1);
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i], p2 = pts[(i + 1) % pts.length];
    pushTri(A, cA, withN(p2, -1), withN(p1, -1), 1);
    pushTri(B, cB, withN(p1, 1), withN(p2, 1), 1);
  }
  return { a: A, b: B, capCenter: [c[0], c[1], c[2]] };
}

export function volumeCentroid(d) {
  let V = 0, cx = 0, cy = 0, cz = 0;
  const P = d.p;
  for (let i = 0; i < P.length; i += 9) {
    const ax = P[i], ay = P[i + 1], az = P[i + 2];
    const bx = P[i + 3], by = P[i + 4], bz = P[i + 5];
    const qx = P[i + 6], qy = P[i + 7], qz = P[i + 8];
    const v = (ax * (by * qz - bz * qy) - ay * (bx * qz - bz * qx) + az * (bx * qy - by * qx)) / 6;
    V += v;
    cx += v * (ax + bx + qx) / 4; cy += v * (ay + by + qy) / 4; cz += v * (az + bz + qz) / 4;
  }
  if (Math.abs(V) < 1e-12) return { V: 0, c: [0, 0, 0] };
  return { V, c: [cx / V, cy / V, cz / V] };
}

export function translateData(d, x, y, z) {
  for (let i = 0; i < d.p.length; i += 3) { d.p[i] += x; d.p[i + 1] += y; d.p[i + 2] += z; }
}

export function dataToGeometry(d) {
  const tris = d.m.length;
  const order = [];
  for (let t = 0; t < tris; t++) if (d.m[t] === 0) order.push(t);
  const skinCount = order.length;
  for (let t = 0; t < tris; t++) if (d.m[t] !== 0) order.push(t);
  const P = new Float32Array(tris * 9), N = new Float32Array(tris * 9), F = new Float32Array(tris * 9);
  order.forEach((t, j) => {
    for (let k = 0; k < 9; k++) { P[j * 9 + k] = d.p[t * 9 + k]; N[j * 9 + k] = d.n[t * 9 + k]; F[j * 9 + k] = d.f[t * 9 + k]; }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('fpos', new THREE.BufferAttribute(F, 3));
  g.addGroup(0, skinCount * 3, 0);
  g.addGroup(skinCount * 3, (tris - skinCount) * 3, 1);
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

// Points for a convex-hull collider, capped in count.
export function hullPoints(d, max = 360) {
  const seen = new Set(), pts = [];
  for (let i = 0; i < d.p.length; i += 3) {
    const key = Math.round(d.p[i] * 500) + ',' + Math.round(d.p[i + 1] * 500) + ',' + Math.round(d.p[i + 2] * 500);
    if (!seen.has(key)) { seen.add(key); pts.push(d.p[i], d.p[i + 1], d.p[i + 2]); }
  }
  const count = pts.length / 3;
  if (count <= max) return new Float32Array(pts);
  const stride = count / max, out = [];
  for (let k = 0; k < max; k++) { const i = Math.floor(k * stride) * 3; out.push(pts[i], pts[i + 1], pts[i + 2]); }
  return new Float32Array(out);
}

// Size of the piece along its thinnest axis-ish (for "tiny crumb" handling).
export function extent(d) {
  let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < d.p.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], d.p[i + k]); mx[k] = Math.max(mx[k], d.p[i + k]); }
  return [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]];
}
