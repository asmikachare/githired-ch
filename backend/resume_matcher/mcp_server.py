"""
MCP (Model Context Protocol) server for resume-job matching tools.
Exposes the resume matching functionality as tools that can be used by any MCP-compatible LLM agent.
"""

import asyncio
import json
from typing import Any, Sequence
from mcp.server.models import InitializationOptions
from mcp.server import NotificationOptions, Server
from mcp.types import Resource, Tool, TextContent, ImageContent, EmbeddedResource
from resume_job_matcher import GitHubJobMatcher

# Initialize the GitHub job matcher
matcher = GitHubJobMatcher()

# Create MCP server
server = Server("resume-job-matcher")

@server.list_tools()
async def handle_list_tools() -> list[Tool]:
    """
    List available tools for resume-job matching.
    """
    return [
        Tool(
            name="search_matching_skills",
            description="Find overlapping skills between a GitHub profile and job description using AI analysis",
            inputSchema={
                "type": "object",
                "properties": {
                    "github_username": {
                        "type": "string",
                        "description": "GitHub username of the candidate"
                    },
                    "job_id": {
                        "type": "string",
                        "description": "Unique identifier for the job description"
                    }
                },
                "required": ["github_username", "job_id"]
            }
        ),
        Tool(
            name="summarize_alignment",
            description="Generate a natural language summary of how well a candidate fits a job",
            inputSchema={
                "type": "object",
                "properties": {
                    "skill_match_data": {
                        "type": "object",
                        "description": "Output from search_matching_skills tool",
                        "properties": {
                            "success": {"type": "boolean"},
                            "candidate_name": {"type": "string"},
                            "job_id": {"type": "string"},
                            "job_title": {"type": "string"},
                            "company": {"type": "string"},
                            "matched_skills": {
                                "type": "array",
                                "items": {"type": "string"}
                            },
                            "unmatched_skills": {
                                "type": "array",
                                "items": {"type": "string"}
                            },
                            "alignment_score": {"type": "number"},
                            "semantic_score": {"type": "number"}
                        }
                    }
                },
                "required": ["skill_match_data"]
            }
        ),
        Tool(
            name="add_github_profile",
            description="Add a new GitHub profile to the system for matching",
            inputSchema={
                "type": "object",
                "properties": {
                    "profile_data": {
                        "type": "object",
                        "description": "GitHub profile data from profile analyzer",
                        "properties": {
                            "username": {"type": "string"},
                            "full_name": {"type": "string"},
                            "bio": {"type": "string"},
                            "public_repos": {"type": "integer"},
                            "total_stars": {"type": "integer"},
                            "commits_last_year": {"type": "integer"},
                            "activity_status": {"type": "string"},
                            "dominant_language": {"type": "string"},
                            "primary_tech_stack": {"type": "array"},
                            "top_projects": {"type": "array"}
                        },
                        "required": ["username"]
                    }
                },
                "required": ["profile_data"]
            }
        ),
        Tool(
            name="add_job",
            description="Add a job posting by pasting unstructured job description text (like from job boards)",
            inputSchema={
                "type": "object",
                "properties": {
                    "raw_description": {
                        "type": "string",
                        "description": "Raw unstructured job description text copied from job posting"
                    }
                },
                "required": ["raw_description"]
            }
        ),
        Tool(
            name="search_candidates",
            description="Find GitHub profiles that match a job posting",
            inputSchema={
                "type": "object",
                "properties": {
                    "job_id": {
                        "type": "string",
                        "description": "Job ID returned from add_job"
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Maximum number of candidates to return (default: 10)"
                    }
                },
                "required": ["job_id"]
            }
        )
    ]

