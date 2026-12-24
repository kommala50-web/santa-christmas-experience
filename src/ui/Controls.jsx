export default function Controls({ flying, onZoomIn, onZoomOut, onFly, onReplay, onReset }) {
  return (
    <div className="hud">
      <button onClick={onFly} disabled={flying}>Fly Santa</button>
      <button onClick={onZoomIn} disabled={flying} aria-label="Zoom in">+</button>
      <button onClick={onZoomOut} disabled={flying} aria-label="Zoom out">&minus;</button>
      <button onClick={onReset} disabled={flying}>Reset view</button>
      <button onClick={onReplay} disabled={flying}>Replay story</button>
    </div>
  )
}
