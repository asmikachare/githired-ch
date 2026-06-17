#!/usr/bin/env python3
"""
GitHub Profile Analyzer - Detect if pushes are substantial or just profile-greening

This tool analyzes a GitHub user's push activity to determine if they're making
real contributions or just trivial changes (automated scripts, tiny edits, etc.)

Usage:
    python github_profile_analyzer.py <github_username> [--days 365]

Examples:
    # Analyze public activity only (last ~90 days, REST API limitation)
    python github_profile_analyzer.py octocat
    
    # Analyze INCLUDING PRIVATE REPOS (uses token from .env file with 'repo' scope)
    python github_profile_analyzer.py octocat
    
    # Analyze entire year of activity (uses token from .env, uses GraphQL API)
    python github_profile_analyzer.py octocat --days 365
    
    # Force use of REST API even with token
    python github_profile_analyzer.py octocat --use-rest

Note: To analyze private repos, you need a GitHub token with 'repo' scope.
Create one at: https://github.com/settings/tokens
Store it in a .env file as GITHUB_TOKEN=your_token_here
"""

import requests
import sys
import time
import argparse
import os
from collections import defaultdict
from datetime import datetime, timedelta
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

GITHUB_API = "https://api.github.com"
GITHUB_GRAPHQL = "https://api.github.com/graphql"

class Colors:
    """ANSI color codes for terminal output"""
    HEADER = '\033[95m'
    OKBLUE = '\033[94m'
    OKCYAN = '\033[96m'
    OKGREEN = '\033[92m'
    WARNING = '\033[93m'
    FAIL = '\033[91m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'
    UNDERLINE = '\033[4m'

def check_token_scopes(token):
    """Check what scopes the provided token has"""
    if not token:
        return None
    
    headers = {"Authorization": f"token {token}"}
    r = requests.get(f"{GITHUB_API}/user", headers=headers)
    
    if r.status_code != 200:
        return None
    
    # GitHub returns scopes in the X-OAuth-Scopes header
    scopes = r.headers.get('X-OAuth-Scopes', '')
    return scopes.split(', ') if scopes else []

def get_user_info(username, token=None):
    """Get basic user information"""
    headers = {}
    if token:
        headers["Authorization"] = f"token {token}"
    
    r = requests.get(f"{GITHUB_API}/users/{username}", headers=headers)
    if r.status_code != 200:
        print(f"Error fetching user info: {r.status_code}")
        return None
    return r.json()

def get_user_events(username, token=None, per_page=100, max_events=300):
    """Fetch user's public events"""
    headers = {}
    if token:
        headers["Authorization"] = f"token {token}"
    
    events = []
    page = 1
    url = f"{GITHUB_API}/users/{username}/events/public"
    
    while len(events) < max_events:
        params = {"per_page": per_page, "page": page}
        r = requests.get(url, headers=headers, params=params)
        
        if r.status_code != 200:
            print(f"Error fetching events: {r.status_code}")
            break
        
        batch = r.json()
        if not batch:
            break
        
        events.extend(batch)
        if len(batch) < per_page:
            break
        
        page += 1
        time.sleep(0.1)  # Be nice to the API
    
    return events[:max_events]

def get_commit_details(repo_full_name, sha, token=None):
    """Fetch detailed commit information including diff stats"""
    headers = {}
    if token:
        headers["Authorization"] = f"token {token}"
    
    r = requests.get(f"{GITHUB_API}/repos/{repo_full_name}/commits/{sha}", headers=headers)
    
    if r.status_code == 404:
        return None
    if r.status_code != 200:
        return None
    
    return r.json()

def get_authenticated_user(token):
    """Get the username of the authenticated user"""
    if not token:
        return None
    
    headers = {"Authorization": f"token {token}"}
    r = requests.get(f"{GITHUB_API}/user", headers=headers)
    
    if r.status_code != 200:
        return None
    
    return r.json().get("login")

