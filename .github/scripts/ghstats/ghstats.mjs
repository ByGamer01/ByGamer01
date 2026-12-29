// Vendored from https://github.com/rowkavdev/GitHub-profile-stats (ghstats.dev), MIT, see LICENSE.
// Commit 93608ca38ab5740d4b51fc5b41f5b65a8155dacc, bundled with esbuild 0.25.0. Do not edit.
// ghs/src/lib/github.ts
var GITHUB_GRAPHQL = "https://api.github.com/graphql";
var GITHUB_TOKEN_ENV_KEYS = [
  "GITHUB_TOKEN",
  "GH_TOKEN",
  "GITHUB_ACCESS_TOKEN"
];
function getGitHubToken() {
  for (const key of GITHUB_TOKEN_ENV_KEYS) {
    const token = process.env[key];
    if (token && token.trim().length > 0) {
      return token.trim();
    }
  }
  return void 0;
}
function getGitHubAuthError(status) {
  if (status === 401) {
    return "GitHub API authentication failed (401). Check that GITHUB_TOKEN, GH_TOKEN, or GITHUB_ACCESS_TOKEN is set and still valid.";
  }
  if (status === 403) {
    return "GitHub API access was forbidden (403). Your token may be missing required access or you may have hit a secondary rate limit.";
  }
  return `GitHub API responded with status ${status}`;
}
var QUERY = `
query($username: String!) {
  user(login: $username) {
    name
    login
    avatarUrl
    bio
    followers {
      totalCount
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      privacy: PUBLIC
      orderBy: { field: STARGAZERS, direction: DESC }
      isFork: false
    ) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
    contributionsCollection {
      contributionYears
      totalCommitContributions
      totalIssueContributions
      totalPullRequestContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            contributionCount
            date
          }
        }
      }
    }
  }
}`;
var DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function calculateStreak(days) {
  const dayNumber = (date) => Math.floor(Date.parse(`${date}T00:00:00Z`) / 864e5);
  const active = [...new Set(
    days.filter((day) => day.contributionCount > 0).map((day) => dayNumber(day.date))
  )].sort((a, b) => a - b);
  const todayNumber = Math.floor(Date.now() / 864e5);
  const past = active.filter((n) => n <= todayNumber);
  let longest = 0;
  let run = 0;
  for (let i = 0; i < past.length; i++) {
    run = i > 0 && past[i] === past[i - 1] + 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
  }
  let current = 0;
  const last = past[past.length - 1];
  if (last !== void 0 && last >= todayNumber - 1) {
    current = 1;
    for (let i = past.length - 2; i >= 0 && past[i] === past[i + 1] - 1; i--) current++;
  }
  return { current, longest };
}
function calculateWeeklyTrend(days) {
  const now = /* @__PURE__ */ new Date();
  const weekAgo = new Date(now);
  weekAgo.setUTCDate(weekAgo.getUTCDate() - 7);
  const twoWeeksAgo = new Date(now);
  twoWeeksAgo.setUTCDate(twoWeeksAgo.getUTCDate() - 14);
  const today = now.toISOString().split("T")[0];
  const weekAgoStr = weekAgo.toISOString().split("T")[0];
  const twoWeeksAgoStr = twoWeeksAgo.toISOString().split("T")[0];
  const thisWeek = days.filter((d) => d.date > weekAgoStr && d.date <= today).reduce((sum, d) => sum + d.contributionCount, 0);
  const lastWeek = days.filter((d) => d.date > twoWeeksAgoStr && d.date <= weekAgoStr).reduce((sum, d) => sum + d.contributionCount, 0);
  return { thisWeek, lastWeek };
}
function calculateMostActiveDay(days) {
  const totals = [0, 0, 0, 0, 0, 0, 0];
  for (const d of days) {
    const dow = (/* @__PURE__ */ new Date(d.date + "T00:00:00")).getDay();
    totals[dow] += d.contributionCount;
  }
  const best = Math.max(...totals);
  if (best === 0) return "None";
  return DAY_NAMES[totals.indexOf(best)];
}
function calculateAvgCommitsPerDay(days) {
  if (days.length === 0) return 0;
  const total = days.reduce((sum, d) => sum + d.contributionCount, 0);
  return Math.round(total / days.length * 10) / 10;
}
function calculateActivityLevel(days) {
  const now = /* @__PURE__ */ new Date();
  const weekAgo = new Date(now);
  weekAgo.setUTCDate(weekAgo.getUTCDate() - 7);
  const cutoff = weekAgo.toISOString().split("T")[0];
  const today = now.toISOString().split("T")[0];
  const recent = days.filter((d) => d.date > cutoff && d.date <= today);
  if (recent.length === 0) return 0;
  const activeDays = recent.filter((d) => d.contributionCount > 0).length;
  return Math.round(activeDays / recent.length * 100);
}
function calculateGrade(activityLevel, streak, commitsThisWeek) {
  const actScore = activityLevel;
  const streakScore = Math.min(streak / 7, 1) * 100;
  const commitScore = Math.min(commitsThisWeek / 20, 1) * 100;
  const score = actScore * 0.5 + streakScore * 0.25 + commitScore * 0.25;
  if (score >= 80) return "A+";
  if (score >= 65) return "A";
  if (score >= 50) return "B+";
  if (score >= 35) return "B";
  if (score >= 20) return "C";
  return "D";
}
function calculateEstimatedCodingHours(commits, prs, issues) {
  const commitHours = commits * 0.5;
  const prHours = prs * 1.5;
  const issueHours = issues * 0.4;
  return Math.round((commitHours + prHours + issueHours) * 10) / 10;
}
function aggregateLanguages(repos) {
  const langTotals = {};
  for (const repo of repos) {
    for (const edge of repo.languages?.edges ?? []) {
      const { name, color } = edge.node;
      if (!langTotals[name]) langTotals[name] = { size: 0, color: color ?? "#858585" };
      langTotals[name].size += edge.size;
    }
  }
  const totalLangSize = Object.values(langTotals).reduce((s, l) => s + l.size, 0);
  return Object.entries(langTotals).map(([name, { size, color }]) => ({
    name,
    size,
    color: color || "#858585",
    percentage: totalLangSize > 0 ? Math.round(size / totalLangSize * 1e3) / 10 : 0
  })).sort((a, b) => b.size - a.size).slice(0, 12);
}
var OWNER_REPOS_QUERY = `
query($login: String!) {
  repositoryOwner(login: $login) {
    login
    repositories(
      first: 100
      ownerAffiliations: OWNER
      privacy: PUBLIC
      isFork: false
      orderBy: { field: STARGAZERS, direction: DESC }
    ) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
  }
}`;
async function fetchOwnerRepos(login, token) {
  const response = await fetch(GITHUB_GRAPHQL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "github-profile-stats"
    },
    body: JSON.stringify({ query: OWNER_REPOS_QUERY, variables: { login } }),
    cache: "no-store"
  });
  if (!response.ok) throw new Error(getGitHubAuthError(response.status));
  const json = await response.json();
  if (json.errors) throw new Error(json.errors[0]?.message ?? "Unknown GraphQL error");
  const owner = json.data?.repositoryOwner;
  if (!owner) throw new Error(`Account "${login}" in orgs= not found`);
  return {
    login: owner.login,
    totalCount: owner.repositories.totalCount,
    nodes: owner.repositories.nodes ?? []
  };
}
function fetchExtraOwners(extraOwners, token) {
  return Promise.all(extraOwners.map((login) => fetchOwnerRepos(login, token)));
}
async function fetchAllTimeTotals(username, token, years) {
  const collections = years.map((year) => `y${year}: contributionsCollection(from: "${year}-01-01T00:00:00Z", to: "${year + 1}-01-01T00:00:00Z") { totalCommitContributions totalIssueContributions totalPullRequestContributions }`).join("\n");
  const response = await fetch(GITHUB_GRAPHQL, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "User-Agent": "github-profile-stats" }, body: JSON.stringify({ query: `query($username: String!) { user(login: $username) { ${collections} } }`, variables: { username } }), cache: "no-store" });
  if (!response.ok) throw new Error(getGitHubAuthError(response.status));
  const json = await response.json();
  if (json.errors) throw new Error(json.errors[0]?.message ?? "Unable to load all-time contributions.");
  return Object.values(json.data.user).reduce((total, value) => ({ totalCommitContributions: total.totalCommitContributions + value.totalCommitContributions, totalIssueContributions: total.totalIssueContributions + value.totalIssueContributions, totalPullRequestContributions: total.totalPullRequestContributions + value.totalPullRequestContributions }), { totalCommitContributions: 0, totalIssueContributions: 0, totalPullRequestContributions: 0 });
}
async function fetchGitHubStats(username, allTime = false, extraOwners = []) {
  const token = getGitHubToken();
  if (!token) {
    throw new Error(
      "GitHub API token is not set. Configure GITHUB_TOKEN, GH_TOKEN, or GITHUB_ACCESS_TOKEN."
    );
  }
  const extraPromise = extraOwners.length > 0 ? fetchExtraOwners(extraOwners, token) : null;
  extraPromise?.catch(() => {
  });
  const response = await fetch(GITHUB_GRAPHQL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "github-profile-stats"
    },
    body: JSON.stringify({ query: QUERY, variables: { username } }),
    cache: "no-store"
  });
  if (!response.ok) {
    throw new Error(getGitHubAuthError(response.status));
  }
  const json = await response.json();
  if (json.errors) {
    const msg = json.errors[0]?.message ?? "Unknown GraphQL error";
    throw new Error(msg);
  }
  const user = json.data?.user;
  if (!user) {
    throw new Error(`User "${username}" not found`);
  }
  const contrib = user.contributionsCollection;
  const totals = allTime ? await fetchAllTimeTotals(username, token, contrib.contributionYears) : contrib;
  const calendar = contrib.contributionCalendar;
  const allDays = calendar.weeks.flatMap(
    (w) => w.contributionDays
  );
  const extras = extraPromise ? await extraPromise : [];
  const repoNodes = [
    ...user.repositories.nodes,
    ...extras.flatMap((owner) => owner.nodes)
  ];
  const totalStars = repoNodes.reduce(
    (sum, repo) => sum + (repo.stargazerCount ?? 0),
    0
  );
  const publicRepos = user.repositories.totalCount + extras.reduce((sum, owner) => sum + owner.totalCount, 0);
  const languages = aggregateLanguages(repoNodes);
  const { current, longest } = calculateStreak(allDays);
  const { thisWeek, lastWeek } = calculateWeeklyTrend(allDays);
  const weeklyTrend = lastWeek > 0 ? Math.round((thisWeek - lastWeek) / lastWeek * 100) : thisWeek > 0 ? 100 : 0;
  const activityLevel = calculateActivityLevel(allDays);
  const estimatedCodingHours = calculateEstimatedCodingHours(
    totals.totalCommitContributions,
    totals.totalPullRequestContributions,
    totals.totalIssueContributions
  );
  return {
    username: user.login,
    name: user.name,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    totalStars,
    totalCommits: totals.totalCommitContributions,
    totalPRs: totals.totalPullRequestContributions,
    totalIssues: totals.totalIssueContributions,
    estimatedCodingHours,
    currentStreak: current,
    longestStreak: longest,
    commitsThisWeek: thisWeek,
    commitsLastWeek: lastWeek,
    weeklyTrend,
    avgCommitsPerDay: calculateAvgCommitsPerDay(allDays),
    mostActiveDay: calculateMostActiveDay(allDays),
    publicRepos,
    followers: user.followers.totalCount,
    contributionsThisYear: calendar.totalContributions,
    activityLevel,
    grade: calculateGrade(activityLevel, current, thisWeek),
    languages,
    contributionDays: allDays
  };
}

