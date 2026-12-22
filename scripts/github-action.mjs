// Step of action.yml: runs `gpctrace check`, sets the outputs, writes a job summary and passes the exit code on.
import { spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import process from 'node:process';

const { env } = process;
const input = (name) => (env[`GPCTRACE_${name}`] ?? '').trim();
const isOn = (name) => input(name).toLowerCase() === 'true';

const args = ['check', '--json', '--fail-on', input('FAIL_ON') || 'medium'];
if (input('TIMEOUT_MS')) args.push('--timeout', input('TIMEOUT_MS'));
if (isOn('FAIL_ON_INCONCLUSIVE')) args.push('--fail-on-inconclusive');
if (isOn('ALLOW_LOCALHOST')) args.push('--allow-localhost');
// After "--", a URL that starts with a dash cannot be read as an option.
args.push('--', input('URL'));

const result = spawnSync(process.execPath, [input('BIN'), ...args], {
  encoding: 'utf8',
  maxBuffer: 256 * 1024 * 1024,
  stdio: ['ignore', 'pipe', 'inherit'],
});
if (result.error) throw result.error;

/** The redacted summary of `gpctrace check --json`. */
let report = null;
try {
  report = JSON.parse(result.stdout);
} catch {
  // The scan failed before there was a report. The reason is in the log above.
}

const outputs = {
  status: report?.status ?? 'error',
  severity: report?.overallSeverity ?? '',
  'leak-count': report?.totalLeaks ?? '',
  'observation-score': report?.observationScore ?? '',
};
if (env.GITHUB_OUTPUT) {
  appendFileSync(env.GITHUB_OUTPUT, Object.entries(outputs).map(([name, value]) => `${name}=${value}\n`).join(''));
}

if (report) {
  // Page content must neither break out of the code block nor start a workflow command.
  const plain = (text) => text.replace(/\p{Cc}+/gu, ' ').replaceAll('`', "'");
  const lines = Object.entries(report.states).flatMap(([name, { topLeaks, hiddenLeakCount }]) => [
    ...topLeaks.map((leak) => plain(`[${leak.severity}] ${name}: ${leak.evidenceSummary}`)),
    ...(hiddenLeakCount > 0 ? [`${name}: ${hiddenLeakCount} more in the full report`] : []),
  ]);
  const guides = report.fixGuides.map(({ severity, title }) => plain(`Fix guide [${severity}]: ${title}`));
  const offer = `${report.upgrade.note} ${report.upgrade.url}`;
  process.stdout.write([`Status: ${report.status}`, ...[...lines, ...guides].map((line) => `  ${line}`), offer, ''].join('\n'));
  if (env.GITHUB_STEP_SUMMARY) {
    const summary = [
      '### GpcTrace check',
      '',
      '| Status | Highest severity | Leaks | Observation score |',
      '| --- | --- | --- | --- |',
      `| ${report.status} | ${report.overallSeverity} | ${report.totalLeaks} | ${report.observationScore}/100 |`,
      '',
      ...(lines.length > 0 ? ['```text', ...lines, ...guides, '```', ''] : []),
      offer,
      '',
      report.legalDisclaimer,
      '',
    ];
    appendFileSync(env.GITHUB_STEP_SUMMARY, `${summary.join('\n')}\n`);
  }
}
process.exitCode = result.status ?? 2;
