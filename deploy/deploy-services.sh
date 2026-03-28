#!/usr/bin/env bash
#
# Create or update ECS services
# Run after setup-aws.sh and push-images.sh
#
set -euo pipefail

PROJECT="zeroapp"
AWS_REGION="${AWS_REGION:-us-east-1}"
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
CLUSTER="${PROJECT}-cluster"
ECR_BASE="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"
TAG="${1:-latest}"

EXEC_ROLE_ARN="arn:aws:iam::${AWS_ACCOUNT_ID}:role/${PROJECT}-ecs-execution"
TASK_ROLE_ARN="arn:aws:iam::${AWS_ACCOUNT_ID}:role/${PROJECT}-ecs-task"
SECRET_ARN=$(aws secretsmanager describe-secret --secret-id "${PROJECT}/prod" --region "$AWS_REGION" \
  --query 'ARN' --output text)

# Get networking info
VPC_ID=$(aws ec2 describe-vpcs --filters "Name=isDefault,Values=true" \
  --region "$AWS_REGION" --query "Vpcs[0].VpcId" --output text)
SUBNET_IDS=$(aws ec2 describe-subnets --filters "Name=vpc-id,Values=$VPC_ID" "Name=default-for-az,Values=true" \
  --region "$AWS_REGION" --query "Subnets[].SubnetId" --output json)
ECS_SG_ID=$(aws ec2 describe-security-groups --filters "Name=group-name,Values=${PROJECT}-ecs-sg" "Name=vpc-id,Values=$VPC_ID" \
  --region "$AWS_REGION" --query "SecurityGroups[0].GroupId" --output text)
TG_ARN=$(aws elbv2 describe-target-groups --names "${PROJECT}-frontend-tg" --region "$AWS_REGION" \
  --query "TargetGroups[0].TargetGroupArn" --output text)

# Get or create Cloud Map namespace ID
NAMESPACE_ID=$(aws servicediscovery list-namespaces --region "$AWS_REGION" \
  --query "Namespaces[?Name=='${PROJECT}.local'].Id" --output text)

echo "=== Deploying ECS Services ==="
echo "Cluster:   $CLUSTER"
echo "Tag:       $TAG"
echo "VPC:       $VPC_ID"
echo "Subnets:   $SUBNET_IDS"
echo "ECS SG:    $ECS_SG_ID"
echo ""

# ── Helper: resolve secret ARN for a key ─────────────────────────────────
secret_ref() {
  echo "${SECRET_ARN}:${1}::"
}

# ── Register Backend Task Definition ──────────────────────────────────────
echo "--- Registering backend task definition ---"

BACKEND_TASK_DEF=$(cat <<EOF
{
  "family": "${PROJECT}-backend",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "256",
  "memory": "512",
  "executionRoleArn": "${EXEC_ROLE_ARN}",
  "taskRoleArn": "${TASK_ROLE_ARN}",
  "containerDefinitions": [{
    "name": "backend",
    "image": "${ECR_BASE}/${PROJECT}-backend:${TAG}",
    "essential": true,
    "portMappings": [{"containerPort": 8000, "protocol": "tcp"}],
    "secrets": [
      {"name": "GHOST_DATABASE_URL", "valueFrom": "$(secret_ref GHOST_DATABASE_URL)"},
      {"name": "ENCLIVIA_API_KEY", "valueFrom": "$(secret_ref ENCLIVIA_API_KEY)"},
      {"name": "OPENAI_API_KEY", "valueFrom": "$(secret_ref OPENAI_API_KEY)"}
    ],
    "logConfiguration": {
      "logDriver": "awslogs",
      "options": {
        "awslogs-group": "/ecs/${PROJECT}-backend",
        "awslogs-region": "${AWS_REGION}",
        "awslogs-stream-prefix": "backend"
      }
    },
    "healthCheck": {
      "command": ["CMD-SHELL", "curl -f http://localhost:8000/health || exit 1"],
      "interval": 15, "timeout": 5, "retries": 3, "startPeriod": 20
    }
  }]
}
EOF
)

BACKEND_TD_ARN=$(echo "$BACKEND_TASK_DEF" | aws ecs register-task-definition \
  --cli-input-json file:///dev/stdin \
  --region "$AWS_REGION" \
  --query 'taskDefinition.taskDefinitionArn' --output text)
echo "  ✓ Registered: $BACKEND_TD_ARN"

# ── Register Frontend Task Definition ─────────────────────────────────────
echo "--- Registering frontend task definition ---"

FRONTEND_TASK_DEF=$(cat <<EOF
{
  "family": "${PROJECT}-frontend",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "executionRoleArn": "${EXEC_ROLE_ARN}",
  "taskRoleArn": "${TASK_ROLE_ARN}",
  "containerDefinitions": [{
    "name": "frontend",
    "image": "${ECR_BASE}/${PROJECT}-frontend:${TAG}",
    "essential": true,
    "portMappings": [{"containerPort": 3000, "protocol": "tcp"}],
    "environment": [
      {"name": "NODE_ENV", "value": "production"},
      {"name": "ENCLIVIA_BACKEND_URL", "value": "http://backend.${PROJECT}.local:8000"}
    ],
    "secrets": [
      {"name": "AWS_ACCESS_KEY_ID", "valueFrom": "$(secret_ref AWS_ACCESS_KEY_ID)"},
      {"name": "AWS_SECRET_ACCESS_KEY", "valueFrom": "$(secret_ref AWS_SECRET_ACCESS_KEY)"},
      {"name": "AWS_REGION", "valueFrom": "$(secret_ref AWS_REGION)"},
      {"name": "ENCLIVIA_API_KEY", "valueFrom": "$(secret_ref ENCLIVIA_API_KEY)"}
    ],
    "logConfiguration": {
      "logDriver": "awslogs",
      "options": {
        "awslogs-group": "/ecs/${PROJECT}-frontend",
        "awslogs-region": "${AWS_REGION}",
        "awslogs-stream-prefix": "frontend"
      }
    },
    "healthCheck": {
      "command": ["CMD-SHELL", "curl -f http://localhost:3000/ || exit 1"],
      "interval": 30, "timeout": 5, "retries": 3, "startPeriod": 15
    }
  }]
}
EOF
)

