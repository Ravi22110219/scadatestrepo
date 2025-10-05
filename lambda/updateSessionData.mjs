import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, UpdateCommand, GetCommand } from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.TABLE_NAME;

/**
 * Lambda function to update session data
 * PUT /session/:id
 * 
 * Updates the rainfall data for an existing session
 * 
 * Request Body:
 * {
 *   "data": { ... rainfall data ... }
 * }
 */
export const handler = async (event) => {
  console.log("[v0] Update Session - Event:", JSON.stringify(event, null, 2));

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

  let requestBody;
  try {
    requestBody = JSON.parse(event.body || "{}");
  } catch (error) {
    return {
      statusCode: 400,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      },
      body: JSON.stringify({
        error: "Invalid JSON in request body"
      })
    };
  }

  if (!requestBody.data) {
    return {
      statusCode: 400,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      },
      body: JSON.stringify({
        error: "Data field is required in request body"
      })
    };
  }

  try {
    // First check if session exists
    const getParams = {
      TableName: TABLE_NAME,
      Key: {
        sessionId: sessionId
      }
    };

    const existingSession = await docClient.send(new GetCommand(getParams));

    if (!existingSession.Item) {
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

    // Update session data
    const timestamp = Date.now();
    const updateParams = {
      TableName: TABLE_NAME,
      Key: {
        sessionId: sessionId
      },
      UpdateExpression: "SET #data = :data, #timestamp = :timestamp",
      ExpressionAttributeNames: {
        "#data": "data",
        "#timestamp": "timestamp"
      },
      ExpressionAttributeValues: {
        ":data": {
          ...requestBody.data,
          lastUpdated: new Date().toISOString()
        },
        ":timestamp": timestamp
      },
      ReturnValues: "ALL_NEW"
    };

    const result = await docClient.send(new UpdateCommand(updateParams));

    console.log("[v0] Session updated successfully:", sessionId);

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "PUT, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
      },
      body: JSON.stringify({
        message: "Session data updated successfully",
        sessionId: sessionId,
        data: result.Attributes.data,
        timestamp: result.Attributes.timestamp
      })
    };
  } catch (error) {
    console.error("[v0] Error updating session:", error);

    return {
      statusCode: 500,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      },
      body: JSON.stringify({
        error: "Failed to update session data",
        message: error.message
      })
    };
  }
};
