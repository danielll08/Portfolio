import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera, Vector3 } from 'three';
import { projects } from '../content/projects';
import { stageCenter, stageRight } from './stage-layout';
import type { SceneState } from './scene-contract';

interface CameraRigProps {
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

function openingPose(compact: boolean): CameraPose {
  return compact
    ? { position: [4.8, 3.35, 10.9], target: [1.72, 0.34, 0] }
    : { position: [5.15, 2.95, 9.65], target: [-0.18, 0.72, 0] };
}

function roomPose(index: number, compact: boolean): CameraPose {
  const lateralPattern = [0.18, -0.16, 0.14, -0.12, 0.1, -0.08];
  const lateral = lateralPattern[index % lateralPattern.length];
  if (compact) {
    return {
      position: [4.75 + stageRight.x * lateral, 3.14, 9.05 + stageRight.z * lateral],
      target: [0.42, 0.32, 0],
    };
  }
  return {
    position: [4.36 + stageRight.x * lateral, 2.34 + (index % 2) * 0.05, 6.72 + stageRight.z * lateral],
    target: [-0.08, 0.78, 0],
  };
}

function machinePose(compact: boolean, machineStep: number): CameraPose {
  const center = stageCenter(true, compact);
  const stepDrift = (machineStep - 1) * (compact ? 0.04 : 0.08);
  if (compact) {
    return {
      position: [4.72 + stageRight.x * stepDrift, 3.02, 8.65 + stageRight.z * stepDrift],
      target: [0.42, 0.22, 0],
    };
  }
  return {
    position: [4.28 + stageRight.x * stepDrift, 2.2, 6.34 + stageRight.z * stepDrift],
    target: [center.x + stageRight.x * 0.34, 0.72, center.z + stageRight.z * 0.34],
  };
}

export function CameraRig({ sceneState }: CameraRigProps) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const compact = size.width < 760;
  const waypoints = useMemo(
    () => [openingPose(compact), ...projects.map((_, index) => roomPose(index, compact))],
    [compact],
  );
  const desiredPosition = useMemo(() => new Vector3(), []);
  const desiredTarget = useMemo(() => new Vector3(), []);
  const smoothedTarget = useRef(new Vector3(-0.18, 0.72, 0));

  useFrame((_, delta) => {
    if (sceneState.machineOpen) {
      const pose = machinePose(compact, sceneState.machineStep);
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
      const alpha = dampedAlpha(delta, sceneState.machineOpen ? 5.2 : 6.2);
      camera.position.lerp(desiredPosition, alpha);
      smoothedTarget.current.lerp(desiredTarget, alpha);
    }

    if (camera instanceof PerspectiveCamera) {
      const desiredFov = compact ? 48 : sceneState.machineOpen ? 39 : 41;
      if (Math.abs(camera.fov - desiredFov) > 0.01) {
        camera.fov += (desiredFov - camera.fov) * dampedAlpha(delta, 5);
        camera.updateProjectionMatrix();
      }
    }

    camera.lookAt(smoothedTarget.current);
  });

  return null;
}
