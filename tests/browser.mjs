// Exercise the built app at a GitHub Pages-style subpath in a local Chromium.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { STLLoader } from 'three/addons/loaders/STLLoader.js'

const server = await preview({ base: '/Mangroves/', preview: { host: '127.0.0.1', port: 4173, open: false } })
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 1230, height: 820 }, deviceScaleFactor: 0.6 })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.stack))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
    if (msg.type() === 'warning') console.warn(msg.text())
  })
  page.setDefaultTimeout(45000)
  const click = async (name) => page.getByRole('button', { name, exact: true }).first().click()
  const read = async () => page.locator('.telemetry').innerText()
  const ready = async () =>
    page.waitForFunction(
      () =>
        document.querySelector('.force strong')?.textContent !== '0.00 N' &&
        !!document.querySelector('canvas'),
    )
  await page.goto(server.resolvedUrls.local[0])
  await ready()
  assert.match(await read(), /STABLE/)
  await click('Trigger storm surge')
  await page.getByText('Surging…', { exact: true }).waitFor()
  await page.getByText('Surging…', { exact: true }).waitFor({ state: 'hidden' })
  await click('Coastal Hazards')
  await click('Launch Floating Debris')
  await page.getByText('Impact detected', { exact: true }).waitFor()
  await click('Pause simulation')
  console.log('Storm, driftwood collision and pause OK')
  await click('Seedling growth')
  await page.getByLabel('Growth stage', { exact: true }).selectOption({ index: 2 })
  await page.waitForURL(/stem=85/)
  assert.match(await read(), /COLLISION WARNING/)
  await click('Restore defaults')
  await ready()
  for (const name of ['Grid', 'X-ray', 'Explode']) await click(name)
  console.log('Growth, fit, helpers and URL OK')
  async function file(label) {
    await click('Export')
    const download = page.waitForEvent('download')
    await click(label)
    return readFile(await (await download).path())
  }
  const stl = await file('Download .STL')
  const mesh = new STLLoader().parse(stl.buffer.slice(stl.byteOffset, stl.byteOffset + stl.length))
  mesh.computeBoundingBox()
  assert.ok(Math.abs(mesh.boundingBox.min.z) < 0.001 && Math.abs(mesh.boundingBox.max.z - 570) < 0.001)
  const glb = await file('Download .GLB')
  assert.equal(glb.toString('ascii', 0, 4), 'glTF')
  const gltf = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)))
  assert.equal(gltf.nodes.filter((n) => n.mesh !== undefined).length, 9)
  const spec = JSON.parse((await file('Export MVP Spec (JSON)')).toString())
  assert.equal(spec.parameters.explode, 100)
  assert.equal(spec.seedlingClearance.status, 'PASS')
  assert.ok(spec.maximumWaveForceSurvivedN > 0)
  console.log('STL units, GLB parts and JSON telemetry OK')
  await page.goto(server.resolvedUrls.local[0] + '?water=0.4&velocity=2.8')
  await page.getByText('TIPPED / UPROOTED', { exact: true }).waitFor()
  await page.setViewportSize({ width: 390, height: 844 })
  await click('Parameters')
  await page.getByRole('button', { name: 'Shelter geometry' }).waitFor()
  await click('Close parameters')
  await click('Telemetry')
  assert.equal(await page.locator('.parameters').isVisible(), false)
  await page.locator('.experiment').getByRole('button', { name: 'Reset Simulation' }).click()
  assert.deepEqual(errors, [])
  console.log('Uprooting, mobile drawers and reset OK. No console or page errors.')
} finally {
  await browser?.close()
  await server.close()
}
