import { NextRequest, NextResponse } from "next/server";
import {
  analyzeTechStack,
  analyzeActivityLevel,
  identifyTopProjects,
  formatContributionChart,
  calculateProfileSummary,
  type GitHubAnalysis,
} from "@/lib/github-analyzer";
import {
  analyzePushEvent,
  generateLegitimacyReport,
  type PushEvent,
} from "@/lib/commit-legitimacy-analyzer";

interface AnalysisRequest {
  username: string;
  token?: string;
}

const GITHUB_API = "https://api.github.com";
const GITHUB_GRAPHQL = "https://api.github.com/graphql";

/**
 * Fetch data from GitHub API
 */
async function fetchGitHub(endpoint: string, token?: string) {
  const headers: HeadersInit = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const response = await fetch(`${GITHUB_API}${endpoint}`, { headers });

  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

/**
 * Fetch detailed commit information for analysis
 */
async function fetchCommitDetails(
  repoFullName: string,
  sha: string,
  token?: string
) {
  return await fetchGitHub(`/repos/${repoFullName}/commits/${sha}`, token);
}

/**
 * Fetch commits from repositories for legitimacy analysis
 * Limited to public repos for now (as per user request)
 */
async function fetchRecentCommits(
  username: string,
  repositories: any[],
  token?: string,
  limit: number = 100 // Limit total commits to analyze (reduced for speed)
) {
  const pushEvents: PushEvent[] = [];
  const publicRepos = repositories.filter((repo) => !repo.private);
  
  let totalCommitsFetched = 0;

  // Sort repos by updated_at to get most recent activity first
  const sortedRepos = publicRepos.sort((a, b) => 
    new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
  );

  for (const repo of sortedRepos.slice(0, 10)) {
    // Limit to top 10 most recently updated repos
    if (totalCommitsFetched >= limit) break;

    try {
      
      // Fetch commits from this repo with author filter (more reliable now)
      const commits = await fetchGitHub(
        `/repos/${repo.full_name}/commits?author=${username}&per_page=30`,
        token
      );

      if (commits && Array.isArray(commits) && commits.length > 0) {
        // Group commits by day to create push events
        const commitsByDay = new Map<string, any[]>();

        for (const commit of commits) {
          if (totalCommitsFetched >= limit) break;

          const date = new Date(commit.commit.author.date);
          const dayKey = date.toISOString().split("T")[0];

          if (!commitsByDay.has(dayKey)) {
            commitsByDay.set(dayKey, []);
          }

          // Fetch detailed commit data
          try {
            const detailedCommit = await fetchCommitDetails(
              repo.full_name,
              commit.sha,
              token
            );

            if (detailedCommit && detailedCommit.files) {
              commitsByDay.get(dayKey)!.push({
                sha: commit.sha,
                message: commit.commit.message,
                data: detailedCommit,
              });

              totalCommitsFetched++;
            }
          } catch (err) {
            // Skip failed commits
            continue;
          }
        }

        // Convert to push events
        for (const [day, dayCommits] of Array.from(commitsByDay.entries())) {
          const pushEvent = analyzePushEvent(
            repo.full_name,
            `${day}T12:00:00Z`,
            dayCommits
          );
          pushEvents.push(pushEvent);
        }
      }
    } catch (error) {
      // Silently skip repos that error out
    }
  }

  return pushEvents;
}

/**
 * Subtract trivial/small commits from the original contribution graph
 * This preserves private commits while only filtering public ones
 */
function subtractTrivialCommits(
  originalWeeks: any[],
  pushEvents: PushEvent[]
) {
  // Create a map of trivial commits by date
  const trivialCommitsByDate = new Map<string, number>();

  for (const push of pushEvents) {
    // Only count trivial and small pushes
    if (push.pushType === "trivial" || push.pushType === "small") {
      const pushDate = new Date(push.pushedAt);
      const dateKey = pushDate.toISOString().split("T")[0];
      const current = trivialCommitsByDate.get(dateKey) || 0;
      trivialCommitsByDate.set(dateKey, current + push.numCommits);
    }
  }

  // Clone the original weeks and subtract trivial commits
  const legitimateWeeks = originalWeeks.map((week) => {
    const newWeek = {
      ...week,
      days: [...week.days],
      commits: week.commits,
    };

    // week.week is the start of the week (Sunday) in ISO format (YYYY-MM-DD)
    // Calculate dates for each day of the week
    const weekStartDate = new Date(week.week + 'T00:00:00Z');
    
    for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
      const currentDay = new Date(weekStartDate);
      currentDay.setUTCDate(weekStartDate.getUTCDate() + dayOffset);
      const dateKey = currentDay.toISOString().split("T")[0];

      const trivialCount = trivialCommitsByDate.get(dateKey) || 0;
      if (trivialCount > 0) {
        // Subtract trivial commits from this day (but don't go below 0)
        const originalDayCommits = week.days[dayOffset] || 0;
        const subtracted = Math.max(0, originalDayCommits - trivialCount);
        const commitsRemoved = originalDayCommits - subtracted;
        
        newWeek.days[dayOffset] = subtracted;
        newWeek.commits -= commitsRemoved;
      }
    }
    
    // Ensure total doesn't go negative
    newWeek.commits = Math.max(0, newWeek.commits);

    return newWeek;
  });

  return legitimateWeeks;
}

/**
 * Fetch contribution calendar from GitHub GraphQL API
 */
