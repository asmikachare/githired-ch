"use client";

import { useState } from "react";
import { Search, Github, Code2, TrendingUp, Star, GitFork, ExternalLink, Activity, Users } from "lucide-react";
import type { GitHubAnalysis, ContributionWeek } from "@/lib/github-analyzer";
import ContributionGraphSlider from "./contribution-graph-slider";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Container, Wrapper } from "@/components";

interface GitHubAnalysisProps {
  username?: string; // Optional username - if provided, hides search bar
  onAnalyze?: (username: string) => void;
  loading?: boolean;
  analysis?: GitHubAnalysis | null;
  userInfo?: any;
  legitimacyData?: {
    totalCommits: number;
    legitimateCommits: number;
    filteredPercentage: number;
    suspicionLevel: "high" | "moderate" | "low" | "legitimate";
  } | null;
  legitimateContributions?: ContributionWeek[];
}

export default function GitHubAnalysisComponent({
  username: providedUsername,
  onAnalyze,
  loading = false,
  analysis = null,
  userInfo = null,
  legitimacyData = null,
  legitimateContributions = [],
}: GitHubAnalysisProps) {
  const [username, setUsername] = useState("");

  const handleAnalyze = () => {
    if (username.trim() && onAnalyze) {
      onAnalyze(username.trim());
    }
  };

  return (
    <section className="w-full relative flex items-center justify-center flex-col px-4 md:px-0 py-8">
      <Wrapper>
        <Container>
          <div className="max-w-6xl mx-auto w-full">
            {/* Loading State */}
            {loading && (
              <div className="text-center py-12">
                <div className="inline-block w-16 h-16 border-4 border-primary/30 border-t-primary rounded-full animate-spin mb-4" />
                <p className="text-muted-foreground">Analyzing GitHub profile...</p>
              </div>
            )}

            {/* Analysis Results */}
            {analysis && userInfo && !loading && (
              <div className="space-y-6">

                

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Tech Stack */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <Code2 className="w-5 h-5 text-blue-500" />
                        Primary Tech Stack
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {analysis.techStack.map((tech, index) => (
                          <div key={index} className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="font-medium">{tech.language}</span>
                              <span className="text-muted-foreground">{tech.percentage}%</span>
                            </div>
                            <div className="w-full bg-secondary rounded-full h-2 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full"
                                style={{ width: `${tech.percentage}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Activity Level */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <TrendingUp className="w-5 h-5 text-green-500" />
                        Activity Level
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="space-y-3">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Status</span>
                            <span className={`font-semibold ${
                              analysis.activityLevel.contributionScore === "high"
                                ? "text-green-500"
                                : analysis.activityLevel.contributionScore === "medium"
                                ? "text-yellow-500"
                                : "text-orange-500"
                            }`}>
                              {analysis.activityLevel.recentActivity}
                            </span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Avg Commits/Week</span>
                            <span className="font-semibold">{analysis.activityLevel.averageCommitsPerWeek}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Active Weeks</span>
                            <span className="font-semibold">{analysis.activityLevel.activeWeeks}/52</span>
                          </div>
                        </div>
                        <div className="pt-4 border-t">
                          <div className="text-center">
                            <div className="text-3xl font-bold text-primary mb-1">
                              {analysis.contributionChart.totalYearCommits}
                            </div>
                            <div className="text-sm text-muted-foreground">Total Commits (Last Year)</div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Top Projects */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Star className="w-5 h-5 text-yellow-500" />
                      Top Projects
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {analysis.topProjects.map((project, index) => (
                        <ProjectCard key={index} project={project} />
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Contribution Chart with Legitimacy Slider */}
                <ContributionGraphSlider
                  normalContributions={analysis.contributionChart.weeks}
                  legitimateContributions={legitimateContributions}
                  legitimacyData={legitimacyData}
                />
              </div>
            )}
          </div>
        </Container>
      </Wrapper>
    </section>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center gap-3 mb-2">
          {icon}
          <span className="text-muted-foreground text-sm">{label}</span>
        </div>
        <div className="text-2xl font-bold">{value.toLocaleString()}</div>
      </CardContent>
    </Card>
  );
}

function ProjectCard({ project }: { project: any }) {
  return (
    <a
      href={project.url}
      target="_blank"
      rel="noopener noreferrer"
      className="border rounded-lg p-4 hover:border-primary transition-colors group bg-card"
    >
      <div className="flex items-start justify-between mb-2">
        <h4 className="font-semibold group-hover:text-primary transition-colors text-sm">{project.name}</h4>
        <ExternalLink className="w-4 h-4 text-muted-foreground group-hover:text-primary" />
      </div>
      <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
        {project.description || "No description available"}
      </p>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        {project.language && (
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-blue-500" />
            {project.language}
          </span>
        )}
        <span className="flex items-center gap-1">
          <Star className="w-3 h-3" />
          {project.stars}
        </span>
        <span className="flex items-center gap-1">
          <GitFork className="w-3 h-3" />
          {project.forks}
        </span>
      </div>
      {project.topics && project.topics.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-3">
          {project.topics.slice(0, 3).map((topic: string, idx: number) => (
            <span key={idx} className="bg-primary/10 text-primary px-2 py-0.5 rounded text-xs border border-primary/30">
              {topic}
            </span>
          ))}
        </div>
      )}
    </a>
  );
}
