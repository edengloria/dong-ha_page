import { test, expect } from '@playwright/test'

test('the curated work desk is navigable without scripts, filters by locale, and keeps article URLs', async ({ browser, request }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } })
  try {
    const page = await context.newPage()
    await page.goto('/blog/')
    await page.getByRole('link', { name: 'Work Notes', exact: true }).click()
    await expect(page).toHaveURL(/\/blog\/work\/$/)
    await expect(page.getByRole('heading', { name: 'Work Notes' })).toBeVisible()
    await expect(page.locator('main .post-list a')).toHaveCount(1)
    await expect(page.locator('main .post-list a')).toHaveAttribute('href', '/blog/en/angular-spectrum-method/')
    await expect(page.locator('main .work-excerpt')).toContainText('static rendering fixture')
    await expect(page.locator('head link[hreflang="ko"]')).toHaveAttribute('href', 'https://dhsh.in/blog/work/ko/')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.getByRole('link', { name: 'KR', exact: true }).click()
    await expect(page).toHaveURL(/\/blog\/work\/ko\/$/)
    await expect(page.getByRole('heading', { name: '회사에서 배운 것들' })).toBeVisible()
    await expect(page.locator('main')).toContainText('아직 공개된 글이 없습니다.')
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex,follow')
    await page.getByRole('link', { name: '전체 글', exact: true }).click()
    await expect(page).toHaveURL(/\/blog\/ko\/$/)
    expect((await request.get('/feed.xml')).ok()).toBe(true)
    expect((await request.get('/blog/search/ko/')).ok()).toBe(true)
  } finally {
    await context.close()
  }
})
