# Gitective - GitHub Profile Analyzer 🔍

**Detect if GitHub pushes are substantial work or just profile-greening!**

This tool analyzes GitHub profiles to determine if commits are genuine contributions (multiple files, significant changes) or trivial changes (automated scripts, tiny edits, profile-greening).

## ✨ Features

- 🔒 **Analyzes both PUBLIC and PRIVATE repositories** (with token)
- 📅 **Extended history** - Up to 1 year of activity (365 days)
- 🎨 **Beautiful reports** with color-coded classifications
- 📊 **Statistical analysis** with suspicion detection
- 🚀 **Intelligent API selection** - Automatically uses the best API for your needs

## 🚀 Quick Start

### Installation

```bash
pip install -r requirements.txt
```

### Setup GitHub Token (Optional, for Private Repos)

To analyze private repositories, you need a GitHub token with `repo` scope:

1. **Create a token:** https://github.com/settings/tokens
2. Click "Generate new token (classic)"
3. Check the `repo` scope (full control of private repositories)
4. Generate and copy the token
5. **Create a `.env` file** in the project directory:

```bash
# Copy the example file
cp .env.example .env

# Edit .env and add your token
echo "GITHUB_TOKEN=ghp_your_token_here" > .env
```

### Basic Usage

```bash
# Analyze public repos only (no token required)
python github_profile_analyzer.py octocat

# Analyze including private repos (uses token from .env file)
python github_profile_analyzer.py YOUR_USERNAME

# Analyze specific time period
python github_profile_analyzer.py YOUR_USERNAME --days 180

# Analyze entire year
python github_profile_analyzer.py YOUR_USERNAME --days 365

# Analyze entire year including private repos
python github_profile_analyzer.py YOUR_USERNAME --days 365 --include-all-private
```

## 📋 What It Detects

The tool classifies each push into four categories:

- 🔴 **Trivial** - Single file, ≤3 lines changed (likely automated/profile-greening)
- 🟡 **Small** - Minor changes, few files modified
- 🔵 **Moderate** - Decent code changes with meaningful work
- 🟢 **Substantial** - Significant work, multiple files, many changes

## 📊 Example Output

```
================================================================================
GITHUB PROFILE ANALYSIS REPORT
================================================================================

📊 Overall Statistics:
  Total Push Events: 45
  Total Commits: 127
  Total Files Changed: 234
  Total Lines Added: +3,421
  Total Lines Deleted: -892
  Total Line Changes: 4,313

🔍 Push Classification:
  Trivial pushes:     3 (  6.7%) - Single file, tiny changes
  Small pushes:       8 ( 17.8%) - Minor changes, few files
  Moderate pushes:   12 ( 26.7%) - Decent code changes
  Substantial pushes: 22 ( 48.9%) - Significant work, multiple files

🎯 Assessment:
  ✅ LEGITIMATE ACTIVITY - 49% substantial pushes
  Strong pattern of meaningful contributions with significant code changes.
  This appears to be genuine development work.
```

## 🔄 API Comparison

| Feature | Without Token | With Token (REST API) | With Token (GraphQL API) |
|---------|--------------|----------------------|-------------------------|
| Public Repos | ✅ Yes | ✅ Yes | ✅ Yes |
| Private Repos | ❌ No | ❌ No | ✅ Yes |
| History Length | ~90 days | ~90 days | Up to 365 days |
| Required Scope | None | Any | `repo` scope |

The tool automatically selects the best API based on your needs:
- **No token**: Uses REST API (public repos only, ~90 days)
- **With token**: Uses GraphQL API (includes private repos, up to 365 days)
- **Force REST**: Use `--use-rest` flag to force REST API even with token

## 📚 Command-Line Options

```bash
python github_profile_analyzer.py USERNAME [OPTIONS]

Options:
  --token TOKEN      GitHub token (optional, uses GITHUB_TOKEN from .env if not provided)
  --days DAYS        Days of history to analyze (default: 365 with token)
  --events EVENTS    Max events for REST API (default: 300)
  --use-rest         Force REST API instead of GraphQL
  -h, --help         Show help message
```

**Note:** The `--token` flag is optional. The script will automatically load `GITHUB_TOKEN` from your `.env` file if present.

## 💡 Use Cases

1. **Hiring/Recruitment** - Verify if candidates have genuine open-source contributions
2. **Code Review** - Identify patterns of trivial vs substantial commits
3. **Team Analysis** - Understand team members' contribution patterns
4. **Self-Assessment** - Evaluate your own coding activity quality
5. **Academic Verification** - Check if students are doing actual work vs gaming the system

## 🛠️ Technical Details

### How It Works

1. **Fetches commits** from GitHub using REST or GraphQL API
2. **Analyzes each commit** by examining:
   - Number of files changed
   - Lines added/deleted
   - Patch complexity
   - Commit message patterns
3. **Classifies pushes** based on heuristics
4. **Generates report** with statistics and insights

### Classification Algorithm

```python
# Trivial: Single file, ≤3 lines changed
# Small: 1-2 files, ≤10 lines, simple patches
# Moderate: 15-50 line changes OR 15+ patch lines
# Substantial: ≥5 files OR ≥50 line changes OR large patches
```

## 📁 Project Files

- `github_profile_analyzer.py` - Main tool (supports both public & private repos)
- `github_push_detector.py` - Legacy tool (REST API only, public repos)
- `github_graphql_detector.py` - GraphQL example (commit counts only)
- `requirements.txt` - Python dependencies
- `README.md` - This file

## 🔐 Privacy & Security

- Your GitHub token is stored securely in a `.env` file (never committed to git)
- The token is only used for API calls to GitHub
- All analysis is done locally on your machine
- No data is sent to external servers (except GitHub API)
- Works with both public and private repositories (with appropriate token)
- **Important:** Add `.env` to your `.gitignore` to prevent accidental commits

## ⚠️ Limitations

- GitHub's contribution graph may include activity not visible via API
- Merge commits and automated commits might skew results
- Some organizations may have restrictive API access policies
- GraphQL API requires token with `repo` scope for private repos

## 🤝 Contributing

Feel free to open issues or submit pull requests to improve the tool!

## 📄 License

MIT License - Feel free to use and modify as needed

