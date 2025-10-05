import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.TABLE_NAME;

/**
 * Lambda function to get session data (for polling)
 * GET /session/:id/data
 * 
 * Returns current rainfall data and timestamp for the session
 * Used by viewer displays for polling every 5 seconds
 */
export const handler = async (event) => {
  console.log("[v0] Get Session Data - Event:", JSON.stringify(event, null, 2));

  const sessionId = event.pathParameters?.id;

  if (!sessionId) {
    return {
      statusCode: 400,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      },
      body: JSON.stringify({
        error: "Session ID is required"
      })
    };
  }

  try {
    const params = {
      TableName: TABLE_NAME,
      Key: {
        sessionId: sessionId
      }
    };

    const result = await docClient.send(new GetCommand(params));

    if (!result.Item) {
      return {
        statusCode: 404,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*"
        },
        body: JSON.stringify({
          error: "Session not found",
          message: `No session exists with ID: ${sessionId}`
        })
      };
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Cache-Control": "no-cache, no-store, must-revalidate"
      },
      body: JSON.stringify({
        sessionId: result.Item.sessionId,
        data: result.Item.data,
        timestamp: result.Item.timestamp
      })
    };
  } catch (error) {
    console.error("Error getting session data:", error);

    return {
      statusCode: 500,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      },
      body: JSON.stringify({
        error: "Failed to get session data",
        message: error.message
      })
    };
  }
};