def get_commits_graphql(username, token, days=365):
    """
    Fetch commits using GraphQL API (supports private repos and longer time ranges)
    Requires token with 'repo' scope for private repositories
    
    NOTE: Private repos are only accessible when analyzing your own profile
    (the authenticated user). GitHub does not expose other users' private
    repo contributions via the API for privacy reasons.
    """
    if not token:
        print(f"{Colors.FAIL}ERROR: Token is required for GraphQL API{Colors.ENDC}")
        return None
    
    headers = {"Authorization": f"bearer {token}"}
    since = (datetime.now() - timedelta(days=days)).isoformat()
    
    # Check if we're analyzing the authenticated user
    auth_user = get_authenticated_user(token)
    is_self = auth_user and auth_user.lower() == username.lower()
    
    print(f"\n{Colors.BOLD}Debug Info:{Colors.ENDC}")
    print(f"  Authenticated user: {Colors.OKCYAN}{auth_user}{Colors.ENDC}")
    print(f"  Target username: {Colors.OKCYAN}{username}{Colors.ENDC}")
    print(f"  Is analyzing self: {Colors.OKGREEN if is_self else Colors.WARNING}{is_self}{Colors.ENDC}")
    if not is_self:
        print(f"  {Colors.WARNING}⚠ Note: Can only see PUBLIC repos when analyzing other users{Colors.ENDC}")
    print()
    
    if is_self:
        # For the authenticated user, we can use a different query that includes private repos
        query = """
        query($since: DateTime!) {
          viewer {
            contributionsCollection(from: $since) {
              commitContributionsByRepository(maxRepositories: 100) {
                repository {
                  nameWithOwner
                  isPrivate
                }
                contributions(first: 100) {
                  nodes {
                    occurredAt
                    commitCount
                  }
                }
              }
            }
          }
        }
        """
        variables = {"since": since}
    else:
        # For other users, we can only see public repos
        query = """
        query($username: String!, $since: DateTime!) {
          user(login: $username) {
            contributionsCollection(from: $since) {
              commitContributionsByRepository(maxRepositories: 100) {
                repository {
                  nameWithOwner
                  isPrivate
                }
                contributions(first: 100) {
                  nodes {
                    occurredAt
                    commitCount
                  }
                }
              }
            }
          }
        }
        """
        variables = {"username": username, "since": since}
    
    response = requests.post(
        GITHUB_GRAPHQL,
        json={"query": query, "variables": variables},
        headers=headers
    )
    
    if response.status_code != 200:
        print(f"{Colors.FAIL}ERROR: GraphQL API returned {response.status_code}{Colors.ENDC}")
        return None
    
    data = response.json()
    
    if "errors" in data:
        print(f"{Colors.FAIL}ERROR: GraphQL errors: {data['errors']}{Colors.ENDC}")
        return None
    
    # Debug: Show what we got back
    print(f"{Colors.BOLD}GraphQL Response Debug:{Colors.ENDC}")
    if is_self:
        viewer_data = data.get("data", {}).get("viewer", {})
        print(f"  Viewer data present: {viewer_data is not None}")
    else:
        user_data = data.get("data", {}).get("user", {})
        print(f"  User data present: {user_data is not None}")
    print()
    
    return data, is_self

