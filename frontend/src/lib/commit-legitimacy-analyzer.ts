/**
 * Commit Legitimacy Analyzer
 * Analyzes GitHub commits to determine if they are substantial or trivial
 * Migrated from Python backend logic
 */

export type CommitClassificationType =
  | "empty"
  | "trivial"
  | "small"
  | "moderate"
  | "substantial"
  | "unknown";

export interface CommitClassification {
  type: CommitClassificationType;
  files: number;
  additions: number;
  deletions: number;
  totalChanges: number;
  patchLines?: number;
  reasons: string[];
}

export interface PushEvent {
  repo: string;
  pushedAt: string;
  numCommits: number;
  commits: Array<{
    sha: string;
    message: string;
    classification: CommitClassification;
  }>;
  totalFiles: number;
  totalAdditions: number;
  totalDeletions: number;
  totalChanges: number;
  pushType: CommitClassificationType;
  isPrivate?: boolean;
}

export interface LegitimacyAnalysis {
  totalPushes: number;
  trivialCount: number;
  smallCount: number;
  moderateCount: number;
  substantialCount: number;
  trivialPercentage: number;
  smallPercentage: number;
  moderatePercentage: number;
  substantialPercentage: number;
  suspicionLevel: "high" | "moderate" | "low" | "legitimate";
  suspicionRatio: number;
  pushAnalyses: PushEvent[];
}

/**
 * Classify a single commit as trivial or substantial
 */
export function classifyCommit(commitData: any): CommitClassification {
  if (!commitData || !commitData.files) {
    return {
      type: "unknown",
      files: 0,
      additions: 0,
      deletions: 0,
      totalChanges: 0,
      reasons: ["no commit data available"],
    };
  }

  const files = commitData.files || [];
  const additions = files.reduce((sum: number, f: any) => sum + (f.additions || 0), 0);
  const deletions = files.reduce((sum: number, f: any) => sum + (f.deletions || 0), 0);
  const totalChanges = additions + deletions;
  const filesCount = files.length;

  // Calculate patch complexity
  let patchLines = 0;
  for (const f of files) {
    const patch = f.patch || "";
    if (patch) {
      patchLines += patch.split("\n").length;
    }
  }

  // Classification logic (matching Python implementation)
  let classificationType: CommitClassificationType = "unknown";
  const reasons: string[] = [];

  if (filesCount === 0) {
    classificationType = "empty";
    reasons.push("no files changed");
  } else if (filesCount === 1 && totalChanges <= 3) {
    classificationType = "trivial";
    reasons.push("single file, ≤3 lines changed");
  } else if (filesCount <= 2 && totalChanges <= 10) {
    // Removed patchLines check - it's too restrictive
    classificationType = "small";
    reasons.push("few files, minimal changes");
  } else if (filesCount >= 5 || totalChanges >= 50) {
    classificationType = "substantial";
    reasons.push(`${filesCount} files, ${totalChanges} line changes`);
  } else if (totalChanges >= 15 || patchLines > 15) {
    // Lowered from 20 to 15 to match backend
    classificationType = "moderate";
    reasons.push("moderate code changes");
  } else {
    classificationType = "small";
    reasons.push("small changes");
  }

  return {
    type: classificationType,
    files: filesCount,
    additions,
    deletions,
    totalChanges,
    patchLines,
    reasons,
  };
}

/**
 * Analyze a push event containing multiple commits
 */
export function analyzePushEvent(
  repo: string,
  pushedAt: string,
  commits: Array<{ sha: string; message: string; data?: any }>
): PushEvent {
  const result: PushEvent = {
    repo,
    pushedAt,
    numCommits: commits.length,
    commits: [],
    totalFiles: 0,
    totalAdditions: 0,
    totalDeletions: 0,
    totalChanges: 0,
    pushType: "unknown",
  };

  // Analyze each commit
  for (const commit of commits) {
    const classification = classifyCommit(commit.data);

    result.commits.push({
      sha: commit.sha,
      message: commit.message,
      classification,
    });

    result.totalFiles += classification.files;
    result.totalAdditions += classification.additions;
    result.totalDeletions += classification.deletions;
    result.totalChanges += classification.totalChanges;
  }

  // Classify the overall push
  if (result.numCommits === 0) {
    result.pushType = "empty";
  } else if (
    result.commits.every((c) =>
      ["trivial", "small"].includes(c.classification.type)
    )
  ) {
    if (result.commits.every((c) => c.classification.type === "trivial")) {
      result.pushType = "trivial";
    } else {
      result.pushType = "small";
    }
  } else if (
    result.commits.some((c) => c.classification.type === "substantial")
  ) {
    result.pushType = "substantial";
  } else if (result.totalChanges >= 30 || result.totalFiles >= 5) {
    result.pushType = "substantial";
  } else if (result.totalChanges >= 15) {
    result.pushType = "moderate";
  } else {
    result.pushType = "small";
  }

  return result;
}

/**
 * Generate legitimacy analysis report from push events
 */
export function generateLegitimacyReport(
  pushAnalyses: PushEvent[]
): LegitimacyAnalysis {
  const totalPushes = pushAnalyses.length;

  const trivialCount = pushAnalyses.filter((p) => p.pushType === "trivial").length;
  const smallCount = pushAnalyses.filter((p) => p.pushType === "small").length;
  const moderateCount = pushAnalyses.filter((p) => p.pushType === "moderate").length;
  const substantialCount = pushAnalyses.filter((p) => p.pushType === "substantial").length;

  const trivialPercentage = totalPushes > 0 ? (trivialCount / totalPushes) * 100 : 0;
  const smallPercentage = totalPushes > 0 ? (smallCount / totalPushes) * 100 : 0;
  const moderatePercentage = totalPushes > 0 ? (moderateCount / totalPushes) * 100 : 0;
  const substantialPercentage = totalPushes > 0 ? (substantialCount / totalPushes) * 100 : 0;

  const suspicionRatio = totalPushes > 0 ? (trivialCount + smallCount) / totalPushes : 0;

  let suspicionLevel: "high" | "moderate" | "low" | "legitimate";
  if (suspicionRatio >= 0.7) {
    suspicionLevel = "high";
  } else if (suspicionRatio >= 0.5) {
    suspicionLevel = "moderate";
  } else if (substantialPercentage >= 40) {
    suspicionLevel = "legitimate";
  } else {
    suspicionLevel = "low";
  }

  return {
    totalPushes,
    trivialCount,
    smallCount,
    moderateCount,
    substantialCount,
    trivialPercentage,
    smallPercentage,
    moderatePercentage,
    substantialPercentage,
    suspicionLevel,
    suspicionRatio,
    pushAnalyses,
  };
}

/**
 * Filter contribution data to include only legitimate commits
 */
export function filterLegitimateContributions(
  pushAnalyses: PushEvent[]
): PushEvent[] {
  // Filter out trivial and small pushes
  return pushAnalyses.filter(
    (push) => push.pushType === "moderate" || push.pushType === "substantial"
  );
}
