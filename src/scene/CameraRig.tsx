import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { projects } from '../content/projects';
import type { ProjectContent } from '../content/types';
import type { SceneState } from './scene-contract';

interface CameraRigProps {
  activeProject: ProjectContent;
  sceneState: SceneState;
}

interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
}

function dampedAlpha(delta: number, speed: number) {
  return 1 - Math.exp(-speed * delta);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function smootherstep(value: number) {
  const x = clamp(value, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

function radialAxes(project: ProjectContent) {
  const { x, z } = project.room;
  const radius = Math.hypot(x, z);
  const outwardX = radius > 0.01 ? x / radius : 0.34;
  const outwardZ = radius > 0.01 ? z / radius : 0.94;
  return {
    outwardX,
    outwardZ,
    rightX: outwardZ,
    rightZ: -outwardX,
  };
}

function roomPose(project: ProjectContent, index: number, compact: boolean): CameraPose {
  const { x, z } = project.room;
  const { outwardX, outwardZ, rightX, rightZ } = radialAxes(project);
  const lateralPattern = [0.72, -0.92, 0.9, -0.82, 0.86, -0.64];
  const lateral = lateralPattern[index % lateralPattern.length] * (compact ? 1.35 : 1.8);
  const distance = compact ? 5.35 : 4.35;
  const height = compact ? 3.05 : 2.48;
  const compositionShift = compact ? 0 : 0.44;

  return {
    position: [
      x + outwardX * distance + rightX * lateral,
      height,
      z + outwardZ * distance + rightZ * lateral,
    ],
    target: [
      x - rightX * compositionShift,
      compact ? 0.38 : 0.86,
      z - rightZ * compositionShift,
    ],
  };
}

function openingPose(compact: boolean): CameraPose {
  return compact
    ? { position: [2.25, 3.55, 9.65], target: [-0.08, 0.52, 0] }
    : { position: [4.15, 3.28, 10.65], target: [-0.78, 0.82, 0.12] };
}

function machinePose(project: ProjectContent, compact: boolean, machineStep: number): CameraPose {
  const { x, z } = project.room;
  const { outwardX, outwardZ, rightX, rightZ } = radialAxes(project);
  const stepCount = Math.max(project.machine.length - 1, 1);
  const centeredStep = machineStep - stepCount / 2;
  const stepDrift = centeredStep * (compact ? 0.1 : 0.18);
  const lateral = compact ? 0.28 : 0.52;
  const distance = compact ? 5.05 : 3.45;
  const compositionShift = compact ? 0 : -0.52;

  return {
    position: [
      x + outwardX * distance + rightX * (lateral + stepDrift),
      compact ? 2.72 : 2.05,
      z + outwardZ * distance + rightZ * (lateral + stepDrift),
    ],
    target: [
      x - rightX * compositionShift,
      compact ? 0.08 : 0.86,
      z - rightZ * compositionShift,
    ],
  };
}

export function CameraRig({ activeProject, sceneState }: CameraRigProps) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const compact = size.width < 760;
  const waypoints = useMemo(
    () => [openingPose(compact), ...projects.map((project, index) => roomPose(project, index, compact))],
    [compact],
  );
  const desiredPosition = useMemo(() => new Vector3(), []);
  const desiredTarget = useMemo(() => new Vector3(), []);
  const smoothedTarget = useRef(new Vector3(-0.25, 0.85, 0));

  useFrame((_, delta) => {
    if (sceneState.machineOpen) {
      const pose = machinePose(activeProject, compact, sceneState.machineStep);
      desiredPosition.set(...pose.position);
      desiredTarget.set(...pose.target);
    } else {
      const progress = clamp(sceneState.journeyProgress, 0, projects.length);
      const segment = Math.min(Math.floor(progress), projects.length - 1);
      const local = progress >= projects.length ? 1 : progress - segment;
      const eased = smootherstep(local);
      const from = waypoints[segment];
      const to = waypoints[segment + 1];

      desiredPosition.set(
        from.position[0] + (to.position[0] - from.position[0]) * eased,
        from.position[1] + (to.position[1] - from.position[1]) * eased,
        from.position[2] + (to.position[2] - from.position[2]) * eased,
      );
      desiredTarget.set(
        from.target[0] + (to.target[0] - from.target[0]) * eased,
        from.target[1] + (to.target[1] - from.target[1]) * eased,
        from.target[2] + (to.target[2] - from.target[2]) * eased,
      );
    }

    if (sceneState.reducedMotion) {
      camera.position.copy(desiredPosition);
      smoothedTarget.current.copy(desiredTarget);
    } else {
      const alpha = dampedAlpha(delta, sceneState.machineOpen ? 4.4 : 5.2);
      camera.position.lerp(desiredPosition, alpha);
      smoothedTarget.current.lerp(desiredTarget, alpha);
    }

    camera.lookAt(smoothedTarget.current);
  });

  return null;
}
