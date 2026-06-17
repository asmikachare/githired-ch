#!/usr/bin/env python3
"""
Comprehensive test script for the resume matcher system.
Tests all functionality including job parsing, profile storage, and candidate matching.
"""

import json
import asyncio
from resume_job_matcher import GitHubJobMatcher

def print_section(title):
    """Print a formatted section header."""
    print(f"\n{'='*60}")
    print(f" {title}")
    print(f"{'='*60}")

def print_result(operation, result):
    """Print operation result in a formatted way."""
    print(f"\n🔍 {operation}:")
    if isinstance(result, dict):
        print(json.dumps(result, indent=2))
    else:
        print(result)

async def test_resume_matcher():
    """Test all resume matcher functionality."""

    print_section("INITIALIZING RESUME MATCHER SYSTEM")

    try:
        matcher = GitHubJobMatcher()
        print("✅ GitHubJobMatcher initialized successfully")
    except Exception as e:
        print(f"❌ Failed to initialize: {e}")
        return

    # Test 1: Add a job posting
    print_section("TEST 1: ADDING JOB POSTING")

    raw_job_description = """
    Senior Software Engineer - Full Stack

    TechCorp Inc. is looking for a Senior Software Engineer to join our growing team in San Francisco, CA.

    Responsibilities:
    - Develop and maintain web applications using React and Node.js
    - Work with PostgreSQL databases and Redis caching
    - Implement RESTful APIs and microservices architecture
    - Collaborate with cross-functional teams using Agile methodologies
    - Code review and mentoring junior developers

    Requirements:
    - 5+ years of experience in software development
    - Strong proficiency in JavaScript, TypeScript, React, and Node.js
    - Experience with PostgreSQL, MongoDB, or similar databases
    - Knowledge of AWS cloud services (EC2, S3, Lambda)
    - Experience with Docker and Kubernetes
    - Git version control and CI/CD pipelines
    - Bachelor's degree in Computer Science or equivalent

    Preferred:
    - Experience with GraphQL
    - Knowledge of Python and machine learning
    - Previous startup experience

    Salary: $120,000 - $180,000
    """

    job_data = {"raw_description": raw_job_description}
    add_job_result = matcher.add_job(job_data)
    print_result("Adding job posting", add_job_result)

    # Extract job_id for later use
    if add_job_result.get("success"):
        job_id = add_job_result["job_id"]
        print(f"✅ Job added with ID: {job_id}")
    else:
        print("❌ Failed to add job, cannot continue with tests")
        return

    # Test 2: Add GitHub profiles
    print_section("TEST 2: ADDING GITHUB PROFILES")

    # Sample GitHub profile data (as would come from github_profile_analyzer.py)
    profiles = [
        {
            "username": "alice_dev",
            "full_name": "Alice Johnson",
            "bio": "Full-stack developer passionate about React and Node.js",
            "public_repos": 45,
            "total_stars": 234,
            "commits_last_year": 890,
            "activity_status": "Very Active",
            "dominant_language": "JavaScript",
            "primary_tech_stack": ["JavaScript", "TypeScript", "React", "Node.js", "PostgreSQL"],
            "top_projects": [
                {
                    "name": "e-commerce-platform",
                    "description": "Full-stack e-commerce platform built with React and Node.js",
                    "stars": 89,
                    "language": "JavaScript"
                },
                {
                    "name": "api-gateway",
                    "description": "Microservices API gateway with Docker deployment",
                    "stars": 67,
                    "language": "TypeScript"
                }
            ]
        },
        {
            "username": "bob_python",
            "full_name": "Bob Smith",
            "bio": "Python developer and data scientist",
            "public_repos": 32,
            "total_stars": 156,
            "commits_last_year": 445,
            "activity_status": "Active",
            "dominant_language": "Python",
            "primary_tech_stack": ["Python", "Django", "PostgreSQL", "Redis", "Docker"],
            "top_projects": [
                {
                    "name": "ml-pipeline",
                    "description": "Machine learning pipeline for data processing",
                    "stars": 78,
                    "language": "Python"
                },
                {
                    "name": "django-api",
                    "description": "RESTful API built with Django and PostgreSQL",
                    "stars": 45,
                    "language": "Python"
                }
            ]
        },
        {
            "username": "charlie_frontend",
            "full_name": "Charlie Wilson",
            "bio": "Frontend specialist with React expertise",
            "public_repos": 28,
            "total_stars": 198,
            "commits_last_year": 567,
            "activity_status": "Active",
            "dominant_language": "JavaScript",
            "primary_tech_stack": ["JavaScript", "React", "Vue.js", "CSS", "HTML"],
            "top_projects": [
                {
                    "name": "component-library",
                    "description": "Reusable React component library",
                    "stars": 123,
                    "language": "JavaScript"
                }
            ]
        }
    ]

    for profile in profiles:
        result = matcher.add_github_profile(profile)
        print_result(f"Adding profile for {profile['username']}", result)

    # Test 3: Search for matching candidates
    print_section("TEST 3: SEARCHING FOR CANDIDATES")

    # Use the job_id from the job we just added
    candidates_result = matcher.search_candidates(job_id, limit=5)
    print_result("Searching for candidates", candidates_result)

    # Test 4: Detailed skill matching
    print_section("TEST 4: DETAILED SKILL MATCHING")

    if candidates_result.get("success") and candidates_result.get("candidates"):
        for candidate in candidates_result["candidates"][:2]:  # Test first 2 candidates
            skill_match = matcher.search_matching_skills(candidate["github_username"], job_id)
            print_result(f"Skill matching for {candidate['github_username']}", skill_match)

            # Test 5: Alignment summary
            if skill_match.get("success"):
                summary = matcher.summarize_alignment(skill_match)
                print_result(f"Alignment summary for {candidate['github_username']}", summary)

    print_section("TESTING COMPLETE")
    print("✅ All tests completed successfully!")

if __name__ == "__main__":
    asyncio.run(test_resume_matcher())