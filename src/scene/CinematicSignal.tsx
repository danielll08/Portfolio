import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface SignalField {
  group: THREE.Group;
  update(time: number): void;
}

function circle(radius: number, opacity: number, color = 0x52ff9a) {
  const points = Array.from({ length: 96 }, (_, index) => {
    const angle = index * Math.PI / 48;
    return new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
  });
  return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
}

function makeBlueprint(): SignalField {
  const group = new THREE.Group();
  const assembly = new THREE.Group();
  const frameMaterial = new THREE.LineBasicMaterial({ color: 0x68eba7, transparent: true, opacity: 0.58 });
  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0x3e9d77, transparent: true, opacity: 0.14, wireframe: true });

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

  const core = new THREE.IcosahedronGeometry(0.56, 1);
  assembly.add(new THREE.LineSegments(new THREE.WireframeGeometry(core), frameMaterial));
  core.dispose();

  const orbital = new THREE.Group();
  const orbitalMaterial = new THREE.MeshBasicMaterial({ color: 0x8fffc0, transparent: true, opacity: 0.18, wireframe: true });
  const satelliteMaterial = new THREE.MeshBasicMaterial({ color: 0xb8f26f });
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
  scope.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ticks), frameMaterial));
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
    new THREE.PointsMaterial({ color: 0x54ed9b, size: 0.043, opacity: 0.55, transparent: true }));
  group.add(particles);

  return {
    group,
    update(time) {
      assembly.rotation.set(-0.6 + Math.sin(time * 0.6) * 0.19, time * 0.36, Math.sin(time * 0.4) * 0.16);
      orbital.rotation.z = time * 0.24;
      scope.rotation.z = time * -0.06;
      particles.rotation.z = time * 0.035;
    },
  };
}

function makeFlow(): SignalField {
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
  const signalMaterial = new THREE.MeshBasicMaterial({ color: 0xbaffcf });
  const lineMaterial = new THREE.LineBasicMaterial({ color: 0x40ed92, transparent: true, opacity: 0.55 });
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
    const color = terminal ? 0xb8f26f : 0x52ff9a;
    const node = new THREE.Group();
    node.position.copy(point);
    for (const scale of [1.45, 1.85, 2.6]) node.add(circle(radius * scale, 0.48 / scale, color));
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(radius, 1), new THREE.MeshBasicMaterial({ color }));
    node.add(core);
    group.add(node);
    return core;
  });

  const orbitalLanes = new THREE.Group();
  for (const [index, radius] of [1.9, 2.55, 3.2].entries()) {
    const lane = circle(radius, 0.18 - index * 0.025, index === 1 ? 0xb8f26f : 0x52ff9a);
    lane.position.set(index - 1, 0, -0.72 - index * 0.18);
    lane.rotation.set(0.74 + index * 0.12, 0.18 - index * 0.09, -0.18 + index * 0.24);
    orbitalLanes.add(lane);
  }
  group.add(orbitalLanes);

  const scales = [8.4, 3.45, 2.8];
  let seed = 189533;
  const dust = Float32Array.from({ length: 570 }, (_, index) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed / 0xffffffff * 2 - 1) * scales[index % 3];
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const particles = new THREE.Points(geometry,
    new THREE.PointsMaterial({ color: 0x65b98d, size: 0.029, opacity: 0.48, transparent: true }));
  group.add(particles);

  return {
    group,
    update(time) {
      particles.rotation.z = time * 0.018;
      orbitalLanes.rotation.z = Math.sin(time * 0.22) * 0.08;
      orbitalLanes.rotation.y = time * 0.035;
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

export default function CinematicSignal({ variant, onUnavailable }: {
  variant: 'blueprint' | 'flow';
  onUnavailable(): void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const signalHost = host;

    let canvas: HTMLCanvasElement | null = null;
    let renderer: THREE.WebGLRenderer | null = null;
    let world: THREE.Scene | null = null;
    let field: SignalField | null = null;
    let camera: THREE.PerspectiveCamera | null = null;
    let size: ResizeObserver | null = null;
    let frame = 0;
    let time = 0;
    let lastFrame = 0;
    let unavailable = false;

    function cancelLoop() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
    }

    function disposeField() {
      if (!field) return;
      const resources = new Set<THREE.BufferGeometry | THREE.Material>();
      field.group.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points) {
          resources.add(object.geometry);
          for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
            resources.add(material);
          }
        }
      });
      resources.forEach((resource) => resource.dispose());
      field = null;
    }

    function stop() {
      cancelLoop();
      size?.disconnect();
      size = null;
      if (canvas) canvas.removeEventListener('webglcontextlost', handleContextLost);
      disposeField();
      renderer?.dispose();
      renderer = null;
      world = null;
      camera = null;
      canvas?.remove();
      canvas = null;
      time = 0;
    }

    function handleContextLost() {
      if (unavailable) return;
      unavailable = true;
      stop();
      onUnavailable();
    }

    function resize() {
      if (!renderer || !world || !camera) return;
      const { clientWidth: width, clientHeight: height } = signalHost;
      if (!width || !height) return;
      camera.aspect = width / height;
      const depth = variant === 'blueprint' ? 8.6 : 8.2;
      camera.position.z = Math.max(depth, (variant === 'blueprint' ? 8.7 : 14.1) / camera.aspect);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      renderer.render(world, camera);
    }

    function render(now: number) {
      if (!renderer || !world || !field || !camera) {
        frame = 0;
        return;
      }
      time += lastFrame ? Math.min((now - lastFrame) / 1000, 0.05) : 0;
      lastFrame = now;
      field.update(time);
      renderer.render(world, camera);
      frame = requestAnimationFrame(render);
    }

    function start() {
      if (canvas || unavailable) return;
      canvas = document.createElement('canvas');
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      signalHost.appendChild(canvas);
      try {
        renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true,
          powerPreference: 'low-power',
          failIfMajorPerformanceCaveat: true,
        });
      } catch {
        unavailable = true;
        stop();
        onUnavailable();
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.4));
      world = new THREE.Scene();
      field = variant === 'blueprint' ? makeBlueprint() : makeFlow();
      world.add(field.group);
      camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      size = new ResizeObserver(resize);
      size.observe(signalHost);
      canvas.addEventListener('webglcontextlost', handleContextLost);
      resize();
    }

    const proximity = `${Math.ceil(window.innerHeight * 0.65)}px 0px`;
    const visibility = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) {
        stop();
        return;
      }
      start();
      if (renderer && !frame) {
        resize();
        frame = requestAnimationFrame(render);
      }
    }, { rootMargin: proximity });
    visibility.observe(signalHost);

    return () => {
      visibility.disconnect();
      stop();
    };
  }, [onUnavailable, variant]);

  return <div className="signal-canvas" ref={hostRef} aria-hidden="true" />;
}
