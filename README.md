# Git Hired 🎯

**AI-Powered Hiring Platform with GitHub Profile Analysis & Resume-Job Matching**

Git Hired is a comprehensive hiring tool specifically for startups looking to hire cracked engineers. Its impossible to look at someone's resume and tell if they're a 10x engineer that can ship real code and real features, so we came up with a GitHired, a comprehensive tool that analyzes the applicant's Github profiles (including private repos) and ranks your applicants based on their coding abilities.

## 🚀 Features

### Frontend (Next.js)
- **Modern UI/UX**: Built with Next.js 14, TypeScript, and Tailwind CSS
- **Dashboard**: Job selection and resume matching functionality
- **GitHub Integration**: Deep GitHub profile analysis with Composio MCP tools
- **AI Assistant**: Interactive assistant with session management
- **Responsive Design**: Mobile-first design with Radix UI components
- **Real-time Analytics**: Visual representation of candidate data

### Backend (Python)
- **Resume-Job Matching**: Semantic search using Elasticsearch and ELSER model
- **GitHub Analysis**: Comprehensive GitHub profile evaluation
- **AI Integration**: Claude API for job description parsing and analysis
- **MCP Server**: Model Context Protocol server for tool integration
- **Database**: ChromaDB for vector storage and Elasticsearch for search

### Key Components
1. **GitHub Profile Analyzer** - Analyzes contribution patterns, tech stack, and coding activity
2. **Resume Matcher** - AI-powered semantic matching between resumes and job requirements
3. **AI Assistant** - Flask-based API for interactive hiring assistance
4. **Dashboard** - Centralized hiring management interface

## 📁 Project Structure

```
git-hired/
├── frontend/           # Next.js application
│   ├── src/
│   │   ├── app/        # App router pages
│   │   │   ├── dashboard/     # Job selection & matching
│   │   │   ├── applicant/     # Applicant management
│   │   │   ├── assessment/    # Assessment tools
│   │   │   └── api/           # API routes
│   │   └── components/ # Reusable UI components
│   └── package.json    # Frontend dependencies
├── backend/            # Python backend services
│   ├── resume_matcher/ # Resume-job matching system
│   ├── assist-ai/      # AI assistant API
│   └── *.py           # GitHub analysis tools
└── myvenv/            # Python virtual environment
```

## 🛠️ Tech Stack

### Frontend
- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Library**: Radix UI components
- **State Management**: React Hook Form
- **3D Graphics**: Three.js with React Three Fiber
- **AI Integration**: Anthropic SDK, Composio tools

### Backend
- **Language**: Python 3.13+
- **Search Engine**: Elasticsearch with ELSER model
- **Vector Database**: ChromaDB
- **AI Models**: Anthropic Claude API
- **Web Framework**: Flask with CORS
- **GitHub Integration**: Composio MCP tools
- **Environment**: Python virtual environment

## 📊 Core Features

### GitHub Profile Analysis
- **Tech Stack Analysis**: Identifies top programming languages with percentage breakdown
- **Activity Metrics**: Commit frequency, contribution patterns, and activity scoring
- **Project Evaluation**: Analyzes repositories for complexity and impact
- **Contribution Visualization**: 52-week activity heatmap
- **Profile Intelligence**: Comprehensive scoring based on coding patterns

### Resume-Job Matching
- **Semantic Search**: Uses Elasticsearch ELSER model for intelligent matching
- **Skill Extraction**: Identifies technical skills from resumes and job descriptions
- **Alignment Scoring**: Provides percentage match between candidates and positions
- **Gap Analysis**: Highlights missing skills and development areas
- **Natural Language Summaries**: AI-generated recommendations

### AI Assistant
- **Session Management**: Persistent conversation sessions
- **Code Formatting**: Specialized message formatting for technical discussions
- **Flask API**: RESTful API for frontend integration
- **Interactive Hiring**: AI-powered hiring assistance and candidate evaluation

## 🔧 API Endpoints

### GitHub Analysis
```bash
POST /api/github/analyze
{
  "username": "github_username",
  "token": "optional_github_token"
}
```

### Alignment Score
```bash
# Via MCP Server
python mcp_server.py

# Available tools:
- search_matching_skills(candidate_name, job_id)
- summarize_alignment(matching_result)
- add_resume(resume_data)
- add_job(job_data)
```

### AI Assistant
```bash
POST /api/sessions (Create session)
POST /api/sessions/{id}/messages (Send message)
GET /api/sessions/{id}/messages (Get conversation)
```

## 🎯 Use Cases

1. **Technical Recruiting**: Evaluate candidates' GitHub profiles for genuine coding activity
2. **Resume Screening**: Automatically match resumes to job requirements using AI
3. **Skill Assessment**: Identify technical skills and experience gaps
4. **Hiring Analytics**: Track hiring metrics and candidate pipeline
5. **Profile Verification**: Detect authentic vs. artificially-enhanced GitHub profiles

## 🔄 Future Enhancements

- [ ] Advanced skill inference from code patterns
- [ ] Team collaboration analysis
- [ ] Historical hiring analytics dashboard
- [ ] Integration with ATS systems
- [ ] Real-time candidate scoring
- [ ] Video interview analysis
- [ ] Automated code assessment integration
- [ ] Multi-language support
---
