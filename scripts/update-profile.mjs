import fs from "node:fs";

const USER = "tanzim3010";
const MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

async function getJson(url, useAuth = false) {
  const headers = { "User-Agent": "tanzim3010-profile-updater" };
  if (useAuth && process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

function buildContributionsSvg(data) {
  const cols = ["#151c24", "#0e4429", "#006d32", "#26a641", "#39d353"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const map = new Map(data.contributions.map((c) => [c.date, c]));

  const end = new Date();
  end.setUTCHours(0, 0, 0, 0);
  const start = new Date(end);
  start.setUTCDate(end.getUTCDate() - 364 - end.getUTCDay());

  let cells = "";
  let labels = "";
  let prevMonth = -1;

  for (let i = 0; i < 371; i++) {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    if (d > end) break;

    const col = Math.floor(i / 7);
    const row = i % 7;
    const x = 16 + col * 15;
    const y = 92 + row * 13;

    if (row === 0 && d.getUTCMonth() !== prevMonth) {
      prevMonth = d.getUTCMonth();
      labels += `<text x="${x}" y="82" fill="#6b7c8f" font-size="10.5" class="m">${months[prevMonth]}</text>`;
    }

    const key = d.toISOString().slice(0, 10);
    const item = map.get(key) || { level: 0, count: 0 };
    cells += `<rect x="${x}" y="${y}" width="11" height="11" rx="2" fill="${cols[item.level] || cols[0]}"><title>${key}: ${item.count} contributions</title></rect>`;
  }

  const total = data.total?.lastYear ?? 0;
  return `<svg viewBox="0 0 840 218" width="840" height="218" xmlns="http://www.w3.org/2000/svg">
  <defs><style>.m{font-family:${MONO}}</style></defs>
  <rect x="0.5" y="0.5" width="839" height="217" rx="10" fill="#0e141b" stroke="#1c2733"/>
  <line x1="1" y1="33" x2="839" y2="33" stroke="#1c2733"/>
  <text x="16" y="21" fill="#c9d4e0" font-size="11.5" font-weight="500" class="m">[contributions]</text>
  <text x="824" y="21" text-anchor="end" fill="#6b7c8f" font-size="11" class="m">@${USER}</text>
  <text x="16" y="60" fill="#c9d4e0" font-size="13.5" font-weight="700" class="m">${total} contributions in the last year</text>
  ${labels}
  ${cells}
  <g transform="translate(715, 193)" font-size="10.5" fill="#6b7c8f" class="m">
    <text x="0" y="8">less</text>
    <rect x="30" width="10" height="10" rx="2" fill="#151c24"/>
    <rect x="44" width="10" height="10" rx="2" fill="#0e4429"/>
    <rect x="58" width="10" height="10" rx="2" fill="#006d32"/>
    <rect x="72" width="10" height="10" rx="2" fill="#26a641"/>
    <rect x="86" width="10" height="10" rx="2" fill="#39d353"/>
    <text x="102" y="8">more</text>
  </g>
</svg>\n`;
}

function buildStreakSvg(contributions) {
  const sorted = [...contributions].sort((a, b) => a.date.localeCompare(b.date));
  let longest = 0;
  let run = 0;
  for (const day of sorted) {
    if (day.count > 0) {
      run++;
      if (run > longest) longest = run;
    } else {
      run = 0;
    }
  }

  let current = 0;
  for (let i = sorted.length - 1; i >= 0; i--) {
    if (sorted[i].count > 0) current++;
    else if (i < sorted.length - 1) break;
  }

  const last14 = sorted.slice(-14);
  const bars = last14
    .map((d, idx) => {
      const fill = d.count === 0 ? "#1c2733" : idx >= 11 ? "#a855f7" : "#60a5fa";
      return `<rect x="${idx * 27}" width="24" height="7" rx="1" fill="${fill}"/>`;
    })
    .join("");

  return `<svg viewBox="0 0 412 178" width="412" height="178" xmlns="http://www.w3.org/2000/svg">
  <defs><style>.m{font-family:${MONO}}</style></defs>
  <rect x="0.5" y="0.5" width="411" height="177" rx="10" fill="#0e141b" stroke="#1c2733"/>
  <line x1="1" y1="33" x2="411" y2="33" stroke="#1c2733"/>
  <circle cx="18" cy="17" r="4.5" fill="#fbbf24"/>
  <circle cx="34" cy="17" r="4.5" fill="#38bdf8"/>
  <circle cx="50" cy="17" r="4.5" fill="#a855f7"/>
  <text x="64" y="21" fill="#c9d4e0" font-size="11.5" font-weight="500" class="m">[streak]</text>
  <text x="398" y="21" text-anchor="end" fill="#6b7c8f" font-size="11" class="m">@${USER}</text>
  <g transform="translate(18, 52) scale(3)" shape-rendering="crispEdges">
    <path fill="#a855f7" d="M5 0h2v2h1v2h1v2h1v4h-1v2H8v1H4v-1H3v-2H2V8h1V6h1V3h1z"/>
    <path fill="#fbbf24" d="M5 7h2v2h1v3H4V9h1z"/>
  </g>
  <text x="68" y="84" fill="#c9d4e0" font-size="34" font-weight="700" class="m">${current}</text>
  <text x="${current >= 10 ? 116 : 96}" y="84" fill="#a855f7" font-size="11.5" font-weight="700" class="m">DAYS</text>
  <text x="68" y="101" fill="#6b7c8f" font-size="10.5" class="m">CURRENT STREAK · ${current > 0 ? "ACTIVE" : "IDLE"}</text>
  <line x1="312" y1="54" x2="312" y2="104" stroke="#1c2733"/>
  <text x="328" y="70" fill="#6b7c8f" font-size="10.5" class="m">LONGEST</text>
  <text x="328" y="90" fill="#c9d4e0" font-size="15" font-weight="700" class="m">${longest}d</text>
  <text x="16" y="132" fill="#6b7c8f" font-size="11" class="m">LAST 14 DAYS</text>
  <g transform="translate(16, 144)">${bars}</g>
</svg>\n`;
}

function buildStatsSvg(user, repos, prCount) {
  const stars = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const langCounts = {};
  for (const r of repos) {
    if (!r.fork && r.language) {
      langCounts[r.language] = (langCounts[r.language] || 0) + 1;
    }
  }
  const top = Object.entries(langCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);
  const totalLang = top.reduce((s, [, c]) => s + c, 0) || 1;
  const palette = ["#a855f7", "#38bdf8", "#60a5fa", "#fbbf24"];

  let barX = 0;
  let barRects = "";
  let legX = 0;
  let legItems = "";

  top.forEach(([lang, count], idx) => {
    const pct = Math.round((count / totalLang) * 100);
    const w = idx === top.length - 1 ? 384 - barX : Math.round((count / totalLang) * 384);
    const color = palette[idx];
    barRects += `<rect x="${barX}" width="${Math.max(w, 4)}" height="7" rx="${idx === 0 || idx === top.length - 1 ? 2 : 0}" fill="${color}"/>`;
    barX += w;

    legItems += `<rect x="${legX}" y="-8" width="7" height="7" fill="${color}"/><text x="${legX + 12}" y="0">${lang} ${pct}%</text>`;
    legX += (lang.length + String(pct).length + 4) * 6.4 + 14;
  });

  return {
    stars,
    svg: `<svg viewBox="0 0 412 178" width="412" height="178" xmlns="http://www.w3.org/2000/svg">
  <defs><style>.m{font-family:${MONO}}</style></defs>
  <rect x="0.5" y="0.5" width="411" height="177" rx="10" fill="#0e141b" stroke="#1c2733"/>
  <line x1="1" y1="33" x2="411" y2="33" stroke="#1c2733"/>
  <circle cx="18" cy="17" r="4.5" fill="#fbbf24"/>
  <circle cx="34" cy="17" r="4.5" fill="#a855f7"/>
  <text x="48" y="21" fill="#c9d4e0" font-size="11.5" font-weight="500" class="m">[github stats]</text>
  <text x="398" y="21" text-anchor="end" fill="#6b7c8f" font-size="11" class="m">@${USER}</text>
  <g transform="translate(14, 46)">
    <rect x="0" width="90" height="58" rx="4" fill="#0e141b" stroke="#1c2733"/>
    <text x="10" y="18" fill="#6b7c8f" font-size="10" class="m">STARS</text>
    <text x="10" y="45" fill="#c9d4e0" font-size="22" font-weight="700" class="m">${stars}</text>
    <rect x="98" width="90" height="58" rx="4" fill="#0e141b" stroke="#1c2733"/>
    <text x="108" y="18" fill="#6b7c8f" font-size="10" class="m">REPOS</text>
    <text x="108" y="45" fill="#c9d4e0" font-size="22" font-weight="700" class="m">${user.public_repos}</text>
    <rect x="196" width="90" height="58" rx="4" fill="#0e141b" stroke="#1c2733"/>
    <text x="206" y="18" fill="#6b7c8f" font-size="10" class="m">FOLLOWERS</text>
    <text x="206" y="45" fill="#c9d4e0" font-size="22" font-weight="700" class="m">${user.followers}</text>
    <rect x="294" width="90" height="58" rx="4" fill="#0e141b" stroke="#1c2733"/>
    <text x="304" y="18" fill="#6b7c8f" font-size="10" class="m">PULL REQS</text>
    <text x="304" y="45" fill="#c9d4e0" font-size="22" font-weight="700" class="m">${prCount}</text>
  </g>
  <g transform="translate(14, 118)">${barRects}</g>
  <g transform="translate(14, 146)" font-size="10.5" fill="#6b7c8f" class="m">${legItems}</g>
</svg>\n`,
  };
}

async function main() {
  const [user, repos, prs, contrib] = await Promise.all([
    getJson(`https://api.github.com/users/${USER}`, true),
    getJson(`https://api.github.com/users/${USER}/repos?per_page=100`, true),
    getJson(`https://api.github.com/search/issues?q=author:${USER}+type:pr`, true),
    getJson(`https://github-contributions-api.jogruber.de/v4/${USER}?y=last`),
  ]);

  fs.writeFileSync("assets/contributions.svg", buildContributionsSvg(contrib));
  fs.writeFileSync("assets/streak.svg", buildStreakSvg(contrib.contributions));

  const prCount = prs?.total_count ?? 9;
  const { stars, svg: statsSvg } = buildStatsSvg(user, repos, prCount);
  fs.writeFileSync("assets/stats.svg", statsSvg);

  if (fs.existsSync("assets/hero.svg")) {
    const hero = fs.readFileSync("assets/hero.svg", "utf8").replace(
      /(<text id="repos-val"[^>]*>): [^<]+(<\/text>)/,
      `$1: ${user.public_repos} public · ★ ${stars} stars$2`
    );
    fs.writeFileSync("assets/hero.svg", hero);
  }

  if (fs.existsSync("assets/chip-repos.svg")) {
    const chip = fs.readFileSync("assets/chip-repos.svg", "utf8").replace(
      /(<text id="chip-repos-val"[^>]*>)[^<]+(<\/text>)/,
      `$1${user.public_repos} Repositories$2`
    );
    fs.writeFileSync("assets/chip-repos.svg", chip);
  }

  const repoMap = new Map(repos.map((r) => [r.name.toLowerCase(), r]));
  const uni = repoMap.get("uniswap");
  if (uni && fs.existsSync("assets/chip-uniswap.svg")) {
    const uChip = fs.readFileSync("assets/chip-uniswap.svg", "utf8").replace(
      /(<text id="chip-uniswap-val"[^>]*>)[^<]+(<\/text>)/,
      `$1UniSwap ★ ${uni.stargazers_count}$2`
    );
    fs.writeFileSync("assets/chip-uniswap.svg", uChip);
  }

  const cardSpecs = [
    ["uniswap", "TypeScript", "assets/repo-uniswap.svg"],
    ["greygym", "C#", "assets/repo-greygym.svg"],
    ["tetris", "Python", "assets/repo-tetris.svg"],
    ["skycast", "CSS", "assets/repo-skycast.svg"],
  ];

  for (const [name, lang, file] of cardSpecs) {
    const r = repoMap.get(name);
    if (r && fs.existsSync(file)) {
      const updated = fs.readFileSync(file, "utf8").replace(
        new RegExp(`(<text id="meta-${name}"[^>]*>)[^<]+(<\\/text>)`),
        `$1${lang} · ★ ${r.stargazers_count} · Forks ${r.forks_count} · OSS$2`
      );
      fs.writeFileSync(file, updated);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