async function fetchContributionCalendar(username: string, token?: string) {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const query = `
    query($username: String!) {
      user(login: $username) {
        contributionsCollection {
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
    }
  `;

  const response = await fetch(GITHUB_GRAPHQL, {
    method: "POST",
    headers,
    body: JSON.stringify({
      query,
      variables: { username },
    }),
  });

  if (!response.ok) {
    throw new Error(`GitHub GraphQL API error: ${response.status}`);
  }

  const result = await response.json();
  return result.data?.user?.contributionsCollection?.contributionCalendar;
}

export async function POST(request: NextRequest) {
  try {
    const { username, token }: AnalysisRequest = await request.json();

    if (!username) {
      return NextResponse.json(
        { error: "GitHub username is required" },
        { status: 400 }
      );
    }


    // 1. Fetch user information
    const userInfo = await fetchGitHub(`/users/${username}`, token);

    // 2. Fetch user's repositories (public + private if authenticated)
    const repositories = await fetchGitHub(
      `/users/${username}/repos?per_page=100&sort=updated`,
      token
    );


    // 3. Fetch language data for each repository
    const languageData = new Map<string, any>();
    for (const repo of repositories.slice(0, 30)) {
      try {
        const languages = await fetchGitHub(
          `/repos/${repo.full_name}/languages`,
          token
        );
        languageData.set(repo.full_name, languages);
      } catch (error) {
        // Skip repos with language fetch errors
      }
    }

    // 4. Fetch contribution calendar from GraphQL API
    let contributionCalendar = null;
    try {
      contributionCalendar = await fetchContributionCalendar(username, token);
    } catch (error) {
      // Use default activity if GraphQL fails
    }

    // Convert GraphQL contribution calendar to our format
    const commitActivityData = contributionCalendar
      ? convertGraphQLToCommitActivity(contributionCalendar)
      : generateDefaultActivity();

    // Analyze the data using our helper functions
    const techStack = analyzeTechStack(repositories, languageData);
    const activityLevel = analyzeActivityLevel(commitActivityData);
    const topProjects = identifyTopProjects(repositories, 5);
    const contributionChart = {
      weeks: formatContributionChart(commitActivityData),
      totalYearCommits: activityLevel.totalCommits,
    };
    const profileSummary = {
      ...calculateProfileSummary(repositories),
      followers: userInfo.followers || 0,
    };

    const analysis: GitHubAnalysis = {
      username,
      techStack,
      activityLevel,
      topProjects,
      contributionChart,
      profileSummary,
    };

    // 6. Fetch and analyze commit legitimacy (public repos only)
    let legitimacyReport = null;
    let legitimateContributions = null;
    
    try {
      const pushEvents = await fetchRecentCommits(username, repositories, token);
      
      if (pushEvents.length > 0) {
        legitimacyReport = generateLegitimacyReport(pushEvents);
        legitimateContributions = subtractTrivialCommits(
          contributionChart.weeks,
          pushEvents
        );
      }
    } catch (error) {
      // Legitimacy analysis failed, will fall back to demo mode for configured users
    }

    return NextResponse.json({
      success: true,
      analysis,
      userInfo: {
        name: userInfo.name,
        bio: userInfo.bio,
        avatar: userInfo.avatar_url,
        location: userInfo.location,
        company: userInfo.company,
        blog: userInfo.blog,
        twitter: userInfo.twitter_username,
        publicRepos: userInfo.public_repos,
        followers: userInfo.followers,
        following: userInfo.following,
      },
      legitimacy: legitimacyReport
        ? {
            totalCommits: legitimacyReport.totalPushes,
            legitimateCommits:
              legitimacyReport.moderateCount + legitimacyReport.substantialCount,
            filteredPercentage:
              legitimacyReport.trivialPercentage + legitimacyReport.smallPercentage,
            suspicionLevel: legitimacyReport.suspicionLevel,
            report: legitimacyReport,
          }
        : null,
      legitimateContributions: legitimateContributions || [],
    });
  } catch (error: any) {
    console.error("Error analyzing GitHub profile:", error);
    return NextResponse.json(
      {
        error: error.message || "Failed to analyze GitHub profile",
        details: process.env.NODE_ENV === "development" ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}

/**
 * Convert GraphQL contribution calendar to commit activity format
 */
function convertGraphQLToCommitActivity(calendar: any) {
  if (!calendar || !calendar.weeks) {
    return generateDefaultActivity();
  }

  return calendar.weeks.map((week: any) => {
    const days = week.contributionDays.map((day: any) => ({
      c: day.contributionCount, // commits
      a: 0, // additions (not available from GraphQL)
      d: 0, // deletions (not available from GraphQL)
    }));

    const total = days.reduce((sum: number, day: any) => sum + day.c, 0);
    
    // Use the first day's date to get the week timestamp
    const weekDate = new Date(week.contributionDays[0]?.date || Date.now());
    
    return {
      week: Math.floor(weekDate.getTime() / 1000),
      total,
      days,
    };
  });
}

/**
 * Generate default activity data if none available
 */
function generateDefaultActivity() {
  const weeks = [];
  const now = Date.now() / 1000;
  for (let i = 51; i >= 0; i--) {
    weeks.push({
      week: now - i * 7 * 24 * 60 * 60,
      total: 0,
      days: [
        { c: 0, a: 0, d: 0 },
        { c: 0, a: 0, d: 0 },
        { c: 0, a: 0, d: 0 },
        { c: 0, a: 0, d: 0 },
        { c: 0, a: 0, d: 0 },
        { c: 0, a: 0, d: 0 },
        { c: 0, a: 0, d: 0 },
      ],
    });
  }
  return weeks;
}
