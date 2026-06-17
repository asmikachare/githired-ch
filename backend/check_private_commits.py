#!/usr/bin/env python3
"""
Check if you have actual commits in private repositories
"""

import os
import requests
from dotenv import load_dotenv
from datetime import datetime, timedelta

load_dotenv()

class Colors:
    OKGREEN = '\033[92m'
    WARNING = '\033[93m'
    FAIL = '\033[91m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'
    OKCYAN = '\033[96m'

token = os.getenv("GITHUB_TOKEN")
if not token:
    print("Error: No GITHUB_TOKEN in .env file")
    exit(1)

headers = {"Authorization": f"token {token}"}

# Get authenticated user
r = requests.get("https://api.github.com/user", headers=headers)
username = r.json()["login"]

print(f"\n{Colors.BOLD}Checking for commits in private repositories...{Colors.ENDC}\n")
print(f"Username: {username}")

# Get all private repos
r = requests.get("https://api.github.com/user/repos", headers=headers, params={"per_page": 100, "affiliation": "owner,collaborator,organization_member"})
repos = r.json()

private_repos = [repo for repo in repos if repo.get('private', False)]
print(f"Total private repos accessible: {len(private_repos)}\n")

# Check each private repo for commits from the user
since_date = (datetime.now() - timedelta(days=365)).isoformat()
repos_with_commits = []

print(f"Checking for YOUR commits in private repos (this may take a moment)...\n")

for i, repo in enumerate(private_repos[:20], 1):  # Check first 20
    repo_name = repo['full_name']
    
    # Try to get commits from this user
    url = f"https://api.github.com/repos/{repo_name}/commits"
    params = {
        "since": since_date,
        "per_page": 1
    }
    
    r = requests.get(url, headers=headers, params=params)
    
    if r.status_code == 200:
        commits = r.json()
        
        # Check if any commits are from this user
        user_commits = []
        if commits:
            # Get more commits to check
            r = requests.get(url, headers=headers, params={"since": since_date, "per_page": 100})
            if r.status_code == 200:
                all_commits = r.json()
                user_commits = [c for c in all_commits if c.get('author') and c.get('author', {}).get('login', '').lower() == username.lower()]
        
        if user_commits:
            repos_with_commits.append((repo_name, len(user_commits)))
            print(f"  {Colors.OKGREEN}✓ {repo_name}: {len(user_commits)} commits{Colors.ENDC}")
        else:
            print(f"  {Colors.WARNING}○ {repo_name}: 0 commits from you{Colors.ENDC}")
    else:
        print(f"  {Colors.FAIL}✗ {repo_name}: Cannot access (status {r.status_code}){Colors.ENDC}")
    
    if i % 5 == 0:
        print()  # Spacing

print(f"\n{Colors.BOLD}Summary:{Colors.ENDC}")
print(f"  Private repos with YOUR commits in last 365 days: {Colors.OKGREEN}{len(repos_with_commits)}{Colors.ENDC}")

if repos_with_commits:
    print(f"\n{Colors.BOLD}Repos with your commits:{Colors.ENDC}")
    for repo_name, count in repos_with_commits:
        print(f"    🔒 {repo_name}: {count} commits")
else:
    print(f"\n{Colors.WARNING}No private repositories found with commits from your account in the last 365 days.{Colors.ENDC}")
    print(f"\nThis means:")
    print(f"  • You may only have access to these private repos (collaborator/org member)")
    print(f"  • You haven't personally committed to them in the past year")
    print(f"  • All your commits in the past year are to public repositories")