def fetch_commits_from_repos(repos, token, since_date, target_username=None):
    """
    Fetch individual commits from repositories using REST API
    This gets the detailed commit information for analysis
    """
    all_commits = []
    
    for repo_info in repos:
        repo_name = repo_info["name"]
        is_private = repo_info["is_private"]
        
        headers = {"Authorization": f"token {token}"}
        
        # Fetch commits from this repo
        # NOTE: We don't use 'author' parameter here because:
        # 1. It requires exact git email match, not GitHub username
        # 2. For private repos, this can cause authentication/filtering issues
        # 3. We'll filter by author after fetching if needed
        params = {
            "since": since_date.isoformat(),
            "per_page": 100
        }
        
        url = f"{GITHUB_API}/repos/{repo_name}/commits"
        page = 1
        repo_commits_count = 0
        
        while page <= 10:  # Limit to 10 pages per repo to avoid excessive API calls
            params["page"] = page
            r = requests.get(url, headers=headers, params=params)
            
            if r.status_code == 404:
                # Repo might be deleted or inaccessible
                print(f"  {Colors.WARNING}Warning: Could not access {repo_name} (404){Colors.ENDC} - {'private' if is_private else 'public'} repo")
                print(f"    This might be a permissions issue. Ensure token has 'repo' scope.")
                break
            if r.status_code == 403:
                print(f"  {Colors.FAIL}ERROR: Access forbidden for {repo_name} (403){Colors.ENDC} - {'private' if is_private else 'public'} repo")
                print(f"    Token may not have sufficient permissions or rate limit exceeded.")
                # Check if it's a rate limit issue
                if 'X-RateLimit-Remaining' in r.headers:
                    remaining = r.headers['X-RateLimit-Remaining']
                    print(f"    Rate limit remaining: {remaining}")
                break
            if r.status_code != 200:
                print(f"  {Colors.WARNING}Warning: Could not fetch commits from {repo_name} (status {r.status_code}){Colors.ENDC} - {'private' if is_private else 'public'} repo")
                # Try to get more details from the response
                try:
                    error_msg = r.json().get('message', 'No error message')
                    print(f"    API message: {error_msg}")
                except:
                    pass
                break
            
            commits = r.json()
            if not commits:
                break
            
            # Filter commits by the target username if specified
            for commit in commits:
                commit_author = commit.get("author", {})
                commit_login = commit_author.get("login", "").lower() if commit_author else ""
                
                # If we have a target username, only include commits from that user
                if target_username:
                    if commit_login == target_username.lower():
                        all_commits.append({
                            "repo": repo_name,
                            "sha": commit["sha"],
                            "message": commit["commit"]["message"],
                            "date": commit["commit"]["author"]["date"],
                            "is_private": is_private
                        })
                        repo_commits_count += 1
                else:
                    # No filtering, include all commits
                    all_commits.append({
                        "repo": repo_name,
                        "sha": commit["sha"],
                        "message": commit["commit"]["message"],
                        "date": commit["commit"]["author"]["date"],
                        "is_private": is_private
                    })
                    repo_commits_count += 1
            
            if len(commits) < 100:
                break
            
            page += 1
            time.sleep(0.1)  # Rate limiting
        
        if repo_commits_count > 0:
            print(f"    ✓ Fetched {repo_commits_count} commits from {repo_name}")
        else:
            print(f"    {Colors.WARNING}⚠ No commits found from {target_username if target_username else 'user'} in {repo_name}{Colors.ENDC}")
    
    return all_commits

def get_all_accessible_private_repos(username, token):
    """
    Get ALL private repositories the user has access to
    (not just those in contribution graph)
    """
    headers = {"Authorization": f"token {token}"}
    
    print(f"{Colors.BOLD}Fetching ALL accessible private repositories...{Colors.ENDC}")
    
    # Get repos user has access to
    params = {
        "per_page": 100,
        "affiliation": "owner,collaborator,organization_member",
        "sort": "updated"
    }
    
    all_private_repos = []
    page = 1
    
    while page <= 10:  # Limit to 10 pages (1000 repos max)
        params["page"] = page
        r = requests.get(f"{GITHUB_API}/user/repos", headers=headers, params=params)
        
        if r.status_code != 200:
            print(f"{Colors.WARNING}Warning: Could not fetch repos (status {r.status_code}){Colors.ENDC}")
            break
        
        repos = r.json()
        if not repos:
            break
        
        # Filter for private repos
        private_repos = [repo for repo in repos if repo.get('private', False)]
        all_private_repos.extend(private_repos)
        
        if len(repos) < 100:
            break
        
        page += 1
        time.sleep(0.1)
    
    print(f"Found {len(all_private_repos)} accessible private repositories\n")
    
    # Convert to our format
    repos = []
    for repo in all_private_repos:
        repos.append({
            "name": repo["full_name"],
            "is_private": True,
            "author": username
        })
    
    return repos

