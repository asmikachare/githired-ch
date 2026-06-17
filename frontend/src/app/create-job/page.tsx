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
import { ArrowLeft, Eye } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const CreateJobPage = () => {
  const [jobDescription, setJobDescription] = useState("");

  const handleCreateForm = () => {
    if (!jobDescription.trim()) {
      alert("Please enter a job description");
      return;
    }

    // Generate a unique job ID
    const jobId = Date.now().toString();
    
    // Save job data to localStorage
    const jobData = {
      jobDescription,
    };
    localStorage.setItem(`job-${jobId}`, JSON.stringify(jobData));
    
    // Open the application form in a new tab
    window.open(`/apply/${jobId}`, "_blank");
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
                  <h1 className="text-3xl font-bold">Create Job Posting</h1>
                  <p className="text-muted-foreground mt-1">
                    Design your application form and preview it in real-time
                  </p>
                </div>
              </div>
            </div>

            {/* Two Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Left Column - Job Description Input */}
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Job Description</CardTitle>
                    <CardDescription>
                      Enter the job description for this position
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Textarea
                      placeholder="e.g., We're looking for a Senior Full-Stack Engineer to join our team..."
                      value={jobDescription}
                      onChange={(e) => setJobDescription(e.target.value)}
                      className="min-h-[400px] resize-none"
                    />
                  </CardContent>
                </Card>

                <Card className="bg-primary/5 border-primary/20">
                  <CardHeader>
                    <CardTitle className="text-base">Application Form Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <p className="text-muted-foreground">
                      The application form will automatically collect:
                    </p>
                    <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                      <li>GitHub Username</li>
                      <li>LinkedIn Profile URL</li>
                      <li>Work Experience (auto-imported from LinkedIn)</li>
                    </ul>
                    <p className="text-xs text-muted-foreground mt-3 italic">
                      No need to create custom form fields - we'll handle everything automatically!
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column - Form Preview */}
              <div className="lg:sticky lg:top-20 h-fit">
                <Card className="border-2 border-primary/20">
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <Eye className="w-5 h-5 text-primary" />
                      <CardTitle>Application Form Preview</CardTitle>
                    </div>
                    <CardDescription>
                      This is how applicants will see the form
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {jobDescription && (
                      <div className="space-y-2">
                        <h3 className="text-lg font-semibold">
                          Job Description
                        </h3>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                          {jobDescription}
                        </p>
                        <div className="border-b border-border my-4"></div>
                      </div>
                    )}

                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold">
                        Application Form
                      </h3>

                      {/* GitHub Username Field */}
                      <div className="space-y-2">
                        <label className="text-sm font-medium">
                          GitHub Username
                          <span className="text-destructive ml-1">*</span>
                        </label>
                        <Input
                          placeholder="e.g., octocat"
                          disabled
                        />
                      </div>

                      {/* LinkedIn URL Field */}
                      <div className="space-y-2">
                        <label className="text-sm font-medium">
                          LinkedIn Profile URL
                          <span className="text-destructive ml-1">*</span>
                        </label>
                        <div className="flex gap-2">
                          <Input
                            placeholder="https://www.linkedin.com/in/yourprofile"
                            disabled
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            disabled
                            className="shrink-0"
                          >
                            Import Experience
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Click "Import Experience" to automatically fetch work experience from LinkedIn
                        </p>
                      </div>

                      {/* Work Experience Preview */}
                      <div className="space-y-3 pt-2">
                        <label className="text-sm font-medium">
                          Work Experience (Auto-imported from LinkedIn)
                        </label>
                        <div className="p-4 border border-border rounded-lg space-y-2 bg-muted/30">
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-medium text-sm">Role will appear here</p>
                              <p className="text-xs text-muted-foreground">
                                Company name will appear here
                              </p>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Duration
                            </p>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Work experience description will appear here...
                          </p>
                        </div>
                      </div>

                      <Button className="w-full mt-6" disabled>
                        Submit Application
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-4 mt-8">
              <Button variant="outline" asChild>
                <Link href="/">Cancel</Link>
              </Button>
              <Button onClick={handleCreateForm}>Create Application Form</Button>
            </div>
          </div>
        </Container>
      </Wrapper>
    </section>
  );
};

export default CreateJobPage;
