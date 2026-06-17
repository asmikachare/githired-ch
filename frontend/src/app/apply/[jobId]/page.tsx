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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Share2, Copy, Check, Loader2, Plus, Trash2 } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

interface WorkExperience {
  company: string;
  role: string;
  duration: string;
  description: string;
}

interface JobData {
  jobDescription: string;
}

const ApplyPage = () => {
  const params = useParams();
  const jobId = params.jobId as string;
  const [jobData, setJobData] = useState<JobData | null>(null);
  const [githubUsername, setGithubUsername] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [workExperiences, setWorkExperiences] = useState<WorkExperience[]>([]);
  const [copied, setCopied] = useState(false);
  const [isScrapingLinkedIn, setIsScrapingLinkedIn] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showManualEntry, setShowManualEntry] = useState(false);

  useEffect(() => {
    // Load job data from localStorage
    const savedData = localStorage.getItem(`job-${jobId}`);
    if (savedData) {
      setJobData(JSON.parse(savedData));
    }
  }, [jobId]);

  const scrapeLinkedIn = async () => {
    if (!linkedinUrl) {
      toast.error("Please enter a LinkedIn URL");
      return;
    }

    setIsScrapingLinkedIn(true);
    try {
      const response = await fetch("/api/linkedin/scrape", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ linkedinUrl }),
      });

      const data = await response.json();

      console.log("LinkedIn scrape response:", data);

      if (data.error) {
        console.log("Scraping returned error:", data.error);
        if (data.details) {
          console.log("Error details:", data.details);
        }
        toast.error("LinkedIn scraping failed. Please add your work experience manually below.");
        setShowManualEntry(true);
      }

      if (data.workExperience && data.workExperience.length > 0) {
        setWorkExperiences(data.workExperience);
        toast.success(`Imported ${data.workExperience.length} work experiences from LinkedIn!`);
        setShowManualEntry(false);
      } else if (!data.error) {
        toast.warning("No work experience found. You can add it manually below.");
        setShowManualEntry(true);
      }
    } catch (error) {
      console.error("LinkedIn scraping error:", error);
      toast.error("Failed to import LinkedIn data. Please add work experience manually.");
      setShowManualEntry(true);
    } finally {
      setIsScrapingLinkedIn(false);
    }
  };

  const addWorkExperience = () => {
    setWorkExperiences([
      ...workExperiences,
      { company: "", role: "", duration: "", description: "" },
    ]);
  };

  const updateWorkExperience = (
    index: number,
    field: keyof WorkExperience,
    value: string
  ) => {
    const updated = [...workExperiences];
    updated[index][field] = value;
    setWorkExperiences(updated);
  };

  const removeWorkExperience = (index: number) => {
    setWorkExperiences(workExperiences.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!githubUsername) {
      toast.error("Please enter your GitHub username");
      return;
    }

    if (!linkedinUrl) {
      toast.error("Please enter your LinkedIn URL");
      return;
    }

    if (workExperiences.length === 0) {
      toast.error("Please add at least one work experience");
      return;
    }

    // Validate manual entries
    if (showManualEntry) {
      for (const exp of workExperiences) {
        if (!exp.company || !exp.role || !exp.duration) {
          toast.error("Please fill in all required work experience fields (company, role, duration)");
          return;
        }
      }
    }

    setIsSubmitting(true);

    try {

      // Handle form submission
      const applicationData = {
        jobId,
        githubUsername,
        linkedinUrl,
        workExperiences,
        submittedAt: new Date().toISOString(),
      };

      console.log("Application submitted:", applicationData);
      
      // Save to localStorage (in production, this would be saved to a database)
      const existingApplications = JSON.parse(
        localStorage.getItem("applications") || "[]"
      );
      existingApplications.push(applicationData);
      localStorage.setItem("applications", JSON.stringify(existingApplications));

      toast.success("Application submitted successfully!");
      
      // Reset form
      setGithubUsername("");
      setLinkedinUrl("");
      setWorkExperiences([]);
    } catch (error) {
      console.error("Submission error:", error);
      toast.error("Failed to submit application");
    } finally {
      setIsSubmitting(false);
    }
  };

  const shareLink = `${window.location.origin}/apply/${jobId}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(shareLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!jobData) {
    return (
      <section className="w-full relative flex items-center justify-center flex-col px-4 md:px-0 py-8">
        <Wrapper>
          <Container>
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
              <p className="text-muted-foreground">Loading application form...</p>
            </div>
          </Container>
        </Wrapper>
      </section>
    );
  }

  return (
    <section className="w-full relative flex items-center justify-center flex-col px-4 md:px-0 py-8">
      <Wrapper>
        <Container>
          <div className="flex flex-col py-8 max-w-3xl mx-auto w-full">
            {/* Share Link Section */}
            <Card className="mb-8 border-primary/20 bg-primary/5">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Share2 className="w-5 h-5 text-primary" />
                  <CardTitle>Share Application Link</CardTitle>
                </div>
                <CardDescription>
                  Share this link with candidates to apply for this position
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Input
                    value={shareLink}
                    readOnly
                    className="font-mono text-sm"
                  />
                  <Button
                    onClick={copyToClipboard}
                    variant="outline"
                    className="shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 mr-2" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-2" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Application Form */}
            <Card>
              <CardHeader>
                <CardTitle>Job Application</CardTitle>
                <CardDescription>
                  Fill out the form below to apply for this position
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Job Description */}
                  {jobData.jobDescription && (
                    <div className="space-y-2">
                      <h3 className="text-lg font-semibold">Job Description</h3>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                        {jobData.jobDescription}
                      </p>
                      <div className="border-b border-border my-4"></div>
                    </div>
                  )}

                  {/* GitHub Username */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      GitHub Username
                      <span className="text-destructive ml-1">*</span>
                    </label>
                    <Input
                      placeholder="e.g., octocat"
                      value={githubUsername}
                      onChange={(e) => setGithubUsername(e.target.value)}
                      required
                    />
                  </div>

                  {/* LinkedIn URL */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      LinkedIn Profile URL
                      <span className="text-destructive ml-1">*</span>
                    </label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="https://www.linkedin.com/in/yourprofile"
                        value={linkedinUrl}
                        onChange={(e) => setLinkedinUrl(e.target.value)}
                        required
                        type="url"
                      />
                      <Button
                        type="button"
                        onClick={scrapeLinkedIn}
                        variant="outline"
                        disabled={isScrapingLinkedIn || !linkedinUrl}
                        className="shrink-0"
                      >
                        {isScrapingLinkedIn ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Importing...
                          </>
                        ) : (
                          "Import Experience"
                        )}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Click "Import Experience" to automatically fetch your work experience from LinkedIn
                    </p>
                  </div>

                  {/* Manual Entry Toggle */}
                  {!showManualEntry && workExperiences.length === 0 && (
                    <div className="text-center">
                      <Button
                        type="button"
                        onClick={() => {
                          setShowManualEntry(true);
                          addWorkExperience();
                        }}
                        variant="ghost"
                        size="sm"
                        className="text-muted-foreground"
                      >
                        Or add work experience manually
                      </Button>
                    </div>
                  )}

                  {/* Work Experience Section */}
                  {(workExperiences.length > 0 || showManualEntry) && (
                    <div className="space-y-3 pt-2">
                      <div className="flex items-center justify-between">
                        <label className="text-sm font-medium">
                          Work Experience
                          {showManualEntry && <span className="text-destructive ml-1">*</span>}
                        </label>
                        {showManualEntry && (
                          <Button
                            type="button"
                            onClick={addWorkExperience}
                            size="sm"
                            variant="outline"
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Add Experience
                          </Button>
                        )}
                      </div>

                      {/* Display imported experiences (read-only) */}
                      {!showManualEntry && workExperiences.length > 0 && (
                        <>
                          <p className="text-xs text-muted-foreground">
                            Imported from LinkedIn
                          </p>
                          {workExperiences.map((exp, index) => (
                            <div
                              key={index}
                              className="p-4 border border-border rounded-lg space-y-2 bg-muted/30"
                            >
                              <div className="flex items-start justify-between">
                                <div>
                                  <p className="font-medium">{exp.role}</p>
                                  <p className="text-sm text-muted-foreground">
                                    {exp.company}
                                  </p>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                  {exp.duration}
                                </p>
                              </div>
                              {exp.description && (
                                <p className="text-sm text-muted-foreground">
                                  {exp.description}
                                </p>
                              )}
                            </div>
                          ))}
                        </>
                      )}

                      {/* Manual entry form */}
                      {showManualEntry && (
                        <>
                          {workExperiences.length === 0 && (
                            <p className="text-xs text-muted-foreground">
                              Please add your work experience manually
                            </p>
                          )}
                          {workExperiences.map((exp, index) => (
                            <div
                              key={index}
                              className="p-4 border border-border rounded-lg space-y-3 bg-background"
                            >
                              <div className="flex items-center justify-between">
                                <p className="text-sm font-medium text-muted-foreground">
                                  Experience {index + 1}
                                </p>
                                <Button
                                  type="button"
                                  onClick={() => removeWorkExperience(index)}
                                  size="sm"
                                  variant="ghost"
                                  className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-2">
                                  <label className="text-sm font-medium">
                                    Company
                                  </label>
                                  <Input
                                    placeholder="e.g., Google"
                                    value={exp.company}
                                    onChange={(e) =>
                                      updateWorkExperience(
                                        index,
                                        "company",
                                        e.target.value
                                      )
                                    }
                                    required
                                  />
                                </div>
                                <div className="space-y-2">
                                  <label className="text-sm font-medium">Role</label>
                                  <Input
                                    placeholder="e.g., Software Engineer"
                                    value={exp.role}
                                    onChange={(e) =>
                                      updateWorkExperience(
                                        index,
                                        "role",
                                        e.target.value
                                      )
                                    }
                                    required
                                  />
                                </div>
                              </div>

                              <div className="space-y-2">
                                <label className="text-sm font-medium">
                                  Duration
                                </label>
                                <Input
                                  placeholder="e.g., Jan 2020 - Dec 2022"
                                  value={exp.duration}
                                  onChange={(e) =>
                                    updateWorkExperience(
                                      index,
                                      "duration",
                                      e.target.value
                                    )
                                  }
                                  required
                                />
                              </div>

                              <div className="space-y-2">
                                <label className="text-sm font-medium">
                                  Description
                                </label>
                                <Textarea
                                  placeholder="Describe your responsibilities and achievements..."
                                  value={exp.description}
                                  onChange={(e) =>
                                    updateWorkExperience(
                                      index,
                                      "description",
                                      e.target.value
                                    )
                                  }
                                  className="min-h-[80px] resize-none"
                                />
                              </div>
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  )}

                  <Button 
                    type="submit" 
                    className="w-full"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      "Submit Application"
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </Container>
      </Wrapper>
    </section>
  );
};

export default ApplyPage;
