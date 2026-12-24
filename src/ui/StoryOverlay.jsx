import { SCENES } from '../story.js'

export default function StoryOverlay({ stage, onBegin, onSkip, onTouch, onExplore, onFly, onReplay }) {
  const line = SCENES[stage]?.line
  return (
    <div className={`story ${stage}`}>
      {stage === 'start' && <button className="begin" onClick={onBegin}>Begin the story</button>}
      {stage === 'celebrate' && <h1>Merry Christmas!</h1>}
      <div className="words">
        {line && <p key={stage} aria-live="polite">{line}</p>}
        {(stage === 'star' || stage === 'gift') && (
          <button onClick={() => onTouch(stage)}>{stage === 'star' ? 'Touch the star to awaken Christmas' : 'Open your gift'}</button>
        )}
        {stage === 'celebrate' && (
          <>
            <button onClick={onExplore}>Explore the universe</button>
            <button onClick={onFly}>Fly Santa</button>
            <button onClick={onReplay}>Replay the story</button>
          </>
        )}
      </div>
      {!['leaving', 'celebrate'].includes(stage) && <button className="skip" onClick={onSkip}>Skip intro</button>}
    </div>
  )
}
