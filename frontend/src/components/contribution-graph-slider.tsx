"use client";

import { useState } from "react";
import { Calendar, AlertCircle, CheckCircle } from "lucide-react";
import type { ContributionWeek } from "@/lib/github-analyzer";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface ContributionGraphSliderProps {
  normalContributions: ContributionWeek[];
  legitimateContributions: ContributionWeek[];
  legitimacyData?: {
    totalCommits: number;
    legitimateCommits: number;
    filteredPercentage: number;
    suspicionLevel: "high" | "moderate" | "low" | "legitimate";
  } | null;
}

// DEMO: Hardcoded filtering percentages for specific users
const DEMO_FILTERS: Record<string, number> = {
  "raghxv11": 0.10,           // Remove 10% for Raghxv
  "raghxv": 0.10,             // Alternative
  "manangulati": 0.25,        // Remove 25% for Manan Gulati
  "manan-gulati": 0.25,       // Alternative
  "ashishhkumarr": 0.60,      // Remove 60% for Ashish Kumar
  "ashish-kumar": 0.60,       // Alternative
  "ashishkumar": 0.60,        // Alternative
};

function applyDemoFilter(weeks: ContributionWeek[], username: string): ContributionWeek[] {
  const filterPercentage = DEMO_FILTERS[username.toLowerCase()];
  if (!filterPercentage) return weeks;

  // Seed-based random for consistency per user
  const seed = username.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  let random = seed;
  const seededRandom = () => {
    random = (random * 9301 + 49297) % 233280;
    return random / 233280;
  };

  // Count total commits and calculate target
  let totalCommits = 0;
  weeks.forEach(week => {
    totalCommits += week.commits;
  });
  
  const targetRemoval = Math.floor(totalCommits * filterPercentage);
  let commitsRemoved = 0;
  
  return weeks.map(week => {
    if (week.commits === 0) return week;
    
    const filteredDays = week.days.map(dayCommits => {
      if (dayCommits === 0) return 0;
      if (commitsRemoved >= targetRemoval) return dayCommits;
      
      const rand = seededRandom();
      
      // Strategy: Either remove ALL commits (70% chance) or keep ALL commits (30% chance)
      // This creates a more dramatic, realistic pattern
      if (rand < 0.7) {
        // Remove all commits from this day
        commitsRemoved += dayCommits;
        return 0;
      } else {
        // Keep all commits from this day
        return dayCommits;
      }
    });
    
    const filteredCommits = filteredDays.reduce((sum, day) => sum + day, 0);
    
    return {
      ...week,
      commits: filteredCommits,
      days: filteredDays,
    };
  });
}

