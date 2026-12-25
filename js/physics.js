// BLOCKVERSE voxel physics foundation.
// Player origin is at the eye/camera position. Hitbox: 0.6 x 1.8 blocks.
export class VoxelPhysics {
  constructor({blocks, key, terrainHeight}) {
    this.blocks = blocks;
    this.key = key;
    this.terrainHeight = terrainHeight;
    this.radius = 0.3;
    this.height = 1.8;
    this.gravity = 18;
    this.jumpSpeed = 7;
    this.moveSpeed = 5;
  }

  overlapsBlock(x, y, z, bx, by, bz) {
    const feet = y - this.height;
    const head = y;
    return x + this.radius > bx - .5 && x - this.radius < bx + .5 &&
      z + this.radius > bz - .5 && z - this.radius < bz + .5 &&
      head > by - .5 && feet < by + .5;
  }

  collides(x, y, z) {
    const minX = Math.floor(x - this.radius - .5);
    const maxX = Math.ceil(x + this.radius + .5);
    const minZ = Math.floor(z - this.radius - .5);
    const maxZ = Math.ceil(z + this.radius + .5);
    const feet = y - this.height;
    const minY = Math.floor(feet - .5);
    const maxY = Math.ceil(y + .5);
    for (let bx=minX; bx<=maxX; bx++)
      for (let bz=minZ; bz<=maxZ; bz++)
        for (let by=minY; by<=maxY; by++) {
          const block = this.blocks.get(this.key(bx,by,bz));
          if (block && this.overlapsBlock(x,y,z,bx,by,bz)) return true;
        }
    return false;
  }

  move(player, dx, dz) {
    // Axis-separated collision allows wall sliding.
    const nx = player.x + dx;
    if (!this.collides(nx, player.y, player.z)) player.x = nx;
    const nz = player.z + dz;
    if (!this.collides(player.x, player.y, nz)) player.z = nz;
  }

  updateVertical(player, dt) {
    player.vy -= this.gravity * dt;
    const nextY = player.y + player.vy * dt;
    const floor = this.terrainHeight(Math.round(player.x), Math.round(player.z)) + 2.3;
    if (nextY <= floor) {
      player.y = floor;
      player.vy = 0;
    } else if (!this.collides(player.x, nextY, player.z)) {
      player.y = nextY;
    } else {
      player.vy = 0;
    }
  }

  jump(player) {
    const floor = this.terrainHeight(Math.round(player.x), Math.round(player.z)) + 2.3;
    if (player.y <= floor + .05) player.vy = this.jumpSpeed;
  }
}
