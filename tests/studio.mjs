import assert from 'node:assert/strict'
import { readFile, cp, mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

// Pages publishes the root HTML but keeps all other files under site/.
const pages = process.argv.includes('--pages') ? await mkdtemp(join(tmpdir(), 'mangroves-pages-')) : null
if (pages) {
  await cp('index.html', join(pages, 'index.html'))
  await cp('site', join(pages, 'site'), { recursive: true })
}
const server = await preview({
  base: '/Mangroves/',
  build: pages ? { outDir: pages } : {},
  preview: { port: 4184, host: '127.0.0.1', open: false },
})
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1380, height: 900 }, deviceScaleFactor: 0.55 })
const errors = []
page.on('console', (m) => {
  if (m.type() === 'error') {
    errors.push(m.text())
    console.error(m.text())
  }
})
page.on('pageerror', (e) => {
  errors.push(e.stack)
  console.error(e.stack)
})
page.setDefaultTimeout(45000)
const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
const field = (name) => page.locator('.studio').getByLabel(name, { exact: true }).first()
const capture = async (name) => {
  if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE + '/' + name + '.png' })
}
try {
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(
    () =>
      document.querySelector('.force strong')?.textContent?.endsWith('N') &&
      document.querySelector('.force strong').textContent !== '0.00 N',
  )
  await click('Pause simulation')
  await click('Export')
  const flowZip = page.waitForEvent('download')
  await click('OpenFOAM case (ZIP)')
  assert.equal((await flowZip).suggestedFilename(), 'shelter-flow.zip')
  await click('Build')
  await field('Footprint').selectOption('Square')
  await field('Wall openings').selectOption('Honeycomb')
  await capture('build')
  await click('Move')
  await click('Rotate')
  await click('Finish editing')
  await field('Component library').selectOption('Cross brace')
  await click('Add')
  await click('Duplicate part')
  await click('Remove part')
  await click('Undo')
  await click('Redo')
  await click('Materials')
  await field('Recipe name').fill('Team coir')
  await field('Dry bulk density').fill('690')
  await field('Dry bulk density').blur()
  await click('Save & apply recipe')
  await page.waitForURL(/Team%20coir/)
  await capture('material')
  await click('Trials')
  for (const kind of ['site', 'validation']) {
    const link = page.getByRole('link', { name: 'Download ' + kind + ' template' })
    const download = page.waitForEvent('download')
    await link.click()
    const bytes = await readFile(await (await download).path())
    assert.deepEqual(bytes, await readFile('public/' + kind + '-template.csv'))
  }
  const template = await readFile('public/validation-template.csv', 'utf8')
  await field('Check measurements').setInputFiles({
    name: 'synthetic.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(template.replaceAll(',,,', ',3.5,0.2,9')),
  })
  await page.getByRole('button', { name: 'Apply coefficients' }).waitFor()
  console.log('OpenFOAM download, both CSV templates and calibration report OK')
  await field('Version name').fill('A1')
  await click('Save')
  await field('Scenario').selectOption('Gauge replay')
  await field('November 2022 gauge').selectOption('Cendering')
  await field('Weather source').selectOption('Subang airport')
  await field('Duration in hours').selectOption('1')
  await click('Run comparison')
  await page.getByRole('button', { name: 'Results & trace' }).waitFor()
  assert.equal(await page.locator('.studio th').count(), 3)
  await capture('compare')
  console.log('Editor, custom material, undo/redo, saved version and comparison OK')
  await field('Import site CSV').setInputFiles('public/site-template.csv')
  await page.getByText('5 local records', { exact: false }).waitFor()
  await click('Export')
  const dl = page.waitForEvent('download')
  await click('Export MVP Spec (JSON)')
  const filename = await (await dl).path()
  const spec = JSON.parse(await readFile(filename, 'utf8'))
  assert.equal(spec.parameters.scenario, 'Site CSV')
  assert.equal(spec.design.recipes[0].density, 690)
  assert.equal(spec.assembly.length, 8)
  assert.equal(spec.site.length, 5)
  await click('Restore defaults')
  await click('Trials')
  await field('Import design JSON').setInputFiles({
    name: 'trial.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(spec)),
  })
  await page.getByText('5 local records', { exact: false }).waitFor()
  await field('Scenario').selectOption('Thunderstorm')
  await page.getByRole('button', { name: 'Pause simulation', exact: true }).waitFor()
  await page.waitForTimeout(1500)
  await capture('thunderstorm')
  await page.setViewportSize({ width: 390, height: 844 })
  await click('Parameters')
  await click('Build')
  await capture('mobile')
  assert.equal(await field('Footprint').inputValue(), 'Square')
  assert.deepEqual(errors, [])
  console.log('Site CSV, JSON round trip, thunderstorm, and mobile editor OK')
} catch (e) {
  console.log(
    await page
      .locator('body')
      .innerText()
      .then((v) => v.slice(0, 1200))
      .catch(() => ''),
  )
  await capture('error')
  throw e
} finally {
  await browser.close()
  await server.close()
  if (pages) await rm(pages, { recursive: true, force: true })
}
