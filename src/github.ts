import configData from './github.config.json';
import cachedData from './data/github.json';

type ProjectType = 'personal' | 'academic' | 'collaborative';
type Evidence = { label: string; url: string };
type ProjectImage = { path: string; alt: string; thumbnail?: string; label?: string };
type ProjectOptions = {
  name?: string;
  description?: string;
  type?: ProjectType;
  technologies?: string[];
  participation?: Evidence;
  contributions?: Evidence[];
  image?: ProjectImage & { secondary?: ProjectImage };
  logo?: { path: string; alt: string };
  repositoryUrl?: string;
  deployment?: string;
  deploymentLabel?: string;
};

type Repository = {
  fullName: string;
  description: string | null;
  url: string;
  homepage: string | null;
  owned: boolean;
  fork: boolean;
  pushedAt: string | null;
  languages: Record<string, number | null>;
  participation: Evidence | null;
};

type Snapshot = {
  updatedAt?: string;
  repositoryCount?: number;
  repositories: Repository[];
  events: { repo: string; label: string; url: string; date: string }[];
  contributions: { date: string; level: number; count: number }[];
};

export type Project = ProjectOptions & {
  key: string;
  name: string;
  repositoryUrl?: string;
  technologies: string[];
  ownership?: 'own' | 'shared';
};

export const projectTypes: Record<ProjectType, string> = {
  personal: 'Personal',
  academic: 'Académico',
  collaborative: 'Colaborativo',
};

const config = configData as {
  username: string;
  excluded: string[];
  featured: string[];
  collaborations: string[];
  projects: Record<string, ProjectOptions>;
};
const snapshot: Snapshot = cachedData;
const excluded = new Set(config.excluded.map(name => name.toLowerCase()));
const overrides = new Map(Object.entries(config.projects).map(([name, value]) => [name.toLowerCase(), value]));
const repositories = snapshot.repositories.filter(repo => !excluded.has(repo.fullName.toLowerCase()));
const byName = new Map(repositories.map(repo => [repo.fullName.toLowerCase(), repo]));

function safeUrl(value?: string | null) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch {}
}

function toProject(id: string): Project | undefined {
  const key = id.toLowerCase();
  const repo = byName.get(key);
  const options = overrides.get(key);
  if (excluded.has(key) || (!repo && !options?.name)) return;
  const languages = Object.entries(repo?.languages ?? {}).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0));
  const ownership = repo ? (repo.owned ? 'own' : 'shared') : undefined;
  return {
    ...options,
    key,
    name: options?.name ?? (repo?.fullName ?? id).split('/')[1],
    type: options?.type ?? (ownership === 'shared' ? 'collaborative' : undefined),
    description: options?.description ?? repo?.description ?? undefined,
    technologies: options?.technologies ?? languages.slice(0, 4).map(([language]) => language),
    participation: options?.participation ?? (ownership === 'shared' ? repo?.participation ?? undefined : undefined),
    repositoryUrl: safeUrl(options?.repositoryUrl ?? repo?.url),
    deployment: safeUrl(options?.deployment ?? repo?.homepage),
    ownership,
  };
}

export const allProjects = repositories
  .slice()
  .sort((a, b) => (b.pushedAt ?? '').localeCompare(a.pushedAt ?? ''))
  .flatMap(repo => toProject(repo.fullName) ?? []);

export const featuredProjects = [
  ...new Set([...config.featured.map(name => name.toLowerCase()), ...allProjects.map(project => project.key)]),
].flatMap(name => toProject(name) ?? []).slice(0, Math.max(5, config.featured.length));

const languageCounts = new Map<string, number>();
for (const repo of repositories) {
  if (repo.fork) continue;
  const main = Object.entries(repo.languages).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0]?.[0];
  if (main) languageCounts.set(main, (languageCounts.get(main) ?? 0) + 1);
}

export const githubActivity = {
  updatedAt: snapshot.updatedAt,
  repositoryCount: snapshot.repositoryCount,
  events: snapshot.events.filter(event => byName.has(event.repo.toLowerCase())).slice(0, 3),
  contributions: snapshot.contributions,
  languages: [...languageCounts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
};

export const detectedTechnologies = [...new Set([
  ...featuredProjects.flatMap(project => project.technologies),
  ...allProjects.flatMap(project => project.technologies),
])];
