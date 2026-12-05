export const stageRight = { x: 0.847, z: -0.532 } as const;
export const stageForward = { x: -0.532, z: -0.847 } as const;
export const stageFocus = { x: 0.56, z: 0 } as const;
export const projectSpacing = 3.25;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function stageCenter(machineOpen: boolean, compact: boolean) {
  if (machineOpen && !compact) {
    return {
      x: stageFocus.x - stageRight.x * 1.05,
      z: stageFocus.z - stageRight.z * 1.05,
    };
  }
  return stageFocus;
}

export function projectCarouselPosition(
  projectIndex: number,
  journeyProgress: number,
  machineOpen: boolean,
  compact: boolean,
) {
  const center = stageCenter(machineOpen, compact);
  const delta = projectIndex + 1 - journeyProgress;
  const lateral = delta * projectSpacing;
  const recession = Math.min(Math.abs(delta) * 0.62, 1.75);
  return {
    x: center.x + stageRight.x * lateral + stageForward.x * recession,
    y: -Math.min(Math.abs(delta) * 0.24, 0.72),
    z: center.z + stageRight.z * lateral + stageForward.z * recession,
    delta,
  };
}

export function carouselFocus(projectIndex: number, journeyProgress: number) {
  return clamp(1 - Math.abs(projectIndex + 1 - journeyProgress), 0, 1);
}
