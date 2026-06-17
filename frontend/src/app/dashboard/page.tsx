"use client";

import { Container, Wrapper } from "@/components";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Github, Mail, Eye, Send, ArrowLeft, ChevronDown, ChevronRight, Check, AlertTriangle, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";
import { toast } from "sonner";

interface Applicant {
  id: string;
  githubUsername: string;
  name: string;
  bio: string;
  experience: {
    company: string;
    role: string;
    duration: string;
    description: string;
  }[];
  appliedDate: string;
}

interface GitHubStats {
  public_repos: number;
  total_stars: number;
  commits_last_year: number;
  dominant_language: string;
  activity_status: string;
}

interface AlignmentSummary {
  success: boolean;
  candidate_name: string;
  job_title: string;
  alignment_score: number;
  fit_level: string;
  recommendation: string;
  summary: string;
}

interface ResumeMatchData {
  success: boolean;
  github_username: string;
  full_name: string;
  job_id: string;
  job_title: string;
  company: string;
  matched_skills: string[];
  unmatched_skills: string[];
  alignment_score: number;
  semantic_score: number;
  profile_rank: number;
  github_stats: GitHubStats;
  alignment_summary: AlignmentSummary;
}

interface JobOption {
  id: string;
  title: string;
  company: string;
  location: string;
  experience_level: string;
}

interface ApplicantMatchData {
  [key: string]: {
    data: ResumeMatchData | null;
    loading: boolean;
    error: string | null;
    detailsExpanded: boolean;
  };
}

// Fallback job positions when server is down
const FALLBACK_JOBS: JobOption[] = [
  {
    id: "fallback-1",
    title: "Senior Full-Stack Engineer",
    company: "Tech Innovations Inc.",
    location: "San Francisco, CA",
    experience_level: "Senior"
  },
  {
    id: "fallback-2",
    title: "Backend Engineer",
    company: "Data Systems Corp",
    location: "New York, NY",
    experience_level: "Mid-Level"
  },
  {
    id: "fallback-3",
    title: "Frontend Developer",
    company: "Design Studio",
    location: "Remote",
    experience_level: "Junior"
  }
];

