import { createWriteStream } from 'node:fs';
import { copyFile, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { finished } from 'node:stream/promises';
import { stripVTControlCharacters } from 'node:util';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { FullConfig, FullResult, Reporter, Suite, TestCase, TestResult } from '@playwright/test/reporter';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { runSettings } from '../config/run';

const exec = promisify(execFile);
const safeName = (value: string) => value.normalize('NFKD').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'test';
const pad = (n: number) => String(n).padStart(2, '0');

export default class Artifacts implements Reporter {
  private tests: TestCase[] = [];
  private workers = 0;
  private startedAt = new Date();
  onBegin(config: FullConfig, suite: Suite) {
    this.startedAt = new Date();
    this.tests = suite.allTests();
    this.workers = config.workers;
  }
  async onEnd(run: FullResult) {
    if (!this.tests.length || process.argv.includes('--list')) return;
    try {
      await this.report(run);
    } catch (error) {
      console.error('Failed to write PDF/XLSX report or persist evidence; test output retained:', error);
      return { status: 'failed' as const };
    }
  }
  private async report(run: FullResult) {
    const { cases, headed } = runSettings();
    const now = this.startedAt;
    const date = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}`;
    const time = `${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
    const timestamp = `${date.replace(/-/g, '')}_${time.replace(/-/g, '')}`;
    const dateDir = join('Report', date);
    await mkdir(dateDir, { recursive: true });
    // A permanent atomic reservation makes the cycle unique even across concurrent processes.
    let cycle = 1;
    for (const entry of await readdir(dateDir)) {
      const match = /^(\d+)-/.exec(entry);
      if (match) cycle = Math.max(cycle, Number(match[1]) + 1);
    }
    let runDir: string;
    for (;;) {
      try {
        await mkdir(join(dateDir, `.cycle-${cycle}`));
        runDir = join(dateDir, `${cycle}-${time}`);
        await mkdir(runDir);
        break;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
        cycle++;
      }
    }
    const used = new Set<string>();
    const errors: string[] = [];
    for (const test of this.tests) {
      const label = safeName(test.title.replace(/^\[[^\]]+\]\s*/, ''));
      const finalStatus = test.results.at(-1)?.status;
      const outcome = finalStatus === 'passed' ? 'PASS' : 'FAIL';
      let name = `${outcome}_${label}`, suffix = 2;
      while (used.has(name.toLowerCase())) name = `${outcome}_${label}_${suffix++}`;
      used.add(name.toLowerCase());
      const root = join(runDir, name);
      try {
        await mkdir(join(root, 'evidence'), { recursive: true });
        await this.reportCase(root, `${outcome}_${timestamp}_${name.slice(outcome.length + 1)}`, test, run, cases, headed);
      } catch (error) {
        errors.push(`${name}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    console.log(`Reports and evidence: ${runDir}/`);
    if (errors.length) throw new Error(errors.join('\n'));
  }
  private async reportCase(root: string, prefix: string, test: TestCase, run: FullResult, cases: ReturnType<typeof runSettings>['cases'], headed: boolean) {
    const id = /^\[([^\]]+)\]/.exec(test.title)?.[1];
    const input = id && Object.hasOwn(cases, id) ? cases[id as keyof typeof cases] : undefined;
    if (!input) throw new Error('No matching workbook input for test');
    const project = test.parent.project()?.name ?? '';
    const book = new ExcelJS.Workbook();
    const summary = book.addWorksheet('Run');
    summary.addRows([['Status',run.status],['Duration (ms)',run.duration],['Workers',this.workers],['Headed (setting)',headed]]);
    const sheet = book.addWorksheet('Test Results');
    sheet.addRow(['ID','Test Case','URL','Menu','Target','Category','Syariah','Query','Project','Attempt','Status','Duration (ms)','Actual (JSON)','Video','Screenshot','Error']);
    const stepsSheet = book.addWorksheet('Steps');
    stepsSheet.addRow(['ID','Project','Attempt','Order','Description','Expected Result','Actual Result','Status','Screenshot Evidence']);
    const evidence = book.addWorksheet('Evidence');
    evidence.addRow(['ID','Project','Attempt','Stage','Type','Relative Report Path']);
    const pdf = new PDFDocument({ size:'A4', margin:40, bufferPages:true });
    const stream = createWriteStream(join(root,`${prefix}.pdf`));
    pdf.pipe(stream);
    const done = finished(stream);
    void done.catch(() => {});
    const failures: string[] = [];
    try {
      pdf.fontSize(21).text('Cermati Playwright Test Report');
      pdf.moveDown().fontSize(11).text(`Run: ${run.status}\nDuration: ${run.duration} ms\nWorkers: ${this.workers}\nHeaded (setting): ${headed}`);
      const attempts: (TestResult | undefined)[] = test.results.length ? test.results : [undefined];
      let videoCount = 0;
      for (const result of attempts) {
        const attempt = result ? result.retry + 1 : 0;
        const status = result?.status ?? 'not-run';
        const error = stripVTControlCharacters(result?.errors.map(e => e.message ?? e.value ?? '').join('\n') ?? '');
        const actual = Object.fromEntries((result?.attachments ?? []).filter(a => a.contentType === 'application/json' && a.body).map(a => [a.name, JSON.parse(a.body!.toString())]));
        const images: { name:string; path:string }[] = [], videos: string[] = [];
        const dir = `evidence/attempt-${attempt}`;
        for (const [n,a] of (result?.attachments ?? []).entries()) {
          if (!/^(image|video)\//.test(a.contentType) || (!a.path && !a.body)) continue;
          await mkdir(join(root,dir), { recursive:true });
          const filename = `${n+1}-${safeName(a.path ? basename(a.path).replace(/\.[^.]+$/, '') : a.name)}`;
          const isVideo = a.contentType.startsWith('video/');
          const source = isVideo ? `attempt-${attempt}-${filename}.webm` : `${dir}/${filename}.png`;
          if (a.path) await copyFile(a.path, join(root,source));
          else await writeFile(join(root,source), a.body!);
          let path = source;
          let type = a.contentType;
          if (a.contentType.startsWith('video/')) {
            videoCount++;
            path = `${prefix}${videoCount === 1 ? '' : `_attempt-${attempt}_${videoCount}`}_Compress.mp4`;
            try {
              await exec('ffmpeg', ['-nostdin','-v','error','-y','-i',join(root,source),'-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',join(root,path)]);
              type = 'video/mp4';
            } catch {
              await rm(join(root,path), { force:true });
              failures.push(`Attempt ${attempt}: video conversion failed; install ffmpeg with libx264 and ensure it is on PATH. Original WebM retained at ${source}.`);
              path = source;
            }
            videos.push(path);
          } else images.push({ name:a.name, path });
          const row = evidence.addRow([id,project,attempt,a.name,type,path]);
          row.getCell(6).value = { text: path, hyperlink: path };
        }
        sheet.addRow([id,input.name,input.url,input.menu,input.target,input.category,input.syariah,input.query,project,attempt,status,result?.duration ?? null,JSON.stringify(actual).slice(0,32000),videos.join('\n'),images.map(a=>a.path).join('\n'),error.slice(0,32000)]);
        const steps = (result?.attachments ?? []).filter(a => a.contentType === 'application/vnd.cermati.step+json' && a.body).map(a => JSON.parse(a.body!.toString()) as {urutan:number; deskripsi:string; expected:string; actual:string; status:string; bukti?:string}).sort((a,b) => a.urutan-b.urutan);
        for (const step of steps) {
          const image = images.find(item => item.name === step.bukti);
          const row = stepsSheet.addRow([id,project,attempt,step.urutan,step.deskripsi,step.expected,step.actual,step.status,image?.path ?? 'Not available']);
          if (image) row.getCell(9).value = { text: image.path, hyperlink: image.path };
        }
        pdf.addPage().fontSize(17).text(`${id} - ${input.name}`);
        pdf.moveDown().fontSize(11).text(`${project} | Attempt ${attempt} | ${status} | ${result?.duration ?? '-'} ms`);
        pdf.moveDown().fontSize(13).text('Executed Steps');
        if (!steps.length) pdf.fontSize(10).text('No steps recorded.');
        for (const step of steps) {
          const image = images.find(item => item.name === step.bukti);
          pdf.moveDown().fontSize(11).text(`${step.urutan}. ${step.deskripsi} — ${step.status}`);
          pdf.fontSize(10).text(`Expected Result: ${step.expected}\nActual Result: ${step.actual}\nEvidence: ${image?.path ?? 'Not available'}`);
        }
        pdf.moveDown().fontSize(11).text('INPUT');
        for (const [key,value] of Object.entries(input)) if (value !== null && value !== '') pdf.text(`${key}: ${value}`);
        pdf.moveDown().text('ACTUAL RESULT').text(JSON.stringify(actual,null,2));
        pdf.moveDown().text('VIDEO').text(videos.join('\n') || 'Not available');
        pdf.moveDown().text(`SCREENSHOT: ${images.length} (see evidence pages below)`);
        if (error) pdf.moveDown().text('ERROR').text(error);
        // Fixed cells keep captions and images separate even for long names or paths.
        for (let start = 0; start < images.length; start += 6) {
          pdf.addPage();
          pdf.fontSize(12).text(`${id} | Attempt ${attempt} | Screenshot evidence`, 40, 48, { width: 515, height: 18, ellipsis: true });
          for (const [index, image] of images.slice(start, start + 6).entries()) {
            const x = 40 + (index % 2) * 260, y = 78 + Math.floor(index / 2) * 229;
            pdf.fontSize(9).text(`${start + index + 1}. ${stripVTControlCharacters(image.name).replace(/\s+/g, ' ')}`, x, y, { width: 245, height: 22, ellipsis: true });
            pdf.fontSize(8).text(image.path, x, y + 24, { width: 245, height: 22, ellipsis: true });
            try {
              pdf.image(join(root, image.path), x, y + 50, { fit: [245, 168], align: 'center', valign: 'center' });
            } catch (error) {
              pdf.fontSize(9).text('Image unavailable or invalid; original retained at the path above.', x, y + 55, { width: 245, height: 42, ellipsis: true });
              console.warn(`Cannot embed screenshot ${image.path}: ${error instanceof Error ? error.message : String(error)}`);
            }
          }
        }
      }
      const pages = pdf.bufferedPageRange();
      for (let i=0; i<pages.count; i++) {
        pdf.switchToPage(i);
        pdf.fontSize(8).text('Cermati Playwright Test Report', 40, 20, { width: 400, lineBreak: false });
        pdf.fontSize(9).text(`${i+1} / ${pages.count}`, 40, 790, { width: 515, align: 'right', lineBreak: false });
      }
    } finally { pdf.end(); await done; }
    for (const ws of [sheet,evidence,stepsSheet]) {
      ws.getRow(1).font = { bold:true };
      ws.views = [{state:'frozen',ySplit:1}];
      ws.columns.forEach((col,i) => { col.width = i < 2 ? (i === 0 ? 12 : 48) : 25; });
      ws.autoFilter = { from:{row:1,column:1},to:{row:1,column:ws.columnCount} };
    }
    await book.xlsx.writeFile(join(root,`${prefix}.xlsx`));
    if (failures.length) throw new Error(failures.join('\n'));
  }
}
