import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.TABLE_NAME;

/**
 * Lambda function to join an existing SCADA session
 * GET /session/:id
 * 
 * Validates if session exists and returns session data
 * 
 * Response:
 * {
 *   "sessionId": "uuid-here",
 *   "data": { ... },
 *   "exists": true
 * }
 */
export const handler = async (event) => {
  console.log("[v0] Join Session - Event:", JSON.stringify(event, null, 2));

  const sessionId = event.pathParameters?.id;

  if (!sessionId) {
    return {
      statusCode: 400,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      },
      body: JSON.stringify({
        error: "Session ID is required",
        message: "Please provide a valid session ID"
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
      console.log("[v0] Session not found:", sessionId);
      return {
        statusCode: 404,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*"
        },
        body: JSON.stringify({
          error: "Session not found",
          message: `No session exists with ID: ${sessionId}`,
          exists: false
        })
      };
    }

    console.log("[v0] Session found:", sessionId);

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
      },
      body: JSON.stringify({
        sessionId: result.Item.sessionId,
        data: result.Item.data,
        timestamp: result.Item.timestamp,
        createdAt: result.Item.createdAt,
        exists: true
      })
    };
  } catch (error) {
    console.error("[v0] Error joining session:", error);

    return {
      statusCode: 500,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      },
      body: JSON.stringify({
        error: "Failed to join session",
        message: error.message
      })
    };
  }
};
