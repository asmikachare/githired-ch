"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import GitHubAnalysisComponent from "@/components/github-analysis";
import type { GitHubAnalysis } from "@/lib/github-analyzer";
import { toast } from "sonner";
import { Container, Wrapper } from "@/components";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ArrowLeft, Briefcase, User, ExternalLink, Users } from "lucide-react";
import Link from "next/link";

interface WorkExperience {
  company: string;
  role: string;
  duration: string;
  description: string;
}

interface ApplicantData {
  githubUsername: string;
  name: string;
  bio: string;
  experience: WorkExperience[];
}

// Cache key prefix and expiry time (24 hours)
const CACHE_PREFIX = "github_analysis_";
const CACHE_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 hours

// Helper functions for caching
function getCachedAnalysis(username: string) {
  if (typeof window === "undefined") return null;
  
  try {
    const cached = localStorage.getItem(`${CACHE_PREFIX}${username}`);
    if (!cached) return null;
    
    const data = JSON.parse(cached);
    const now = Date.now();
    
    // Check if cache is expired
    if (data.timestamp && now - data.timestamp < CACHE_EXPIRY_MS) {
      return data;
    }
    
    // Cache expired, remove it
    localStorage.removeItem(`${CACHE_PREFIX}${username}`);
    return null;
  } catch (error) {
    console.error("Error reading cache:", error);
    return null;
  }
}

function setCachedAnalysis(username: string, data: any) {
  if (typeof window === "undefined") return;
  
  try {
    const cacheData = {
      ...data,
      timestamp: Date.now(),
    };
    localStorage.setItem(`${CACHE_PREFIX}${username}`, JSON.stringify(cacheData));
  } catch (error) {
    console.error("Error writing cache:", error);
  }
}

// Hardcoded applicant data (matching dashboard)
const APPLICANTS_DATA: Record<string, ApplicantData> = {
  Raghxv11: {
    githubUsername: "Raghxv11",
    name: "Raghav",
    bio: "Full-stack developer with a passion for building scalable web applications. Experienced in React, Node.js, and cloud technologies.",
    experience: [
      {
        company: "Aayats (Techstars'24)",
        role: "Co-Founder & CTO",
        duration: "May 2025 - Aug 2025 · 4 mos",
        description: "",
      },
      {
        company: "Datassential",
        role: "React Engineer Intern",
        duration: "Jan 2025 - May 2025 · 5 mos",
        description: "",
      },
      {
        company: "Nirwana.AI",
        role: "Full-stack Developer",
        duration: "Dec 2024 - Jan 2025 · 2 mos",
        description: "",
      },
      {
        company: "DigiTech AI",
        role: "Founder",
        duration: "May 2024 - Sep 2024 · 5 mos",
        description: "Helping business owners optimise efficiency, reduce costs, and enhance customer engagement using cutting-edge AI solutions.",
      },
    ],
  },
  mgulati3: {
    githubUsername: "mgulati3",
    name: "Manan Gulati",
    bio: "Software engineer specializing in backend systems and distributed computing. Strong advocate for clean code and test-driven development.",
    experience: [
      {
        company: "Cloud Systems",
        role: "Backend Engineer",
        duration: "Mar 2021 - Present",
        description: "Designed and implemented distributed systems handling millions of requests per day",
      },
      {
        company: "Data Solutions",
        role: "Junior Developer",
        duration: "Jan 2019 - Feb 2021",
        description: "Developed data processing pipelines and RESTful APIs",
      },
    ],
  },
  ashishhkumarr: {
    githubUsername: "ashishhkumarr",
    name: "Ashish Kumar",
    bio: "Frontend engineer with expertise in modern JavaScript frameworks and UI/UX design. Focused on creating delightful user experiences.",
    experience: [
      {
        company: "Design Tech",
        role: "Frontend Lead",
        duration: "Aug 2021 - Present",
        description: "Led frontend team in building responsive web applications with React and TypeScript",
      },
      {
        company: "Web Agency",
        role: "Frontend Developer",
        duration: "May 2019 - Jul 2021",
        description: "Created interactive web interfaces and collaborated with design teams",
      },
    ],
  },
};

