/**
 * AWS Lambda Function: getScadaData
 * Runtime: Node.js 22.x
 * 
 * Purpose: Retrieves rainfall monitoring data from DynamoDB
 * API: GET /data/{id}
 * 
 * Response Example:
 * {
 *   "id": "rainfall001",
 *   "data": {
 *     "rainfall": {
 *       "amount": 45.5,
 *       "duration": 3.5,
 *       "intensity": 13.0,
 *       "unit": "mm"
 *     },
 *     "location": {
 *       "region": "Central Region",
 *       "coordinates": { "lat": 40.7128, "lon": -74.0060 }
 *     },
 *     "affectedCities": [
 *       { "name": "Mumbai", "rainfall": 65.2, "status": "critical", "population": 20411000 },
 *       { "name": "Pune", "rainfall": 45.8, "status": "high", "population": 3124458 }
 *     ],
 *     "weatherConditions": {
 *       "temperature": 28.5,
 *       "humidity": 85,
 *       "windSpeed": 25.3,
 *       "pressure": 1013.2
 *     },
 *     "forecast": {
 *       "next6Hours": 15.2,
 *       "next12Hours": 28.5,
 *       "next24Hours": 42.8
 *     }
 *   },
 *   "timestamp": 1704067200000
 * }
 */

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";

// Initialize DynamoDB client
const client = new DynamoDBClient({ region: process.env.AWS_REGION || "ap-south-1" });
const docClient = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.TABLE_NAME || "ScadaData";

/**
 * Lambda handler function
 */
export const handler = async (event) => {
  console.log("Event received:", JSON.stringify(event, null, 2));

  try {
    // Extract ID from path parameters
    const id = event.pathParameters?.id;
    
    if (!id) {
      return {
        statusCode: 400,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type"
        },
        body: JSON.stringify({
          error: "Missing required path parameter: id"
        })
      };
    }

    // Get item from DynamoDB
    const command = new GetCommand({
      TableName: TABLE_NAME,
      Key: {
        id: id
      }
    });

    const response = await docClient.send(command);

    // Check if item exists
    if (!response.Item) {
      return {
        statusCode: 404,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type"
        },
        body: JSON.stringify({
          error: "Data not found",
          message: `No rainfall data found for id: ${id}`
        })
      };
    }

    console.log("Rainfall data retrieved successfully:", response.Item);

    // Return success response with data
    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
      },
      body: JSON.stringify(response.Item)
    };

  } catch (error) {
    console.error("Error retrieving rainfall data:", error);

    return {
      statusCode: 500,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
      },
      body: JSON.stringify({
        error: "Internal server error",
        message: error.message
      })
    };
  }
};
