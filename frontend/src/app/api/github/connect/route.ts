import { NextRequest, NextResponse } from "next/server";
import { Composio } from "@composio/core";
import { AnthropicProvider } from "@composio/anthropic";

// Initialize Composio with API key
const composio = new Composio({
  apiKey: process.env.COMPOSIO_API_KEY!,
  provider: new AnthropicProvider(),
});

export async function POST(request: NextRequest) {
  try {
    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    // Create a unique external user ID
    const externalUserId = `githired-${userId}`;

    // Create connection request for GitHub
    const connectionRequest = await composio.connectedAccounts.link(
      externalUserId,
      process.env.COMPOSIO_AUTH_CONFIG_ID || "github"
    );

    // Return the OAuth redirect URL
    return NextResponse.json({
      redirectUrl: connectionRequest.redirectUrl,
    });
  } catch (error: any) {
    console.error("Error creating GitHub connection:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create connection" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    const externalUserId = `githired-${userId}`;

    // Get connected accounts for this user
    const connectedAccounts = await composio.connectedAccounts.list({
      userIds: [externalUserId],
    });

    // Find GitHub connection
    const githubAccount = connectedAccounts.items?.[0];

    if (!githubAccount) {
      return NextResponse.json(
        { connected: false },
        { status: 200 }
      );
    }

    return NextResponse.json({
      connected: true,
      accountId: githubAccount.id,
      status: githubAccount.status,
    });
  } catch (error: any) {
    console.error("Error checking connection status:", error);
    return NextResponse.json(
      { error: error.message || "Failed to check connection" },
      { status: 500 }
    );
  }
}