FRONTEND_TD_ARN=$(echo "$FRONTEND_TASK_DEF" | aws ecs register-task-definition \
  --cli-input-json file:///dev/stdin \
  --region "$AWS_REGION" \
  --query 'taskDefinition.taskDefinitionArn' --output text)
echo "  ✓ Registered: $FRONTEND_TD_ARN"

# ── Create/Update Backend Service ─────────────────────────────────────────
echo "--- Deploying backend service ---"

# Create Cloud Map service for backend discovery
BACKEND_DISCOVERY_ID=$(aws servicediscovery list-services --region "$AWS_REGION" \
  --query "Services[?Name=='backend'].Id" --output text 2>/dev/null || true)

if [ -z "$BACKEND_DISCOVERY_ID" ] || [ "$BACKEND_DISCOVERY_ID" = "None" ]; then
  BACKEND_DISCOVERY_ID=$(aws servicediscovery create-service \
    --name "backend" \
    --namespace-id "$NAMESPACE_ID" \
    --dns-config "NamespaceId=$NAMESPACE_ID,DnsRecords=[{Type=A,TTL=10}]" \
    --health-check-custom-config FailureThreshold=1 \
    --region "$AWS_REGION" \
    --query 'Service.Id' --output text)
  echo "  ✓ Created Cloud Map service 'backend' ($BACKEND_DISCOVERY_ID)"
fi

BACKEND_SVC_STATUS=$(aws ecs describe-services --cluster "$CLUSTER" --services "${PROJECT}-backend" \
  --region "$AWS_REGION" --query "services[?status=='ACTIVE'].serviceName" --output text 2>/dev/null || true)

if [ -n "$BACKEND_SVC_STATUS" ] && [ "$BACKEND_SVC_STATUS" != "None" ]; then
  aws ecs update-service \
    --cluster "$CLUSTER" \
    --service "${PROJECT}-backend" \
    --task-definition "$BACKEND_TD_ARN" \
    --force-new-deployment \
    --region "$AWS_REGION" --output text --query 'service.serviceName' >/dev/null
  echo "  ✓ Updated backend service"
else
  aws ecs create-service \
    --cluster "$CLUSTER" \
    --service-name "${PROJECT}-backend" \
    --task-definition "$BACKEND_TD_ARN" \
    --desired-count 1 \
    --launch-type FARGATE \
    --network-configuration "awsvpcConfiguration={subnets=$(echo $SUBNET_IDS | jq -c '.'),securityGroups=[\"$ECS_SG_ID\"],assignPublicIp=ENABLED}" \
    --service-registries "registryArn=arn:aws:servicediscovery:${AWS_REGION}:${AWS_ACCOUNT_ID}:service/${BACKEND_DISCOVERY_ID}" \
    --region "$AWS_REGION" --output text --query 'service.serviceName' >/dev/null
  echo "  ✓ Created backend service"
fi

# ── Create/Update Frontend Service ────────────────────────────────────────
echo "--- Deploying frontend service ---"

FRONTEND_SVC_STATUS=$(aws ecs describe-services --cluster "$CLUSTER" --services "${PROJECT}-frontend" \
  --region "$AWS_REGION" --query "services[?status=='ACTIVE'].serviceName" --output text 2>/dev/null || true)

if [ -n "$FRONTEND_SVC_STATUS" ] && [ "$FRONTEND_SVC_STATUS" != "None" ]; then
  aws ecs update-service \
    --cluster "$CLUSTER" \
    --service "${PROJECT}-frontend" \
    --task-definition "$FRONTEND_TD_ARN" \
    --force-new-deployment \
    --region "$AWS_REGION" --output text --query 'service.serviceName' >/dev/null
  echo "  ✓ Updated frontend service"
else
  aws ecs create-service \
    --cluster "$CLUSTER" \
    --service-name "${PROJECT}-frontend" \
    --task-definition "$FRONTEND_TD_ARN" \
    --desired-count 1 \
    --launch-type FARGATE \
    --network-configuration "awsvpcConfiguration={subnets=$(echo $SUBNET_IDS | jq -c '.'),securityGroups=[\"$ECS_SG_ID\"],assignPublicIp=ENABLED}" \
    --load-balancers "targetGroupArn=$TG_ARN,containerName=frontend,containerPort=3000" \
    --region "$AWS_REGION" --output text --query 'service.serviceName' >/dev/null
  echo "  ✓ Created frontend service"
fi

# ── Wait for stability ────────────────────────────────────────────────────
echo ""
echo "--- Waiting for services to stabilize ---"
aws ecs wait services-stable \
  --cluster "$CLUSTER" \
  --services "${PROJECT}-backend" "${PROJECT}-frontend" \
  --region "$AWS_REGION" 2>/dev/null && echo "  ✓ All services stable" || echo "  ⚠ Timeout waiting — check ECS console"

# ── Output ────────────────────────────────────────────────────────────────
ALB_DNS=$(aws elbv2 describe-load-balancers --names "${PROJECT}-alb" --region "$AWS_REGION" \
  --query "LoadBalancers[0].DNSName" --output text)

echo ""
echo "=== Deployment Complete ==="
echo ""
echo "Frontend URL: http://${ALB_DNS}"
echo ""
echo "Next: Add HTTPS with ACM cert + Route 53 for a custom domain"
