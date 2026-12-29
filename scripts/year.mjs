// Draws my last year on GitHub, week by week: assets/year-dark.svg and assets/year-light.svg.
import { writeFileSync } from 'node:fs';

const query = `{ user(login: "Banderos14") { contributionsCollection { contributionCalendar {
  totalContributions weeks { firstDay contributionDays { contributionCount } } } } } }`;
const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query }),
});
const { data, errors } = await res.json();
if (!res.ok || errors) throw new Error(JSON.stringify(errors ?? res.status));

const { totalContributions, weeks } = data.user.contributionsCollection.contributionCalendar;
const counts = weeks.map((w) => w.contributionDays.reduce((sum, d) => sum + d.contributionCount, 0));
const best = Math.max(...counts, 1);
const month = (iso) => new Date(iso).toLocaleString('en', { month: 'short', timeZone: 'UTC' });

const W = 1200;
const BASE = 262;
const TALL = 150;
const step = (W - 8) / weeks.length;
const bars = counts
  .map((n, i) => {
    const h = n ? Math.max(8, (n / best) * TALL) : 4;
    return `<rect x="${(4 + i * step).toFixed(1)}" y="${(BASE - h).toFixed(1)}" width="${(step - 6).toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(6, h / 2)}" class="${n ? 'on' : 'off'}"/>`;
  })
  .join('');
let last = -9;
const months = weeks
  .map((w, i) => {
    if ((i && month(w.firstDay) === month(weeks[i - 1].firstDay)) || i - last < 3 || i > weeks.length - 3) return '';
    last = i;
    return `<text x="${(4 + i * step).toFixed(1)}" y="${BASE + 32}" class="m">${month(w.firstDay)}</text>`;
  })
  .join('');

for (const [name, ink, soft, empty] of [
  ['dark', '#f0f6fc', '#9198a1', '#30363d'],
  ['light', '#1f2328', '#59636e', '#d1d9e0'],
]) {
  writeFileSync(
    new URL(`../assets/year-${name}.svg`, import.meta.url),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 306" role="img" aria-label="${totalContributions} contributions in the last year">
<style>text{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}.n{font-size:54px;font-weight:700;fill:${ink}}.s{font-size:25px;fill:${soft}}.m{font-size:20px;fill:${soft}}.on{fill:#fb9526}.off{fill:${empty}}</style>
<text x="4" y="52"><tspan class="n">${totalContributions}</tspan><tspan class="s" dx="14">contributions in the last year</tspan></text>
${bars}${months}
</svg>
`,
  );
}
