# Santa Portrait 2.0

Needs Node.js 20.19+ or 22.12+.

    npm install
    npm run dev

Controls: drag to rotate, scroll or pinch to zoom, + / - buttons.
Hover planets, asteroids, tree and Santa. Click Santa (or "Fly Santa") to take off.
The camera is locked during the flight so Santa stays in frame.

The story plays on load. Skip it at any time, or use "Replay story".

## Files
- src/scene/Director.jsx    story camera timeline
- src/ui/StoryOverlay.jsx   titles, skip and explore buttons
- src/App.jsx               canvas and UI state
- src/scene/Experience.jsx  assembles the scene
- src/scene/Santa.jsx       sleigh, reindeer and flight path
- src/scene/CameraRig.jsx   orbit, zoom and flight framing
- src/scene/Planets.jsx     procedural planets
- src/scene/ChristmasTree.jsx, Background.jsx, Lighting.jsx, Asteroids.jsx, Effects.jsx
