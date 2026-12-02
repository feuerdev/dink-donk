export interface Point {
  x: number;
  y: number;
}

export interface HandImage {
  width: number;
  height: number;
  tip: Point;
  wrist: Point;
  stickWidth: number;
}

export const glove: HandImage = {
  width: 254,
  height: 380,
  tip: { x: 93.9, y: 12.3 },
  wrist: { x: 128.3, y: 368.3 },
  stickWidth: 44,
};

export const handFraction = 0.13;
const minRodFraction = 0.05;
const gripLeanFraction = 0.3;
const gripDepthFraction = 0.12;
const liftFraction = 0.06;
const pressShrink = 0.06;
export const gripFollowPerFrame = 0.08;
export const pressReleasePerFrame = 0.18;
const frameMs = 1000 / 60;

export interface Pose {
  grip: Point;
  angle: number;
  rodLength: number;
  scale: number;
  lift: number;
}

export function gripTarget(cursorX: number, viewportWidth: number): number {
  return Math.min(Math.max(cursorX + gripLeanFraction * viewportWidth, 0.15 * viewportWidth), 1.05 * viewportWidth);
}

export function follow(current: number, target: number, perFrame: number, elapsedMs: number): number {
  return target + (current - target) * (1 - perFrame) ** (elapsedMs / frameMs);
}

export function aim(cursor: Point, gripX: number, viewportHeight: number, press: number, hand: HandImage): Pose {
  const grip = { x: gripX, y: viewportHeight * (1 + gripDepthFraction) };
  const reach = Math.hypot(cursor.x - grip.x, cursor.y - grip.y);
  const aimAngle = Math.atan2(cursor.y - grip.y, cursor.x - grip.x);

  const handHeight = handFraction * viewportHeight * (1 - pressShrink * press);
  const scale = handHeight / (hand.wrist.y - hand.tip.y);
  const tipSide = (hand.tip.x - hand.wrist.x) * scale;

  const along = Math.sqrt(Math.max(0, reach * reach - tipSide * tipSide));
  const rodLength = Math.max(minRodFraction * viewportHeight, along - handHeight);
  const angle = aimAngle - Math.atan2(tipSide, rodLength + handHeight);

  return { grip, angle, rodLength, scale, lift: liftFraction * viewportHeight * (1 - 0.8 * press) };
}

export function tipOf(pose: Pose, hand: HandImage): Point {
  const along = pose.rodLength + (hand.wrist.y - hand.tip.y) * pose.scale;
  const side = (hand.tip.x - hand.wrist.x) * pose.scale;
  return {
    x: pose.grip.x + along * Math.cos(pose.angle) - side * Math.sin(pose.angle),
    y: pose.grip.y + along * Math.sin(pose.angle) + side * Math.cos(pose.angle),
  };
}
