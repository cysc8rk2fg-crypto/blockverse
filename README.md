# BLOCKVERSE

An original browser-based 3D voxel sandbox prototype built with Three.js.

## Run
Open the GitHub Pages site in a modern browser. The game is designed for landscape mobile play. Three.js is loaded from jsDelivr.

## Controls
- Touch: left pad moves; drag the world view to look; Jump, Break, Attack, Eat and Place are on-screen actions.
- Keyboard: WASD or arrow keys to move, Space to jump, Escape to pause.
- Inventory: top toolbar button. Crafting recipes are listed in the inventory panel.
- Mode: Creative provides unlimited block placement; Survival uses inventory stacks, hunger and health.

## Current systems
- Procedural terrain with biome variation, caves and ore placement.
- Voxel block placement and progressive block breaking.
- Player collision, jumping and gravity.
- Inventory stacks, crafting recipes and local save/load.
- Basic passive and hostile creature behaviour.
- Day/night lighting and survival hunger.

## Development checks
GitHub Actions checks the inline browser module syntax and runs the Node.js gameplay tests on every push to `main`.

## Scope
BLOCKVERSE is an independent implementation. It does not contain Minecraft source code or extracted proprietary game assets.
