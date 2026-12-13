import { readFile, rename, writeFile, rm } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

const config = JSON.parse(await readFile(new URL('../src/github.config.json', import.meta.url), 'utf8'));
const destination = new URL('../src/data/github.json', import.meta.url);
const previous = JSON.parse(await readFile(destination, 'utf8'));
const login = config.username;
const isOwner = fullName => fullName.split('/')[0].toLowerCase() === login.toLowerCase();
const token = process.env.GITHUB_TOKEN;
const github = 'https://github.com';
const api = 'https://api.github.com';
const excluded = new Set(config.excluded.map(name => name.toLowerCase()));

async function get(url, accept = 'application/vnd.github+json') {
  const headers = { Accept: accept, 'User-Agent': 'personal-hub-sync' };
  if (new URL(url).origin === api) {
    headers['X-GitHub-Api-Version'] = '2022-11-28';
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
  if (!response.ok) {
    throw Object.assign(new Error(`HTTP ${response.status}`), { status: response.status });
  }
  return response;
}

async function readJson(path) {
  return (await get(api + path)).json();
}

async function keepLast(label, load, fallback) {
  try {
    return await load();
  } catch (error) {
    console.warn(`${label}: se conserva la última copia (${error.message}).`);
    return fallback;
  }
}

async function ownedRepositories() {
  const repositories = [];
  for (let page = 1; ; page += 1) {
    const batch = await readJson(`/users/${login}/repos?type=owner&per_page=100&page=${page}`);
    repositories.push(...batch.filter(repo => !repo.private));
    if (batch.length < 100) return repositories;
  }
}

async function search(endpoint, query, sort) {
  const params = new URLSearchParams({ q: query, sort, order: 'desc', per_page: '100' });
  return (await readJson(`/search/${endpoint}?${params}`)).items;
}

async function readContributions() {
  const response = await get(`${github}/users/${login}/contributions`, 'text/html');
  const html = await response.text();
  const tooltips = new Map();
  for (const [, id, content] of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([^<]+)<\/tool-tip>/gs)) {
    const value = content.match(/^\s*(No|[\d,]+) contributions? on\b/i)?.[1];
    if (value) tooltips.set(id, value === 'No' ? 0 : Number(value.replaceAll(',', '')));
  }

  const days = [];
  for (const [cell] of html.matchAll(/<td\b[^>]*\bdata-date="\d{4}-\d{2}-\d{2}"[^>]*>/g)) {
    const date = cell.match(/\bdata-date="([^"]+)"/)?.[1];
    const id = cell.match(/\bid="([^"]+)"/)?.[1];
    const level = cell.match(/\bdata-level="([0-4])"/)?.[1];
    const count = tooltips.get(id);
    if (date && level !== undefined && count !== undefined) days.push({ date, level: Number(level), count });
  }
  if (days.length < 350 || new Set(days.map(day => day.date)).size !== days.length) {
    throw new Error('formato inesperado del calendario público');
  }
  return days.sort((a, b) => a.date.localeCompare(b.date));
}

const [owned, publicEvents, pullRequests, commits, contributions] = await Promise.all([
  keepLast('Repositorios propios', ownedRepositories, null),
  keepLast('Eventos públicos', () => readJson(`/users/${login}/events/public?per_page=100`), null),
  keepLast('Pull requests públicos', () => search('issues', `author:${login} is:pr is:public`, 'created'), null),
  keepLast('Commits públicos', () => search('commits', `author:${login} is:public`, 'author-date'), null),
  keepLast('Contribuciones públicas', readContributions, previous.contributions),
]);

if (!owned && !publicEvents && !pullRequests && !commits && contributions === previous.contributions) {
  console.warn('GitHub no respondió. Se conserva el archivo sin cambios.');
  process.exit(0);
}

const relevantTypes = new Set(['PushEvent', 'PullRequestEvent', 'PullRequestReviewEvent', 'ReleaseEvent']);
const publicProjectEvents = publicEvents?.filter(event => event.public && relevantTypes.has(event.type)) ?? [];
const evidence = new Map();
for (const pull of pullRequests ?? []) {
  const name = pull.repository_url.split('/').slice(-2).join('/');
  if (!evidence.has(name.toLowerCase())) evidence.set(name.toLowerCase(), { label: 'Pull request público', url: pull.html_url });
}
for (const commit of commits ?? []) {
  const key = commit.repository?.full_name?.toLowerCase();
  if (key && !evidence.has(key)) evidence.set(key, { label: 'Commit público', url: commit.html_url });
}
for (const event of publicProjectEvents) {
  if (!event.repo?.name) continue;
  const key = event.repo.name.toLowerCase();
  if (!evidence.has(key)) evidence.set(key, { label: 'Actividad pública', url: `${github}/${event.repo.name}` });
}

