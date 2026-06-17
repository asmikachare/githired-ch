/**
 * Composio MCP GitHub Integration Examples
 * 
 * This file demonstrates how to use Composio with Anthropic's Claude
 * to analyze GitHub profiles using MCP (Model Context Protocol) tools.
 */

import { Composio } from "@composio/core";
import { AnthropicProvider } from "@composio/anthropic";
import Anthropic from "@anthropic-ai/sdk";

// Initialize clients
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
});

const composio = new Composio({
  apiKey: process.env.COMPOSIO_API_KEY!,
  provider: new AnthropicProvider(),
});

/**
 * Example 1: Connect a user's GitHub account via OAuth
 */
export async function connectGitHubAccount(userId: string) {
  try {
    // Create a unique external user ID
    const externalUserId = `githired-${userId}`;

    // Create connection request for GitHub
    const connectionRequest = await composio.connectedAccounts.link(
      externalUserId,
      "github" // Auth config ID for GitHub
    );

    // Redirect user to this URL to authorize
    console.log(`Please authorize: ${connectionRequest.redirectUrl}`);

    // Wait for connection to be established (in production, use webhook)
    const connectedAccount = await connectionRequest.waitForConnection();
    
    console.log(`Connected! Account ID: ${connectedAccount.id}`);
    return connectedAccount;
  } catch (error) {
    console.error("Failed to connect GitHub:", error);
    throw error;
  }
}

/**
 * Example 2: Use MCP tools to fetch GitHub data via Claude
 */
export async function analyzeWithMCP(username: string, userId: string) {
  try {
    const externalUserId = `githired-${userId}`;

    // Get the user's connected GitHub account
    const connectedAccounts = await composio.connectedAccounts.list({
      userIds: [externalUserId],
    });
    const githubAccount = connectedAccounts.items?.[0];

    if (!githubAccount) {
      throw new Error("GitHub account not connected. Please connect first.");
    }
    
    // Get available GitHub tools for this user
    const tools = await composio.tools.get(
      externalUserId,
      { toolkits: ["github"] }
    );

    // Use Claude with MCP GitHub tools
    const response = await anthropic.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 4096,
      tools: tools as any[], // Composio tools are compatible with Anthropic
      messages: [
        {
          role: "user",
          content: `Analyze the GitHub profile for username: ${username}. 
          
Please use the available MCP tools to:
1. Find their repositories
2. Get repository languages
3. Get commit activity
4. List contributors

Then provide a comprehensive analysis of their tech stack and activity.`,
        },
      ],
    });

    // Execute tool calls via Composio's provider
    // This automatically handles all tool calls that Claude requested
    const result = await composio.provider.handleToolCalls(
      externalUserId,
      response
    );
    
    console.log("Tool execution results:", result);

    return response;
  } catch (error) {
    console.error("MCP analysis failed:", error);
    throw error;
  }
}

/**
 * Example 3: Direct GitHub API calls using Composio's proxy
 */
export async function directGitHubCall(userId: string, repoName: string) {
  try {
    const externalUserId = `githired-${userId}`;
    
    // Get the user's connected GitHub account
    const connectedAccounts = await composio.connectedAccounts.list({
      userIds: [externalUserId],
    });
    const githubAccount = connectedAccounts.items?.[0];

    if (!githubAccount) {
      throw new Error("GitHub account not connected. Please connect first.");
    }

    // For direct API calls without Claude, you would typically:
    // 1. Use the GitHub API directly with the connected account's credentials
    // 2. Or use Composio's tool execution through the provider
    // 
    // Note: Direct execution outside of an LLM conversation requires
    // using the tools.proxy() method or the GitHub SDK directly.
    
    console.log("Connected GitHub account:", githubAccount.id);
    console.log("For direct calls, use the tools.proxy() method documented at:");
    console.log("https://docs.composio.dev/docs/executing-tools");
    
    return {
      message: "Direct execution requires using tools.proxy() method",
      accountId: githubAccount.id,
    };
  } catch (error) {
    console.error("Direct GitHub call failed:", error);
    throw error;
  }
}

/**
 * Example 4: List all available GitHub MCP tools
 */
