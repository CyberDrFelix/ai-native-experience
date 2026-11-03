import { describe, expect, it } from 'vitest'
import { bratislavaV2, indiaCfo, universityEdition, validateEdition } from './editions'

describe('edition schema', () => {
  it('accepts the complete edition', () => expect(validateEdition(indiaCfo)).toBe(indiaCfo))
  it('accepts the Bratislava edition independently', () => {
    expect(validateEdition(bratislavaV2)).toBe(bratislavaV2)
    expect(bratislavaV2.scenes.find(scene => scene.id === 'work')?.beats).toHaveLength(29)
    expect(indiaCfo.scenes.find(scene => scene.id === 'work')?.beats).toHaveLength(37)
  })
  it('defines the University edition as a separate 75-minute experience', () => {
    expect(validateEdition(universityEdition)).toBe(universityEdition)
    expect(universityEdition.scenes).toHaveLength(7)
    expect(universityEdition.scenes.flatMap(scene => scene.beats).reduce((total, beat) => total + beat.seconds, 0)).toBe(75 * 60)
    expect(universityEdition.scenes.find(scene => scene.id === 'work')).toBeUndefined()
    expect(universityEdition.scenes[0]).toMatchObject({ id: 'boot', video: { src: '../video/Digital_Felix_University_Web.mp4' } })
  })
  it('rejects duplicate scenes', () => expect(() => validateEdition({ ...indiaCfo, scenes: [...indiaCfo.scenes, indiaCfo.scenes[0]] })).toThrow(/Duplicate scene/))
})
