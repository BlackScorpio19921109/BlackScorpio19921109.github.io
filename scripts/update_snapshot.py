#!/usr/bin/env python3
"""Refresh data/snapshot.json from the public GitHub API.

The homepage renders this snapshot first (instant, no rate limits), then
refreshes from the live API in the browser. No token is needed: the profile
and its public repositories are public information.

Usage:
    python3 scripts/update_snapshot.py

If anonymous requests hit the API rate limit, set GITHUB_TOKEN to any token
with read access to public repositories. It is read from the environment
and never written anywhere.
"""

import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

USERNAME = "BlackScorpio19921109"
API = "https://api.github.com"
SNAPSHOT = Path(__file__).resolve().parent.parent / "data" / "snapshot.json"


def get(url):
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "personal-homepage-snapshot",
    }
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    request = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


def main():
    user = get(f"{API}/users/{USERNAME}")
    repos = get(f"{API}/users/{USERNAME}/repos?per_page=100&type=public")

    snapshot = {
        "profile": {
            "login": user["login"],
            "name": user.get("name"),
            "bio": user.get("bio"),
            "avatar_url": user["avatar_url"],
            "html_url": user["html_url"],
            "public_repos": user["public_repos"],
            "followers": user["followers"],
            "following": user["following"],
            "created_at": user["created_at"],
        },
        "repos": [
            {
                "name": repo["name"],
                "full_name": repo["full_name"],
                "html_url": repo["html_url"],
                "description": repo["description"],
                "fork": repo["fork"],
                "language": repo["language"],
                "stargazers_count": repo["stargazers_count"],
                "forks_count": repo["forks_count"],
                "topics": repo.get("topics") or [],
                "pushed_at": repo["pushed_at"],
                "archived": repo["archived"],
            }
            for repo in sorted(repos, key=lambda r: r["pushed_at"] or "", reverse=True)
        ],
    }

    SNAPSHOT.parent.mkdir(parents=True, exist_ok=True)
    SNAPSHOT.write_text(
        json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"wrote {SNAPSHOT} ({len(snapshot['repos'])} repos)")


if __name__ == "__main__":
    try:
        main()
    except (urllib.error.URLError, OSError) as error:
        sys.exit(f"could not reach the GitHub API: {error}")