def analyze_commits_graphql(username, token, days=365, include_all_private=False):
    """
    Analyze commits using GraphQL API for both public and private repos
    """
    # Fetch contribution data
    result = get_commits_graphql(username, token, days)
    if not result:
        return None
    
    data, is_self = result
    
    if is_self:
        print(f"\n{Colors.BOLD}Using GraphQL API (analyzing YOUR profile - includes private repos, {days} days history){Colors.ENDC}\n")
        user_data = data.get("data", {}).get("viewer")
    else:
        print(f"\n{Colors.BOLD}Using GraphQL API (analyzing OTHER user - public repos only, {days} days history){Colors.ENDC}")
        print(f"{Colors.WARNING}Note: Private repositories of other users cannot be accessed via API{Colors.ENDC}\n")
        user_data = data.get("data", {}).get("user")
    
    if not user_data:
        print(f"{Colors.FAIL}No user data found{Colors.ENDC}")
        return None
    
    contributions = user_data.get("contributionsCollection", {})
    repos_data = contributions.get("commitContributionsByRepository", [])
    
    print(f"{Colors.BOLD}Contributions Collection Debug:{Colors.ENDC}")
    print(f"  Contributions collection present: {contributions is not None}")
    print(f"  Repos data count: {len(repos_data) if repos_data else 0}")
    print()
    
    if not repos_data:
        print(f"{Colors.WARNING}No commit contributions found in the specified time period{Colors.ENDC}")
        return []
    
    print(f"Found {len(repos_data)} repositories with contributions\n")
    
    # Prepare repo list for detailed commit fetching
    repos = []
    private_repo_count = 0
    public_repo_count = 0
    for repo_data in repos_data:
        repo = repo_data["repository"]
        is_private = repo["isPrivate"]
        repo_name = repo["nameWithOwner"]
        
        if is_private:
            private_repo_count += 1
            print(f"  {Colors.OKGREEN}🔒 Private repo:{Colors.ENDC} {repo_name}")
        else:
            public_repo_count += 1
            print(f"  📂 Public repo: {repo_name}")
        
        repos.append({
            "name": repo_name,
            "is_private": is_private,
            "author": username
        })
    
    print(f"\nSummary: {public_repo_count} public, {private_repo_count} private repositories")
    
    # If include_all_private is enabled and we're analyzing self, add ALL accessible private repos
    if include_all_private and is_self:
        print(f"\n{Colors.BOLD}--include-all-private enabled: Checking ALL accessible private repos{Colors.ENDC}\n")
        all_private_repos = get_all_accessible_private_repos(username, token)
        
        # Add repos that aren't already in the list
        existing_repo_names = {repo["name"] for repo in repos}
        added_count = 0
        
        for private_repo in all_private_repos:
            if private_repo["name"] not in existing_repo_names:
                repos.append(private_repo)
                private_repo_count += 1
                added_count += 1
                print(f"  {Colors.OKCYAN}+ Added: {private_repo['name']}{Colors.ENDC}")
        
        if added_count > 0:
            print(f"\n{Colors.OKGREEN}Added {added_count} additional private repositories{Colors.ENDC}")
            print(f"New total: {public_repo_count} public, {private_repo_count} private repositories\n")
        else:
            print(f"{Colors.WARNING}No additional private repos found (all already in contribution graph){Colors.ENDC}\n")
    
    # Now fetch detailed commits from each repo
    print(f"\nFetching detailed commit information...")
    since_date = datetime.now() - timedelta(days=days)
    commits = fetch_commits_from_repos(repos, token, since_date, target_username=username)
    
    # Count private vs public commits
    private_commits = sum(1 for c in commits if c.get("is_private", False))
    public_commits = len(commits) - private_commits
    
    print(f"\n{Colors.BOLD}Fetched {len(commits)} total commits:{Colors.ENDC}")
    print(f"  {Colors.OKGREEN}🔒 Private repo commits: {private_commits}{Colors.ENDC}")
    print(f"  📂 Public repo commits: {public_commits}")
    print()
    
    # Group commits into "push events" (commits on same day to same repo)
    push_events = []
    commits_by_repo_day = defaultdict(list)
    
    for commit in commits:
        date = datetime.strptime(commit["date"], "%Y-%m-%dT%H:%M:%SZ")
        day_key = (commit["repo"], date.strftime("%Y-%m-%d"))
        commits_by_repo_day[day_key].append(commit)
    
    # Convert to push event format
    for (repo, day), day_commits in commits_by_repo_day.items():
        push_events.append({
            "type": "PushEvent",
            "repo": {"name": repo},
            "created_at": day_commits[0]["date"],
            "payload": {
                "commits": [
                    {
                        "sha": c["sha"],
                        "message": c["message"]
                    }
                    for c in day_commits
                ]
            },
            "is_private": day_commits[0]["is_private"]
        })
    
    # Sort by date, newest first
    push_events.sort(key=lambda x: x["created_at"], reverse=True)
    
    return push_events

