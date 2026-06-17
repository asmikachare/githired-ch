#!/usr/bin/env python3
"""
Script to add multiple realistic job descriptions to Elasticsearch
using the correct format expected by add_job method.
"""

import requests

# API Configuration
API_BASE_URL = 'http://localhost:5002'

# Startup-focused job descriptions designed to showcase semantic matching capabilities
jobs = [
    {
        "job_id": "aiventures_founding_ml_engineer",
        "title": "Founding Engineer - ML Focused",
        "company": "AI Ventures",
        "location": "San Francisco, CA",
        "description": "Join as a founding engineer to build our AI-powered platform from the ground up. You'll architect machine learning systems, develop data pipelines, and work with cutting-edge ML models. This is a unique opportunity to shape the technical direction of a fast-growing startup.",
        "requirements": "Experience with machine learning frameworks, data science workflows, and Python ecosystem. Strong background in ML algorithms, statistical analysis, and model deployment. Familiarity with Jupyter notebooks, pandas, numpy, and visualization tools. Startup mindset with ability to work across the full ML stack.",
        "skills_required": "Python, Machine Learning, TensorFlow, PyTorch, Pandas, NumPy, Jupyter, Data Science, Statistics, ML Deployment",
        "tech_stack": "Python, TensorFlow, PyTorch, Pandas, NumPy, Jupyter, Scikit-learn",
        "experience_level": "Mid"
    },
    {
        "job_id": "nextweb_founding_frontend_engineer",
        "title": "Founding Engineer - Frontend Focused",
        "company": "NextWeb Startup",
        "location": "Austin, TX",
        "description": "Help us build the next generation of web applications as our founding frontend engineer. You'll create beautiful, responsive user interfaces using modern React and TypeScript. Work directly with founders to define product direction and user experience.",
        "requirements": "Strong expertise in React ecosystem, TypeScript, and modern frontend development. Experience with component libraries, state management, and building scalable web applications. Knowledge of responsive design, CSS-in-JS, and frontend performance optimization. Startup experience preferred.",
        "skills_required": "React, TypeScript, JavaScript, Frontend Development, CSS, HTML, Component Libraries, State Management",
        "tech_stack": "React, TypeScript, JavaScript, CSS, HTML, Redux, Styled Components",
        "experience_level": "Mid"
    },
    {
        "job_id": "codeforge_founding_fullstack_engineer",
        "title": "Founding Engineer - Full Stack",
        "company": "CodeForge Labs",
        "location": "Seattle, WA",
        "description": "Build our entire technology stack as a founding full stack engineer. You'll work on backend services, APIs, and frontend applications. This role requires versatility across multiple technologies and the ability to make architectural decisions in a fast-paced startup environment.",
        "requirements": "Experience with both frontend and backend development. Proficiency in multiple programming languages, database design, and API development. Knowledge of cloud platforms, DevOps practices, and modern development workflows. Ability to work independently and wear multiple hats.",
        "skills_required": "Full Stack Development, Backend APIs, Frontend Frameworks, Database Design, Cloud Platforms, DevOps",
        "tech_stack": "Java, React, Spring Boot, PostgreSQL, AWS, Docker, Git",
        "experience_level": "Mid"
    },
    {
        "job_id": "datastream_founding_backend_engineer",
        "title": "Founding Engineer - Backend Systems",
        "company": "DataStream Co",
        "location": "New York, NY",
        "description": "Design and build scalable backend infrastructure for our data-intensive platform. You'll work on distributed systems, data processing pipelines, and high-performance APIs. Perfect for engineers who love working with large datasets and system architecture.",
        "requirements": "Strong backend development experience with focus on scalability and performance. Knowledge of distributed systems, data processing, and API design. Experience with databases, caching, and cloud infrastructure. Familiarity with data engineering tools and practices.",
        "skills_required": "Backend Development, Distributed Systems, Data Processing, API Design, Databases, Cloud Infrastructure",
        "tech_stack": "Python, Java, PostgreSQL, Redis, Kafka, AWS, Microservices",
        "experience_level": "Mid"
    },
    {
        "job_id": "innovateai_founding_data_scientist",
        "title": "Founding Data Scientist",
        "company": "InnovateAI",
        "location": "Boston, MA",
        "description": "Lead our data science initiatives as a founding team member. You'll develop ML models, analyze complex datasets, and derive insights that drive product decisions. Work with Jupyter notebooks, statistical analysis, and cutting-edge AI research.",
        "requirements": "PhD or Masters in Data Science, Statistics, or related field. Extensive experience with Python data stack, machine learning algorithms, and statistical modeling. Proficiency with Jupyter notebooks, pandas, numpy, and visualization libraries. Research background preferred.",
        "skills_required": "Data Science, Machine Learning, Python, Statistical Analysis, Jupyter Notebooks, Research, AI, Analytics",
        "tech_stack": "Python, Jupyter, Pandas, NumPy, Scikit-learn, TensorFlow, Matplotlib",
        "experience_level": "Mid"
    }
]

def add_job(job_data):
    """Add a job description to the resume matcher system."""
    try:
        response = requests.post(
            f"{API_BASE_URL}/api/jobs/add",
            headers={'Content-Type': 'application/json'},
            json=job_data,
            timeout=10
        )

        if response.status_code == 200:
            result = response.json()
            print(f"✅ Added job: {job_data['title']} at {job_data['company']}")
            print(f"   Job ID: {result.get('job_id', 'N/A')}")
            return True
        else:
            print(f"❌ Failed to add {job_data['title']}: {response.status_code} - {response.text}")
            return False

    except Exception as e:
        print(f"❌ Error adding {job_data['title']}: {str(e)}")
        return False

def test_connection():
    """Test if the API is accessible."""
    try:
        response = requests.get(f"{API_BASE_URL}/health", timeout=5)
        if response.status_code == 200:
            print("✅ Resume matcher API is running")
            return True
        else:
            print(f"❌ API not healthy: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Cannot connect to API: {str(e)}")
        return False

def main():
    print("🚀 Adding multiple job descriptions to Elasticsearch...")
    print(f"API Endpoint: {API_BASE_URL}")
    print("-" * 60)

    # Test connection first
    if not test_connection():
        print("\n❌ Cannot connect to resume matcher API. Make sure it's running on port 5002.")
        return

    print("\n📝 Jobs to be added:")
    for i, job in enumerate(jobs, 1):
        print(f"{i}. {job['title']} at {job['company']} (ID: {job['job_id']})")

    print("\n" + "-" * 60)

    # Add each job
    success_count = 0
    for job in jobs:
        if add_job(job):
            success_count += 1
        print()  # Add spacing between jobs

    print("-" * 60)
    print(f"✅ Successfully added {success_count}/{len(jobs)} jobs")

    if success_count == len(jobs):
        print("\n🎉 All jobs added! Now you can test different job matches:")
        print("• Frontend/TypeScript → techcorp_inc_senior_frontend_engineer")
        print("• Python/ML → datatech_inc_ml_engineer")
        print("• Java/Fullstack → webstudio_inc_fullstack_developer")
        print("• UI/Design → designtech_inc_ui_developer")
        print("• Python/Backend → techflow_inc_python_backend")

        print("\n💡 To test against a specific job, you can modify the frontend to use:")
        print("   http://localhost:5002/api/resume_matcher?username=USERNAME&job_id=JOB_ID")
    else:
        print(f"\n⚠️  {len(jobs) - success_count} jobs failed to add. Check the logs above.")

if __name__ == "__main__":
    main()