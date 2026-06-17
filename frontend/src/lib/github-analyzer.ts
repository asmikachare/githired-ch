/**
 * GitHub Profile Analyzer Service
 * Uses MCP GitHub tools to analyze candidate profiles
 */

export interface TechStackItem {
  language: string;
  percentage: number;
  bytes: number;
}

export interface ActivityLevel {
  totalCommits: number;
  averageCommitsPerWeek: number;
  activeWeeks: number;
  contributionScore: "high" | "medium" | "low";
  recentActivity: string;
}

export interface TopProject {
  name: string;
  fullName: string;
  description: string | null;
  stars: number;
  forks: number;
  language: string | null;
  url: string;
  complexity: "high" | "medium" | "low";
  lastUpdated: string;
  topics: string[];
}

export interface ContributionWeek {
  week: string;
  commits: number;
  additions: number;
  deletions: number;
  days: number[]; // Array of 7 numbers (Sunday-Saturday) representing commits per day
}

export interface GitHubAnalysis {
  username: string;
  techStack: TechStackItem[];
  activityLevel: ActivityLevel;
  topProjects: TopProject[];
  contributionChart: {
    weeks: ContributionWeek[];
    totalYearCommits: number;
  };
  profileSummary: {
    publicRepos: number;
    totalStars: number;
    totalForks: number;
    followers: number;
  };
}

/**
 * Calculate tech stack from repository languages
 */
export function analyzeTechStack(
  repositories: any[],
  languageData: Map<string, number>
): TechStackItem[] {
  const languageTotals = new Map<string, number>();

  // Aggregate language bytes across all repositories
  const languageEntries = Array.from(languageData.entries());
  for (const [repo, languages] of languageEntries) {
    for (const [lang, bytes] of Object.entries(languages)) {
      const current = languageTotals.get(lang) || 0;
      languageTotals.set(lang, current + (bytes as number));
    }
  }

  const totalBytes = Array.from(languageTotals.values()).reduce(
    (sum, bytes) => sum + bytes,
    0
  );

  // Convert to percentage-based tech stack
  const entries = Array.from(languageTotals.entries());
  const techStack: TechStackItem[] = entries
    .map(([language, bytes]) => ({
      language,
      bytes,
      percentage: Math.round((bytes / totalBytes) * 100 * 10) / 10,
    }))
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 5); // Top 5 languages

  return techStack;
}

/**
 * Analyze activity level from commit data
 */
export function analyzeActivityLevel(commitActivity: any[]): ActivityLevel {
  const totalCommits = commitActivity.reduce(
    (sum, week) => sum + week.total,
    0
  );
  const activeWeeks = commitActivity.filter((week) => week.total > 0).length;
  const totalWeeks = commitActivity.length || 1;
  const averageCommitsPerWeek = Math.round(totalCommits / totalWeeks);

  let contributionScore: "high" | "medium" | "low" = "low";
  if (averageCommitsPerWeek >= 10) {
    contributionScore = "high";
  } else if (averageCommitsPerWeek >= 3) {
    contributionScore = "medium";
  }

  // Determine recent activity trend
  const recentWeeks = commitActivity.slice(-12); // Last 3 months
  const recentCommits = recentWeeks.reduce(
    (sum, week) => sum + week.total,
    0
  );
  const recentActivity =
    recentCommits > 50
      ? "Very Active"
      : recentCommits > 20
      ? "Active"
      : recentCommits > 5
      ? "Moderately Active"
      : "Low Activity";

  return {
    totalCommits,
    averageCommitsPerWeek,
    activeWeeks,
    contributionScore,
    recentActivity,
  };
}

/**
 * Identify top projects based on various metrics
 */
export function identifyTopProjects(
  repositories: any[],
  limit: number = 5
): TopProject[] {
  // Score repositories based on multiple factors
  const scoredRepos = repositories
    .filter((repo) => !repo.fork) // Exclude forks
    .map((repo) => {
      const stars = repo.stargazers_count || 0;
      const forks = repo.forks_count || 0;
      const watchers = repo.watchers_count || 0;
      const openIssues = repo.open_issues_count || 0;
      const size = repo.size || 0;
      const hasDescription = repo.description ? 1 : 0;
      const recentlyUpdated = new Date(repo.updated_at) >
        new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
        ? 1
        : 0;

      // Complexity score based on size, issues, and activity
      const complexityScore = (size / 1000) + (openIssues * 2) + (forks * 3);
      const complexity: "high" | "medium" | "low" =
        complexityScore > 50
          ? "high"
          : complexityScore > 10
          ? "medium"
          : "low";

      // Overall score
      const score =
        stars * 10 +
        forks * 15 +
        watchers * 5 +
        size / 100 +
        hasDescription * 50 +
        recentlyUpdated * 100 +
        complexityScore * 5;

      return {
        ...repo,
        score,
        complexity,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return scoredRepos.map((repo) => ({
    name: repo.name,
    fullName: repo.full_name,
    description: repo.description,
    stars: repo.stargazers_count || 0,
    forks: repo.forks_count || 0,
    language: repo.language,
    url: repo.html_url,
    complexity: repo.complexity,
    lastUpdated: repo.updated_at,
    topics: repo.topics || [],
  }));
}

/**
 * Format contribution chart data
 */
export function formatContributionChart(
  commitActivity: any[]
): ContributionWeek[] {
  return commitActivity.map((week) => {
    // GitHub API returns weeks as Unix timestamp
    const weekDate = new Date(week.week * 1000);
    // Extract per-day commits (Sunday-Saturday)
    const days = week.days?.map((day: any) => day.c || 0) || [0, 0, 0, 0, 0, 0, 0];
    return {
      week: weekDate.toISOString().split("T")[0],
      commits: week.total || 0,
      additions: week.days?.reduce((sum: number, day: any) => sum + (day.a || 0), 0) || 0,
      deletions: week.days?.reduce((sum: number, day: any) => sum + (day.d || 0), 0) || 0,
      days,
    };
  });
}

/**
 * Calculate profile summary statistics
 */
export function calculateProfileSummary(repositories: any[]): {
  publicRepos: number;
  totalStars: number;
  totalForks: number;
  followers: number;
} {
  const publicRepos = repositories.length;
  const totalStars = repositories.reduce(
    (sum, repo) => sum + (repo.stargazers_count || 0),
    0
  );
  const totalForks = repositories.reduce(
    (sum, repo) => sum + (repo.forks_count || 0),
    0
  );

  return {
    publicRepos,
    totalStars,
    totalForks,
    followers: 0, // Will be populated from user data
  };
}