@server.call_tool()
async def handle_call_tool(name: str, arguments: dict) -> list[TextContent]:
    """
    Handle tool execution requests.
    """
    if name == "search_matching_skills":
        try:
            github_username = arguments.get("github_username")
            job_id = arguments.get("job_id")

            if not github_username or not job_id:
                return [TextContent(
                    type="text",
                    text=json.dumps({
                        "success": False,
                        "error": "Missing required parameters: github_username and job_id"
                    })
                )]

            result = matcher.search_matching_skills(github_username, job_id)

            return [TextContent(
                type="text",
                text=json.dumps(result, indent=2)
            )]

        except Exception as e:
            return [TextContent(
                type="text",
                text=json.dumps({
                    "success": False,
                    "error": f"Error in search_matching_skills: {str(e)}"
                })
            )]

    elif name == "summarize_alignment":
        try:
            skill_match_data = arguments.get("skill_match_data")

            if not skill_match_data:
                return [TextContent(
                    type="text",
                    text=json.dumps({
                        "success": False,
                        "error": "Missing required parameter: skill_match_data"
                    })
                )]

            result = matcher.summarize_alignment(skill_match_data)

            return [TextContent(
                type="text",
                text=json.dumps(result, indent=2)
            )]

        except Exception as e:
            return [TextContent(
                type="text",
                text=json.dumps({
                    "success": False,
                    "error": f"Error in summarize_alignment: {str(e)}"
                })
            )]

    elif name == "add_github_profile":
        try:
            profile_data = arguments.get("profile_data")

            if not profile_data:
                return [TextContent(
                    type="text",
                    text=json.dumps({
                        "success": False,
                        "error": "Missing required parameter: profile_data"
                    })
                )]

            success = matcher.add_github_profile(profile_data)

            return [TextContent(
                type="text",
                text=json.dumps({
                    "success": success,
                    "message": f"GitHub profile for {profile_data.get('username', 'Unknown')} {'added successfully' if success else 'failed to add'}"
                })
            )]

        except Exception as e:
            return [TextContent(
                type="text",
                text=json.dumps({
                    "success": False,
                    "error": f"Error adding GitHub profile: {str(e)}"
                })
            )]

    elif name == "search_candidates":
        try:
            job_id = arguments.get("job_id")
            limit = arguments.get("limit", 10)

            if not job_id:
                return [TextContent(
                    type="text",
                    text=json.dumps({
                        "success": False,
                        "error": "Missing required parameter: job_id"
                    })
                )]

            result = matcher.search_candidates(job_id, limit)

            return [TextContent(
                type="text",
                text=json.dumps(result, indent=2)
            )]

        except Exception as e:
            return [TextContent(
                type="text",
                text=json.dumps({
                    "success": False,
                    "error": f"Error searching candidates: {str(e)}"
                })
            )]

    elif name == "add_job":
        try:
            raw_description = arguments.get("raw_description")

            if not raw_description:
                return [TextContent(
                    type="text",
                    text=json.dumps({
                        "success": False,
                        "error": "Missing required parameter: raw_description"
                    })
                )]

            # Create job data with raw description
            job_data = {"raw_description": raw_description}
            result = matcher.add_job(job_data)

            return [TextContent(
                type="text",
                text=json.dumps(result, indent=2)
            )]

        except Exception as e:
            return [TextContent(
                type="text",
                text=json.dumps({
                    "success": False,
                    "error": f"Error adding job: {str(e)}"
                })
            )]

    else:
        return [TextContent(
            type="text",
            text=json.dumps({
                "success": False,
                "error": f"Unknown tool: {name}"
            })
        )]

async def main():
    """
    Main function to run the MCP server.
    """
    # Import here to avoid issues with event loop
    from mcp.server.stdio import stdio_server

    async with stdio_server() as (read_stream, write_stream):
        await server.run(
            read_stream,
            write_stream,
            InitializationOptions(
                server_name="resume-job-matcher",
                server_version="1.0.0",
                capabilities=server.get_capabilities(
                    notification_options=NotificationOptions(),
                    experimental_capabilities={},
                ),
            ),
        )

if __name__ == "__main__":
    asyncio.run(main())