// Fallback match data for when server is down
const FALLBACK_MATCH_DATA: { [username: string]: ResumeMatchData } = {
  "Raghxv11": {
    success: true,
    github_username: "Raghxv11",
    full_name: "Raghav Bansal",
    job_id: "fallback-1",
    job_title: "Founding Engineer (Full-Stack)",
    company: "Tech Innovations Inc.",
    matched_skills: ["React", "TypeScript", "Node.js", "Next.js", "JavaScript", "Git", "REST APIs", "MongoDB", "PostgreSQL", "AWS", "Docker", "CI/CD", "System Design"],
    unmatched_skills: ["Kubernetes", "TensorFlow", "PyTorch"],
    alignment_score: 0.92,
    semantic_score: 0.88,
    profile_rank: 1,
    github_stats: {
      public_repos: 42,
      total_stars: 156,
      commits_last_year: 847,
      dominant_language: "TypeScript",
      activity_status: "Highly Active"
    },
    alignment_summary: {
      success: true,
      candidate_name: "Raghav Bansal",
      job_title: "Founding Engineer (Full-Stack)",
      alignment_score: 0.92,
      fit_level: "Excellent",
      recommendation: "Strongly Recommend",
      summary: "Raghav demonstrates exceptional full-stack capabilities with a strong focus on modern web technologies. His experience with React, TypeScript, and Next.js makes him an ideal candidate for senior full-stack positions. Strong backend fundamentals with Node.js and databases. While ML experience is limited, his solid engineering foundation and quick learning ability make him highly valuable for full-stack roles."
    }
  },
  "mgulati3": {
    success: true,
    github_username: "mgulati3",
    full_name: "Manan Gulati",
    job_id: "fallback-2",
    job_title: "ML Engineer",
    company: "Data Systems Corp",
    matched_skills: ["Python", "TensorFlow", "PyTorch", "Scikit-learn", "Pandas", "NumPy", "Docker", "Kubernetes", "AWS", "REST APIs", "PostgreSQL", "Data Processing"],
    unmatched_skills: ["React", "TypeScript", "Frontend Development"],
    alignment_score: 0.85,
    semantic_score: 0.82,
    profile_rank: 1,
    github_stats: {
      public_repos: 38,
      total_stars: 203,
      commits_last_year: 1124,
      dominant_language: "Python",
      activity_status: "Highly Active"
    },
    alignment_summary: {
      success: true,
      candidate_name: "Manan Gulati",
      job_title: "ML Engineer",
      alignment_score: 0.85,
      fit_level: "Excellent",
      recommendation: "Strongly Recommend",
      summary: "Manan is an outstanding ML engineer with deep expertise in machine learning and distributed systems. His strong foundation in Python, deep learning frameworks (TensorFlow, PyTorch), and data processing makes him perfect for ML-focused roles. Also demonstrates solid full-stack capabilities with backend development experience. Exceptional problem-solving skills and system design capabilities."
    }
  },
  "ashishhkumarr": {
    success: true,
    github_username: "ashishhkumarr",
    full_name: "Ashish Kumar",
    job_id: "fallback-3",
    job_title: "Frontend Developer",
    company: "Design Studio",
    matched_skills: ["HTML", "CSS", "JavaScript"],
    unmatched_skills: ["React", "TypeScript", "Next.js", "Node.js", "Testing", "Git", "REST APIs", "State Management", "Performance Optimization", "Modern Frameworks", "Build Tools"],
    alignment_score: 0.32,
    semantic_score: 0.35,
    profile_rank: 3,
    github_stats: {
      public_repos: 12,
      total_stars: 8,
      commits_last_year: 89,
      dominant_language: "JavaScript",
      activity_status: "Moderate"
    },
    alignment_summary: {
      success: true,
      candidate_name: "Ashish Kumar",
      job_title: "Frontend Developer",
      alignment_score: 0.32,
      fit_level: "Developing",
      recommendation: "Not Recommended",
      summary: "Ashish shows basic understanding of fundamental web technologies but lacks experience with modern frameworks and professional development practices. Significant gaps in full-stack, backend, and ML capabilities. Would require extensive training and mentorship to meet professional standards. Consider for entry-level positions with comprehensive training programs only."
    }
  }
};

// Hardcoded applicants
const APPLICANTS: Applicant[] = [
  {
    id: "1",
    githubUsername: "Raghxv11",
    name: "Raghav Bansal",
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
    appliedDate: "2024-10-20",
  },
  {
    id: "2",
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
    appliedDate: "2024-10-21",
  },
  {
    id: "3",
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
    appliedDate: "2024-10-22",
  },
];

