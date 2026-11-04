import { spawn } from 'node:child_process'
import { chromium } from '@playwright/test'

const edition = process.env.ACCEPTANCE_EDITION || 'india'
const isV2 = edition === 'v2'
const isUniversity = edition === 'university'
const isUniversityV2 = edition === 'university-v2'
const isUniversityFamily = isUniversity || isUniversityV2
const url = `http://127.0.0.1:4199/${isV2 ? 'v2/' : isUniversityV2 ? 'university/v2/' : isUniversity ? 'university/' : ''}?present=1`
const expectedFrames = isUniversityV2 ? 25 : isUniversity ? 28 : isV2 ? 116 : 140
const finalSceneBeats = isUniversityV2 ? 1 : isUniversity ? 4 : isV2 ? 8 : 24
const finalSceneOpening = isUniversityV2 ? 'app-factory' : isUniversity ? 'limits' : 'monday-question'
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH || '/snap/bin/chromium'
const viewports = [{ width: 1920, height: 1080 }, { width: 1366, height: 768 }]

async function waitForServer() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try { if ((await fetch(url)).ok) return } catch { /* preview is starting */ }
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  throw new Error('Preview server did not start')
}

const server = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4199', '--strictPort'], { stdio: 'ignore', detached: true })
try {
  await waitForServer()
  const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] })
  for (const viewport of viewports) {
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' })
    const errors = []
    const externalRequests = []
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    page.on('pageerror', error => errors.push(error.message))
    page.on('request', request => { if (!request.url().startsWith('http://127.0.0.1:4199/')) externalRequests.push(request.url()) })
    await page.goto(url)
    let frames = 0
    let previous = ''
    while (frames < 150) {
      const state = await page.locator('.stage').evaluate(stage => {
        const scene = stage.querySelector('.scene')
        const r = scene?.getBoundingClientRect()
        const doc = document.documentElement
        const visible = [...(scene?.querySelectorAll('*') ?? [])].filter(node => {
          const style = getComputedStyle(node); const box = node.getBoundingClientRect()
          return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > .05 && box.width > 1 && box.height > 1
        })
        const violations = r ? visible.filter(node => {
          if (node.closest('.boot-orbit, .entity-rings, .mini-rings, .thought-orbit, .boundary-ring')) return false
          const b = node.getBoundingClientRect()
          return b.left < r.left - 2 || b.right > r.right + 2 || b.top < r.top - 2 || b.bottom > r.bottom + 2
        }).map(node => `${node.tagName}.${node.className}`) : ['missing scene']
        return { key: `${stage.dataset.beat}`, overflow: doc.scrollWidth > innerWidth || doc.scrollHeight > innerHeight, violations: violations.slice(0, 5) }
      })
      if (state.overflow || state.violations.length) throw new Error(`${viewport.width}×${viewport.height} ${state.key}: overflow=${state.overflow}; safe-stage=${state.violations.join(', ')}`)
      frames += 1
      previous = state.key
      await page.keyboard.press('ArrowRight')
      const next = await page.locator('.stage').getAttribute('data-beat')
      if (next === previous) break
    }
    if (frames !== expectedFrames) throw new Error(`Expected ${expectedFrames} beats, audited ${frames} at ${viewport.width}×${viewport.height}`)
    await page.keyboard.press('h')
    if (await page.locator('.hud').count()) throw new Error('HUD did not hide')
    await page.keyboard.press('h')
    if (!await page.locator('.hud').count()) throw new Error('HUD did not restore')
    await page.keyboard.press('p')
    if (!await page.locator('.app-bar').count()) throw new Error('Presentation mode did not toggle off')
    await page.keyboard.press('p')
    await page.keyboard.press('r')
    if (await page.locator('.stage').getAttribute('data-beat') !== finalSceneOpening) throw new Error('Scene reset did not return to the Scene 07 opening')
    for (let index = 0; index < finalSceneBeats - 1; index += 1) await page.keyboard.press('ArrowRight')
    for (let index = 0; index < expectedFrames - 1; index += 1) await page.keyboard.press('ArrowLeft')
    if (await page.locator('.stage').getAttribute('data-beat') !== 'signal') throw new Error('Backward traversal did not return to the opening beat')
    if (errors.length) throw new Error(`Browser console errors: ${errors.join('; ')}`)
    if (externalRequests.length) throw new Error(`External requests detected: ${externalRequests.join('; ')}`)
    await page.close()
  }
  if (isV2) {
    const decisionPage = await browser.newPage({ viewport: viewports[0], reducedMotion: 'reduce' })
    await decisionPage.goto(url)
    for (let index = 0; index < 100 && await decisionPage.locator('.stage').getAttribute('data-beat') !== 'market-decision'; index += 1) await decisionPage.keyboard.press('ArrowRight')
    if (await decisionPage.locator('.stage').getAttribute('data-beat') !== 'market-decision') throw new Error('V2 market decision beat is not reachable')
    await decisionPage.keyboard.press('c')
    if (await decisionPage.getByRole('button', { name: /ENTERPRISE DISTRIBUTION PARTNERS/ }).getAttribute('aria-pressed') !== 'true') throw new Error('V2 market selection was not stored')
    await decisionPage.keyboard.press('ArrowRight')
    if (!await decisionPage.getByText('LARGE DISTRIBUTION').count()) throw new Error('V2 market selection did not change downstream strategy')
    await decisionPage.keyboard.press('ArrowLeft')
    if (await decisionPage.getByRole('button', { name: /ENTERPRISE DISTRIBUTION PARTNERS/ }).getAttribute('aria-pressed') !== 'true') throw new Error('V2 market selection did not survive backward navigation')
    await decisionPage.keyboard.press('r')
    for (let index = 0; index < 3; index += 1) await decisionPage.keyboard.press('ArrowRight')
    if (await decisionPage.locator('[aria-pressed="true"]').count()) throw new Error('V2 scene reset did not clear board decisions')
    await decisionPage.close()
  }
  if (isV2 || isUniversityFamily) {
    const clickerPage = await browser.newPage({ viewport: viewports[0], reducedMotion: 'reduce' })
    await clickerPage.goto(url)
    await clickerPage.locator('main').waitFor()
    await clickerPage.keyboard.press('PageDown')
    const clickerNext = await clickerPage.locator('.stage').getAttribute('data-beat')
    if (clickerNext !== 'identity') throw new Error(`Clicker PageDown did not advance: ${clickerNext}`)
    await clickerPage.keyboard.press('PageUp')
    if (await clickerPage.locator('.stage').getAttribute('data-beat') !== 'signal') throw new Error('Clicker PageUp did not return')
    await clickerPage.close()
  }
  if (isUniversityV2) {
    const mobilePage = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    await mobilePage.goto(url)
    await mobilePage.locator('main').waitFor()
    for (let index = 0; index < expectedFrames - 1; index += 1) await mobilePage.keyboard.press('PageDown')
    if (await mobilePage.locator('.stage').getAttribute('data-beat') !== 'app-factory') throw new Error('Mobile traversal did not reach the App Factory challenge')
    const mobileState = await mobilePage.locator('.app-factory-challenge').evaluate(scene => ({
      documentOverflow: document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight,
      sceneOverflow: scene.scrollHeight > scene.clientHeight + 2,
      text: scene.textContent,
    }))
    if (mobileState.documentOverflow || mobileState.sceneOverflow) throw new Error(`University V2 mobile overflow: ${JSON.stringify(mobileState)}`)
    for (const expected of ['Five teams. Five ideas.', 'BRAINSTORM', 'VOTE + REFLECTION', '105 MINUTES']) if (!mobileState.text?.includes(expected)) throw new Error(`Mobile challenge is missing ${expected}`)
    await mobilePage.close()
  }
  const mediaPage = await browser.newPage({ viewport: viewports[0], reducedMotion: 'reduce' })
  await mediaPage.goto(url)
  await mediaPage.locator('main').waitFor()
  await mediaPage.keyboard.press('ArrowRight')
  await mediaPage.keyboard.press('ArrowRight')
  if (await mediaPage.locator('.stage').getAttribute('data-beat') !== 'greeting') throw new Error('Digital Felix beat did not activate')
  const media = mediaPage.locator('video')
  if (isUniversityV2 && await media.count() !== 1) throw new Error('University V2 must contain exactly one video')
  await media.waitFor()
  const dimensions = await media.evaluate(video => ({ width: video.videoWidth, height: video.videoHeight, readyState: video.readyState }))
  if (dimensions.width !== 1920 || dimensions.height !== 1080 || dimensions.readyState < 1) throw new Error(`Digital Felix metadata invalid: ${JSON.stringify(dimensions)}`)
  const playButton = mediaPage.getByRole('button', { name: /PLAY DIGITAL FELIX/ })
  if (!await playButton.count()) throw new Error('Digital Felix play control is unavailable')
  await playButton.click()
  await mediaPage.waitForTimeout(500)
  const playback = await media.evaluate(video => ({ paused: video.paused, currentTime: video.currentTime, controls: video.controls, muted: video.muted, volume: video.volume }))
  if (playback.paused || playback.currentTime <= 0 || playback.controls || playback.muted || playback.volume <= 0) throw new Error(`Digital Felix playback failed: ${JSON.stringify(playback)}`)
  await mediaPage.keyboard.press('ArrowRight')
  if (!await media.evaluate(video => video.paused)) throw new Error('Digital Felix did not pause on live handoff')
  await mediaPage.close()
  await browser.close()
  console.log(`Acceptance passed for ${isUniversityV2 ? 'University V2' : isUniversity ? 'University' : isV2 ? 'Bratislava V2' : 'India'}: ${expectedFrames * 2} frames, navigation/reset/HUD/presentation, safe stage, offline resources, console, and Digital Felix media/fallback path.`)
} finally {
  if (server.pid) { try { process.kill(-server.pid, 'SIGTERM') } catch (error) { if (error.code !== 'ESRCH') throw error } }
}