def classify_commit(commit_data):
    """
    Classify a single commit as trivial or substantial
    
    Returns:
        dict: Classification details including type and metrics
    """
    if not commit_data or "files" not in commit_data:
        return {
            "type": "unknown",
            "files": 0,
            "additions": 0,
            "deletions": 0,
            "total_changes": 0
        }
    
    files = commit_data["files"]
    additions = sum(f.get("additions", 0) for f in files)
    deletions = sum(f.get("deletions", 0) for f in files)
    total_changes = additions + deletions
    files_count = len(files)
    
    # Calculate patch complexity
    patch_lines = 0
    for f in files:
        patch = f.get("patch", "")
        if patch:
            patch_lines += patch.count("\n")
    
    # Classification logic
    classification_type = "unknown"
    reasons = []
    
    if files_count == 0:
        classification_type = "empty"
        reasons.append("no files changed")
    elif files_count == 1 and total_changes <= 3:
        classification_type = "trivial"
        reasons.append("single file, ≤3 lines changed")
    elif files_count <= 2 and total_changes <= 10 and patch_lines <= 5:
        classification_type = "small"
        reasons.append("few files, minimal changes")
    elif files_count >= 5 or total_changes >= 50:
        classification_type = "substantial"
        reasons.append(f"{files_count} files, {total_changes} line changes")
    elif total_changes >= 20 or patch_lines > 15:
        classification_type = "moderate"
        reasons.append("moderate code changes")
    else:
        classification_type = "small"
        reasons.append("small changes")
    
    return {
        "type": classification_type,
        "files": files_count,
        "additions": additions,
        "deletions": deletions,
        "total_changes": total_changes,
        "patch_lines": patch_lines,
        "reasons": reasons
    }

def analyze_push_event(event, token=None):
    """Analyze a single push event and all its commits"""
    repo_full = event["repo"]["name"]
    pushed_at = event.get("created_at")
    commits_meta = event["payload"].get("commits", [])
    
    result = {
        "repo": repo_full,
        "pushed_at": pushed_at,
        "num_commits": len(commits_meta),
        "commits": [],
        "total_files": 0,
        "total_additions": 0,
        "total_deletions": 0,
        "total_changes": 0,
        "is_private": event.get("is_private", False)
    }
    
    for cmeta in commits_meta:
        sha = cmeta.get("sha")
        message = cmeta.get("message", "")
        
        # Fetch detailed commit data
        commit_data = None
        try:
            commit_data = get_commit_details(repo_full, sha, token=token)
            time.sleep(0.05)  # Rate limiting
        except Exception:
            pass
        
        classification = classify_commit(commit_data)
        
        result["commits"].append({
            "sha": sha,
            "message": message,
            "classification": classification
        })
        
        result["total_files"] += classification["files"]
        result["total_additions"] += classification["additions"]
        result["total_deletions"] += classification["deletions"]
        result["total_changes"] += classification["total_changes"]
    
    # Classify the overall push
    push_type = "unknown"
    if result["num_commits"] == 0:
        push_type = "empty"
    elif all(c["classification"]["type"] in ["trivial", "small"] for c in result["commits"]):
        if all(c["classification"]["type"] == "trivial" for c in result["commits"]):
            push_type = "trivial"
        else:
            push_type = "small"
    elif any(c["classification"]["type"] == "substantial" for c in result["commits"]):
        push_type = "substantial"
    elif result["total_changes"] >= 30 or result["total_files"] >= 5:
        push_type = "substantial"
    elif result["total_changes"] >= 15:
        push_type = "moderate"
    else:
        push_type = "small"
    
    result["push_type"] = push_type
    
    return result