export async function listAvailableTools() {
  try {
    // Note: tools.get requires a user_id parameter
    const userId = "default"; // Use a default user ID or pass it as a parameter
    const tools = await composio.tools.get(
      userId,
      { toolkits: ["github"] }
    );

    console.log("Available GitHub MCP Tools:");
    tools.forEach((tool: any) => {
      console.log(`- ${tool.name}: ${tool.description}`);
    });

    return tools;
  } catch (error) {
    console.error("Failed to list tools:", error);
    throw error;
  }
}

/**
 * Example 5: Full workflow - Connect, Analyze, Get Insights
 */
export async function fullAnalysisWorkflow(userId: string, targetUsername: string) {
  console.log("Step 1: Connecting GitHub account...");
  await connectGitHubAccount(userId);

  console.log("\nStep 2: Analyzing profile with MCP...");
  const analysis = await analyzeWithMCP(targetUsername, userId);

  console.log("\nStep 3: Processing results...");
  // Extract insights from Claude's response
  const insights = analysis.content
    .filter((block) => block.type === "text")
    .map((block: any) => block.text)
    .join("\n");

  console.log("\n=== Analysis Complete ===");
  console.log(insights);

  return {
    analysis,
    insights,
  };
}

/**
 * Example 6: Using specific MCP GitHub tools via Claude
 */
export async function useSpecificMCPTools(userId: string, username: string) {
  const externalUserId = `githired-${userId}`;
  
  // Get the user's connected GitHub account
  const connectedAccounts = await composio.connectedAccounts.list({
    userIds: [externalUserId],
  });
  const githubAccount = connectedAccounts.items?.[0];

  if (!githubAccount) {
    throw new Error("GitHub account not connected. Please connect first.");
  }

  // Get GitHub tools
  const tools = await composio.tools.get(
    externalUserId,
    { toolkits: ["github"] }
  );

  // Ask Claude to use specific tools
  const response = await anthropic.messages.create({
    model: "claude-3-5-sonnet-20241022",
    max_tokens: 4096,
    tools: tools as any[],
    messages: [
      {
        role: "user",
        content: `For GitHub user "${username}", please:
1. Find their top 10 repositories sorted by stars
2. Get the programming languages used in the top repository
3. Get the last year of commit activity for their top repository

Provide a summary of the findings.`,
      },
    ],
  });

  // Execute the tool calls
  const result = await composio.provider.handleToolCalls(
    externalUserId,
    response
  );

  console.log("Analysis complete:", result);

  return {
    response,
    result,
  };
}

/**
 * Example 7: Error handling and rate limiting
 */
export async function robustAnalysis(userId: string, username: string) {
  const maxRetries = 3;
  let attempt = 0;

  while (attempt < maxRetries) {
    try {
      const analysis = await analyzeWithMCP(username, userId);
      return analysis;
    } catch (error: any) {
      attempt++;
      
      if (error.message?.includes("rate limit")) {
        console.log(`Rate limited. Waiting before retry ${attempt}/${maxRetries}...`);
        await new Promise((resolve) => setTimeout(resolve, 60000)); // Wait 1 minute
      } else if (attempt >= maxRetries) {
        throw error;
      }
    }
  }
}

/**
 * Example 8: Batch analysis of multiple users
 */
export async function batchAnalyze(userId: string, usernames: string[]) {
  const results = [];

  for (const username of usernames) {
    try {
      console.log(`Analyzing ${username}...`);
      const analysis = await analyzeWithMCP(username, userId);
      results.push({ username, analysis, success: true });
      
      // Rate limiting: wait between requests
      await new Promise((resolve) => setTimeout(resolve, 1000));
    } catch (error) {
      console.error(`Failed to analyze ${username}:`, error);
      results.push({ username, error, success: false });
    }
  }

  return results;
}

// Export all examples
export const examples = {
  connectGitHubAccount,
  analyzeWithMCP,
  directGitHubCall,
  listAvailableTools,
  fullAnalysisWorkflow,
  useSpecificMCPTools,
  robustAnalysis,
  batchAnalyze,
};

/**
 * Usage in your application:
 * 
 * import { examples } from '@/examples/composio-mcp-usage';
 * 
 * // Connect GitHub
 * await examples.connectGitHubAccount('user-123');
 * 
 * // Analyze a profile
 * const analysis = await examples.analyzeWithMCP('torvalds', 'user-123');
 * 
 * // Use specific tools
 * const data = await examples.useSpecificMCPTools('user-123', 'torvalds');
 */
