import { expect, type Locator, type Page } from '@playwright/test';
import type { SearchCategory } from '../../../config/run';
import { parseCount } from '../../../utils/parse-count';
import { xpathLiteral } from '../../../utils/xpath';

export class SearchResultsKeywords {
  readonly lblHeading: Locator;
  readonly lblSummary: Locator;
  readonly lblTotal: Locator;
  readonly lblTerm: Locator;
  readonly badgeXPath: string;

  readonly categoryLinks: ReadonlyMap<string, Locator>;

  constructor(readonly page: Page, readonly categories: readonly SearchCategory[]) {
    this.badgeXPath = "xpath=.//*[contains(@class, 'badge')]";
    const badge = page.locator(this.badgeXPath);
    this.categoryLinks = new Map(categories.map(({ label }) => [label, page.locator(`xpath=//a[normalize-space(text())=${xpathLiteral(label)}]`).filter({ has: badge })]));
    this.lblHeading = page.locator("xpath=//h1[normalize-space(.)='Hasil Pencarian']");
    this.lblSummary = page.locator("xpath=//*[contains(@class, 'margin-bottom-20')][.//strong]");
    const summary = this.lblSummary.first();
    this.lblTotal = summary.locator('xpath=.//strong[1]');
    this.lblTerm = summary.locator('xpath=.//em[1]');
  }

  categoryLink(tag: string): Locator {
    return this.categoryLinks.get(this.labelOf(tag))!;
  }

  labelOf(tag: string): string {
    const label = this.categories.find(category => category.tag === tag)?.label;
    if (!label) throw new Error(`Kategori "${tag}" tidak ada di sheet Search Categories.`);
    return label;
  }

  async expectReady() {
    await expect(this.lblHeading, 'Pencarian: judul tidak terlihat').toBeVisible();
    await expect(this.lblSummary, 'Pencarian: ringkasan hasil tidak terlihat').toBeVisible();
    for (const { tag } of this.categories) {
      await expect(this.categoryLink(tag), 'Pencarian: badge kategori tidak terlihat').toBeVisible();
    }
  }

  async readSummary() {
    await this.expectReady();
    const total = parseCount(await this.lblTotal.innerText());
    const term = (await this.lblTerm.innerText()).trim();
    const counts: Record<string, number> = {};
    for (const { label, tag } of this.categories) {
      const link = this.categoryLink(tag);
      await expect(link).toContainText(label);
      counts[label] = parseCount(await link.locator(this.badgeXPath).innerText());
    }
    return { term, total, counts };
  }
}
