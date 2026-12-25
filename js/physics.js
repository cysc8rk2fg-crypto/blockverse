// BLOCKVERSE voxel physics.
// Player origin is the eye position; body AABB is 0.6 x 1.8 blocks.
export class VoxelPhysics {
  constructor({blocks, key, terrainHeight}) {
    this.blocks = blocks;
    this.key = key;
    this.terrainHeight = terrainHeight;
    this.radius = 0.3;
    this.height = 1.8;
    this.gravity = 20;
    this.jumpSpeed = 7;
    this.moveSpeed = 5;
  }

  overlapsBlock(x, eyeY, z, bx, by, bz) {
    const feet = eyeY - this.height;
    return x + this.radius > bx - 0.5 && x - this.radius < bx + 0.5 &&
      z + this.radius > bz - 0.5 && z - this.radius < bz + 0.5 &&
      eyeY > by - 0.5 && feet < by + 0.5;
  }

  collides(x, eyeY, z) {
    const minX = Math.floor(x - this.radius - 0.5) + 1;
    const maxX = Math.floor(x + this.radius + 0.5);
    const minZ = Math.floor(z - this.radius - 0.5) + 1;
    const maxZ = Math.floor(z + this.radius + 0.5);
    const feet = eyeY - this.height;
    const minY = Math.floor(feet - 0.5) + 1;
    const maxY = Math.floor(eyeY + 0.5);
    for (let bx = minX; bx <= maxX; bx++) {
      for (let bz = minZ; bz <= maxZ; bz++) {
        for (let by = minY; by <= maxY; by++) {
          if (this.blocks.has(this.key(bx, by, bz)) &&
              this.overlapsBlock(x, eyeY, z, bx, by, bz)) return true;
        }
      }
    }
    return false;
  }

  groundY(x, z) {
    return this.terrainHeight(Math.round(x), Math.round(z)) + 2.3;
  }

  tryHorizontalStep(player, x, z) {
    const currentFloor = this.groundY(player.x, player.z);
    const targetFloor = this.groundY(x, z);
    const stepUp = targetFloor - currentFloor;
    // Step up onto terrain only when the rise is modest and the body is clear.
    if (player.grounded && stepUp > 0 && stepUp <= 1.05) {
      if (!this.collides(x, targetFloor, z)) {
        player.x = x;
        player.z = z;
        player.y = targetFloor;
        player.vy = 0;
        return true;
      }
    }
    if (!this.collides(x, player.y, z)) {
      player.x = x;
      player.z = z;
      return true;
    }
    return false;
  }

  move(player, dx, dz) {
    // Resolve each axis independently and permit small terrain steps.
    if (dx) this.tryHorizontalStep(player, player.x + dx, player.z);
    if (dz) this.tryHorizontalStep(player, player.x, player.z + dz);
    const floor = this.groundY(player.x, player.z);
    if (player.grounded && player.y < floor && floor - player.y <= 1.05 &&
        !this.collides(player.x, floor, player.z)) player.y = floor;
  }

  updateVertical(player, dt) {
    const floor = this.groundY(player.x, player.z);
    const oldY = player.y;
    player.vy -= this.gravity * dt;
    const nextY = oldY + player.vy * dt;
    if (player.vy <= 0 && nextY <= floor) {
      player.y = floor;
      player.vy = 0;
      player.grounded = true;
      return;
    }
    if (!this.collides(player.x, nextY, player.z)) {
      player.y = nextY;
      player.grounded = false;
      return;
    }
    player.vy = 0;
    if (nextY < oldY) player.grounded = true;
  }

  jump(player) {
    if (player.grounded || player.y <= this.groundY(player.x, player.z) + 0.04) {
      player.vy = this.jumpSpeed;
      player.grounded = false;
    }
  }
}
