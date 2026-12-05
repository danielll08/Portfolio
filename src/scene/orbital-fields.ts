import * as THREE from 'three';
import { auroraIntroPalette as palette } from '../content/intro-sequence';

export interface SignalField {
  group: THREE.Group;
  update(time: number): void;
}

function circle(radius: number, opacity: number, color: string = palette.signal) {
  const points = Array.from({ length: 96 }, (_, index) => {
    const angle = index * Math.PI / 48;
    return new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
  });
  return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
}

export function makeBlueprint(): SignalField {
  const group = new THREE.Group();
  const assembly = new THREE.Group();
  const frameMaterial = new THREE.LineBasicMaterial({ color: palette.ice, transparent: true, opacity: 0.58 });
  const ringMaterial = new THREE.MeshBasicMaterial({ color: palette.steel, transparent: true, opacity: 0.14, wireframe: true });

  for (let layer = -2; layer <= 2; layer += 1) {
    const side = 2.6 - Math.abs(layer) * 0.34;
    const box = new THREE.BoxGeometry(side, side, 0.11);
    const board = new THREE.LineSegments(new THREE.EdgesGeometry(box), frameMaterial);
    box.dispose();
    board.position.z = layer * 0.42;
    board.rotation.z = layer * 0.14;
    assembly.add(board);
    const core = new THREE.Mesh(new THREE.TorusGeometry(side * 0.31, 0.065, 6, 32), ringMaterial);
    core.position.z = board.position.z;
    assembly.add(core);
  }

  const core = new THREE.IcosahedronGeometry(0.49, 1);
  const lens = new THREE.Mesh(core, new THREE.MeshPhongMaterial({
    color: palette.steel,
    emissive: palette.panel2,
    shininess: 86,
    flatShading: true,
  }));
  assembly.add(lens, new THREE.LineSegments(new THREE.EdgesGeometry(core, 19), frameMaterial));
  group.add(new THREE.AmbientLight(palette.ice, 0.72));
  const key = new THREE.DirectionalLight(palette.signal, 2.1);
  key.position.set(-2, 2, 5);
  group.add(key);
  const rim = new THREE.DirectionalLight(palette.steel, 1.7);
  rim.position.set(2, -2, -3);
  group.add(rim);

  const orbital = new THREE.Group();
  const orbitalMaterial = new THREE.MeshBasicMaterial({ color: palette.signal, transparent: true, opacity: 0.18, wireframe: true });
  const satelliteMaterial = new THREE.MeshBasicMaterial({ color: palette.steel });
  for (const [index, radius] of [1.08, 1.34, 1.62].entries()) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.014, 5, 96), orbitalMaterial);
    ring.rotation.set(Math.PI / 2.25 + index * 0.21, 0.28 - index * 0.16, index * 0.72);
    orbital.add(ring);
  }
  for (let index = 0; index < 5; index += 1) {
    const angle = index * Math.PI * 0.4;
    const satellite = new THREE.Mesh(new THREE.IcosahedronGeometry(index % 2 ? 0.052 : 0.071, 1), satelliteMaterial);
    satellite.position.set(Math.cos(angle) * 1.48, Math.sin(angle) * 0.55, Math.sin(angle) * 0.82);
    orbital.add(satellite);
  }
  assembly.add(orbital);
  group.add(assembly);

  const scope = new THREE.Group();
  for (const radius of [1.82, 1.96, 2.19, 2.43, 2.55]) scope.add(circle(radius, 0.24));
  const ticks: THREE.Vector3[] = [];
  for (let index = 0; index < 84; index += 1) {
    const angle = index * Math.PI / 42;
    const tick = index % 7 === 0 ? 0.15 : 0.055;
    ticks.push(new THREE.Vector3(Math.cos(angle) * 2.26, Math.sin(angle) * 2.26, 0));
    ticks.push(new THREE.Vector3(Math.cos(angle) * (2.26 + tick), Math.sin(angle) * (2.26 + tick), 0));
  }
  const crosshairs = [
    new THREE.Vector3(-2.72, 0, 0), new THREE.Vector3(2.72, 0, 0),
    new THREE.Vector3(0, -2.72, 0), new THREE.Vector3(0, 2.72, 0),
  ];
  const reference = new THREE.LineBasicMaterial({ color: palette.steel, transparent: true, opacity: .26 });
  scope.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ticks), frameMaterial));
  scope.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(crosshairs), reference));
  const scan = new THREE.Line(new THREE.BufferGeometry().setFromPoints(
    [new THREE.Vector3(.64, 0, 0), new THREE.Vector3(2.53, 0, 0)],
  ), frameMaterial);
  scope.add(scan);
  scope.position.z = -0.9;
  group.add(scope);

  const dust = new Float32Array(165 * 3);
  for (let index = 0; index < dust.length / 3; index += 1) {
    dust[index * 3] = Math.sin(index * 23.71) * 6.9;
    dust[index * 3 + 1] = Math.cos(index * 15.91) * 3.7;
    dust[index * 3 + 2] = Math.sin(index * 7.13) * 4.4 - 2;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const particles = new THREE.Points(geometry,
    new THREE.PointsMaterial({ color: palette.steel, size: 0.043, opacity: 0.55, transparent: true }));
  group.add(particles);

  return {
    group,
    update(time) {
      assembly.rotation.set(-0.6 + Math.sin(time * 0.6) * 0.19, time * 0.36, Math.sin(time * 0.4) * 0.16);
      orbital.rotation.z = time * 0.24;
      scan.rotation.z = time * .87 - Math.PI / 2;
      particles.rotation.z = time * 0.035;
    },
  };
}

