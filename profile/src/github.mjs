const GRAPHQL_URL = "https://api.github.com/graphql";
const REPO_FIELDS = "stargazerCount description url";

function buildQuery(profile) {
  const [contribOwner, contribName] = profile.contribution.repo.split("/");
  const repos = profile.repos
    .map((name, index) => `r${index}: repository(owner:"${profile.handle}",name:"${name}"){name ${REPO_FIELDS}}`)
    .join("\n");
  return `query{
    user(login:"${profile.handle}"){
      bio
      contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}
    }
    contribution: repository(owner:"${contribOwner}",name:"${contribName}"){stargazerCount}
    ${repos}
  }`;
}

export async function fetchSnapshot(profile, token) {
  const response = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "profile-cards" },
    body: JSON.stringify({ query: buildQuery(profile) }),
  });
  if (!response.ok) throw new Error(`GitHub GraphQL ${response.status}: ${await response.text()}`);
  const { data, errors } = await response.json();
  if (errors?.length) throw new Error(`GitHub GraphQL: ${errors.map((error) => error.message).join("; ")}`);

  const calendar = data.user.contributionsCollection.contributionCalendar;
  return {
    fetchedAt: new Date().toISOString(),
    bio: typeof data.user.bio === "string" ? data.user.bio.trim() : "",
    totalContributions: calendar.totalContributions,
    days: calendar.weeks.flatMap((week) => week.contributionDays.map((day) => [day.date, day.contributionCount])),
    contributionStars: data.contribution.stargazerCount,
    repos: profile.repos.map((_, index) => data[`r${index}`]).filter(Boolean),
  };
}

export function deriveStats(snapshot) {
  const weeks = [];
  for (let index = 0; index < snapshot.days.length; index += 7) {
    const chunk = snapshot.days.slice(index, index + 7);
    weeks.push({ start: chunk[0][0], count: chunk.reduce((sum, [, count]) => sum + count, 0) });
  }

  let longestStreak = 0, run = 0;
  for (const [, count] of snapshot.days) {
    run = count > 0 ? run + 1 : 0;
    longestStreak = Math.max(longestStreak, run);
  }

  return {
    total: snapshot.totalContributions,
    weeks,
    activeDays: snapshot.days.filter(([, count]) => count > 0).length,
    totalDays: snapshot.days.length,
    longestStreak,
    busiestDay: Math.max(...snapshot.days.map(([, count]) => count)),
  };
}
