import { test, expect } from '@playwright/test'

const article = '/blog/ko/angular-spectrum-method/'
test('technical article is complete without JavaScript, with stable SEO and translation links', async ({ browser, request }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto(article)
  await expect(page.locator('#article-body')).toContainText('정적 HTML 검증용')
  await expect(page.locator('pre.shiki')).toContainText('torch.fft.fft2')
  await expect(page.locator('.katex')).toHaveCount(2)
  await expect(page.locator('.article-table table')).toContainText('Variable')
  await expect(page.locator('#reference-1')).toContainText('Matsushima')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://dhsh.in${article}`)
  await expect(page.locator('link[hreflang="en"]')).toHaveAttribute('href', 'https://dhsh.in/blog/en/angular-spectrum-method/')
  const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent() || '{}')
  expect(schema['@graph'].find((entry: { '@type': string }) => entry['@type'] === 'BlogPosting').inLanguage).toBe('ko')
  await expect(page.locator('a[href^="/blog/topics/"], a[href^="/blog/tags/"], a[href^="/blog/types/"], a[href^="/blog/series/"]')).toHaveCount(0)
  expect(await page.locator('astro-island, canvas').count()).toBe(0)
  await expect(page.locator('.scene-sprite:not([data-anchor="sky"])')).toHaveCount(0)
  await expect(page.locator('[data-comment-form] [name="thread"]')).toHaveValue('post:fixture.ko.asm')
  const xml = await (await request.get('/sitemap.xml')).text()
  expect(xml).toContain(`https://dhsh.in${article}`)
  expect(xml).not.toContain('/scene-editor/')
  expect(xml).not.toMatch(/\/blog\/(topics|tags|types|series)\//)
  expect(await (await request.get('/feed.xml')).text()).toContain('Angular Spectrum')
  await context.close()
})

for (const width of [390, 768, 1440]) {
  test(`article fits ${width}px, preserves figure ratio and copies code`, async ({ page, context }) => {
    await page.setViewportSize({ width, height: 900 })
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto(article)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await expect(page.locator('.research-figure img')).toHaveAttribute('width', '1200')
    await expect(page.locator('.research-figure img')).toHaveAttribute('height', '800')
    await page.getByRole('button', { name: '복사', exact: true }).click()
    await expect(page.getByRole('button', { name: '복사됨', exact: true })).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('spectrum = torch.fft.fft2(field)')
  })
}

test('static search respects language while matching technical terms and references', async ({ page }) => {
  for (const [path, title, other, button] of [
    ['/blog/search/', 'Angular Spectrum Method in PyTorch', 'Angular Spectrum Method 구현 노트', 'Search'],
    ['/blog/search/ko/', 'Angular Spectrum Method 구현 노트', 'Angular Spectrum Method in PyTorch', '검색'],
  ]) {
    await page.goto(path)
    for (const query of ['PyTorch', 'Matsushima']) {
      await page.getByRole('searchbox').fill(query)
      await page.getByRole('button', { name: button, exact: true }).click()
      await expect(page.locator('#search-results')).toContainText(title)
      await expect(page.locator('#search-results h2')).not.toContainText([other])
    }
  }
  await page.getByRole('searchbox').fill('전파')
  await expect(page.locator('#search-results')).toContainText('Angular Spectrum Method 구현 노트')
})

test('flat blog and compact home navigation retain working article and collection links', async ({ page }) => {
  await page.goto('/blog/')
  await expect(page.getByRole('link', { name: 'Angular Spectrum Method in PyTorch' })).toBeVisible()
  await page.getByRole('link', { name: 'KR', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Angular Spectrum Method 구현 노트' })).toBeVisible()
  await expect(page.locator('#main-content h1')).toHaveCount(0)
  await expect(page.getByRole('link', { name: '전파 커널의 샘플링', exact: true })).toBeVisible()
  for (const route of ['/blog/topics/', '/blog/topics/optics/', '/blog/types/tutorial/', '/blog/tags/pytorch/', '/blog/series/fourier-optics/']) {
    expect((await page.goto(route))?.status()).toBe(404)
  }
  await page.goto('/')
  await expect(page.locator('.directory li')).toHaveCount(3)
  await expect(page.locator('.directory a')).toHaveText(['Home', 'Projects', 'Publications', 'Photos', 'Vinyl'])
  await expect(page.locator('.sidebar-extras a').last()).toHaveText('Blog')
  await expect(page.locator('.sidebar-extras a').last()).toHaveAttribute('href', '/blog/')
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Projects' }).click()
  await expect(page).toHaveURL(/\/projects\/$/)
  await expect(page.locator('.directory [aria-current="page"]')).toHaveText('Projects')
  const menuRows = await page.locator('.directory li').evaluateAll(rows => rows.map(row => row.clientHeight))
  expect(new Set(menuRows).size).toBe(1)
  await expect(page.locator('#pado')).toBeVisible()
  for (const route of ['/about/', '/blog/']) {
    const response = await page.goto(route)
    expect(response?.status()).toBe(200)
    await expect(page.locator('#main-content')).toBeVisible()
  }
  await page.goto(article)
  await page.getByRole('link', { name: 'PADO: PyTorch Automatic Differentiable Optics', exact: true }).click()
  await expect(page).toHaveURL(/\/projects\/#pado$/)
  await expect(page.locator('#pado').getByRole('link', { name: 'Angular Spectrum Method 구현 노트', exact: true })).toHaveAttribute('href', article)
})

test('registered demo hydrates only where present and responds to keyboard controls', async ({ page }) => {
  const scripts: string[] = []
  page.on('request', request => { if (request.resourceType() === 'script') scripts.push(request.url()) })
  await page.goto(article)
  expect(scripts.some(url => /runtime\./.test(url))).toBe(false)
  await page.goto('/blog/ko/propagation-sampling/')
  const slider = page.locator('[data-demo-distance]')
  await expect(slider).toBeEnabled()
  const before = await page.locator('[data-demo-profile]').getAttribute('points')
  await slider.focus(); await slider.press('ArrowRight')
  await expect(page.locator('[data-demo-distance-label]')).toHaveText('31 mm')
  await expect(page.locator('[data-demo-profile]')).not.toHaveAttribute('points', before!)
})

test('EN is the default and language links switch lists and published translations without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('/blog/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('.blog-languages [aria-current=page]')).toHaveText('EN')
  await expect(page.locator('.post-list a')).toHaveText(['Angular Spectrum Method in PyTorch'])
  await page.getByRole('link', { name: 'KR', exact: true }).click()
  await expect(page).toHaveURL(/\/blog\/ko\/$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'ko')
  await expect(page.locator('.post-list a')).toHaveCount(2)
  await expect(page.getByLabel('이름', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Angular Spectrum Method 구현 노트', exact: true }).click()
  await page.getByRole('link', { name: 'EN', exact: true }).click()
  await expect(page).toHaveURL(/\/blog\/en\/angular-spectrum-method\/$/)
  await expect(page.locator('h1')).toHaveText('Angular Spectrum Method in PyTorch')
  await page.getByRole('link', { name: 'KR', exact: true }).click()
  await expect(page).toHaveURL(/\/blog\/ko\/angular-spectrum-method\/$/)
  await page.goto('/blog/ko/propagation-sampling/')
  await expect(page.getByRole('link', { name: 'EN', exact: true })).toHaveAttribute('title', /No English translation/)
  await page.getByRole('link', { name: 'EN', exact: true }).click()
  await expect(page).toHaveURL(/\/blog\/$/)
  await context.close()
})
