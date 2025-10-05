import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import { randomUUID } from "crypto";

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.TABLE_NAME;

/**
 * Lambda function to start a new SCADA session
 * POST /session/start
 * 
 * Creates a new session with a unique UUID and initializes empty rainfall data
 * 
 * Response:
 * {
 *   "sessionId": "uuid-here",
 *   "message": "Session created successfully"
 * }
 */
export const handler = async (event) => {
  console.log("[v0] Start Session - Event:", JSON.stringify(event, null, 2));

  // Generate unique session ID
  const sessionId = randomUUID();
  const timestamp = new Date().toISOString();

  // Initialize empty rainfall data structure
  const initialData = {
    rainfall: {
      amount: 0,
      duration: 0,
      intensity: 0,
      unit: "mm"
    },
    location: {
      region: "",
      coordinates: { lat: 0, lng: 0 }
    },
    cities: [],
    weatherConditions: {
      temperature: 0,
      humidity: 0,
      windSpeed: 0,
      visibility: "Good"
    },
    forecast: {
      next6Hours: 0,
      next12Hours: 0,
      next24Hours: 0
    },
    alerts: [],
    lastUpdated: timestamp
  };

  try {
    // Create new session in DynamoDB
    const params = {
      TableName: TABLE_NAME,
      Item: {
        sessionId: sessionId,
        data: initialData,
        timestamp: Date.now(),
        createdAt: timestamp
      }
    };

    await docClient.send(new PutCommand(params));

    console.log("[v0] Session created successfully:", sessionId);

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
      },
      body: JSON.stringify({
        sessionId: sessionId,
        message: "Session created successfully",
        timestamp: timestamp
      })
    };
  } catch (error) {
    console.error("[v0] Error creating session:", error);

    return {
      statusCode: 500,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      },
      body: JSON.stringify({
        error: "Failed to create session",
        message: error.message
      })
    };
  }
};
