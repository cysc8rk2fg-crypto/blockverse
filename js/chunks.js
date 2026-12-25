// Spatial helpers for the BLOCKVERSE streamed voxel world.
export const CHUNK_SIZE = 16;
export function chunkCoordinate(value) {
  if (!Number.isFinite(value)) throw new TypeError('Chunk coordinate must be finite');
  return Math.floor(value / CHUNK_SIZE);
}
export function chunkKey(x, z) {
  return `${chunkCoordinate(x)},${chunkCoordinate(z)}`;
}
export function withinRenderDistance(x, z, centerX, centerZ, radius) {
  if (![x,z,centerX,centerZ,radius].every(Number.isFinite) || radius < 0) return false;
  const dx=x-centerX,dz=z-centerZ;
  return dx*dx+dz*dz<=radius*radius;
}
