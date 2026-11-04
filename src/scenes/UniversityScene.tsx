import type { UniversitySceneContent } from '../content/editions'

export function UniversityScene({ beat, content }: { beat: number; content: UniversitySceneContent }) {
  const current = content.beats[beat]

  if (current.visual === 'app-factory') return <AppFactoryChallenge content={content} />

  return (
    <section className={`scene university-scene visual-${current.visual}`} aria-labelledby="university-title">
      <div className="scene-index"><span>{content.number}</span><span>{content.title}</span></div>
      <div className="university-grid" aria-hidden="true" />
      <div className="university-copy">
        <p className="kicker">{current.eyebrow}</p>
        <h2 id="university-title">{current.headline.map((line, index) => <span className={index === current.headline.length - 1 ? 'accent' : ''} key={line}>{line}</span>)}</h2>
        <p className="university-body">{current.body}</p>
      </div>
      <UniversityVisual content={current} />
      {current.footer && <p className="university-footer">{current.footer}</p>}
    </section>
  )
}

function AppFactoryChallenge({ content }: { content: UniversitySceneContent }) {
  const current = content.beats[0]
  return <section className="scene app-factory-challenge" aria-labelledby="app-factory-title">
    <div className="scene-index"><span>{content.number}</span><span>{content.title}</span></div>
    <div className="university-grid" aria-hidden="true" />
    <header>
      <p className="kicker">{current.eyebrow}</p>
      <h2 id="app-factory-title"><span>{current.headline[0]}</span><span>{current.headline[1]}</span></h2>
      <p>{current.body}</p>
    </header>
    <div className="factory-stages">{current.items?.map((item, index) => <section key={item.label}><span>0{index + 1}</span><h3>{item.label}</h3><p>{item.detail}</p></section>)}</div>
    <div className="factory-rules"><small>RULES</small>{current.rules?.map(rule => <span key={rule}>{rule}</span>)}</div>
    <div className="factory-timing"><small>105 MINUTES</small>{current.timings?.map(item => <span key={item.label}><b>{item.minutes}</b>{item.label}</span>)}</div>
    <p className="factory-transition">{current.transition}</p>
  </section>
}

function UniversityVisual({ content }: { content: UniversitySceneContent['beats'][number] }) {
  const items = content.items ?? []

  if (content.visual === 'signal') {
    return <div className="university-signal"><i /><i /><i /><strong>AI</strong><span>ECONOMIC SIGNAL</span></div>
  }

  if (content.visual === 'stack') {
    return <div className="university-stack">{items.map((item, index) => <div key={`${item.label}-${item.detail}`}><small>{item.label}</small><strong>{item.detail}</strong><i style={{ width: `${100 - index * 10}%` }} /></div>)}</div>
  }

  if (content.visual === 'network') {
    return <div className="university-network"><div className="network-core">AI<span>INFERENCE</span></div>{items.map((item, index) => <div className={`network-node node-${index + 1}`} key={item.label}><strong>{item.label}</strong><span>{item.detail}</span></div>)}</div>
  }

  if (content.visual === 'twin') {
    return <div className="university-twin"><div><small>REAL SYSTEM</small><span className="twin-factory"><i /><i /><i /></span></div><em>↔</em><div><small>DIGITAL TWIN</small><span className="twin-model"><i /><i /><i /></span></div></div>
  }

  if (content.visual === 'physical') {
    return <div className="university-physical">{items.map((item, index) => <div key={item.label}><span>0{index + 1}</span><strong>{item.label}</strong><small>{item.detail}</small>{index < items.length - 1 && <i>→</i>}</div>)}</div>
  }

  if (content.visual === 'evolution') {
    return <div className="university-evolution">{items.map((item, index) => <div key={item.label}><span>0{index + 1}</span><strong>{item.label}</strong><small>{item.detail}</small></div>)}</div>
  }

  if (content.visual === 'orchestration') {
    return <div className="university-orchestration"><div className="orchestration-line" />{items.map((item, index) => <div key={`${item.label}-${item.detail}`}><span>{String(index + 1).padStart(2, '0')}</span><strong>{item.label}</strong><small>{item.detail}</small></div>)}</div>
  }

  if (content.visual === 'workforce') {
    return <div className="university-workforce">{items.map(item => <div key={`${item.label}-${item.detail}`}><span>{item.label}</span><strong>{item.detail}</strong><i>ACTIVE</i></div>)}</div>
  }

  if (content.visual === 'missions') {
    return <div className="university-missions">{items.map(item => <div key={item.label}><span>{item.label}</span><strong>{item.detail}</strong></div>)}</div>
  }

  return <div className="university-economics">{items.map((item, index) => <div key={`${item.label}-${item.detail}`}><span>{item.label}</span><strong>{item.detail}</strong>{index < items.length - 1 && <i>×</i>}</div>)}</div>
}
