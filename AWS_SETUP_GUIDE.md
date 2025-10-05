# AWS Infrastructure Setup Guide for Session-Based Rainfall Monitoring System

## Overview
This guide provides complete step-by-step instructions for setting up the AWS backend infrastructure for the session-based rainfall monitoring SCADA system using DynamoDB, Lambda (Node.js 22.x), and API Gateway.

## Architecture Overview

\`\`\`
Controller Display → API Gateway → Lambda (startSession) → DynamoDB
                                 → Lambda (updateSessionData) → DynamoDB
                                 
Viewer Displays → API Gateway → Lambda (joinSession) → DynamoDB
                              → Lambda (getSessionData) → DynamoDB (polling every 5s)
\`\`\`

## Prerequisites
- AWS Account with administrative access
- AWS CLI installed and configured
- Node.js 22.x installed locally for testing
- Basic understanding of AWS services

---

## Step 1: Create DynamoDB Table

### 1.1 Via AWS Console

1. Navigate to **DynamoDB** in AWS Console
2. Click **Create table**
3. Configure the table:
   - **Table name**: `RainfallSessions`
   - **Partition key**: `sessionId` (String)
   - **Table settings**: Use default settings or customize as needed
   - **Billing mode**: On-demand (recommended) or Provisioned
4. Click **Create table**

### 1.2 Via AWS CLI

\`\`\`bash
aws dynamodb create-table \
    --table-name RainfallSessions \
    --attribute-definitions AttributeName=sessionId,AttributeType=S \
    --key-schema AttributeName=sessionId,KeyType=HASH \
    --billing-mode PAY_PER_REQUEST \
    --region ap-south-1
\`\`\`

### Table Schema for Session-Based Rainfall Monitoring

\`\`\`json
{
  "sessionId": "550e8400-e29b-41d4-a716-446655440000",
  "data": {
    "rainfall": {
      "amount": 45.5,
      "duration": 3.5,
      "intensity": 13.0,
      "unit": "mm"
    },
    "location": {
      "region": "Central Region",
      "coordinates": {
        "lat": 19.0760,
        "lng": 72.8777
      }
    },
    "cities": [
      {
        "name": "Mumbai",
        "rainfall": 65.2,
        "status": "critical",
        "population": 20411000,
        "evacuationZones": ["Zone A", "Zone B", "Zone C"]
      },
      {
        "name": "Pune",
        "rainfall": 45.8,
        "status": "high",
        "population": 3124458,
        "evacuationZones": ["Zone D"]
      }
    ],
    "weatherConditions": {
      "temperature": 28.5,
      "humidity": 85,
      "windSpeed": 25.3,
      "visibility": "Good"
    },
    "forecast": {
      "next6Hours": 15.2,
      "next12Hours": 28.5,
      "next24Hours": 42.8
    },
    "alerts": [],
    "lastUpdated": "2024-01-01T12:00:00.000Z"
  },
  "timestamp": 1704110400000,
  "createdAt": "2024-01-01T12:00:00.000Z"
}
\`\`\`

**Data Structure Explanation:**
- `sessionId`: Unique UUID for each monitoring session (Primary Key)
- `data`: JSON object containing all rainfall and weather parameters
- `timestamp`: Unix timestamp in milliseconds (last update time)
- `createdAt`: ISO 8601 timestamp when session was created

---

## Step 2: Create IAM Role for Lambda Functions

### 2.1 Create IAM Policy for DynamoDB Access

1. Navigate to **IAM** > **Policies** > **Create policy**
2. Select **JSON** tab and paste:

\`\`\`json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "dynamodb:PutItem",
        "dynamodb:GetItem",
        "dynamodb:UpdateItem",
        "dynamodb:Query",
        "dynamodb:Scan"
      ],
      "Resource": "arn:aws:dynamodb:ap-south-1:YOUR_ACCOUNT_ID:table/RainfallSessions"
    },
    {
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogGroup",
        "logs:CreateLogStream",
        "logs:PutLogEvents"
      ],
      "Resource": "arn:aws:logs:*:*:*"
    }
  ]
}
\`\`\`

3. Name the policy: `RainfallSessionLambdaPolicy`
4. Click **Create policy**

**Note**: Replace `YOUR_ACCOUNT_ID` with your actual AWS account ID (12-digit number). You can find it in the top-right corner of AWS Console.

### 2.2 Create IAM Role

1. Navigate to **IAM** > **Roles** > **Create role**
2. Select **AWS service** > **Lambda**
3. Attach the following policies:
   - `RainfallSessionLambdaPolicy` (created above)
   - `AWSLambdaBasicExecutionRole` (AWS managed)
4. Name the role: `RainfallSessionLambdaRole`
5. Click **Create role**

### 2.3 Via AWS CLI

Create policy file `session-dynamodb-policy.json`:
\`\`\`json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "dynamodb:PutItem",
        "dynamodb:GetItem",
        "dynamodb:UpdateItem",
        "dynamodb:Query",
        "dynamodb:Scan"
      ],
      "Resource": "arn:aws:dynamodb:ap-south-1:YOUR_ACCOUNT_ID:table/RainfallSessions"
    },
    {
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogGroup",
        "logs:CreateLogStream",
        "logs:PutLogEvents"
      ],
      "Resource": "arn:aws:logs:*:*:*"
    }
  ]
}
\`\`\`

Create policy:
\`\`\`bash
aws iam create-policy \
    --policy-name RainfallSessionLambdaPolicy \
    --policy-document file://session-dynamodb-policy.json
\`\`\`

Create role:
\`\`\`bash
aws iam create-role \
    --role-name RainfallSessionLambdaRole \
    --assume-role-policy-document '{
      "Version": "2012-10-17",
      "Statement": [{
        "Effect": "Allow",
        "Principal": {"Service": "lambda.amazonaws.com"},
        "Action": "sts:AssumeRole"
      }]
    }'
\`\`\`

Attach policies:
\`\`\`bash
aws iam attach-role-policy \
    --role-name RainfallSessionLambdaRole \
    --policy-arn arn:aws:iam::YOUR_ACCOUNT_ID:policy/RainfallSessionLambdaPolicy

aws iam attach-role-policy \
    --role-name RainfallSessionLambdaRole \
    --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
\`\`\`

---

## Step 3: Create Lambda Functions

You need to create **4 Lambda functions** for the session-based system:

1. **startSession** - Creates a new monitoring session (POST /session/start)
2. **joinSession** - Validates and joins existing session (GET /session/:id)
3. **updateSessionData** - Updates rainfall data (PUT /session/:id)
4. **getSessionData** - Retrieves current data for polling (GET /session/:id/data)

### 3.1 Prepare Lambda Deployment Packages

The Lambda functions use ES modules (`.mjs`) and AWS SDK v3. Node.js 22.x includes the AWS SDK, so no additional dependencies are needed.

**Option 1: Deploy via AWS Console (Recommended)**

Copy the code from each `.mjs` file and paste directly into the Lambda console code editor.

**Option 2: Deploy via ZIP file**

\`\`\`bash
cd lambda
zip startSession.zip startSession.mjs
zip joinSession.zip joinSession.mjs
zip updateSessionData.zip updateSessionData.mjs
zip getSessionData.zip getSessionData.mjs
\`\`\`

### 3.2 Create startSession Lambda Function

**Purpose**: Creates a new monitoring session with unique UUID

1. Navigate to **Lambda** > **Create function**
2. Configure:
   - **Function name**: `startSession`
   - **Runtime**: Node.js 22.x
   - **Architecture**: x86_64
   - **Execution role**: Use existing role > `RainfallSessionLambdaRole`
3. Click **Create function**
4. In the **Code** tab:
   - Delete the default `index.mjs` file
   - Create new file: `startSession.mjs`
   - Copy the complete code from `lambda/startSession.mjs`
5. In **Runtime settings**, click **Edit** and set **Handler**: `startSession.handler`
6. Click **Deploy**

**Environment Variables:**
1. Go to **Configuration** > **Environment variables** > **Edit**
2. Add:
   - Key: `TABLE_NAME`, Value: `RainfallSessions`
   - Key: `AWS_REGION`, Value: `ap-south-1` (or your region)
3. Click **Save**

### 3.3 Create joinSession Lambda Function

**Purpose**: Validates if session exists and returns session data

1. Navigate to **Lambda** > **Create function**
2. Configure:
   - **Function name**: `joinSession`
   - **Runtime**: Node.js 22.x
   - **Architecture**: x86_64
   - **Execution role**: Use existing role > `RainfallSessionLambdaRole`
3. Click **Create function**
4. In the **Code** tab:
   - Delete the default `index.mjs` file
   - Create new file: `joinSession.mjs`
   - Copy the complete code from `lambda/joinSession.mjs`
5. In **Runtime settings**, click **Edit** and set **Handler**: `joinSession.handler`
6. Click **Deploy**

**Environment Variables:**
1. Go to **Configuration** > **Environment variables** > **Edit**
2. Add:
   - Key: `TABLE_NAME`, Value: `RainfallSessions`
   - Key: `AWS_REGION`, Value: `ap-south-1`
3. Click **Save**

### 3.4 Create updateSessionData Lambda Function

**Purpose**: Updates rainfall data for an existing session

1. Navigate to **Lambda** > **Create function**
2. Configure:
   - **Function name**: `updateSessionData`
   - **Runtime**: Node.js 22.x
   - **Architecture**: x86_64
   - **Execution role**: Use existing role > `RainfallSessionLambdaRole`
3. Click **Create function**
4. In the **Code** tab:
   - Delete the default `index.mjs` file
   - Create new file: `updateSessionData.mjs`
   - Copy the complete code from `lambda/updateSessionData.mjs`
5. In **Runtime settings**, click **Edit** and set **Handler**: `updateSessionData.handler`
6. Click **Deploy**

**Environment Variables:**
1. Go to **Configuration** > **Environment variables** > **Edit**
2. Add:
   - Key: `TABLE_NAME`, Value: `RainfallSessions`
   - Key: `AWS_REGION`, Value: `ap-south-1`
3. Click **Save**

### 3.5 Create getSessionData Lambda Function

**Purpose**: Retrieves current rainfall data (used for polling every 5 seconds)

1. Navigate to **Lambda** > **Create function**
2. Configure:
   - **Function name**: `getSessionData`
   - **Runtime**: Node.js 22.x
   - **Architecture**: x86_64
   - **Execution role**: Use existing role > `RainfallSessionLambdaRole`
3. Click **Create function**
4. In the **Code** tab:
   - Delete the default `index.mjs` file
   - Create new file: `getSessionData.mjs`
   - Copy the complete code from `lambda/getSessionData.mjs`
5. In **Runtime settings**, click **Edit** and set **Handler**: `getSessionData.handler`
6. Click **Deploy**

**Environment Variables:**
1. Go to **Configuration** > **Environment variables** > **Edit**
2. Add:
   - Key: `TABLE_NAME`, Value: `RainfallSessions`
   - Key: `AWS_REGION`, Value: `ap-south-1`
3. Click **Save**

### 3.6 Configure Function Settings (All Functions)

For all 4 Lambda functions:

1. Go to **Configuration** > **General configuration** > **Edit**
2. Set:
   - **Memory**: 256 MB
   - **Timeout**: 30 seconds
3. Click **Save**

### 3.7 Via AWS CLI (All Functions)

\`\`\`bash
cd lambda

# Get the role ARN
ROLE_ARN=$(aws iam get-role --role-name RainfallSessionLambdaRole --query 'Role.Arn' --output text)

# Create startSession
zip startSession.zip startSession.mjs
aws lambda create-function \
    --function-name startSession \
    --runtime nodejs22.x \
    --role $ROLE_ARN \
    --handler startSession.handler \
    --zip-file fileb://startSession.zip \
    --timeout 30 \
    --memory-size 256 \
    --environment Variables={TABLE_NAME=RainfallSessions,AWS_REGION=ap-south-1} \
    --region ap-south-1

# Create joinSession
zip joinSession.zip joinSession.mjs
aws lambda create-function \
    --function-name joinSession \
    --runtime nodejs22.x \
    --role $ROLE_ARN \
    --handler joinSession.handler \
    --zip-file fileb://joinSession.zip \
    --timeout 30 \
    --memory-size 256 \
    --environment Variables={TABLE_NAME=RainfallSessions,AWS_REGION=ap-south-1} \
    --region ap-south-1

# Create updateSessionData
zip updateSessionData.zip updateSessionData.mjs
aws lambda create-function \
    --function-name updateSessionData \
    --runtime nodejs22.x \
    --role $ROLE_ARN \
    --handler updateSessionData.handler \
    --zip-file fileb://updateSessionData.zip \
    --timeout 30 \
    --memory-size 256 \
    --environment Variables={TABLE_NAME=RainfallSessions,AWS_REGION=ap-south-1} \
    --region ap-south-1

# Create getSessionData
zip getSessionData.zip getSessionData.mjs
aws lambda create-function \
    --function-name getSessionData \
    --runtime nodejs22.x \
    --role $ROLE_ARN \
    --handler getSessionData.handler \
    --zip-file fileb://getSessionData.zip \
    --timeout 30 \
    --memory-size 256 \
    --environment Variables={TABLE_NAME=RainfallSessions,AWS_REGION=ap-south-1} \
    --region ap-south-1
\`\`\`

---

## Step 4: Create API Gateway

### 4.1 Create REST API

1. Navigate to **API Gateway** > **Create API**
2. Select **REST API** (not private)
3. Click **Build**
4. Configure:
   - **Choose the protocol**: REST
   - **Create new API**: New API
   - **API name**: `RainfallSessionAPI`
   - **Description**: Session-based API for rainfall monitoring
   - **Endpoint Type**: Regional
5. Click **Create API**

### 4.2 Create /session Resource

1. Select the root `/` resource
2. Click **Actions** > **Create Resource**
3. Configure:
   - **Resource Name**: `session`
   - **Resource Path**: `/session`
   - **Enable API Gateway CORS**: ✓ (checked)
4. Click **Create Resource**

### 4.3 Create /session/start Resource

1. Select `/session` resource
2. Click **Actions** > **Create Resource**
3. Configure:
   - **Resource Name**: `start`
   - **Resource Path**: `/start`
   - **Enable API Gateway CORS**: ✓ (checked)
4. Click **Create Resource**

### 4.4 Create /session/{id} Resource

1. Select `/session` resource
2. Click **Actions** > **Create Resource**
3. Configure:
   - **Resource Name**: `id`
   - **Resource Path**: `{id}`
   - **Enable API Gateway CORS**: ✓ (checked)
4. Click **Create Resource**

### 4.5 Create /session/{id}/data Resource

1. Select `/session/{id}` resource
2. Click **Actions** > **Create Resource**
3. Configure:
   - **Resource Name**: `data`
   - **Resource Path**: `/data`
   - **Enable API Gateway CORS**: ✓ (checked)
4. Click **Create Resource**

### 4.6 Create POST Method for /session/start

1. Select `/session/start` resource
2. Click **Actions** > **Create Method**
3. Select **POST** from dropdown and click the checkmark
4. Configure:
   - **Integration type**: Lambda Function
   - **Use Lambda Proxy integration**: ✓ (checked)
   - **Lambda Region**: ap-south-1
   - **Lambda Function**: `startSession`
5. Click **Save**
6. Click **OK** to grant API Gateway permission

### 4.7 Create GET Method for /session/{id}

1. Select `/session/{id}` resource
2. Click **Actions** > **Create Method**
3. Select **GET** from dropdown and click the checkmark
4. Configure:
   - **Integration type**: Lambda Function
   - **Use Lambda Proxy integration**: ✓ (checked)
   - **Lambda Region**: ap-south-1
   - **Lambda Function**: `joinSession`
5. Click **Save**
6. Click **OK** to grant API Gateway permission

### 4.8 Create PUT Method for /session/{id}

1. Select `/session/{id}` resource
2. Click **Actions** > **Create Method**
3. Select **PUT** from dropdown and click the checkmark
4. Configure:
   - **Integration type**: Lambda Function
   - **Use Lambda Proxy integration**: ✓ (checked)
   - **Lambda Region**: ap-south-1
   - **Lambda Function**: `updateSessionData`
5. Click **Save**
6. Click **OK** to grant API Gateway permission

### 4.9 Create GET Method for /session/{id}/data

1. Select `/session/{id}/data` resource
2. Click **Actions** > **Create Method**
3. Select **GET** from dropdown and click the checkmark
4. Configure:
   - **Integration type**: Lambda Function
   - **Use Lambda Proxy integration**: ✓ (checked)
   - **Lambda Region**: ap-south-1
   - **Lambda Function**: `getSessionData`
5. Click **Save**
6. Click **OK** to grant API Gateway permission

### 4.10 Enable CORS (All Resources)

For each resource (`/session/start`, `/session/{id}`, `/session/{id}/data`):

1. Select the resource
2. Click **Actions** > **Enable CORS**
3. Configure:
   - **Access-Control-Allow-Origin**: `*`
   - **Access-Control-Allow-Headers**: `Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token`
   - **Access-Control-Allow-Methods**: Select all applicable methods (GET, POST, PUT, OPTIONS)
4. Click **Enable CORS and replace existing CORS headers**
5. Click **Yes, replace existing values**

### 4.11 Deploy API

1. Click **Actions** > **Deploy API**
2. Configure:
   - **Deployment stage**: [New Stage]
   - **Stage name**: `prod`
   - **Stage description**: Production environment
   - **Deployment description**: Initial deployment
3. Click **Deploy**
4. **Copy the Invoke URL** from the top of the page

Example Invoke URL: `https://abc123xyz.execute-api.ap-south-1.amazonaws.com/prod`