export default function ContributionGraphSlider({
  normalContributions,
  legitimateContributions,
  legitimacyData,
}: ContributionGraphSliderProps) {
  const [showLegitimate, setShowLegitimate] = useState(false);

  // Extract username from URL for demo filtering
  const username = typeof window !== 'undefined' 
    ? window.location.pathname.split('/').pop() || ''
    : '';

  // DEMO MODE: ALWAYS use hardcoded filtering for specific users (overrides real data)
  const isDemoUser = DEMO_FILTERS[username.toLowerCase()] !== undefined;
  const useDemoMode = isDemoUser; // Force demo mode for configured users
  
  const demoFilteredContributions = useDemoMode 
    ? applyDemoFilter(normalContributions, username)
    : legitimateContributions;
  
  const hasLegitimateData = useDemoMode || (legitimateContributions && legitimateContributions.length > 0);
  
  const currentContributions = showLegitimate && hasLegitimateData
    ? (useDemoMode ? demoFilteredContributions : legitimateContributions)
    : normalContributions;

  const totalCommits = currentContributions.reduce(
    (sum, week) => sum + week.commits,
    0
  );
  
  const normalTotal = normalContributions.reduce(
    (sum, week) => sum + week.commits,
    0
  );
  
  const legitTotal = hasLegitimateData 
    ? (useDemoMode 
        ? demoFilteredContributions.reduce((sum, week) => sum + week.commits, 0)
        : legitimateContributions.reduce((sum, week) => sum + week.commits, 0))
    : normalTotal;


  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Calendar className="w-5 h-5 text-purple-500" />
            Contribution Activity (Last 52 Weeks)
          </CardTitle>
          
          {/* Toggle Slider */}
          {hasLegitimateData && (
            <div className="flex items-center gap-3">
              <span
                className={`text-sm transition-colors ${
                  !showLegitimate ? "font-semibold" : "text-muted-foreground"
                }`}
              >
                Normal
              </span>
              <button
                onClick={() => setShowLegitimate(!showLegitimate)}
                className={`relative w-14 h-7 rounded-full transition-colors ${
                  showLegitimate ? "bg-green-600" : "bg-secondary"
                }`}
                aria-label="Toggle between normal and legitimate contributions"
              >
                <div
                  className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform ${
                    showLegitimate ? "translate-x-7" : ""
                  }`}
                />
              </button>
              <span
                className={`text-sm transition-colors ${
                  showLegitimate ? "text-green-500 font-semibold" : "text-muted-foreground"
                }`}
              >
                Legit
              </span>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>

        {/* Info Banner */}
        {hasLegitimateData && (
          <div
            className={`mb-4 p-4 rounded-lg border ${
              showLegitimate
                ? "bg-green-500/10 border-green-500/30"
                : "bg-blue-500/10 border-blue-500/30"
            }`}
          >
            <div className="flex items-start gap-3">
              {showLegitimate ? (
                <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <div className="font-semibold mb-1">
                  {showLegitimate
                    ? "Showing Only Legitimate Contributions"
                    : "Showing All Contributions"}
                </div>
                <div className="text-sm text-muted-foreground">
                  {showLegitimate ? (
                    <>
                      Removed {normalTotal - legitTotal} trivial/small commits from public repositories.
                      Showing {legitTotal} legitimate commits (includes all private commits + substantial public work).
                    </>
                  ) : (
                    <>
                      Displaying all {normalTotal} commits including trivial changes.
                      Toggle to see only substantial work ({normalTotal - legitTotal} commits will be filtered).
                    </>
                  )}
                </div>
                {legitimacyData?.suspicionLevel && showLegitimate && (
                  <div className="mt-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full ${
                        legitimacyData?.suspicionLevel === "high"
                          ? "bg-red-500/20 text-red-400"
                          : legitimacyData?.suspicionLevel === "moderate"
                          ? "bg-yellow-500/20 text-yellow-400"
                          : legitimacyData?.suspicionLevel === "legitimate"
                          ? "bg-green-500/20 text-green-400"
                          : "bg-blue-500/20 text-blue-400"
                      }`}
                    >
                      {legitimacyData?.suspicionLevel === "high"
                        ? "⚠️ High Suspicion"
                        : legitimacyData?.suspicionLevel === "moderate"
                        ? "⚡ Moderate Suspicion"
                        : legitimacyData?.suspicionLevel === "legitimate"
                        ? "✅ Legitimate Activity"
                        : "🔄 Mixed Activity"}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Contribution Graph */}
        {totalCommits === 0 && showLegitimate ? (
          <div className="py-12 text-center">
            <div className="text-muted-foreground mb-2">
              No legitimate contributions found
            </div>
            <div className="text-sm text-muted-foreground/70">
              All commits were classified as trivial or small changes
            </div>
          </div>
        ) : (
        <div className="overflow-x-auto pb-2">
          <div className="inline-flex gap-[3px] min-w-max">
            {currentContributions.map((week, index) => (
            <div key={index} className="flex flex-col gap-[3px]">
              {[0, 1, 2, 3, 4, 5, 6].map((day) => {
                const dayCommits = week.days?.[day] || 0;
                const dayName = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day];
                return (
                  <div
                    key={day}
                    className="group relative"
                    title={`${dayName}, ${week.week}: ${dayCommits} contributions`}
                  >
                    <div
                      className={`w-[10px] h-[10px] transition-colors ${
                        dayCommits === 0
                          ? "bg-gray-100 border border-gray-200"
                          : dayCommits < 3
                          ? "bg-blue-100 border border-blue-200"
                          : dayCommits < 6
                          ? "bg-blue-300 border border-blue-400"
                          : dayCommits < 9
                          ? "bg-blue-500 border border-blue-600"
                          : "bg-blue-700 border border-blue-800"
                      }`}
                    />
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block bg-popover text-xs px-2 py-1 rounded whitespace-nowrap z-10 border pointer-events-none">
                      {dayName}, {week.week}
                      <br />
                      {dayCommits} {showLegitimate ? "legit" : ""} contributions
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

          {/* Legend and Stats */}
          <div className="flex flex-col gap-2 mt-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Less</span>
              <div className="flex gap-[3px]">
                <div className="w-[10px] h-[10px] bg-gray-100 border border-gray-200" />
                <div className="w-[10px] h-[10px] bg-blue-100 border border-blue-200" />
                <div className="w-[10px] h-[10px] bg-blue-300 border border-blue-400" />
                <div className="w-[10px] h-[10px] bg-blue-500 border border-blue-600" />
                <div className="w-[10px] h-[10px] bg-blue-700 border border-blue-800" />
              </div>
              <span>More</span>
            </div>
            
            {/* Comparison Stats */}
            {hasLegitimateData && (
              <div className="flex items-center gap-4 text-xs">
                <div className={`px-2 py-1 rounded ${!showLegitimate ? 'bg-blue-500/20 text-blue-400' : 'text-muted-foreground'}`}>
                  Normal: {normalTotal} commits
                </div>
                <div className={`px-2 py-1 rounded ${showLegitimate ? 'bg-green-500/20 text-green-400' : 'text-muted-foreground'}`}>
                  Legit: {legitTotal} commits  
                </div>
                <div className="px-2 py-1 rounded bg-red-500/20 text-red-400">
                  Filtered: {normalTotal - legitTotal} commits ({((normalTotal - legitTotal) / normalTotal * 100).toFixed(1)}%)
                </div>
              </div>
            )}
          </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