def analyze_profile(username, token=None, max_events=300, days=None, use_rest=False, include_all_private=False):
    """Main analysis function"""
    print(f"\n{Colors.BOLD}Analyzing GitHub profile: @{username}{Colors.ENDC}\n")
    
    # Check token scopes if provided
    if token:
        scopes = check_token_scopes(token)
        if scopes is not None:
            print(f"{Colors.BOLD}Token Scopes:{Colors.ENDC} {', '.join(scopes) if scopes else 'No scopes'}")
            if 'repo' not in scopes:
                print(f"{Colors.WARNING}⚠️  Warning: Token does not have 'repo' scope!{Colors.ENDC}")
                print(f"   Private repositories will NOT be accessible.")
                print(f"   Create a new token with 'repo' scope at: https://github.com/settings/tokens")
            else:
                print(f"{Colors.OKGREEN}✅ Token has 'repo' scope - private repos will be included{Colors.ENDC}")
        print()
    
    # Get user info
    user_info = get_user_info(username, token)
    if user_info:
        print(f"Name: {user_info.get('name', 'N/A')}")
        print(f"Public Repos: {user_info.get('public_repos', 0)}")
        print(f"Followers: {user_info.get('followers', 0)}")
        print(f"Profile: https://github.com/{username}")
        print()
    
    # Decide which API to use
    use_graphql = token and not use_rest and (days is None or days > 90)
    
    push_events = []
    
    if use_graphql:
        # Use GraphQL API for private repos and longer time periods
        actual_days = days if days else 365
        push_events = analyze_commits_graphql(username, token, days=actual_days, include_all_private=include_all_private)
        
        if push_events is None:
            print(f"{Colors.WARNING}GraphQL API failed, falling back to REST API{Colors.ENDC}\n")
            use_graphql = False
        elif len(push_events) == 0:
            print(f"{Colors.WARNING}No push events found. This could mean:{Colors.ENDC}")
            print("  • User has no activity in the specified time period")
            print("  • Token doesn't have 'repo' scope for private repositories")
            return
    
    if not use_graphql:
        # Use REST API (public events only, ~90 days max)
        print(f"{Colors.BOLD}Using REST API (public repos only, ~90 days history){Colors.ENDC}\n")
        print(f"Fetching recent events (this may take a moment)...")
        events = get_user_events(username, token=token, max_events=max_events)
        
        # Filter push events
        push_events = [e for e in events if e.get("type") == "PushEvent"]
        
        print(f"Found {len(push_events)} push events (from {len(events)} total events)\n")
        
        if len(push_events) == 0:
            print(f"{Colors.WARNING}No push events found. This could mean:{Colors.ENDC}")
            print("  • User has no recent public activity")
            print("  • All activity is in private repositories")
            print("  • User hasn't pushed code recently (events older than ~90 days)")
            print(f"\n{Colors.BOLD}💡 Tip:{Colors.ENDC} Use --token with 'repo' scope to analyze private repos and longer history")
            print("Create token at: https://github.com/settings/tokens")
            return
    
    # Analyze each push
    print(f"Analyzing push details...\n")
    push_analyses = []
    
    for i, event in enumerate(push_events, 1):
        print(f"  Analyzing push {i}/{len(push_events)}...", end="\r")
        try:
            analysis = analyze_push_event(event, token=token)
            push_analyses.append(analysis)
        except Exception as e:
            print(f"  Error analyzing push {i}: {e}")
    
    print(" " * 50, end="\r")  # Clear progress line
    
    # Generate report
    generate_report(username, push_analyses, use_graphql=use_graphql, token=token)

