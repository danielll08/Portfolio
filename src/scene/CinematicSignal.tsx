import { useEffect, useRef } from 'react';
import * as THREE from 'three';

import { makeBlueprint, makeFlow } from './orbital-fields';
import type { SignalField } from './orbital-fields';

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
      renderer?.forceContextLoss();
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
      camera.position.z = Math.max(depth, (variant === 'blueprint' ? 8.7 : 16.6) / camera.aspect);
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