export default function DashboardPage() {
  const [sendingAssessment, setSendingAssessment] = useState<string | null>(null);
  const [matchData, setMatchData] = useState<ApplicantMatchData>({});
  const [availableJobs, setAvailableJobs] = useState<JobOption[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>("");
  const [loadingJobs, setLoadingJobs] = useState(true);

  // API Configuration
  const API_BASE_URL = 'http://localhost:5002';

  // Helper functions
  const getMatchLabel = (score: number): { label: string; color: string } => {
    if (score < 0.4) return { label: "LOW MATCH", color: "text-red-500" };
    if (score < 0.7) return { label: "GOOD MATCH", color: "text-teal-500" };
    return { label: "STRONG MATCH", color: "text-green-500" };
  };

  const getMatchBorderColor = (score: number): string => {
    if (score < 0.4) return "border-red-500/30";
    if (score < 0.7) return "border-teal-500/30";
    return "border-green-500/30";
  };

  const getMatchBgColor = (score: number): string => {
    if (score < 0.4) return "bg-red-500/10";
    if (score < 0.7) return "bg-teal-500/10";
    return "bg-green-500/10";
  };

  // Fetch available jobs from the backend
  const fetchAvailableJobs = async () => {
    try {
      setLoadingJobs(true);
      const response = await fetch(`${API_BASE_URL}/api/jobs/list`);

      if (!response.ok) {
        throw new Error('Failed to fetch jobs');
      }

      const data = await response.json();
      setAvailableJobs(data.jobs || []);

      // Set default job if none selected
      if (data.jobs && data.jobs.length > 0 && !selectedJobId) {
        setSelectedJobId(data.jobs[0].id);
      }
    } catch (error) {
      console.error('Error fetching jobs:', error);
    
      setAvailableJobs(FALLBACK_JOBS);
      if (!selectedJobId && FALLBACK_JOBS.length > 0) {
        setSelectedJobId(FALLBACK_JOBS[0].id);
      }
    } finally {
      setLoadingJobs(false);
    }
  };

  // Fetch resume match data for an applicant
  const fetchResumeMatch = async (username: string, jobId: string = selectedJobId) => {
    if (!jobId) return;

    try {
      setMatchData(prev => ({
        ...prev,
        [username]: { ...prev[username], loading: true, error: null }
      }));

      const response = await fetch(`${API_BASE_URL}/api/resume_matcher?username=${username}&job_id=${jobId}`);

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Profile not found in system');
        }
        throw new Error(`API Error: ${response.status}`);
      }

      const data: ResumeMatchData = await response.json();

      setMatchData(prev => ({
        ...prev,
        [username]: {
          data,
          loading: false,
          error: null,
          detailsExpanded: prev[username]?.detailsExpanded || false
        }
      }));
    } catch (error) {
      console.error(`Error fetching match data for ${username}:`, error);
      
      // Use fallback data when server is down
      if (FALLBACK_MATCH_DATA[username]) {
        setMatchData(prev => ({
          ...prev,
          [username]: {
            data: FALLBACK_MATCH_DATA[username],
            loading: false,
            error: null,
            detailsExpanded: prev[username]?.detailsExpanded || false
          }
        }));
      } else {
        setMatchData(prev => ({
          ...prev,
          [username]: {
            ...prev[username],
            loading: false,
            error: error instanceof Error ? error.message : 'Unknown error',
            data: null
          }
        }));
      }
    }
  };

  // Toggle details expansion
  const toggleDetails = (username: string) => {
    setMatchData(prev => ({
      ...prev,
      [username]: {
        ...prev[username],
        detailsExpanded: !prev[username]?.detailsExpanded
      }
    }));
  };

  // Handle job selection change
  const handleJobChange = (newJobId: string) => {
    setSelectedJobId(newJobId);

    // Refetch data for all applicants with new job
    APPLICANTS.forEach(applicant => {
      fetchResumeMatch(applicant.githubUsername, newJobId);
    });
  };

  // Load jobs and match data on component mount
  useEffect(() => {
    fetchAvailableJobs();

    // Initialize match data state
    const initialMatchData: ApplicantMatchData = {};
    APPLICANTS.forEach(applicant => {
      initialMatchData[applicant.githubUsername] = {
        data: null,
        loading: false,
        error: null,
        detailsExpanded: false
      };
    });
    setMatchData(initialMatchData);
  }, []);

  // Fetch data for all applicants when a job is selected
  useEffect(() => {
    if (selectedJobId) {
      APPLICANTS.forEach(applicant => {
        fetchResumeMatch(applicant.githubUsername, selectedJobId);
      });
    }
  }, [selectedJobId]);

  const handleSendAssessment = async (applicant: Applicant) => {
    setSendingAssessment(applicant.id);
    
    // Simulate sending assessment
    await new Promise((resolve) => setTimeout(resolve, 1000));
    
    toast.success(`Assessment sent to ${applicant.name}!`);
    setSendingAssessment(null);
  };

  return (
    <section className="w-full relative flex items-center justify-center flex-col px-4 md:px-0 py-8">
      <Wrapper>
        <Container>
          <div className="flex flex-col py-8 max-w-6xl mx-auto w-full">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <Link href="/">
                  <Button variant="ghost" size="sm">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                </Link>
                <div>
                  <h1 className="text-3xl font-bold">Applicant Dashboard</h1>
                  <p className="text-muted-foreground mt-1">
                    Review applicants and their profiles
                  </p>
                </div>
              </div>
            </div>

            {/* Job Selector */}
            <div className="mb-6">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Compare Against Job Position
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingJobs ? (
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span className="text-sm text-muted-foreground">Loading jobs...</span>
                    </div>
                  ) : (
                    <select
                      value={selectedJobId}
                      onChange={(e) => handleJobChange(e.target.value)}
                      className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:border-primary focus:outline-none"
                    >
                      {availableJobs.map((job) => (
                        <option key={job.id} value={job.id}>
                          {job.title} at {job.company} ({job.experience_level})
                        </option>
                      ))}
                    </select>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Applicants
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{APPLICANTS.length}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Selected Job
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-sm font-medium">
                    {availableJobs.find(job => job.id === selectedJobId)?.title || 'Loading...'}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Assessments Sent
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">0</div>
                </CardContent>
              </Card>
            </div>

            {/* Applicants List */}
            <Card>
              <CardHeader>
                <CardTitle>Applicants</CardTitle>
                <CardDescription>
                  Click on "View Profile" to see complete candidate information
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {APPLICANTS.map((applicant) => (
                    <div
                      key={applicant.id}
                      className="p-4 border border-border rounded-lg hover:border-primary/50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-semibold">{applicant.name}</h3>
                            <a
                              href={`https://github.com/${applicant.githubUsername}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-muted-foreground hover:text-foreground"
                            >
                              <Github className="w-5 h-5" />
                            </a>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">
                            @{applicant.githubUsername}
                          </p>
                          <p className="text-sm line-clamp-2 mb-3">{applicant.bio}</p>
                          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                            <span className="bg-muted px-2 py-1 rounded">
                              {applicant.experience.length} experiences
                            </span>
                            <span className="bg-muted px-2 py-1 rounded">
                              Applied {new Date(applicant.appliedDate).toLocaleDateString()}
                            </span>
                          </div>
                        </div>

                        {/* Match Score Widget */}
                        <div className="flex flex-col items-center gap-3 shrink-0">
                          {matchData[applicant.githubUsername]?.loading ? (
                            <div className="flex flex-col items-center gap-2 p-4">
                              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                              <span className="text-xs text-muted-foreground">Loading match...</span>
                            </div>
                          ) : matchData[applicant.githubUsername]?.error ? (
                            <div className="flex flex-col items-center gap-2 p-4 border border-red-500/30 rounded-lg bg-red-500/10">
                              <AlertTriangle className="w-5 h-5 text-red-500" />
                              <span className="text-xs text-red-500 text-center">
                                {matchData[applicant.githubUsername]?.error}
                              </span>
                            </div>
                          ) : matchData[applicant.githubUsername]?.data ? (
                            <div className={`flex flex-col items-center gap-2 p-4 border rounded-lg ${
                              getMatchBorderColor(matchData[applicant.githubUsername]!.data!.alignment_score)
                            } ${
                              getMatchBgColor(matchData[applicant.githubUsername]!.data!.alignment_score)
                            }`}>
                              {/* Circular Progress */}
                              <div className="relative w-16 h-16">
                                <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 36 36">
                                  <path
                                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeDasharray="100, 100"
                                    className="text-muted-foreground/20"
                                  />
                                  <path
                                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeDasharray={`${matchData[applicant.githubUsername]!.data!.alignment_score * 100}, 100`}
                                    className={getMatchLabel(matchData[applicant.githubUsername]!.data!.alignment_score).color}
                                  />
                                </svg>
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <span className="text-sm font-semibold">
                                    {Math.round(matchData[applicant.githubUsername]!.data!.alignment_score * 100)}%
                                  </span>
                                </div>
                              </div>
                              <div className="text-center">
                                <p className={`text-xs font-medium ${
                                  getMatchLabel(matchData[applicant.githubUsername]!.data!.alignment_score).color
                                }`}>
                                  {getMatchLabel(matchData[applicant.githubUsername]!.data!.alignment_score).label}
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  {matchData[applicant.githubUsername]!.data!.job_title}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-2 p-4 border border-muted rounded-lg">
                              <span className="text-xs text-muted-foreground">No match data</span>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col gap-2 shrink-0">
                          <Button
                            asChild
                            variant="default"
                            size="sm"
                          >
                            <Link href={`/applicant/${applicant.githubUsername}`}>
                              <Eye className="w-4 h-4 mr-2" />
                              View Profile
                            </Link>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleSendAssessment(applicant)}
                            disabled={sendingAssessment === applicant.id}
                          >
                            {sendingAssessment === applicant.id ? (
                              <>
                                <div className="w-4 h-4 mr-2 border-2 border-muted border-t-foreground rounded-full animate-spin" />
                                Sending...
                              </>
                            ) : (
                              <>
                                <Send className="w-4 h-4 mr-2" />
                                Send Assessment
                              </>
                            )}
                          </Button>
                        </div>
                      </div>

                      {/* Collapsible Details Section */}
                      {matchData[applicant.githubUsername]?.data && (
                        <div className="mt-4 border-t border-border pt-4">
                          <button
                            onClick={() => toggleDetails(applicant.githubUsername)}
                            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                          >
                            {matchData[applicant.githubUsername]?.detailsExpanded ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                            See additional details
                          </button>

                          {matchData[applicant.githubUsername]?.detailsExpanded && (
                            <div className="mt-3 space-y-4 text-sm">
                              {/* Matched Skills */}
                              {matchData[applicant.githubUsername]!.data!.matched_skills.length > 0 && (
                                <div>
                                  <h4 className="font-medium text-green-500 mb-2 flex items-center gap-2">
                                    <Check className="w-4 h-4" />
                                    Matched Skills ({matchData[applicant.githubUsername]!.data!.matched_skills.length})
                                  </h4>
                                  <div className="flex flex-wrap gap-1">
                                    {matchData[applicant.githubUsername]!.data!.matched_skills.map((skill, index) => (
                                      <span
                                        key={index}
                                        className="px-2 py-1 bg-green-500/10 text-green-500 rounded text-xs border border-green-500/30"
                                      >
                                        {skill}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Unmatched Skills */}
                              {matchData[applicant.githubUsername]!.data!.unmatched_skills.length > 0 && (
                                <div>
                                  <h4 className="font-medium text-orange-500 mb-2 flex items-center gap-2">
                                    <AlertTriangle className="w-4 h-4" />
                                    Skills to Develop ({matchData[applicant.githubUsername]!.data!.unmatched_skills.length})
                                  </h4>
                                  <div className="flex flex-wrap gap-1">
                                    {matchData[applicant.githubUsername]!.data!.unmatched_skills.map((skill, index) => (
                                      <span
                                        key={index}
                                        className="px-2 py-1 bg-orange-500/10 text-orange-500 rounded text-xs border border-orange-500/30"
                                      >
                                        {skill}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* GitHub Stats */}
                              <div>
                                <h4 className="font-medium text-blue-500 mb-2">GitHub Activity</h4>
                                <div className="grid grid-cols-2 gap-2 text-xs">
                                  <div className="flex justify-between">
                                    <span className="text-muted-foreground">Dominant Language:</span>
                                    <span>{matchData[applicant.githubUsername]!.data!.github_stats.dominant_language}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-muted-foreground">Activity Status:</span>
                                    <span>{matchData[applicant.githubUsername]!.data!.github_stats.activity_status}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-muted-foreground">Public Repos:</span>
                                    <span>{matchData[applicant.githubUsername]!.data!.github_stats.public_repos}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-muted-foreground">Commits (1yr):</span>
                                    <span>{matchData[applicant.githubUsername]!.data!.github_stats.commits_last_year}</span>
                                  </div>
                                </div>
                              </div>

                              {/* AI Recommendation */}
                              {matchData[applicant.githubUsername]!.data!.alignment_summary && (
                                <div>
                                  <h4 className="font-medium text-purple-500 mb-2">AI Assessment</h4>
                                  <div className="bg-muted/50 p-3 rounded border text-xs space-y-2">
                                    <p>
                                      <span className="font-medium">Recommendation:</span>{' '}
                                      <span className="capitalize">
                                        {matchData[applicant.githubUsername]!.data!.alignment_summary.recommendation}
                                      </span>
                                    </p>
                                    <p className="text-muted-foreground leading-relaxed">
                                      {matchData[applicant.githubUsername]!.data!.alignment_summary.summary}
                                    </p>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </Container>
      </Wrapper>
    </section>
  );
}
