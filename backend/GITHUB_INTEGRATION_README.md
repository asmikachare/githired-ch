# GitHub MCP Integration with Composio

This integration analyzes candidate GitHub profiles using MCP (Model Context Protocol) tools via Composio and GitHub APIs.

## 🚀 Features

### Profile Analysis
- **Primary Tech Stack**: Top 5 programming languages with percentage breakdown
- **Activity Level**: Commit frequency, active weeks, and contribution score
- **Top Projects**: Most impressive repositories based on stars, forks, and complexity
- **Contribution Chart**: Visual representation of commit activity over the last 52 weeks
- **Profile Summary**: Total stats including repos, stars, forks, and followers

### Intelligence Metrics
- **Complexity Scoring**: Evaluates project sophistication based on size, issues, and activity
- **Activity Trends**: Recent activity patterns (Very Active, Active, Moderately Active, Low Activity)
- **Contribution Score**: High/Medium/Low classification based on commit patterns

## 📋 Setup Instructions

### 1. Environment Variables

Create a `.env.local` file in the `frontend` directory:

```bash
# Required
ANTHROPIC_API_KEY=sk-ant-xxxxx
COMPOSIO_API_KEY=ak_xxxxx

# Optional
COMPOSIO_AUTH_CONFIG_ID=github
GITHUB_TOKEN=ghp_xxxxx  # For higher rate limits
```

### 2. Get API Keys