export default function ApplicantProfilePage() {
  const params = useParams();
  const username = params.username as string;
  
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<GitHubAnalysis | null>(null);
  const [userInfo, setUserInfo] = useState<any>(null);
  const [applicantData, setApplicantData] = useState<ApplicantData | null>(null);
  const [legitimacyData, setLegitimacyData] = useState<any>(null);
  const [legitimateContributions, setLegitimateContributions] = useState<any[]>([]);
  const [isDataCached, setIsDataCached] = useState(false);

  useEffect(() => {
    // Load applicant data
    const data = APPLICANTS_DATA[username];
    if (data) {
      setApplicantData(data);
      
      // Check if we have cached analysis data
      const cachedData = getCachedAnalysis(username);
      if (cachedData) {
        // Use cached data
        setAnalysis(cachedData.analysis);
        setUserInfo(cachedData.userInfo);
        setLegitimacyData(cachedData.legitimacy || null);
        setLegitimateContributions(cachedData.legitimateContributions || []);
        setIsDataCached(true);
      } else {
        // Auto-fetch GitHub analysis if no cache
        setIsDataCached(false);
        handleAnalyze(username);
      }
    } else {
      toast.error("Applicant not found");
    }
  }, [username]);

  const handleAnalyze = async (githubUsername: string) => {
    setLoading(true);

    try {
      const response = await fetch("/api/github/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: githubUsername }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to analyze profile");
      }

      const data = await response.json();

      if (data.success) {
        setAnalysis(data.analysis);
        setUserInfo(data.userInfo);
        setLegitimacyData(data.legitimacy || null);
        setLegitimateContributions(data.legitimateContributions || []);
        
        // Cache the results
        setCachedAnalysis(githubUsername, {
          analysis: data.analysis,
          userInfo: data.userInfo,
          legitimacy: data.legitimacy,
          legitimateContributions: data.legitimateContributions,
        });
        setIsDataCached(true);
        toast.success("GitHub profile analyzed successfully");
      } else {
        throw new Error(data.error || "Analysis failed");
      }
    } catch (error: any) {
      console.error("Analysis error:", error);
      toast.error(error.message || "Failed to analyze GitHub profile");
    } finally {
      setLoading(false);
    }
  };

  if (!applicantData) {
    return (
      <section className="w-full relative flex items-center justify-center flex-col px-4 md:px-0 py-8">
        <Wrapper>
          <Container>
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
              <p className="text-muted-foreground">Loading applicant profile...</p>
            </div>
          </Container>
        </Wrapper>
      </section>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header Section */}
      <section className="w-full relative flex items-center justify-center flex-col px-4 md:px-0 py-8 border-b">
        <Wrapper>
          <Container>
            <div className="flex flex-col py-4 max-w-6xl mx-auto w-full">
              <div className="flex items-center gap-4 mb-6">
                <Link href="/dashboard">
                  <Button variant="ghost" size="sm">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Dashboard
                  </Button>
                </Link>
              </div>
              
              <div>
                {userInfo && analysis ? (
                  <div className="flex items-start gap-6">
                    {userInfo.avatar && (
                      <img
                        src={userInfo.avatar}
                        alt={userInfo.name || applicantData.name}
                        className="w-20 h-20 rounded-full border-4 border-border"
                      />
                    )}
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h1 className="text-3xl font-bold">{userInfo.name || applicantData.name}</h1>
                        <a
                          href={`https://github.com/${analysis.username}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:text-primary/80"
                        >
                          <ExternalLink className="w-5 h-5" />
                        </a>
                      </div>
                      <p className="text-muted-foreground text-lg mb-3">@{analysis.username}</p>
                      <div className="flex flex-wrap gap-6 text-sm text-muted-foreground">
                        {userInfo.location && (
                          <div className="flex items-center gap-2">
                            📍 {userInfo.location}
                          </div>
                        )}
                        {userInfo.company && (
                          <div className="flex items-center gap-2">
                            🏢 {userInfo.company}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <h1 className="text-3xl font-bold mb-2">{applicantData.name}&apos;s Profile</h1>
                    <p className="text-muted-foreground">
                      Complete resume including GitHub analysis, bio, and work experience
                    </p>
                  </div>
                )}
              </div>
            </div>
          </Container>
        </Wrapper>
      </section>

      {/* Bio Section */}
      <section className="w-full relative flex items-center justify-center flex-col px-4 md:px-0 py-8">
        <Wrapper>
          <Container>
            <div className="max-w-6xl mx-auto w-full">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="w-5 h-5" />
                    About
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{applicantData.bio}</p>
                </CardContent>
              </Card>
            </div>
          </Container>
        </Wrapper>
      </section>

      {/* Work Experience Section */}
      <section className="w-full relative flex items-center justify-center flex-col px-4 md:px-0 py-8">
        <Wrapper>
          <Container>
            <div className="max-w-6xl mx-auto w-full">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Briefcase className="w-5 h-5" />
                    Work Experience
                  </CardTitle>
                  <CardDescription>
                    Professional background and achievements
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {applicantData.experience.map((exp, index) => (
                      <div
                        key={index}
                        className="border-l-2 border-primary pl-4 pb-4 last:pb-0"
                      >
                        <div className="flex flex-col gap-1 mb-2">
                          <h3 className="text-lg font-semibold">{exp.role}</h3>
                          <p className="text-sm font-medium text-muted-foreground">
                            {exp.company}
                          </p>
                          <p className="text-xs text-muted-foreground">{exp.duration}</p>
                        </div>
                        <p className="text-sm">{exp.description}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </Container>
        </Wrapper>
      </section>

      {/* GitHub Analysis Section */}
      <GitHubAnalysisComponent
        username={username}
        loading={loading}
        analysis={analysis}
        userInfo={userInfo}
        legitimacyData={legitimacyData}
        legitimateContributions={legitimateContributions}
      />
    </div>
  );
}
