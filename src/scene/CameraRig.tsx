import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import type { ProjectContent } from '../content/types';
import type { SceneState } from './scene-contract';

interface CameraRigProps {
  activeProject: ProjectContent;
  sceneState: SceneState;
}

function dampedAlpha(delta: number, speed: number) {
  return 1 - Math.exp(-speed * delta);
}

export function CameraRig({ activeProject, sceneState }: CameraRigProps) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const desiredPosition = useMemo(() => new Vector3(), []);
  const desiredTarget = useMemo(() => new Vector3(), []);
  const smoothedTarget = useRef(new Vector3(-0.25, 0.85, 0));

  useFrame((_, delta) => {
    const { x, z } = activeProject.room;
    const radius = Math.hypot(x, z);
    const outwardX = radius > 0.01 ? x / radius : 0.4;
    const outwardZ = radius > 0.01 ? z / radius : 0.9165;
    const rightX = outwardZ;
    const rightZ = -outwardX;
    const isCompact = size.width < 760;
    const stepCount = Math.max(activeProject.machine.length - 1, 1);
    const centeredStep = sceneState.machineStep - stepCount / 2;
    const stepDrift = sceneState.machineOpen && !sceneState.reducedMotion ? centeredStep * 0.22 : 0;
    const galleryOrbitDirection = x < -0.01 ? 1 : x > 0.01 ? -1 : 1;
    const galleryOrbitBias = radius > 0.01 ? (isCompact ? 1.05 : 1.18) * galleryOrbitDirection : 0;

    if (!sceneState.entered) {
      desiredPosition.set(isCompact ? 1.8 : 2.9, isCompact ? 3.95 : 4.5, isCompact ? 9.2 : 10.2);
      desiredTarget.set(isCompact ? -0.2 : -0.45, isCompact ? 0.55 : 0.8, 0);
    } else {
      const distance = sceneState.machineOpen ? (isCompact ? 5.65 : 3.85) : isCompact ? 5.8 : 4.35;
      const height = sceneState.machineOpen ? (isCompact ? 2.85 : 2.15) : isCompact ? 3.05 : 2.55;
      const lateralCameraShift = stepDrift + galleryOrbitBias;

      desiredPosition.set(
        x + outwardX * distance + rightX * lateralCameraShift,
        height,
        z + outwardZ * distance + rightZ * lateralCameraShift,
      );

      const lateralTargetShift = sceneState.machineOpen && !isCompact ? 0.58 : 0;
      desiredTarget.set(
        x + rightX * lateralTargetShift,
        isCompact ? (sceneState.machineOpen ? -0.12 : 0.42) : 0.88,
        z + rightZ * lateralTargetShift,
      );
    }

    if (sceneState.reducedMotion) {
      camera.position.copy(desiredPosition);
      smoothedTarget.current.copy(desiredTarget);
    } else {
      const alpha = dampedAlpha(delta, sceneState.machineOpen ? 3.8 : 2.65);
      camera.position.lerp(desiredPosition, alpha);
      smoothedTarget.current.lerp(desiredTarget, alpha);
    }

    camera.lookAt(smoothedTarget.current);
  });

  return null;
}
