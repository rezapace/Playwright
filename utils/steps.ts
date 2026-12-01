import type { Page, TestInfo } from '@playwright/test';
import type { Capture } from './evidence';

type StepRecord = { urutan: number; deskripsi: string; expected: string; actual: string; status: string; bukti?: string };
export function recorder(page: Page, info: TestInfo) {
  const steps: StepRecord[] = [];
  return async <T>(deskripsi: string, expected: string, action: (observasi: (text: string) => void) => Promise<T>): Promise<T> => {
    const step: StepRecord = { urutan: steps.length + 1, deskripsi, expected, actual: 'In progress', status: 'partial' };
    steps.push(step);
    try {
      const result = await action(text => { step.actual = text; });
      step.status = 'passed';
      if (step.actual === 'In progress') step.actual = 'Action and checks completed successfully.';
      return result;
    } catch (error) {
      step.status = 'failed';
      step.actual = step.actual === 'In progress' ? 'Action or check failed; see the test error for details.' : `${step.actual} A subsequent action or check failed; see the test error.`;
      throw error;
    } finally {
      try {
        const name = `Step ${step.urutan}`;
        const path = info.outputPath(`step-${step.urutan}.png`);
        if (step.status !== 'passed') throw new Error('Screenshot langkah failed dilewati: readiness belum terjamin');
        await page.screenshot({ path, timeout: 5000 });
        await info.attach(name, { path, contentType: 'image/png' });
        step.bukti = name;
      } catch { /* Halaman mungkin belum tersedia atau telah tertutup. */ }
      await info.attach('langkah-terekam', { body: JSON.stringify(step), contentType: 'application/vnd.cermati.step+json' });
    }
  };
}

export type Step = ReturnType<typeof recorder>;

// Satu objek yang dibawa spec ke detail: capture tahap layar dan recorder langkah selalu dipakai bersama.
export interface TestContext { capture: Capture; step: Step }
