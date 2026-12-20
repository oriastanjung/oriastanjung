import { fit, width, wrap } from "./fonts.mjs";
import { arrow, enter, lines, rect, rule, stagger, text } from "./svg.mjs";
import { BRAND, BRAND_LIGHT, INK, PAD, PAPER, innerWidth } from "./theme.mjs";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const formatNumber = (value) => value.toLocaleString("en-US");
const compactNumber = (value) => (value >= 1000 ? `${Math.round(value / 1000)}k` : String(value));
const host = (url) => url.replace(/^https?:\/\//, "");

function pixelArt(grid, x, y, cell, { body, face, animated }) {
  let out = "";
  const eyes = new Map();
  grid.forEach((row, rowIndex) => {
    let runs = "";
    let column = 0;
    while (column < row.length) {
      const char = row[column];
      let end = column;
      while (end < row.length && row[end] === char) end++;
      if (char !== ".") {
        const fill = char === "#" ? body : face;
        runs += rect(x + column * cell, y + rowIndex * cell, (end - column) * cell, cell, fill);
      }
      if (char === "e") for (let c = column; c < end; c++) eyes.set(c, [...(eyes.get(c) ?? []), rowIndex]);
      column = end;
    }
    out += animated ? enter(runs, 0.15 + rowIndex * 0.025) : runs;
  });
  for (const [column, rows] of eyes) {
    const eye = rect(x + column * cell, y + rows[0] * cell, cell, rows.length * cell, body, animated ? ` class="blink"` : "");
    out += animated ? enter(eye, 0.8, "fade") : eye;
  }
  return `<g shape-rendering="crispEdges">${out}</g>`;
}

function hero({ profile }) {
  const w = innerWidth("full"), h = 400;
  const cell = 13, artSize = cell * profile.avatar.length;
  const next = stagger();
  const nameSize = fit(profile.name, "display", 112, w - artSize - PAD * 3);
  const pitch = wrap(profile.pitch, "heading", 23, 480, 3);
  const pitchTop = h - PAD - (pitch.length - 1) * 30 - 4;
  const body =
    enter(text(PAD, PAD + 18, profile.role, { role: "label", size: 12, fill: PAPER, upper: true }), next()) +
    enter(text(PAD - nameSize * 0.05, 206, profile.name, { role: "display", size: nameSize, fill: PAPER }), next()) +
    enter(lines(PAD, pitchTop, pitch, 30, { role: "heading", size: 23, fill: PAPER }), next()) +
    pixelArt(profile.avatar, w - artSize - PAD + cell, (h - artSize) / 2, cell, { body: INK, face: PAPER, animated: true });
  return { h, body, background: BRAND };
}

function workflow({ profile }, theme) {
  const w = innerWidth("full");
  const item = profile.workflow;
  const next = stagger(0.06);
  const summary = wrap(item.summary, "body", 18, w - PAD * 2, 3);
  const flowTop = PAD + 78 + summary.length * 28 + 12;
  const columnGap = 20;
  const columnWidth = (w - PAD * 2 - columnGap * (item.steps.length - 1)) / item.steps.length;
  const stepTextHeight = 4 * 22;
  let body =
    enter(text(PAD - 1, PAD + 34, item.headline, { role: "display", size: fit(item.headline, "display", 38, w - PAD * 2), fill: theme.text }), next()) +
    enter(lines(PAD, PAD + 78, summary, 28, { role: "body", size: 18, fill: theme.text }), next());
  item.steps.forEach((step, index) => {
    const x = PAD + index * (columnWidth + columnGap);
    const isProof = index === item.steps.length - 1;
    const color = isProof ? theme.mark : theme.text;
    body += enter(
      rect(x, flowTop, columnWidth, isProof ? 4 : 2, isProof ? theme.mark : theme.stroke, ' class="wipe"') +
        text(x, flowTop + 36, step.name, { role: "heading", size: 22, fill: color }) +
        lines(x, flowTop + 64, wrap(step.text, "body", 15, columnWidth, 4), 22, { role: "body", size: 15, fill: theme.muted }),
      next(),
    );
  });
  const skillTop = flowTop + 64 + stepTextHeight + 8;
  const commandWidth = width(item.skill.install, "body", 14) + 28;
  body += enter(
    rule(PAD, skillTop, w - PAD, skillTop, theme.stroke) +
      text(PAD, skillTop + 34, "My open source skill", { role: "label", size: 11, fill: theme.accent, upper: true }) +
      text(PAD, skillTop + 64, item.skill.name, { role: "heading", size: 20, fill: theme.text }) +
      arrow(PAD + width(item.skill.name, "heading", 20) + 8, skillTop + 47, 20, theme.mark) +
      rect(w - PAD - commandWidth, skillTop + 36, commandWidth, 40, theme.stroke) +
      text(w - PAD - commandWidth + 14, skillTop + 61, item.skill.install, { role: "body", size: 14, fill: theme.text }),
    next(),
  );
  return { h: skillTop + 76 + PAD, body, background: theme.card, stroke: theme.stroke };
}

function contributions({ stats }, theme) {
  const w = innerWidth("full"), h = 300;
  const next = stagger();
  const facts = [
    [`${stats.activeDays} of ${stats.totalDays}`, "days with contributions"],
    [`${stats.longestStreak} days`, "longest streak"],
    [formatNumber(stats.busiestDay), "on the busiest day"],
  ];
  let left =
    enter(text(PAD - 3, PAD + 56, formatNumber(stats.total), { role: "display", size: 72, fill: theme.mark }), next()) +
    enter(text(PAD, PAD + 86, "contributions in the last year", { role: "body", size: 15, fill: theme.muted }), next());
  facts.forEach(([value, caption], index) => {
    const y = PAD + 146 + index * 34;
    left += enter(
      text(PAD, y, value, { role: "heading", size: 17, fill: theme.text }) +
        text(PAD + width(value, "heading", 17) + 8, y, caption, { role: "body", size: 15, fill: theme.muted }),
      next(),
    );
  });

  const chartLeft = 330, chartRight = w - PAD, chartTop = PAD + 8, chartBottom = h - PAD - 26;
  const gap = 3;
  const barWidth = (chartRight - chartLeft - gap * (stats.weeks.length - 1)) / stats.weeks.length;
  const peak = Math.max(...stats.weeks.map((week) => week.count));
  let chart = rule(chartLeft, chartBottom + 0.5, chartRight, chartBottom + 0.5, theme.stroke);
  let previousMonth = null;
  stats.weeks.forEach((week, index) => {
    const x = chartLeft + index * (barWidth + gap);
    const barHeight = Math.max(2, (week.count / peak) * (chartBottom - chartTop));
    const fill = week.count ? theme.mark : theme.stroke;
    chart += enter(rect(x, chartBottom - barHeight, barWidth, barHeight, fill, ' class="grow"'), 0.2 + index * 0.012, "fade");
    const month = Number(week.start.slice(5, 7)) - 1;
    if (month !== previousMonth && index < stats.weeks.length - 2) {
      if (previousMonth !== null) chart += text(x, chartBottom + 20, MONTHS[month], { role: "label", size: 10, fill: theme.muted, upper: true });
      previousMonth = month;
    }
  });
  return { h, body: left + chart, background: theme.card, stroke: theme.stroke };
}

function now({ profile, snapshot }, theme) {
  const w = innerWidth("full");
  const next = stagger();
  const summarySize = 20, summaryLineHeight = 30;
  const summary = wrap(profile.now.summary, "body", summarySize, 440, 9);
  const listLeft = 540, listWidth = w - listLeft - PAD;
  let body =
    enter(text(PAD, PAD + 30, "Now", { role: "display", size: 40, fill: theme.text }), next()) +
    enter(lines(PAD, PAD + 78, summary, summaryLineHeight, { role: "body", size: summarySize, fill: theme.text }), next()) +
    enter(text(listLeft, PAD + 22, "Going deep on", { role: "label", size: 11, fill: theme.accent, upper: true }), next());
  let y = PAD + 58;
  profile.now.learning.forEach((item, index) => {
    const rows = wrap(item, "body", 15, listWidth, 2);
    body += enter(lines(listLeft, y, rows, 21, { role: "body", size: 15, fill: theme.text }), next());
    y += (rows.length - 1) * 21 + 16;
    if (index < profile.now.learning.length - 1) body += enter(rule(listLeft, y, w - PAD, y, theme.stroke), next(), "fade");
    y += 26;
  });
  const statusLineHeight = 26;
  const status = snapshot.bio ? wrap(`“${snapshot.bio}”`, "heading", 20, 440, 2) : [];
  const summaryBottom = PAD + 78 + (summary.length - 1) * summaryLineHeight;
  const statusHeight = status.length ? 56 + status.length * statusLineHeight : 0;
  const h = Math.max(summaryBottom + statusHeight, y - 26) + PAD;
  if (status.length) {
    const statusTop = h - PAD - (status.length - 1) * statusLineHeight;
    body +=
      enter(text(PAD, statusTop - 34, "Status on GitHub", { role: "label", size: 11, fill: theme.accent, upper: true }), next()) +
      enter(lines(PAD, statusTop, status, statusLineHeight, { role: "heading", size: 20, fill: theme.mark }), next());
  }
  return { h, body, background: theme.card, stroke: theme.stroke };
}

const heading = (label) => (theme) => ({
  h: 76,
  body: enter(text(2, 56, label, { role: "display", size: 34, fill: theme.text }), 0),
  background: "none",
});

function quote({ profile, snapshot }, theme) {
  const w = innerWidth("full"), h = 280;
  const cell = 8, artSize = cell * profile.avatar.length;
  const next = stagger();
  const bubbleLeft = PAD + artSize + 36, bubbleTop = PAD, bubbleWidth = w - bubbleLeft - PAD, bubbleHeight = h - PAD * 2;
  const textWidth = bubbleWidth - PAD * 2;
  const quoted = `\u201C${snapshot.quote.text}\u201D`;
  const size = wrap(quoted, "heading", 26, textWidth, 9).length > 3 ? 21 : 26;
  const lineHeight = Math.round(size * 1.25);
  const rows = wrap(quoted, "heading", size, textWidth, 4);
  const blockHeight = 20 + rows.length * lineHeight + 30;
  const textTop = bubbleTop + (bubbleHeight - blockHeight) / 2 + 12;
  const tailY = PAD + (h - PAD * 2 - artSize) / 2 + 10 * cell;
  const tail = [3, 2, 1].map((steps, index) => rect(bubbleLeft - steps * cell, tailY + index * cell, steps * cell, cell, theme.mark)).join("");
  const body =
    pixelArt(profile.avatar, PAD - cell, (h - artSize) / 2, cell, { body: theme.cat, face: PAPER, animated: true }) +
    enter(rect(bubbleLeft, bubbleTop, bubbleWidth, bubbleHeight, theme.mark) + `<g shape-rendering="crispEdges">${tail}</g>`, next(), "fade") +
    enter(text(bubbleLeft + PAD, textTop, "The cat's quote of the day", { role: "label", size: 11, fill: theme.onMark, upper: true }), next()) +
    enter(lines(bubbleLeft + PAD, textTop + 20 + lineHeight - 4, rows, lineHeight, { role: "heading", size, fill: theme.onMark }), next()) +
    enter(text(bubbleLeft + PAD, textTop + 20 + rows.length * lineHeight + 28, snapshot.quote.author, { role: "body", size: 15, fill: theme.onMark }), next());
  return { h, body, background: theme.card, stroke: theme.stroke };
}

function product({ profile }) {
  const w = innerWidth("half"), h = 270;
  const item = profile.product;
  const next = stagger();
  const summary = wrap(item.summary, "body", 16, w - PAD * 2, 3);
  const body =
    enter(text(PAD, PAD + 12, `My product, ${item.status}`, { role: "label", size: 11, fill: BRAND_LIGHT, upper: true }), next()) +
    enter(text(PAD - 2, PAD + 70, item.name, { role: "display", size: 58, fill: PAPER }), next()) +
    enter(lines(PAD, PAD + 112, summary, 23, { role: "body", size: 16, fill: PAPER }), next()) +
    enter(text(PAD, h - PAD, host(item.url), { role: "heading", size: 16, fill: BRAND_LIGHT }) + arrow(w - PAD - 18, h - PAD - 14, 18, BRAND_LIGHT), next());
  return { h, body, background: INK };
}

function contribution({ profile, snapshot }, theme) {
  const w = innerWidth("half"), h = 270;
  const item = profile.contribution;
  const [, repoName] = item.repo.split("/");
  const next = stagger();
  const summary = wrap(item.summary, "body", 16, w - PAD * 2, 4);
  const badge = `#${item.number} ${item.status}`;
  const body =
    enter(text(PAD, PAD + 12, "Open source", { role: "label", size: 11, fill: theme.accent, upper: true }), next()) +
    enter(text(PAD - 1, PAD + 56, repoName, { role: "display", size: fit(repoName, "display", 34, w - PAD * 2 - 110), fill: theme.text }), next()) +
    enter(text(w - PAD, PAD + 56, `${compactNumber(snapshot.contributionStars)} stars`, { role: "heading", size: 15, fill: theme.muted, anchor: "end" }), next()) +
    enter(text(PAD, PAD + 84, badge, { role: "heading", size: 16, fill: theme.mark }), next()) +
    enter(lines(PAD, PAD + 118, summary, 23, { role: "body", size: 16, fill: theme.text }), next()) +
    enter(arrow(w - PAD - 18, h - PAD - 14, 18, theme.muted), next());
  return { h, body, background: theme.card, stroke: theme.stroke };
}

function repos({ snapshot }, theme) {
  const w = innerWidth("full");
  const rowHeight = 76, top = PAD + 44;
  const next = stagger();
  const descriptionLeft = 280, starsWidth = 80;
  let body = enter(text(PAD, PAD + 18, "Public repos", { role: "heading", size: 22, fill: theme.text }), next());
  snapshot.repos.forEach((repo, index) => {
    const y = top + index * rowHeight;
    const description = wrap(repo.description ?? "", "body", 15, w - descriptionLeft - PAD - starsWidth, 2);
    const stars = `${repo.stargazerCount} ${repo.stargazerCount === 1 ? "star" : "stars"}`;
    body += enter(
      rule(PAD, y, w - PAD, y, theme.stroke) +
        text(PAD, y + 34, repo.name, { role: "heading", size: fit(repo.name, "heading", 19, descriptionLeft - PAD - 20), fill: theme.text }) +
        lines(descriptionLeft, y + 33, description, 21, { role: "body", size: 15, fill: theme.muted }) +
        text(w - PAD, y + 34, stars, { role: "heading", size: 15, fill: theme.mark, anchor: "end" }),
      next(),
    );
  });
  const h = top + snapshot.repos.length * rowHeight + PAD - 20;
  return { h, body, background: theme.card, stroke: theme.stroke };
}

const CAREER_HEIGHT = 340;

function experience({ profile }, theme) {
  const w = innerWidth("half");
  const next = stagger();
  let body = enter(text(PAD, PAD + 26, "Experience", { role: "display", size: 30, fill: theme.text }), next());
  profile.experience.forEach((job, index) => {
    const y = PAD + 82 + index * 60;
    const isCurrent = index === 0;
    body += enter(
      text(PAD, y, job.role, { role: "heading", size: fit(job.role, "heading", 17, w - PAD * 2), fill: theme.text }) +
        text(PAD, y + 22, job.company, { role: "body", size: 14, fill: theme.muted }) +
        text(w - PAD, y + 22, job.period, { role: "body", size: 14, fill: isCurrent ? theme.accent : theme.muted, anchor: "end" }),
      next(),
    );
  });
  return { h: CAREER_HEIGHT, body, background: theme.card, stroke: theme.stroke };
}

function education({ profile }, theme) {
  const w = innerWidth("half");
  const item = profile.education;
  const next = stagger();
  const thesis = wrap(item.thesis, "body", 15, w - PAD * 2, 3);
  const body =
    enter(text(PAD, PAD + 26, "Education", { role: "display", size: 30, fill: theme.text }), next()) +
    enter(text(PAD, PAD + 82, item.degree, { role: "heading", size: 17, fill: theme.text }), next()) +
    enter(text(PAD, PAD + 104, item.school, { role: "body", size: 14, fill: theme.muted }), next()) +
    enter(text(PAD - 4, PAD + 186, item.gpa, { role: "display", size: 76, fill: theme.mark }), next()) +
    enter(text(PAD + width(item.gpa, "display", 76) + 10, PAD + 186, "GPA", { role: "heading", size: 17, fill: theme.text }), next()) +
    enter(text(PAD, PAD + 212, item.note, { role: "body", size: 14, fill: theme.muted }), next()) +
    enter(lines(PAD, CAREER_HEIGHT - PAD - (thesis.length - 1) * 21, thesis, 21, { role: "body", size: 15, fill: theme.text }), next());
  return { h: CAREER_HEIGHT, body, background: theme.card, stroke: theme.stroke };
}

function stack({ profile }, theme) {
  const w = innerWidth("full");
  const next = stagger(0.05);
  const columnWidth = (w - PAD * 2) / profile.stack.length;
  const lineHeight = 22, listTop = PAD + 100;
  let body = enter(text(PAD, PAD + 30, "Stack", { role: "display", size: 40, fill: theme.text }), next());
  profile.stack.forEach((group, index) => {
    const x = PAD + index * columnWidth;
    body += enter(
      text(x, PAD + 70, group.group, { role: "label", size: 11, fill: theme.accent, upper: true }) +
        lines(x, listTop, group.items, lineHeight, { role: "body", size: 15, fill: theme.text }),
      next(),
    );
  });
  const tallest = Math.max(...profile.stack.map((group) => group.items.length));
  return { h: listTop + (tallest - 1) * lineHeight + PAD, body, background: theme.card, stroke: theme.stroke };
}

function callToAction({ profile }) {
  const w = innerWidth("full");
  const cell = 6, artSize = cell * profile.avatar.length;
  const next = stagger();
  const messageSize = 42, messageLineHeight = 46;
  const message = wrap(profile.cta, "display", messageSize, w - PAD * 3 - artSize, 3);
  const h = PAD + 40 + message.length * messageLineHeight + 70;
  const body =
    enter(lines(PAD - 2, PAD + 40, message, messageLineHeight, { role: "display", size: messageSize, fill: PAPER }), next()) +
    enter(text(PAD, h - PAD, profile.email, { role: "heading", size: 22, fill: PAPER }) + arrow(PAD + width(profile.email, "heading", 22) + 10, h - PAD - 17, 20, PAPER), next()) +
    enter(pixelArt(profile.avatar, w - artSize - PAD + cell, h - artSize - PAD + cell * 2, cell, { body: INK, face: PAPER, animated: false }), next(), "fade");
  return { h, body, background: BRAND };
}

const link = (label, url) => (theme) => {
  const w = innerWidth("half"), h = 104;
  const body = enter(
    text(PAD, PAD + 22, label, { role: "heading", size: 22, fill: theme.text }) +
      text(PAD, PAD + 46, host(url), { role: "body", size: 14, fill: theme.muted }) +
      arrow(w - PAD - 22, h / 2 - 11, 22, theme.mark),
    0,
  );
  return { h, body, background: theme.card, stroke: theme.stroke };
};

export function buildTiles(ctx) {
  const { profile, snapshot } = ctx;
  const bind = (draw) => (theme) => draw(ctx, theme);
  return [
    { key: "hero", slot: "full", alt: `${profile.name}. ${profile.pitch}`, href: profile.links.portfolio, draw: bind(hero) },
    { key: "contributions", slot: "full", alt: `${formatNumber(ctx.stats.total)} contributions in the last year`, href: `https://github.com/${profile.handle}`, draw: bind(contributions) },
    { key: "quote", slot: "full", alt: `The cat's quote of the day: ${snapshot.quote.text} (${snapshot.quote.author})`, draw: bind(quote) },
    { key: "now", slot: "full", alt: profile.now.summary, draw: bind(now) },
    { key: "h-open", slot: "full", alt: "Built in the open", draw: heading("Built in the open") },
    { key: "product", slot: "half", alt: `${profile.product.name}: ${profile.product.summary}`, href: profile.product.url, draw: bind(product) },
    { key: "contribution", slot: "half", alt: `${profile.contribution.repo} #${profile.contribution.number}, ${profile.contribution.status}`, href: profile.contribution.url, draw: bind(contribution) },
    { key: "repos", slot: "full", alt: `Public repos: ${snapshot.repos.map((repo) => repo.name).join(", ")}`, href: `https://github.com/${profile.handle}?tab=repositories`, draw: bind(repos) },
    { key: "experience", slot: "half", alt: `Experience: ${profile.experience[0].role} at ${profile.experience[0].company}`, href: profile.links.linkedin, draw: bind(experience) },
    { key: "education", slot: "half", alt: `${profile.education.degree}, ${profile.education.school}, GPA ${profile.education.gpa}`, draw: bind(education) },
    { key: "stack", slot: "full", alt: `Stack: ${profile.stack.flatMap((group) => group.items).join(", ")}`, draw: bind(stack) },
    { key: "workflow", slot: "full", alt: `${profile.workflow.headline} ${profile.workflow.summary}`, href: profile.workflow.skill.url, draw: bind(workflow) },
    { key: "cta", slot: "full", alt: `${profile.cta} Email ${profile.email}`, href: `mailto:${profile.email}`, draw: bind(callToAction) },
    { key: "link-portfolio", slot: "half", alt: "Portfolio", href: profile.links.portfolio, draw: link("Portfolio", profile.links.portfolio) },
    { key: "link-linkedin", slot: "half", alt: "LinkedIn", href: profile.links.linkedin, draw: link("LinkedIn", profile.links.linkedin) },
  ];
}
