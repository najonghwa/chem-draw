// 시험 도우미 — serve.py 를 임시 저장 폴더로 따로 켠다(진짜 틀 data/ 를 건드리지 않게)
// playwright-core 가 없으면: npm i --no-save playwright-core && npx playwright-core install chromium
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), net = require('net');

const ROOT = path.join(__dirname, '..');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core');
const launch = () => chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });

async function startServer() {
  const port = await freePort();
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'chemdraw-'));
  const py = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
  const proc = spawn(py, [path.join(ROOT, 'serve.py'), String(port)], { env: { ...process.env, CHEMDRAW_DATA: data }, stdio: 'ignore' });
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(url)).ok) break; } catch (e) { /* 아직 안 켜짐 */ }
    await new Promise(r => setTimeout(r, 100));
  }
  return {
    url, data,
    file: () => { try { return JSON.parse(fs.readFileSync(path.join(data, 'templates.json'), 'utf8')); } catch (e) { return null; } },
    close: async () => { proc.kill(); await new Promise(r => setTimeout(r, 300)); try { fs.rmSync(data, { recursive: true, force: true }); } catch (e) { /* 지우기 실패는 무시 */ } }
  };
}

// 결과 모으기: ok(이름, 맞나, 덧붙일 값) → 끝에 report() 가 찍고 틀린 수를 돌려준다
function checker() {
  const log = [];
  return {
    ok: (name, cond, extra) => log.push((cond ? 'OK   ' : 'FAIL ') + name + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')),
    report: () => {
      const fails = log.filter(l => l.startsWith('FAIL')).length;
      console.log(log.join('\n'));
      console.log(fails ? `틀림 ${fails}` : `모두 통과 ${log.length}`);
      return fails;
    }
  };
}

module.exports = { ROOT, launch, startServer, checker };