// ghs/src/lib/sanitize.ts
function escapeXml(str) {
  return str.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function formatNumber(num) {
  return num.toLocaleString("en-US");
}

// ghs/src/lib/svg/icons.ts
var ICONS = {
  star: "M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.75.75 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25z",
  commit: "M11.93 8.5a4.002 4.002 0 0 1-7.86 0H.75a.75.75 0 0 1 0-1.5h3.32a4.002 4.002 0 0 1 7.86 0h3.32a.75.75 0 0 1 0 1.5h-3.32zM8 10.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  pr: "M7.177 3.073 9.573.677A.25.25 0 0 1 10 .854v4.792a.25.25 0 0 1-.427.177L7.177 3.427a.25.25 0 0 1 0-.354zM3.75 2.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5zm-2.25.75a2.25 2.25 0 1 1 3 2.122v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.25 2.25 0 0 1 1.5 3.25zM11 2.5h-1V4h1a1 1 0 0 1 1 1v5.628a2.251 2.251 0 1 0 1.5 0V5A2.5 2.5 0 0 0 11 2.5zm1 10.25a.75.75 0 1 1 1.5 0 .75.75 0 0 1-1.5 0zM3.75 12a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5z",
  issue: "M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0zM1.5 8a6.5 6.5 0 1 1 13 0 6.5 6.5 0 0 1-13 0z",
  fire: "M7.998 14.5c2.832 0 5-1.98 5-4.5 0-1.463-.68-2.19-1.879-3.383l-.036-.037c-1.013-1.008-2.3-2.29-2.834-4.434-.322.256-.63.579-.864.953-.432.696-.621 1.58-.046 2.73.473.943.114 1.5-.455 1.5-.638 0-1.18-.504-1.48-1.089a3.645 3.645 0 0 1-.346-1.323 3.9 3.9 0 0 0-.6.961c-.563.767-.895 1.636-.895 2.622 0 2.52 2.168 4.5 5 4.5z",
  calendar: "M4.75 0a.75.75 0 0 1 .75.75V2h5V.75a.75.75 0 0 1 1.5 0V2h1.25c.966 0 1.75.784 1.75 1.75v10.5A1.75 1.75 0 0 1 13.25 16H2.75A1.75 1.75 0 0 1 1 14.25V3.75C1 2.784 1.784 2 2.75 2H4V.75A.75.75 0 0 1 4.75 0zm0 3.5h-.75a.25.25 0 0 0-.25.25V6h8.5V3.75a.25.25 0 0 0-.25-.25h-.75v.75a.75.75 0 0 1-1.5 0V3.5h-5v.75a.75.75 0 0 1-1.5 0zm-1.5 4v6.75c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25V7.5z",
  repo: "M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 0 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8zm-8 11h8v1.5h-8a1 1 0 0 1 0-2z",
  people: "M5.5 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM2 5.5a3.5 3.5 0 1 1 5.898 2.549 5.508 5.508 0 0 1 3.034 4.084.75.75 0 1 1-1.482.235 4.001 4.001 0 0 0-7.9 0 .75.75 0 0 1-1.482-.236A5.507 5.507 0 0 1 3.102 8.05 3.49 3.49 0 0 1 2 5.5zM11 4a.75.75 0 1 0 0 1.5 1.5 1.5 0 0 1 .666 2.844.75.75 0 0 0-.416.672v.352a.75.75 0 0 0 .574.73c1.2.289 2.162 1.2 2.522 2.372a.75.75 0 1 0 1.434-.44 5.01 5.01 0 0 0-2.56-3.012A3 3 0 0 0 11 4z",
  graph: "M1.5 1.75V13.5h13.75a.75.75 0 0 1 0 1.5H.75a.75.75 0 0 1-.75-.75V1.75a.75.75 0 0 1 1.5 0zm14.28 2.53-5.25 5.25a.75.75 0 0 1-1.06 0L7 7.06 4.28 9.78a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042l3.25-3.25a.75.75 0 0 1 1.06 0L10 7.94l4.72-4.72a.751.751 0 0 1 1.042.018.751.751 0 0 1 .018 1.042z",
  trend: "M.75 8a.75.75 0 0 1 .75.75v5.5a.75.75 0 0 1-1.5 0v-5.5A.75.75 0 0 1 .75 8zm4-4a.75.75 0 0 1 .75.75v9.5a.75.75 0 0 1-1.5 0v-9.5A.75.75 0 0 1 4.75 4zM8.75 0a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-1.5 0V.75a.75.75 0 0 1 .75-.75zm4 2a.75.75 0 0 1 .75.75v11.5a.75.75 0 0 1-1.5 0V2.75a.75.75 0 0 1 .75-.75z",
  clock: "M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0zm.5 4.75v3.44l2.78 1.61a.75.75 0 1 1-.75 1.3l-3.16-1.83A.75.75 0 0 1 7 8.69V4.75a.75.75 0 0 1 1.5 0z",
  trophy: "M4.25 1a.25.25 0 0 0-.25.25v1h-1A1.75 1.75 0 0 0 1.25 4v1c0 .966.784 1.75 1.75 1.75h.25v.457a4.002 4.002 0 0 0 2.5 3.693V12h-1a.75.75 0 0 0 0 1.5h6.5a.75.75 0 0 0 0-1.5h-1v-1.1a4.002 4.002 0 0 0 2.5-3.693V6.75h.25c.966 0 1.75-.784 1.75-1.75V4c0-.966-.784-1.75-1.75-1.75h-1v-1A.25.25 0 0 0 11.75 1zM3 4.25h1v2.5H3.25a.25.25 0 0 1-.25-.25V4.25zm10 0v2.25a.25.25 0 0 1-.25.25H12v-2.5z",
  day: "M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0zM1.5 8a6.5 6.5 0 1 1 13 0 6.5 6.5 0 0 1-13 0zm9.78-2.22-4.03 4.03-1.97-1.97a.75.75 0 0 0-1.06 1.06l2.5 2.5a.75.75 0 0 0 1.06 0l4.56-4.56a.75.75 0 0 0-1.06-1.06z"
};
var EMOJIS = {
  star: "⭐",
  commit: "💻",
  pr: "🔀",
  issue: "🐛",
  fire: "🔥",
  calendar: "📅",
  trend: "📈",
  clock: "⏱",
  day: "📆",
  trophy: "🏆",
  graph: "📊",
  repo: "📁",
  people: "👥"
};

// ghs/src/lib/svg/stats-fields.ts
function formatTrend(pct) {
  if (pct > 0) return { direction: "up", text: `+${pct}%` };
  if (pct < 0) return { direction: "down", text: `${pct}%` };
  return { direction: "neutral", text: "0%" };
}
function getVisibleStats(stats, hide, order, allTime = false) {
  const commitsLabel = allTime ? "Commits (All Time)" : "Commits (Past Year)";
  const all = [
    {
      key: "stars",
      label: "Total Stars Earned",
      short: "Stars",
      value: formatNumber(stats.totalStars),
      icon: "star"
    },
    {
      key: "commits",
      label: commitsLabel,
      short: commitsLabel,
      value: formatNumber(stats.totalCommits),
      icon: "commit"
    },
    {
      key: "prs",
      label: "Pull Requests",
      short: "Pull Requests",
      value: formatNumber(stats.totalPRs),
      icon: "pr"
    },
    {
      key: "issues",
      label: "Issues Opened",
      short: "Issues",
      value: formatNumber(stats.totalIssues),
      icon: "issue"
    },
    {
      key: "hours",
      label: "Estimated Coding Hours",
      short: "Hours",
      value: `${formatNumber(stats.estimatedCodingHours)}h`,
      icon: "clock"
    },
    {
      key: "streak",
      label: "Current Streak",
      short: "Streak",
      value: `${stats.currentStreak} ${stats.currentStreak === 1 ? "day" : "days"}`,
      icon: "fire"
    },
    {
      key: "week",
      label: "Contributions This Week",
      short: "Contributions This Week",
      value: formatNumber(stats.commitsThisWeek),
      icon: "calendar"
    },
    {
      key: "trend",
      label: "Weekly Contribution Trend",
      short: "Contribution Trend",
      value: formatNumber(stats.commitsThisWeek),
      icon: "trend",
      trend: formatTrend(stats.weeklyTrend)
    },
    {
      key: "avg",
      label: "Avg Contributions / Day",
      short: "Avg Contributions / Day",
      value: `${stats.avgCommitsPerDay}`,
      icon: "clock"
    },
    {
      key: "active_day",
      label: "Most Active Day",
      short: "Active Day",
      value: stats.mostActiveDay,
      icon: "day"
    },
    {
      key: "grade",
      label: "Activity Grade",
      short: "Grade",
      value: stats.grade,
      icon: "trophy"
    },
    {
      key: "contributions",
      label: "Contributions (Past Year)",
      short: "Contributions (Past Year)",
      value: formatNumber(stats.contributionsThisYear),
      icon: "graph"
    },
    {
      key: "repos",
      label: "Public Repos",
      short: "Repos",
      value: formatNumber(stats.publicRepos),
      icon: "repo"
    },
    {
      key: "followers",
      label: "Followers",
      short: "Followers",
      value: formatNumber(stats.followers),
      icon: "people"
    }
  ];
  const filtered = all.filter((s) => !hide.includes(s.key));
  if (order && order.length > 0) {
    filtered.sort((a, b) => {
      const ai = order.indexOf(a.key);
      const bi = order.indexOf(b.key);
      if (ai === -1 && bi === -1) return 0;
      if (ai === -1) return 1;
      if (bi === -1) return -1;
      return ai - bi;
    });
  }
  return filtered.map(({ label, short, value, icon, trend }) => ({
    label,
    short,
    value,
    icon,
    trend
  }));
}

// ghs/src/lib/svg/text-metrics.ts
function charWidth(ch, fontSize) {
  const c = ch.toLowerCase();
  if ("ijlt!:;|".includes(c)) return fontSize * 0.27;
  if ("frskce".includes(c)) return fontSize * 0.42;
  if ("adgnoquvxyzsbhkp".includes(c)) return fontSize * 0.5;
  if ("mwW".includes(c)) return fontSize * 0.58;
  if ("MQ@".includes(c)) return fontSize * 0.69;
  return fontSize * 0.5;
}
function estimateTextWidth(text, fontSize) {
  let width = 0;
  for (const ch of text) width += charWidth(ch, fontSize);
  return width;
}

// ghs/src/lib/svg/svg-primitives.ts
function renderActivityRing(cx, cy, r, pct, grade, theme, strokeWidth = 5) {
  const circumference = 2 * Math.PI * r;
  const offset = circumference - pct / 100 * circumference;
  const ringColor = theme.title;
  const gradeOffY = strokeWidth <= 4 ? -4 : -6;
  const pctOffY = strokeWidth <= 4 ? 9 : 12;
  return `
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${theme.border}" stroke-width="${strokeWidth}" opacity="0.3"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${ringColor}" stroke-width="${strokeWidth}"
    stroke-linecap="round" stroke-dasharray="${circumference}" stroke-dashoffset="${offset}"
    transform="rotate(-90 ${cx} ${cy})" class="ring-progress"/>
  <text x="${cx}" y="${cy + gradeOffY}" text-anchor="middle" class="ring-grade">${escapeXml(grade)}</text>
  <text x="${cx}" y="${cy + pctOffY}" text-anchor="middle" class="ring-pct">${pct}%</text>`;
}

// ghs/src/lib/svg/stats-card.ts
function renderCompactCard(stats, theme, options) {
  const count = options.compact_count;
  const COLS = count === 4 ? 2 : 3;
  const visible = getVisibleStats(stats, options.hide, options.order, options.allTime).slice(
    0,
    count
  );
  const useEmoji = options.show_emoji;
  const W = 495;
  const PAD_X = 20;
  const PAD_TOP = 14;
  const TITLE_FS = 13;
  const TITLE_H = options.hide_title ? 0 : TITLE_FS + 10;
  const ROW_GAP = 1;
  const CELL_H = 62;
  const CELL_W = Math.floor((W - PAD_X * 2) / COLS);
  const PAD_BOT = 14;
  const numRows = Math.ceil(visible.length / COLS);
  const statsStartY = PAD_TOP + TITLE_H;
  const cardHeight = statsStartY + numRows * CELL_H + (numRows - 1) * ROW_GAP + PAD_BOT;
  const rx = options.border_radius;
  const title = options.custom_title ? escapeXml(options.custom_title) : `${escapeXml(stats.name || stats.username)}&apos;s GitHub Stats`;
  const titleSvg = options.hide_title ? "" : `<text x="${PAD_X}" y="${PAD_TOP + TITLE_FS}" class="c-title">${title}</text>`;
  const rowDividers = Array.from({ length: numRows - 1 }, (_, r) => {
    const y = statsStartY + (r + 1) * CELL_H + r * ROW_GAP;
    return `<line x1="${PAD_X}" y1="${y}" x2="${W - PAD_X}" y2="${y}" stroke="${theme.border}" stroke-width="1" opacity="0.3"/>`;
  }).join("\n");
  const colDividers = Array.from({ length: COLS - 1 }, (_, c) => {
    const x = PAD_X + (c + 1) * CELL_W;
    return `<line x1="${x}" y1="${statsStartY + 8}" x2="${x}" y2="${cardHeight - PAD_BOT - 8}" stroke="${theme.border}" stroke-width="1" opacity="0.3"/>`;
  }).join("\n");
  const cellSvgs = visible.map((stat, i) => {
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    const cellX = PAD_X + col * CELL_W;
    const cellCenterX = cellX + CELL_W / 2;
    const cellY = statsStartY + row * (CELL_H + ROW_GAP);
    const delay = i * 70;
    const iconY = cellY + 11;
    const valueY = cellY + 40;
    const labelY = cellY + 55;
    const iconEl = useEmoji ? `<text x="${cellCenterX}" y="${iconY + 12}" text-anchor="middle" class="c-emoji">${EMOJIS[stat.icon] ?? "•"}</text>` : `<svg x="${cellCenterX - 7}" y="${iconY}" width="14" height="14" viewBox="0 0 16 16" fill="${theme.icon}"><path d="${ICONS[stat.icon] ?? ""}"/></svg>`;
    return `<g class="c-cell" style="animation-delay:${delay}ms">
      ${iconEl}
      <text x="${cellCenterX}" y="${valueY}" text-anchor="middle" class="c-value">${escapeXml(stat.value)}</text>
      <text x="${cellCenterX}" y="${labelY}" text-anchor="middle" class="c-label">${escapeXml(stat.short)}</text>
    </g>`;
  }).join("\n");
  const border = options.hide_border ? "" : ` stroke="${theme.border}" stroke-width="1"`;
  return `<svg width="${W}" height="${cardHeight}" viewBox="0 0 ${W} ${cardHeight}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title}">
  <title>${title}</title>
  <style>
    .c-title { font: 600 ${TITLE_FS}px 'Segoe UI', Ubuntu, Sans-Serif; fill: ${theme.title}; animation: cFadeIn .8s ease-in-out forwards; }
    .c-label { font: 400 10px 'Segoe UI', Ubuntu, Sans-Serif; fill: ${theme.text}; opacity: 0.45; letter-spacing: 0.3px; }
    .c-value { font: 700 17px 'Segoe UI', Ubuntu, Sans-Serif; fill: ${theme.text}; }
    .c-emoji { font: normal 15px sans-serif; }
    .c-cell { opacity: 0; animation: cFadeIn .3s ease-in-out forwards; }
    @keyframes cFadeIn { from { opacity: 0 } to { opacity: 1 } }
    @media (prefers-reduced-motion: reduce) {
      .c-cell, .c-title { animation: none !important; opacity: 1; }
    }
  </style>
  <rect x="0.5" y="0.5" rx="${rx}" ry="${rx}" width="${W - 1}" height="${cardHeight - 1}" fill="${theme.bg}"${border}/>
  ${titleSvg}
${rowDividers}
${colDividers}
${cellSvgs}
</svg>`;
}
function renderCard(stats, theme, options) {
  if (options.size === "compact") {
    return renderCompactCard(stats, theme, options);
  }
  const visible = getVisibleStats(stats, options.hide, options.order, options.allTime);
  const showIcons = options.show_icons;
  const showRing = options.show_ring;
  const CARD_WIDTH = 495;
  const PAD_X = 25;
  const PAD_TOP = 25;
  const TITLE_H = options.hide_title ? 0 : 30;
  const GAP = 5;
  const ROW_H = 25;
  const PAD_BOT = 20;
  const RING_R = 40;
  const RING_AREA = showRing ? RING_R * 2 + 30 : 0;
  const ICON_SIZE = 16;
  const TEXT_ICON_PAD = 25;
  const TEXT_Y_OFF = 12.5;
  const TITLE_FS = 18;
  const LABEL_FS = 14;
  const TREND_FS = 10;
  const RING_GRADE_FS = 20;
  const RING_PCT_FS = 11;
  const RING_STROKE = 5;
  const statsStartY = PAD_TOP + TITLE_H + GAP;
  const statsHeight = visible.length * ROW_H;
  const minHeight = showRing ? RING_AREA + PAD_TOP + TITLE_H + GAP + PAD_BOT : 0;
  const cardHeight = Math.max(statsStartY + statsHeight + PAD_BOT, minHeight);
  const rx = options.border_radius;
  const title = options.custom_title ? escapeXml(options.custom_title) : `${escapeXml(stats.name || stats.username)}&apos;s GitHub Stats`;
  const titleSvg = options.hide_title ? "" : `<text x="${PAD_X}" y="${PAD_TOP + TITLE_FS}" class="title">${title}</text>`;
  const statAreaWidth = showRing ? CARD_WIDTH - PAD_X - RING_AREA - 10 : CARD_WIDTH - PAD_X;
  const rows = visible.map((stat, i) => {
    const y = statsStartY + i * ROW_H;
    const iconX = PAD_X;
    const textX = PAD_X + (showIcons ? TEXT_ICON_PAD : 0);
    const delay = i * 150;
    const iconSvg = showIcons ? `<svg x="${iconX}" y="${y}" width="${ICON_SIZE}" height="${ICON_SIZE}" viewBox="0 0 16 16" fill="${theme.icon}"><path d="${ICONS[stat.icon] ?? ""}"/></svg>` : "";
    let trendSvg = "";
    if (stat.trend) {
      const arrowColor = stat.trend.direction === "up" ? "#3fb950" : stat.trend.direction === "down" ? "#f85149" : theme.text;
      const arrowPath = stat.trend.direction === "up" ? "M 0 6 L 4 0 L 8 6 L 5 6 L 5 10 L 3 10 L 3 6 Z" : stat.trend.direction === "down" ? "M 0 4 L 4 10 L 8 4 L 5 4 L 5 0 L 3 0 L 3 4 Z" : "M 0 4 L 8 4 L 8 6 L 0 6 Z";
      const badgeWidth = 12 + stat.trend.text.length * 6.5;
      const valueLeft = statAreaWidth - stat.value.length * 8;
      const labelEnd = textX + estimateTextWidth(`${stat.label}:`, LABEL_FS);
      const arrowX = Math.max(labelEnd + 8, valueLeft - 10 - badgeWidth);
      trendSvg = `<g transform="translate(${arrowX}, ${y + 2})">
          <path d="${arrowPath}" fill="${arrowColor}"/>
          <text x="12" y="9" fill="${arrowColor}" class="trend-text">${escapeXml(stat.trend.text)}</text>
        </g>`;
    }
    return `    <g class="row" style="animation-delay:${delay}ms">
      ${iconSvg}
      <text x="${textX}" y="${y + TEXT_Y_OFF}" class="label">${escapeXml(stat.label)}:</text>
      <text x="${statAreaWidth}" y="${y + TEXT_Y_OFF}" class="value" text-anchor="end">${escapeXml(stat.value)}</text>
      ${trendSvg}
    </g>`;
  }).join("\n");
  const border = options.hide_border ? "" : ` stroke="${theme.border}" stroke-width="1"`;
  const ringCx = CARD_WIDTH - PAD_X - RING_R - 5;
  const ringCy = statsStartY + statsHeight / 2;
  const ringSvg = showRing ? renderActivityRing(
    ringCx,
    ringCy,
    RING_R,
    stats.activityLevel,
    stats.grade,
    theme,
    RING_STROKE
  ) : "";
  return `<svg width="${CARD_WIDTH}" height="${cardHeight}" viewBox="0 0 ${CARD_WIDTH} ${cardHeight}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title}">
  <title>${title}</title>
  <style>
    .title { font: 600 ${TITLE_FS}px 'Segoe UI', Ubuntu, Sans-Serif; fill: ${theme.title}; animation: fadeIn .8s ease-in-out forwards; }
    .label { font: 400 ${LABEL_FS}px 'Segoe UI', Ubuntu, Sans-Serif; fill: ${theme.text}; }
    .value { font: 700 ${LABEL_FS}px 'Segoe UI', Ubuntu, Sans-Serif; fill: ${theme.text}; }
    .trend-text { font: 700 ${TREND_FS}px 'Segoe UI', Ubuntu, Sans-Serif; }
    .ring-grade { font: 800 ${RING_GRADE_FS}px 'Segoe UI', Ubuntu, Sans-Serif; fill: ${theme.title}; }
    .ring-pct { font: 600 ${RING_PCT_FS}px 'Segoe UI', Ubuntu, Sans-Serif; fill: ${theme.text}; opacity: 0.7; }
    .row   { opacity: 0; animation: fadeIn .3s ease-in-out forwards; }
    .ring-progress { animation: ringFill 1.2s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
    @keyframes ringFill {
      from { stroke-dashoffset: ${2 * Math.PI * RING_R}; }
    }
    @media (prefers-reduced-motion: reduce) {
      .row, .title { animation: none !important; opacity: 1; }
      .ring-progress { animation: none !important; }
    }
  </style>
  <rect x="0.5" y="0.5" rx="${rx}" ry="${rx}" width="${CARD_WIDTH - 1}" height="${cardHeight - 1}" fill="${theme.bg}"${border}/>
  ${titleSvg}
${rows}
  ${ringSvg}
</svg>`;
}

// ghs/src/lib/themes/configs/index.ts
var THEME_DEFINITIONS = [
  {
    key: "default",
    showIn: ["visual_builder", "hero"],
    name: "Default",
    bg: "#0d1117",
    text: "#c9d1d9",
    title: "#58a6ff",
    icon: "#58a6ff",
    border: "#30363d"
  },
  {
    key: "light",
    showIn: ["visual_builder"],
    name: "Light",
    bg: "#ffffff",
    text: "#24292f",
    title: "#0969da",
    icon: "#0969da",
    border: "#d0d7de"
  },
  {
    key: "radical",
    showIn: ["visual_builder", "hero"],
    name: "Radical",
    bg: "#141321",
    text: "#a9fef7",
    title: "#fe428e",
    icon: "#f8d847",
    border: "#fe428e"
  },
  {
    key: "tokyonight",
    showIn: ["visual_builder", "hero"],
    name: "Tokyo Night",
    bg: "#1a1b27",
    text: "#70a5fd",
    title: "#bf91f3",
    icon: "#38bdae",
    border: "#70a5fd"
  },
  {
    key: "dracula",
    showIn: ["visual_builder", "hero"],
    name: "Dracula",
    bg: "#282a36",
    text: "#f8f8f2",
    title: "#ff79c6",
    icon: "#bd93f9",
    border: "#6272a4"
  },
  {
    key: "nord",
    showIn: ["visual_builder"],
    name: "Nord",
    bg: "#2e3440",
    text: "#d8dee9",
    title: "#88c0d0",
    icon: "#88c0d0",
    border: "#4c566a"
  },
  {
    key: "gruvbox",
    showIn: ["visual_builder"],
    name: "Gruvbox",
    bg: "#282828",
    text: "#ebdbb2",
    title: "#fabd2f",
    icon: "#fe8019",
    border: "#3c3836"
  },
  {
    key: "catppuccin",
    showIn: ["visual_builder", "hero"],
    name: "Catppuccin",
    bg: "#1e1e2e",
    text: "#cdd6f4",
    title: "#cba6f7",
    icon: "#f5c2e7",
    border: "#313244"
  },
  {
    key: "ocean",
    showIn: ["visual_builder", "hero"],
    name: "Ocean",
    bg: "#0b1929",
    text: "#a3c4e0",
    title: "#00bfff",
    icon: "#00e5ff",
    border: "#1a3a5c"
  },
  {
    key: "sunset",
    showIn: ["visual_builder", "hero"],
    name: "Sunset",
    bg: "#1a1025",
    text: "#e8d5c4",
    title: "#ff6b6b",
    icon: "#ffa07a",
    border: "#4a2040"
  },
  {
    key: "forest",
    showIn: ["visual_builder", "hero"],
    name: "Forest",
    bg: "#0d1f0d",
    text: "#b5cea8",
    title: "#4ec9b0",
    icon: "#6a9955",
    border: "#1e3a1e"
  },
  {
    key: "midnight",
    showIn: ["visual_builder"],
    name: "Midnight",
    bg: "#020024",
    text: "#eaeaea",
    title: "#00d4ff",
    icon: "#0099ff",
    border: "#090979"
  },
  {
    key: "nightowl",
    showIn: ["visual_builder", "hero"],
    name: "Night Owl",
    bg: "#011627",
    text: "#d6deeb",
    title: "#7fdbca",
    icon: "#c792ea",
    border: "#1d3b53"
  },
  {
    key: "solarized",
    showIn: ["visual_builder", "hero"],
    name: "Solarized",
    bg: "#002b36",
    text: "#839496",
    title: "#2aa198",
    icon: "#b58900",
    border: "#073642"
  },
  {
    key: "ayu",
    showIn: ["visual_builder", "hero"],
    name: "Ayu",
    bg: "#0d1017",
    text: "#bfbdb6",
    title: "#e6b450",
    icon: "#ff8f40",
    border: "#1b1f29"
  },
  {
    key: "rosepine",
    showIn: ["visual_builder", "hero"],
    name: "Rosé Pine",
    bg: "#191724",
    text: "#e0def4",
    title: "#ebbcba",
    icon: "#c4a7e7",
    border: "#26233a"
  },
  {
    key: "kanagawa",
    showIn: ["visual_builder", "hero"],
    name: "Kanagawa",
    bg: "#1F1F28",
    text: "#DCD7BA",
    title: "#7E9CD8",
    icon: "#E6C384",
    border: "#2A2A37"
  },
  {
    key: "palenight",
    showIn: ["visual_builder", "hero"],
    name: "Material Palenight",
    bg: "#292D3E",
    text: "#A6ACCD",
    title: "#82AAFF",
    icon: "#C792EA",
    border: "#2b2a3e"
  },
  {
    key: "midnight_sakura",
    showIn: ["visual_builder", "hero"],
    name: "Midnight Sakura",
    bg: "#111827",
    text: "#F4F4F5",
    title: "#FF6FAE",
    icon: "#7EF9C6",
    border: "#2A3650"
  },
  {
    key: "sakura",
    showIn: ["visual_builder", "hero"],
    name: "Sakura",
    bg: "#FFF7FA",
    text: "#4A3F45",
    title: "#E75480",
    icon: "#F78FB3",
    border: "#F4C6D7"
  }
];

// ghs/src/lib/themes/configs/registry.ts
var themes = Object.fromEntries(
  THEME_DEFINITIONS.map((definition) => [definition.key, Object.fromEntries(
    Object.entries(definition).filter(([key]) => key !== "key" && key !== "showIn")
  )])
);
function themesFor(surface) {
  return THEME_DEFINITIONS.filter((t) => t.showIn.includes(surface));
}
var THEMES = themesFor("visual_builder").map(({ key, name }) => ({
  key,
  name
}));
var HERO_THEMES = themesFor("hero").map(
  ({ key, bg, title, text, icon, border }) => ({
    key,
    bg,
    title,
    text,
    icon,
    border
  })
);

// ghs/src/lib/themes/themes.ts
function resolveTheme(themeName, overrides) {
  const base = Object.hasOwn(themes, themeName) ? themes[themeName] : themes.default;
  return {
    ...base,
    bg: overrides.bg ? `#${overrides.bg}` : base.bg,
    text: overrides.text ? `#${overrides.text}` : base.text,
    title: overrides.title_color ? `#${overrides.title_color}` : base.title,
    icon: overrides.icon_color ? `#${overrides.icon_color}` : base.icon,
    border: overrides.border_color ? `#${overrides.border_color}` : base.border
  };
}
export {
  fetchGitHubStats,
  renderCard,
  resolveTheme
};