const oldByName = new Map(previous.repositories.map(repo => [repo.fullName.toLowerCase(), repo]));
const names = new Map();
for (const name of [
  ...config.collaborations,
  ...[...evidence.keys()].filter(name => !isOwner(name)),
  ...previous.repositories.filter(repo => !repo.owned || !owned).map(repo => repo.fullName),
  ...(owned ?? []).map(repo => repo.full_name),
]) {
  if (!excluded.has(name.toLowerCase())) names.set(name.toLowerCase(), name);
}
const ownedByName = new Map((owned ?? []).map(repo => [repo.full_name.toLowerCase(), repo]));

async function loadRepository(key, name) {
  const old = oldByName.get(key);
  let repo = ownedByName.get(key);
  if (!repo) {
    try {
      repo = await readJson(`/repos/${name}`);
    } catch (error) {
      if (error.status === 404 || error.status === 451) return null;
      console.warn(`Repositorio ${name}: ${error.message}.`);
      return old ?? null;
    }
  }
  if (repo.private || repo.visibility !== 'public') return null;
  const languages = await keepLast(
    `Lenguajes de ${name}`,
    () => readJson(`/repos/${repo.full_name}/languages`),
    old?.languages ?? {},
  );
  return {
    fullName: repo.full_name,
    description: repo.description,
    url: repo.html_url,
    homepage: repo.homepage?.trim() || null,
    owned: isOwner(repo.full_name),
    fork: repo.fork,
    pushedAt: repo.pushed_at,
    languages: Object.keys(languages).length ? languages : repo.language ? { [repo.language]: null } : {},
    participation: evidence.get(key) ?? old?.participation ?? null,
  };
}

const repositories = [];
const candidates = [...names];
for (let index = 0; index < candidates.length; index += 4) {
  const batch = await Promise.all(candidates.slice(index, index + 4).map(([key, name]) => loadRepository(key, name)));
  repositories.push(...batch.filter(Boolean));
}
repositories.sort((a, b) => a.fullName.localeCompare(b.fullName));

const events = new Map();
const projectNames = new Set(repositories.map(repo => repo.fullName.toLowerCase()));
const eventLabels = { PushEvent: 'Actualización', PullRequestEvent: 'Pull request', PullRequestReviewEvent: 'Revisión', ReleaseEvent: 'Publicación' };
for (const event of publicProjectEvents) {
  const repo = event.repo?.name;
  if (!repo || !projectNames.has(repo.toLowerCase())) continue;
  const pullNumber = event.payload.pull_request?.number ?? event.payload.number;
  const pullUrl = event.type.startsWith('PullRequest') && Number.isInteger(pullNumber) ? `${github}/${repo}/pull/${pullNumber}` : undefined;
  const url = event.payload.pull_request?.html_url ?? pullUrl ?? event.payload.release?.html_url ??
    (event.payload.head ? `${github}/${repo}/commit/${event.payload.head}` : `${github}/${repo}`);
  const key = event.payload.pull_request?.html_url ?? pullUrl ?? `${event.type}:${repo}:${event.created_at.slice(0, 10)}`;
  if (!events.has(key)) events.set(key, { repo, label: eventLabels[event.type], url, date: event.created_at });
}
for (const pull of pullRequests ?? []) {
  const repo = pull.repository_url.split('/').slice(-2).join('/');
  if (!events.has(pull.html_url) && projectNames.has(repo.toLowerCase())) {
    events.set(pull.html_url, { repo, label: 'Pull request', url: pull.html_url, date: pull.created_at });
  }
}

if (!publicEvents || !pullRequests) {
  for (const event of previous.events) {
    const duplicate = [...events.values()].some(item => item.url === event.url && item.date.slice(0, 10) === event.date.slice(0, 10));
    if (projectNames.has(event.repo.toLowerCase()) && !duplicate) events.set(`cached:${event.url}:${event.date}`, event);
  }
}

const next = {
  updatedAt: new Date().toISOString(),
  repositoryCount: owned?.length ?? previous.repositoryCount,
  repositories,
  contributions,
  events: [...events.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12),
};
const temporary = new URL(`../src/data/github-${randomUUID()}.tmp`, import.meta.url);
try {
  await writeFile(temporary, JSON.stringify(next, null, 2) + '\n');
  await rename(temporary, destination);
} finally {
  await rm(temporary, { force: true });
}
console.log(`GitHub: ${repositories.length} repositorios, ${contributions.length} días de contribuciones y ${next.events.length} actividades.`);