export function makeFlow(): SignalField {
  const group = new THREE.Group();
  const points = [
    new THREE.Vector3(-4.6, 1.18, 0),
    new THREE.Vector3(-4.6, -1.18, 0),
    new THREE.Vector3(-1.55, 0, 0),
    new THREE.Vector3(1.55, 1.24, 0),
    new THREE.Vector3(1.55, -1.24, 0),
    new THREE.Vector3(4.6, 0, 0),
  ];
  const connections = [[0, 2], [1, 2], [2, 3], [2, 4], [3, 5], [4, 5]];
  const signalGeometry = new THREE.IcosahedronGeometry(0.075, 1);
  const signalMaterial = new THREE.MeshBasicMaterial({ color: palette.ice });
  const lineMaterial = new THREE.LineBasicMaterial({ color: palette.signal, transparent: true, opacity: 0.55 });
  const signals = connections.map(([start, end], index) => {
    const from = points[start];
    const to = points[end];
    const middle = (from.x + to.x) / 2;
    const curve = new THREE.CubicBezierCurve3(from,
      new THREE.Vector3(middle, from.y, -0.58),
      new THREE.Vector3(middle, to.y, -0.58),
      to);
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(70)), lineMaterial));
    const dot = new THREE.Mesh(signalGeometry, signalMaterial);
    group.add(dot);
    return { curve, dot, phase: index * 0.18 };
  });

  const cores = points.map((point, index) => {
    const terminal = index === points.length - 1;
    const radius = terminal || index === 2 ? 0.16 : 0.10;
    const color = terminal ? palette.steel : palette.signal;
    const node = new THREE.Group();
    node.position.copy(point);
    for (const scale of [1.45, 1.85, 2.6]) node.add(circle(radius * scale, 0.48 / scale, color));
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(radius, 1), new THREE.MeshBasicMaterial({ color }));
    node.add(core);
    group.add(node);
    return core;
  });

  const baseMaterial = new THREE.LineBasicMaterial({ color: palette.steel, transparent: true, opacity: .42 });
  const casingMaterial = new THREE.MeshBasicMaterial({
    color: palette.panel2, transparent: true, opacity: .77, depthWrite: false,
  });
  const stations = [-4.6, -0.4, 4.6].map((position, index) => {
    const frame = new THREE.Group();
    frame.position.set(position, 0, -0.79);
    const housing = new THREE.BoxGeometry(index === 1 ? 3.14 : 1.94, 3.24, .44);
    const casing = new THREE.Mesh(housing, casingMaterial);
    frame.add(casing, new THREE.LineSegments(new THREE.EdgesGeometry(housing), baseMaterial));
    const plate = new THREE.LineSegments(new THREE.EdgesGeometry(housing), baseMaterial);
    plate.position.z = -.24;
    plate.scale.set(1.05, 1.06, .1);
    frame.add(plate);
    group.add(frame);
    return frame;
  });
  const base = new THREE.GridHelper(16, 24, palette.signalDim, palette.panel2);
  base.position.set(0, -1.86, 0);
  group.add(base);

  const scales = [8.4, 3.45, 2.8];
  let seed = 189533;
  const dust = Float32Array.from({ length: 570 }, (_, index) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed / 0xffffffff * 2 - 1) * scales[index % 3];
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const particles = new THREE.Points(geometry,
    new THREE.PointsMaterial({ color: palette.steel, size: 0.029, opacity: 0.48, transparent: true }));
  group.add(particles);

  return {
    group,
    update(time) {
      particles.rotation.z = time * 0.018;
      for (const [index, frame] of stations.entries()) {
        frame.position.z = -.79 + Math.sin(time * 1.15 - index * .9) * .13;
      }
      for (const [index, core] of cores.entries()) {
        core.rotation.set(time * 0.5, time * 0.75, 0);
        core.scale.setScalar(1 + Math.cos(time * 1.9 + index) * 0.15);
      }
      for (const signal of signals) {
        signal.curve.getPoint((time * 0.55 + signal.phase) % 1, signal.dot.position);
      }
    },
  };
}