**IMPORTANT**: Save this URL - you'll need it for the frontend configuration!

### 4.12 Verify API Gateway Structure

Your final API structure should look like this:

\`\`\`
/ (root)
└── /session
    ├── /start
    │   └── POST (→ startSession Lambda)
    └── /{id}
        ├── GET (→ joinSession Lambda)
        ├── PUT (→ updateSessionData Lambda)
        └── /data
            └── GET (→ getSessionData Lambda)
\`\`\`

---

## Step 5: Test the API

### 5.1 Test POST /session/start (Create New Session)

\`\`\`bash
curl -X POST https://YOUR_API_URL/prod/session/start \
  -H "Content-Type: application/json"
\`\`\`

Expected Response:
\`\`\`json
{
  "sessionId": "550e8400-e29b-41d4-a716-446655440000",
  "message": "Session created successfully",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
\`\`\`

**Save the sessionId** - you'll need it for subsequent requests!

### 5.2 Test GET /session/{id} (Join Session)

\`\`\`bash
# Replace SESSION_ID with the sessionId from previous step
curl https://YOUR_API_URL/prod/session/550e8400-e29b-41d4-a716-446655440000
\`\`\`

Expected Response:
\`\`\`json
{
  "sessionId": "550e8400-e29b-41d4-a716-446655440000",
  "data": {
    "rainfall": {
      "amount": 0,
      "duration": 0,
      "intensity": 0,
      "unit": "mm"
    },
    "location": {
      "region": "",
      "coordinates": { "lat": 0, "lng": 0 }
    },
    "cities": [],
    "weatherConditions": {
      "temperature": 0,
      "humidity": 0,
      "windSpeed": 0,
      "visibility": "Good"
    },
    "forecast": {
      "next6Hours": 0,
      "next12Hours": 0,
      "next24Hours": 0
    },
    "alerts": [],
    "lastUpdated": "2024-01-01T12:00:00.000Z"
  },
  "timestamp": 1704110400000,
  "createdAt": "2024-01-01T12:00:00.000Z",
  "exists": true
}
\`\`\`

### 5.3 Test PUT /session/{id} (Update Rainfall Data)

\`\`\`bash
curl -X PUT https://YOUR_API_URL/prod/session/550e8400-e29b-41d4-a716-446655440000 \
  -H "Content-Type: application/json" \
  -d '{
    "data": {
      "rainfall": {
        "amount": 45.5,
        "duration": 3.5,
        "intensity": 13.0,
        "unit": "mm"
      },
      "location": {
        "region": "Mumbai Metropolitan Region",
        "coordinates": {
          "lat": 19.0760,
          "lng": 72.8777
        }
      },
      "cities": [
        {
          "name": "Mumbai",
          "rainfall": 65.2,
          "status": "critical",
          "population": 20411000,
          "evacuationZones": ["Zone A", "Zone B", "Zone C"]
        },
        {
          "name": "Pune",
          "rainfall": 45.8,
          "status": "high",
          "population": 3124458,
          "evacuationZones": ["Zone D"]
        },
        {
          "name": "Nashik",
          "rainfall": 28.3,
          "status": "medium",
          "population": 1486053,
          "evacuationZones": []
        }
      ],
      "weatherConditions": {
        "temperature": 28.5,
        "humidity": 85,
        "windSpeed": 25.3,
        "visibility": "Poor"
      },
      "forecast": {
        "next6Hours": 15.2,
        "next12Hours": 28.5,
        "next24Hours": 42.8
      },
      "alerts": [
        {
          "level": "critical",
          "message": "Flash flood warning in effect for Mumbai",
          "issuedAt": 1704110400000
        }
      ]
    }
  }'
\`\`\`

Expected Response:
\`\`\`json
{
  "message": "Session data updated successfully",
  "sessionId": "550e8400-e29b-41d4-a716-446655440000",
  "data": { ... updated data ... },
  "timestamp": 1704110400000
}
\`\`\`

### 5.4 Test GET /session/{id}/data (Polling Endpoint)

\`\`\`bash
curl https://YOUR_API_URL/prod/session/550e8400-e29b-41d4-a716-446655440000/data
\`\`\`

Expected Response:
\`\`\`json
{
  "sessionId": "550e8400-e29b-41d4-a716-446655440000",
  "data": { ... current rainfall data ... },
  "timestamp": 1704110400000
}
\`\`\`

### 5.5 Test Error Cases

**Test 404 (Session Not Found):**
\`\`\`bash
curl https://YOUR_API_URL/prod/session/nonexistent-session-id
\`\`\`

Expected Response:
\`\`\`json
{
  "error": "Session not found",
  "message": "No session exists with ID: nonexistent-session-id",
  "exists": false
}
\`\`\`

**Test 400 (Invalid Request):**
\`\`\`bash
curl -X PUT https://YOUR_API_URL/prod/session/550e8400-e29b-41d4-a716-446655440000 \
  -H "Content-Type: application/json" \
  -d '{"invalid": "data"}'
\`\`\`

Expected Response:
\`\`\`json
{
  "error": "Data field is required in request body"
}
\`\`\`

---

## Step 6: Configure Frontend

### 6.1 Set Environment Variables

In your Next.js project root, create or update `.env.local`:

\`\`\`env
# API Configuration
NEXT_PUBLIC_API_URL=https://YOUR_API_URL/prod

# Polling Configuration (optional)
NEXT_PUBLIC_POLL_INTERVAL=5000

# AWS Configuration (for reference only - not used in frontend)
AWS_REGION=ap-south-1
TABLE_NAME=RainfallSessions
\`\`\`

Replace `YOUR_API_URL` with your actual API Gateway Invoke URL (without `/prod` at the end).

### 6.2 Verify Configuration

The frontend will automatically validate environment variables on startup. Check the configuration status on the home page.

---

## Step 7: Complete API Endpoint Reference

### Endpoint Summary

| Method | Endpoint | Lambda Function | Purpose |
|--------|----------|-----------------|---------|
| POST | `/session/start` | startSession | Create new monitoring session |
| GET | `/session/{id}` | joinSession | Validate and join existing session |
| PUT | `/session/{id}` | updateSessionData | Update rainfall data for session |
| GET | `/session/{id}/data` | getSessionData | Get current data (for polling) |

### Request/Response Examples

#### 1. Start Session
**Request:**
\`\`\`http
POST /session/start
Content-Type: application/json
\`\`\`

**Response:**
\`\`\`json
{
  "sessionId": "uuid-here",
  "message": "Session created successfully",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
\`\`\`

#### 2. Join Session
**Request:**
\`\`\`http
GET /session/{sessionId}
\`\`\`

**Response:**
\`\`\`json
{
  "sessionId": "uuid-here",
  "data": { ... },
  "timestamp": 1704110400000,
  "createdAt": "2024-01-01T12:00:00.000Z",
  "exists": true
}
\`\`\`

#### 3. Update Session Data
**Request:**
\`\`\`http
PUT /session/{sessionId}
Content-Type: application/json

{
  "data": {
    "rainfall": { ... },
    "location": { ... },
    "cities": [ ... ],
    "weatherConditions": { ... },
    "forecast": { ... },
    "alerts": [ ... ]
  }
}
\`\`\`

**Response:**
\`\`\`json
{
  "message": "Session data updated successfully",
  "sessionId": "uuid-here",
  "data": { ... },
  "timestamp": 1704110400000
}
\`\`\`

#### 4. Get Session Data (Polling)
**Request:**
\`\`\`http
GET /session/{sessionId}/data
\`\`\`

**Response:**
\`\`\`json
{
  "sessionId": "uuid-here",
  "data": { ... },
  "timestamp": 1704110400000
}
\`\`\`

---

## Troubleshooting

### Common Issues and Solutions

#### Issue 1: 404 Not Found

**Symptoms:**
- API returns 404 for valid endpoints
- Example: `GET /session/abc123` returns 404

**Solutions:**

1. **Verify API Gateway Resource Structure**
   - Go to API Gateway Console
   - Check that resources match the structure in Step 4.12
   - Ensure `{id}` is a path parameter (shown in curly braces)

2. **Verify Methods Are Created**
   - Click on each resource
   - Confirm GET, POST, or PUT methods exist
   - Check Lambda Proxy integration is enabled

3. **Deploy API After Changes** (Most Common!)
   - Click **Actions** > **Deploy API**
   - Select **prod** stage
   - Click **Deploy**
   - Wait 5-10 seconds for deployment to complete

4. **Verify Lambda Permissions**
   - Go to Lambda Console
   - Select each function
   - Check **Configuration** > **Permissions** > **Resource-based policy**
   - Should see policy allowing `apigateway.amazonaws.com`

5. **Test in API Gateway Console**
   - Select a method (e.g., GET)
   - Click **Test** button
   - Enter path parameters if needed
   - Click **Test**
   - Check response and logs

#### Issue 2: 500 Internal Server Error

**Symptoms:**
- API returns 500 error
- Lambda function errors

**Solutions:**

1. **Check Lambda Logs**
   \`\`\`bash
   aws logs tail /aws/lambda/startSession --follow
   \`\`\`

2. **Verify Environment Variables**
   - Go to Lambda Console
   - Check **Configuration** > **Environment variables**
   - Ensure `TABLE_NAME` and `AWS_REGION` are set correctly

3. **Verify IAM Permissions**
   - Check Lambda execution role has DynamoDB permissions
   - Verify table name in IAM policy matches actual table name

4. **Check DynamoDB Table**
   - Verify table `RainfallSessions` exists
   - Check table is in the same region as Lambda functions
   - Verify partition key is `sessionId` (String)

#### Issue 3: CORS Errors

**Symptoms:**
- Browser console shows CORS errors
- Preflight OPTIONS requests fail

**Solutions:**

1. **Enable CORS on All Resources**
   - Follow Step 4.10 for each resource
   - Ensure OPTIONS method is created

2. **Verify CORS Headers in Lambda**
   - Check Lambda functions return proper CORS headers:
     \`\`\`javascript
     headers: {
       "Access-Control-Allow-Origin": "*",
       "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
       "Access-Control-Allow-Headers": "Content-Type"
     }
     \`\`\`

3. **Redeploy API**
   - After enabling CORS, always redeploy the API

#### Issue 4: Session Not Found

**Symptoms:**
- GET /session/{id} returns 404
- Session was just created

**Solutions:**

1. **Verify SessionId Format**
   - Should be a valid UUID
   - Example: `550e8400-e29b-41d4-a716-446655440000`

2. **Check DynamoDB**
   - Go to DynamoDB Console
   - Select `RainfallSessions` table
   - Click **Explore table items**
   - Verify session exists with correct sessionId

3. **Check Lambda Logs**
   \`\`\`bash
   aws logs tail /aws/lambda/joinSession --follow
   \`\`\`

4. **Verify Region Consistency**
   - Ensure all resources (DynamoDB, Lambda, API Gateway) are in the same region

#### Issue 5: Data Not Updating

**Symptoms:**
- PUT request succeeds but data doesn't change
- Viewer displays show old data

**Solutions:**

1. **Check Timestamp**
   - Verify `timestamp` field is being updated
   - Should be Unix timestamp in milliseconds

2. **Clear Browser Cache**
   - Hard refresh (Ctrl+Shift+R or Cmd+Shift+R)
   - Clear localStorage

3. **Check Polling Interval**
   - Verify `NEXT_PUBLIC_POLL_INTERVAL` is set correctly
   - Default is 5000ms (5 seconds)

4. **Verify Lambda Function**
   - Check `updateSessionData` Lambda logs
   - Ensure UpdateCommand is executing successfully

---

## Security Best Practices

### Production Recommendations

1. **API Authentication**
   - Implement API keys or AWS Cognito
   - Use AWS WAF for DDoS protection
   - Restrict CORS to specific domains

2. **Data Validation**
   - Validate all input data in Lambda functions
   - Implement rate limiting per session
   - Sanitize user inputs

3. **Encryption**
   - Enable DynamoDB encryption at rest
   - Use HTTPS only (enforced by API Gateway)
   - Consider field-level encryption for sensitive data

4. **Access Control**
   - Follow principle of least privilege
   - Use separate IAM roles for different functions
   - Enable MFA for AWS console access

5. **Monitoring**
   - Set up CloudWatch alarms for errors
   - Monitor Lambda concurrency limits
   - Track DynamoDB throttling

---

## Cost Estimation

### Monthly Costs (6 Displays Polling Every 5 Seconds)

**Request Volume:**
- 6 displays × 12 requests/minute × 60 minutes × 24 hours × 30 days
- = **~311,040 requests/day**
- = **~9.3 million requests/month**

**Cost Breakdown:**

1. **DynamoDB** (On-Demand)
   - Storage: $0.25 per GB/month (~$0.50)
   - Read requests: $0.25 per million (~$2.33)
   - Write requests: $1.25 per million (~$0.50)
   - **Subtotal: ~$3.33/month**

2. **Lambda**
   - Requests: $0.20 per million after first 1M free (~$1.66)
   - Compute: $0.0000166667 per GB-second (~$1.00)
   - **Subtotal: ~$2.66/month**

3. **API Gateway**
   - $3.50 per million requests (~$32.55)
   - **Subtotal: ~$32.55/month**

4. **Data Transfer**
   - First 1 GB free, then $0.09 per GB (~$1.00)
   - **Subtotal: ~$1.00/month**

**Total Estimated Cost: ~$39.54/month**

### Cost Optimization Tips

1. **Reduce Polling Frequency**: 10s instead of 5s (halves costs)
2. **Use WebSockets**: AWS IoT Core or AppSync for real-time updates
3. **Enable API Gateway Caching**: Reduce backend calls
4. **Use DynamoDB Reserved Capacity**: For predictable workloads

---

## Monitoring and Logging

### CloudWatch Logs

View Lambda logs:
\`\`\`bash
# Tail logs in real-time
aws logs tail /aws/lambda/startSession --follow
aws logs tail /aws/lambda/joinSession --follow
aws logs tail /aws/lambda/updateSessionData --follow
aws logs tail /aws/lambda/getSessionData --follow

# View recent logs
aws logs tail /aws/lambda/startSession --since 1h
\`\`\`

### CloudWatch Metrics

Monitor key metrics:
- Lambda: Invocations, Errors, Duration, Throttles
- API Gateway: Count, 4XXError, 5XXError, Latency
- DynamoDB: ConsumedReadCapacityUnits, ConsumedWriteCapacityUnits

---

## Cleanup (Delete Resources)

To remove all resources:

\`\`\`bash
# Get API ID
API_ID=$(aws apigateway get-rest-apis --query "items[?name=='RainfallSessionAPI'].id" --output text)

# Delete API Gateway
aws apigateway delete-rest-api --rest-api-id $API_ID

# Delete Lambda functions
aws lambda delete-function --function-name startSession
aws lambda delete-function --function-name joinSession
aws lambda delete-function --function-name updateSessionData
aws lambda delete-function --function-name getSessionData

# Delete DynamoDB table
aws dynamodb delete-table --table-name RainfallSessions

# Detach and delete IAM role
aws iam detach-role-policy \
    --role-name RainfallSessionLambdaRole \
    --policy-arn arn:aws:iam::YOUR_ACCOUNT_ID:policy/RainfallSessionLambdaPolicy

aws iam detach-role-policy \
    --role-name RainfallSessionLambdaRole \
    --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole

aws iam delete-role --role-name RainfallSessionLambdaRole
aws iam delete-policy --policy-arn arn:aws:iam::YOUR_ACCOUNT_ID:policy/RainfallSessionLambdaPolicy

# Delete CloudWatch log groups
aws logs delete-log-group --log-group-name /aws/lambda/startSession
aws logs delete-log-group --log-group-name /aws/lambda/joinSession
aws logs delete-log-group --log-group-name /aws/lambda/updateSessionData
aws logs delete-log-group --log-group-name /aws/lambda/getSessionData
\`\`\`

---

## Next Steps

1. Complete AWS setup following this guide
2. Test all API endpoints using curl or Postman
3. Configure frontend environment variables
4. Deploy frontend to Vercel
5. Set up CloudWatch alarms for monitoring
6. Implement additional security measures for production

---

## Support Resources

- [AWS DynamoDB Documentation](https://docs.aws.amazon.com/dynamodb/)
- [AWS Lambda Documentation](https://docs.aws.amazon.com/lambda/)
- [AWS API Gateway Documentation](https://docs.aws.amazon.com/apigateway/)
- [Node.js 22.x on AWS Lambda](https://docs.aws.amazon.com/lambda/latest/dg/lambda-nodejs.html)

**Setup Complete!** Your session-based rainfall monitoring system backend is ready.