def generate_report(username, analyses, use_graphql=False, token=None):
    """Generate comprehensive analysis report"""
    if not analyses:
        print("No data to analyze.")
        return
    
    # Count by type
    type_counts = defaultdict(int)
    for analysis in analyses:
        type_counts[analysis["push_type"]] += 1
    
    total_pushes = len(analyses)
    trivial_count = type_counts.get("trivial", 0)
    small_count = type_counts.get("small", 0)
    moderate_count = type_counts.get("moderate", 0)
    substantial_count = type_counts.get("substantial", 0)
    
    # Calculate percentages
    trivial_pct = (trivial_count / total_pushes * 100) if total_pushes > 0 else 0
    small_pct = (small_count / total_pushes * 100) if total_pushes > 0 else 0
    moderate_pct = (moderate_count / total_pushes * 100) if total_pushes > 0 else 0
    substantial_pct = (substantial_count / total_pushes * 100) if total_pushes > 0 else 0
    
    # Calculate totals
    total_commits = sum(a["num_commits"] for a in analyses)
    total_files = sum(a["total_files"] for a in analyses)
    total_additions = sum(a["total_additions"] for a in analyses)
    total_deletions = sum(a["total_deletions"] for a in analyses)
    total_changes = sum(a["total_changes"] for a in analyses)
    
    # Print header
    print(f"\n{'='*80}")
    print(f"{Colors.BOLD}{Colors.HEADER}GITHUB PROFILE ANALYSIS REPORT{Colors.ENDC}")
    print(f"{'='*80}\n")
    
    # Overall statistics
    print(f"{Colors.BOLD}📊 Overall Statistics:{Colors.ENDC}")
    print(f"  Total Push Events: {total_pushes}")
    print(f"  Total Commits: {total_commits}")
    print(f"  Total Files Changed: {total_files}")
    print(f"  Total Lines Added: {Colors.OKGREEN}+{total_additions}{Colors.ENDC}")
    print(f"  Total Lines Deleted: {Colors.FAIL}-{total_deletions}{Colors.ENDC}")
    print(f"  Total Line Changes: {total_changes}")
    print()
    
    # Push classification breakdown
    print(f"{Colors.BOLD}🔍 Push Classification:{Colors.ENDC}")
    print(f"  {Colors.FAIL}Trivial pushes:    {trivial_count:3d} ({trivial_pct:5.1f}%){Colors.ENDC} - Single file, tiny changes (likely automated/profile-greening)")
    print(f"  {Colors.WARNING}Small pushes:      {small_count:3d} ({small_pct:5.1f}%){Colors.ENDC} - Minor changes, few files")
    print(f"  {Colors.OKCYAN}Moderate pushes:   {moderate_count:3d} ({moderate_pct:5.1f}%){Colors.ENDC} - Decent code changes")
    print(f"  {Colors.OKGREEN}Substantial pushes: {substantial_count:3d} ({substantial_pct:5.1f}%){Colors.ENDC} - Significant work, multiple files")
    print()
    
    # Draw visual bar chart
    print(f"{Colors.BOLD}📈 Push Distribution:{Colors.ENDC}")
    max_bar_width = 50
    if total_pushes > 0:
        trivial_bar = "█" * int(trivial_pct / 100 * max_bar_width)
        small_bar = "█" * int(small_pct / 100 * max_bar_width)
        moderate_bar = "█" * int(moderate_pct / 100 * max_bar_width)
        substantial_bar = "█" * int(substantial_pct / 100 * max_bar_width)
        
        print(f"  Trivial:     {Colors.FAIL}{trivial_bar}{Colors.ENDC}")
        print(f"  Small:       {Colors.WARNING}{small_bar}{Colors.ENDC}")
        print(f"  Moderate:    {Colors.OKCYAN}{moderate_bar}{Colors.ENDC}")
        print(f"  Substantial: {Colors.OKGREEN}{substantial_bar}{Colors.ENDC}")
    print()
    
    # Overall assessment
    print(f"{Colors.BOLD}🎯 Assessment:{Colors.ENDC}")
    
    suspicious_ratio = (trivial_count + small_count) / total_pushes if total_pushes > 0 else 0
    
    if suspicious_ratio >= 0.7:
        print(f"  {Colors.FAIL}⚠️  HIGH SUSPICION{Colors.ENDC} - {suspicious_ratio*100:.0f}% of pushes are trivial/small")
        print(f"  This pattern suggests possible automated commits or profile-greening.")
        print(f"  Most commits are very small with minimal actual code changes.")
    elif suspicious_ratio >= 0.5:
        print(f"  {Colors.WARNING}⚡ MODERATE SUSPICION{Colors.ENDC} - {suspicious_ratio*100:.0f}% of pushes are trivial/small")
        print(f"  A significant portion of commits are small, but there's also substantial work.")
        print(f"  Could be a mix of real development and minor fixes/updates.")
    elif substantial_pct >= 40:
        print(f"  {Colors.OKGREEN}✅ LEGITIMATE ACTIVITY{Colors.ENDC} - {substantial_pct:.0f}% substantial pushes")
        print(f"  Strong pattern of meaningful contributions with significant code changes.")
        print(f"  This appears to be genuine development work.")
    else:
        print(f"  {Colors.OKCYAN}🔄 MIXED ACTIVITY{Colors.ENDC}")
        print(f"  A balanced mix of different commit sizes.")
        print(f"  Likely normal development with various types of changes.")
    
    print()
    
    # Top repositories
    repo_stats = defaultdict(lambda: {"count": 0, "changes": 0})
    for analysis in analyses:
        repo = analysis["repo"]
        repo_stats[repo]["count"] += 1
        repo_stats[repo]["changes"] += analysis["total_changes"]
    
    top_repos = sorted(repo_stats.items(), key=lambda x: x[1]["count"], reverse=True)[:5]
    
    print(f"{Colors.BOLD}📁 Top Active Repositories:{Colors.ENDC}")
    for i, (repo, stats) in enumerate(top_repos, 1):
        print(f"  {i}. {repo}")
        print(f"     Pushes: {stats['count']}, Total changes: {stats['changes']} lines")
    
    print()
    
    # Recent activity sample
    print(f"{Colors.BOLD}📝 Recent Activity Sample (last 10 pushes):{Colors.ENDC}")
    for i, analysis in enumerate(analyses[:10], 1):
        push_type = analysis["push_type"]
        color = {
            "trivial": Colors.FAIL,
            "small": Colors.WARNING,
            "moderate": Colors.OKCYAN,
            "substantial": Colors.OKGREEN
        }.get(push_type, "")
        
        date = datetime.strptime(analysis["pushed_at"], "%Y-%m-%dT%H:%M:%SZ")
        date_str = date.strftime("%Y-%m-%d %H:%M")
        
        print(f"  {i}. {date_str} | {analysis['repo']}")
        print(f"     {color}[{push_type.upper()}]{Colors.ENDC} {analysis['num_commits']} commit(s), "
              f"{analysis['total_files']} file(s), {analysis['total_changes']} line(s) changed")
    
    # Count private vs public repos
    private_count = sum(1 for a in analyses if a.get("is_private", False))
    public_count = len(analyses) - private_count
    
    print(f"\n{'='*80}")
    if use_graphql:
        auth_user = get_authenticated_user(token) if token else None
        is_self = auth_user and auth_user.lower() == username.lower()
        
        if is_self:
            print(f"{Colors.BOLD}Note:{Colors.ENDC} Analysis includes both public and private repositories (analyzing YOUR profile).")
            if private_count > 0:
                print(f"Found {public_count} public and {private_count} private repository push events.")
        else:
            print(f"{Colors.BOLD}Note:{Colors.ENDC} Analysis includes public repositories only.")
            print(f"{Colors.WARNING}GitHub API limitation:{Colors.ENDC} Private repos of other users cannot be accessed.")
            print(f"To analyze private repos, the user must run this tool themselves with their own token.")
    else:
        print(f"{Colors.BOLD}Note:{Colors.ENDC} Analysis based on public events from the last ~90 days.")
        print(f"Private repository activity is not included in this analysis.")
        print(f"\n{Colors.OKCYAN}💡 Tip:{Colors.ENDC} Use --token with 'repo' scope to analyze private repos and longer history.")
        print(f"Create token at: https://github.com/settings/tokens")
    print(f"{'='*80}\n")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Analyze GitHub profile to detect trivial vs substantial contributions",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Analyze public repos only (last ~90 days)
  python github_profile_analyzer.py octocat
  
  # Analyze including PRIVATE repos (uses GITHUB_TOKEN from .env file)
  python github_profile_analyzer.py username
  
  # Analyze entire year of activity (uses token from .env)
  python github_profile_analyzer.py username --days 365
  
  # Force use of REST API even with token
  python github_profile_analyzer.py username --use-rest --events 300

