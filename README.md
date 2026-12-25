# Surge Protocol

A real-time arena survival game. Pilot a maintenance drone and protect three electrical panels from waves of power surges.

**Play:** https://jaykatariya107.github.io/surge-protocol/

## Controls
WASD or arrows to move, hold mouse to fire, Space to dash, P to pause. On touch screens, drag to steer; firing is automatic.

## Tech
TypeScript (strict), HTML5 Canvas, Web Audio API, Vite, Vitest, GitHub Actions, GitHub Pages, Docker. No game engine.

## Engineering highlights
- Fixed-timestep loop for frame-rate independent gameplay
- Spatial hashing for broad-phase collision detection
- Object pooling to limit garbage collection
- Game rules separated from rendering and input, with unit tests
- CI that tests and builds every pull request and deploys `main`

## Run it
    npm install
    npm run dev
    npm test

Docker: `docker build -t surge . && docker run -p 8080:80 surge`
