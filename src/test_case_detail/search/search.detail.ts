import { expect, type Page, type TestInfo } from '@playwright/test';
import type { SearchCategory } from '../../../config/run';
import type { TestContext } from '../../../utils/steps';
import { WebHelper } from '../../../utils/Helpers/web.helper';
import { HomeKeywords } from '../../keywords/home/home.keywords';
import { SearchResultsKeywords } from '../../keywords/search/search-results.keywords';

export class SearchDetail {
  constructor(private readonly page: Page) {}

  async searchFromHome(term: string, url: string, categories: readonly SearchCategory[], ctx: TestContext) {
    const home = new HomeKeywords(this.page);

    // Step 1: Buka halaman utama dan pastikan navigasi siap.
    await ctx.step('Open home page', 'Home page and navigation are ready.', async observed => {
      await this.page.goto(url);
      await home.expectReady();
      observed('Home page component checks passed.');
      await ctx.capture('Home page');
    });

    const results = new SearchResultsKeywords(this.page, categories);

    // Step 2: Kirim pencarian dan tunggu hasil siap.
    await ctx.step('Search and open results', 'The search form accepts the query and results are ready.', async observed => {
      await home.header.search(term, ctx.capture);
      observed('Search form completed and submitted.');
      await WebHelper.captureReady('Search results', async () => {
        await results.expectReady();
        observed('Search summary and category badges are visible.');
      }, ctx.capture);
    });

    return results;
  }

  async verifyCounts(results: SearchResultsKeywords, searchTerm: string, categories: readonly SearchCategory[], ctx: TestContext, info: TestInfo) {
    await ctx.step('Check search result counts', 'Search term and categories match; category counts sum to a positive total.', async observed => {
      const summary = await results.readSummary();
      const sum = Object.values(summary.counts).reduce((a, b) => a + b, 0);
      const breakdown = Object.entries(summary.counts).map(([name, count]) => `${name}: ${count}`).join(', ');
      const termStatus = summary.term === searchTerm ? 'matches' : 'does not match';

      observed(`Total ${summary.total}; category sum ${sum}; breakdown: ${breakdown}. Search term ${termStatus}.`);
      await info.attach('search-counts', {
        body: JSON.stringify({ ...summary, sum }, null, 2),
        contentType: 'application/json',
      });

      expect(summary.term).toBe(searchTerm);
      expect(Object.keys(summary.counts)).toEqual(categories.map(({ label }) => label));
      expect(summary.total).toBeGreaterThan(0);
      expect(sum).toBe(summary.total);
    });
  }
}
