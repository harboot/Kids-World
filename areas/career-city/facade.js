export function face(part, x, z, yaw) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  return (shape, color, u, y, v, width, height, depth, options) =>
    part(shape, color, x + cos * u + sin * v, y, z - sin * u + cos * v,
      width, height, depth, { ...options, yaw: yaw + (options?.yaw ?? 0) });
}