#### Composio API Key
1. Sign up at [Composio](https://app.composio.dev)
2. Navigate to Settings → API Keys
3. Generate a new API key
4. Copy the key to your `.env.local` as `COMPOSIO_API_KEY`

#### Anthropic API Key
1. Sign up at [Anthropic](https://console.anthropic.com)
2. Generate an API key
3. Copy to `.env.local` as `ANTHROPIC_API_KEY`

#### GitHub Token (Optional but Recommended)
1. Go to [GitHub Settings → Tokens](https://github.com/settings/tokens)
2. Generate a new token with these scopes:
   - `public_repo` (or `repo` for private repos)
   - `read:user`
3. Copy to `.env.local` as `GITHUB_TOKEN`

**Note**: Without a GitHub token, you'll be limited to 60 API requests per hour. With a token, you get 5,000 requests per hour.

### 3. Install Dependencies

```bash
cd frontend
npm install
```

Dependencies already included in `package.json`:
- `@composio/core`: ^0.2.0
- `@composio/anthropic`: ^0.2.0
- `@anthropic-ai/sdk`: ^0.52.0

### 4. Run the Application

```bash
npm run dev
```

Navigate to `http://localhost:3000/github-analyzer` to use the analyzer.

## 🔧 API Routes

### POST `/api/github/analyze`

Analyzes a GitHub user's profile.

**Request Body:**
```json
{
  "username": "torvalds",
  "token": "optional_github_token"
}
```

**Response:**
```json
{
  "success": true,
  "analysis": {
    "username": "torvalds",
    "techStack": [
      {
        "language": "C",
        "percentage": 95.5,
        "bytes": 12345678
      }
    ],
    "activityLevel": {
      "totalCommits": 1234,
      "averageCommitsPerWeek": 24,
      "activeWeeks": 48,
      "contributionScore": "high",
      "recentActivity": "Very Active"
    },
    "topProjects": [
      {
        "name": "linux",
        "fullName": "torvalds/linux",
        "description": "Linux kernel source tree",
        "stars": 150000,
        "forks": 45000,
        "language": "C",
        "url": "https://github.com/torvalds/linux",
        "complexity": "high",
        "lastUpdated": "2024-10-25T...",
        "topics": ["kernel", "linux", "operating-system"]
      }
    ],
    "contributionChart": {
      "weeks": [
        {
          "week": "2024-01-01",
          "commits": 45,
          "additions": 1234,
          "deletions": 567
        }
      ],
      "totalYearCommits": 1234
    },
    "profileSummary": {
      "publicRepos": 10,
      "totalStars": 150000,
      "totalForks": 45000,
      "followers": 100000
    }
  },
  "userInfo": {
    "name": "Linus Torvalds",
    "bio": "Creator of Linux and Git",
    "avatar": "https://avatars.githubusercontent.com/...",
    "location": "Portland, OR",
    "company": "Linux Foundation",
    "blog": "https://...",
    "twitter": "Linus__Torvalds",
    "publicRepos": 10,
    "followers": 100000,
    "following": 0
  }
}
```

### POST `/api/github/connect`

Creates a GitHub OAuth connection via Composio.

**Request Body:**
```json
{
  "userId": "user-123"
}
```

**Response:**
```json
{
  "redirectUrl": "https://composio.dev/oauth/..."
}
```

### GET `/api/github/connect?userId=user-123`

Checks if a user has connected their GitHub account.

**Response:**
```json
{
  "connected": true,
  "accountId": "conn_xxx",
  "status": "ACTIVE"
}
```

## 🧩 Architecture

### Frontend Components

**`/components/github-analysis.tsx`**
- Main UI component for displaying analysis
- Tech stack visualization with progress bars
- Activity level metrics and scoring
- Top projects grid with complexity indicators
- Contribution heatmap (52-week view)

**`/app/github-analyzer/page.tsx`**
- Page wrapper that handles API calls
- Loading states and error handling
- Toast notifications

### Backend Services

**`/lib/github-analyzer.ts`**
- Core analysis logic
- Tech stack aggregation
- Activity level calculation
- Project complexity scoring
- Contribution chart formatting

**`/app/api/github/analyze/route.ts`**
- GitHub API data fetching
- Repository language analysis
- Commit activity aggregation
- User event processing

## 📊 Analysis Algorithms

### Tech Stack Calculation
1. Fetches language data from each repository
2. Aggregates bytes across all repos
3. Calculates percentage distribution
4. Returns top 5 languages

### Activity Scoring
- **High**: ≥10 commits/week average
- **Medium**: 3-9 commits/week average
- **Low**: <3 commits/week average

### Project Complexity
Calculated from:
- Repository size (bytes)
- Open issues count
- Fork count
- Recent activity (last 90 days)
- Has description

**Formula:**
```
complexity_score = (size/1000) + (issues × 2) + (forks × 3)
overall_score = (stars × 10) + (forks × 15) + (watchers × 5) + 
                (size/100) + (has_desc × 50) + (recent × 100) + 
                (complexity × 5)
```

## 🎨 UI Features

### Visual Elements
- **Gradient backgrounds** for modern look
- **Progress bars** for tech stack visualization
- **Heatmap** for contribution activity (GitHub-style)
- **Color-coded metrics**: Green (high), Yellow (medium), Orange (low)
- **Hover tooltips** for detailed information
- **Responsive grid** layouts

### User Experience
- **Real-time search** with Enter key support
- **Loading states** with animated spinners
- **Error handling** with toast notifications
- **External links** to GitHub profiles and repos
- **Mobile-responsive** design

## 🔒 Security & Rate Limits

### GitHub API Rate Limits
- **Unauthenticated**: 60 requests/hour
- **Authenticated**: 5,000 requests/hour
- **Per endpoint**: Varies (typically 30-100/min)

### Best Practices
1. Always use a GitHub token for production
2. Implement caching for repeated analyses
3. Respect rate limits (check headers)
4. Handle 403/429 errors gracefully

### Data Privacy
- No user data is stored permanently
- Analysis is computed on-demand
- OAuth tokens managed by Composio
- API keys stored securely in environment variables

## 🧪 Testing

### Manual Testing
```bash
# Test analysis endpoint
curl -X POST http://localhost:3000/api/github/analyze \
  -H "Content-Type: application/json" \
  -d '{"username":"torvalds"}'

# Test connection endpoint
curl -X POST http://localhost:3000/api/github/connect \
  -H "Content-Type: application/json" \
  -d '{"userId":"test-user"}'
```

### Example Usernames to Test
- `torvalds` - Linux creator (very active, C programming)
- `gaearon` - React maintainer (JavaScript/TypeScript)
- `sindresorhus` - Prolific open source (JavaScript)
- `tj` - Node.js pioneer (JavaScript)
- `yyx990803` - Vue.js creator (JavaScript/TypeScript)

## 📝 Code Example: Using the Analysis Component

```tsx
"use client";

import { useState } from "react";
import GitHubAnalysisComponent from "@/components/github-analysis";

export default function MyPage() {
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [userInfo, setUserInfo] = useState(null);

  const handleAnalyze = async (username: string) => {
    setLoading(true);
    
    const response = await fetch("/api/github/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username }),
    });

    const data = await response.json();
    
    if (data.success) {
      setAnalysis(data.analysis);
      setUserInfo(data.userInfo);
    }
    
    setLoading(false);
  };

  return (
    <GitHubAnalysisComponent
      onAnalyze={handleAnalyze}
      loading={loading}
      analysis={analysis}
      userInfo={userInfo}
    />
  );
}
```

## 🚨 Troubleshooting

### Common Issues

**1. "Failed to analyze GitHub profile" Error**
- Check if GitHub API is accessible
- Verify GitHub token is valid
- Ensure rate limits aren't exceeded

**2. "No repositories found"**
- User might have no public repos
- Try with a GitHub token for private repos
- Username might be incorrect

**3. TypeScript Errors**
- Run `npm install` to ensure all types are installed
- Check `tsconfig.json` has proper settings

**4. Rate Limit Exceeded**
- Add a GitHub token to `.env.local`
- Wait for rate limit to reset (check `X-RateLimit-Reset` header)
- Implement caching

### Debug Mode

Enable detailed logging:
```typescript
// In /app/api/github/analyze/route.ts
console.log("Fetching repositories for:", username);
console.log("Found repositories:", repositories.length);
console.log("Analysis complete:", analysis);
```

## 🔄 Future Enhancements

### Potential Additions
- [ ] Cache analysis results in database
- [ ] Historical analysis comparison
- [ ] Team/organization analysis
- [ ] Export analysis as PDF/JSON
- [ ] Private repository support via OAuth
- [ ] Code quality metrics integration
- [ ] Pull request analysis
- [ ] Issue response time metrics
- [ ] Collaboration network graph
- [ ] Skills inference from code patterns

### MCP Tool Integration Ideas
- Use `mcp0_GITHUB_GET_A_COMMIT` for detailed commit analysis
- Use `mcp0_GITHUB_LIST_COMMIT_COMMENTS` for code review participation
- Use `mcp0_GITHUB_COMPARE_TWO_COMMITS` for growth tracking
- Use `mcp0_GITHUB_CREATE_AN_ISSUE` for automated feedback

## 📚 Resources

- [Composio Documentation](https://docs.composio.dev)
- [GitHub REST API](https://docs.github.com/en/rest)
- [Anthropic API](https://docs.anthropic.com)
- [MCP Protocol](https://modelcontextprotocol.io)

## 🤝 Contributing

To extend the analysis:

1. Add new metrics in `/lib/github-analyzer.ts`
2. Update the `GitHubAnalysis` interface
3. Modify UI in `/components/github-analysis.tsx`
4. Update API route to fetch required data

## 📄 License

Part of the Git-Hired project.
