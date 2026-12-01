const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const ExcelJS = require('exceljs');
const root = path.resolve(__dirname, '..');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(require('node:fs').readFileSync(filename, 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS, esModuleInterop:true, target:ts.ScriptTarget.ES2022}}).outputText, filename);
const pwRequire = require;
const Artifacts = pwRequire(path.join(root, 'utils/artifacts.ts')).default;
const makeTest = (status, retry = 0, attachments = []) => ({ title: '[RD01] Reksadana_P_001_Open_Landing', parent: { project: () => ({ name: 'chromium' }) }, results: [{ status, retry, attachments, errors: [], duration: 1 }] });
(async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'reporter-check-'));
  const previousCwd = process.cwd(), previousPath = process.env.PATH;
  try {
    // Workbook is read from the project but reports are isolated in the temporary directory.
    process.chdir(root);
    pwRequire(path.join(root, 'config/run.ts')).runSettings();
    process.chdir(tmp);
    const make = tests => { const r = new Artifacts(); r.onBegin({workers:1}, {allTests:()=>tests}); r.startedAt = new Date(2024, 0, 2, 3, 4, 5); return r; };
    const end = {status:'passed', duration:1};
    await Promise.all([make([makeTest('passed'),makeTest('passed'),makeTest('failed')]).onEnd(end), make([makeTest('passed')]).onEnd(end)]);
    const day = path.join(tmp,'Report','2024-01-02');
    const runs = (await fs.readdir(day)).filter(x=>/^\d+-/.test(x));
    assert.equal(runs.length,2);
    const names = await Promise.all(runs.map(x=>fs.readdir(path.join(day,x))));
    const combined = names.find(x=>x.length===3);
    assert.deepEqual(combined.sort(),['FAIL_Reksadana_P_001_Open_Landing','PASS_Reksadana_P_001_Open_Landing','PASS_Reksadana_P_001_Open_Landing_2'].sort());
    const pdf = 'PASS_20240102_030405_Reksadana_P_001_Open_Landing.pdf';
    assert((await fs.readdir(path.join(day,runs[names.indexOf(combined)],'PASS_Reksadana_P_001_Open_Landing'))).includes(pdf));
    const fake = path.join(tmp,'bin'); await fs.mkdir(fake);
    const ffmpeg = path.join(fake,'ffmpeg'); await fs.writeFile(ffmpeg,'#!/bin/sh\nexit 1\n',{mode:0o755}); process.env.PATH = fake;
    const reporter = make([makeTest('failed',0,[{name:'video',contentType:'video/webm',body:Buffer.from('source')}])]);
    const result = await reporter.onEnd({status:'failed',duration:1});
    assert.equal(result.status,'failed');
    const all = (await fs.readdir(day)).filter(x=>/^\d+-/.test(x));
    const latest = all.find(x=>!runs.includes(x));
    const folder = path.join(day,latest,'FAIL_Reksadana_P_001_Open_Landing');
    const files = await fs.readdir(folder);
    assert(files.some(x=>x.endsWith('.webm'))); assert(!files.some(x=>x.endsWith('.mp4')));
    const workbook = new ExcelJS.Workbook(); await workbook.xlsx.readFile(path.join(folder,files.find(x=>x.endsWith('.xlsx'))));
    const link = workbook.getWorksheet('Evidence').getRow(2).getCell(6).value.hyperlink;
    assert.equal((await fs.readFile(path.join(folder,link))).toString(),'source');
    console.log('Deterministic reporter checks passed: PASS/FAIL, duplicate names, simultaneous cycles, failed conversion and XLSX source link.');
  } finally { process.env.PATH = previousPath; process.chdir(previousCwd); await fs.rm(tmp,{recursive:true,force:true}); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