Note: To analyze private repos, create a token with 'repo' scope at:
      https://github.com/settings/tokens
      Then add it to a .env file as: GITHUB_TOKEN=your_token_here
        """
    )
    
    parser.add_argument("username", help="GitHub username to analyze")
    parser.add_argument("--token", help="GitHub personal access token (optional, will use GITHUB_TOKEN from .env if not provided)")
    parser.add_argument("--days", type=int, help="Days of history to analyze (default: 365 with token, ~90 without)")
    parser.add_argument("--events", type=int, default=300, help="Maximum events to fetch with REST API (default: 300)")
    parser.add_argument("--use-rest", action="store_true", help="Force use of REST API instead of GraphQL")
    parser.add_argument("--include-all-private", action="store_true", help="Include ALL accessible private repos, not just those in contribution graph (bypasses GitHub API limitation for org/collaborator repos)")
    
    args = parser.parse_args()
    
    # Get token from args or environment variable
    token = args.token or os.getenv("GITHUB_TOKEN")
    
    if token:
        print(f"{Colors.OKGREEN}✓ Using GitHub token from {'command line' if args.token else '.env file'}{Colors.ENDC}")
    else:
        print(f"{Colors.WARNING}⚠ No GitHub token provided. Analysis will be limited to public repos only.{Colors.ENDC}")
        print(f"  Add GITHUB_TOKEN to .env file or use --token flag for full analysis.\n")
    
    try:
        analyze_profile(
            args.username, 
            token=token, 
            max_events=args.events, 
            days=args.days,
            use_rest=args.use_rest,
            include_all_private=args.include_all_private
        )
    except KeyboardInterrupt:
        print(f"\n\n{Colors.WARNING}Analysis interrupted by user{Colors.ENDC}")
        sys.exit(0)
    except Exception as e:
        print(f"\n{Colors.FAIL}Error: {e}{Colors.ENDC}")
        sys.exit(1)

