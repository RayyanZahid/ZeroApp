#!/usr/bin/env bash
#
# ZeroApp — One-time AWS infrastructure setup
# Run this once to create all AWS resources needed for deployment.
#
# Prerequisites:
#   - AWS CLI v2 configured with credentials (aws configure)
#   - jq installed
#
# Usage:
#   chmod +x deploy/setup-aws.sh
#   ./deploy/setup-aws.sh
#
set -euo pipefail

# ── Configuration ─────────────────────────────────────────────────────────
PROJECT="zeroapp"
AWS_REGION="${AWS_REGION:-us-east-1}"
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)

echo "=== ZeroApp AWS Setup ==="
echo "Account: $AWS_ACCOUNT_ID"
echo "Region:  $AWS_REGION"
echo ""

# ── 1. ECR Repositories ──────────────────────────────────────────────────
echo "--- Creating ECR repositories ---"

for repo in "${PROJECT}-frontend" "${PROJECT}-backend"; do
  if aws ecr describe-repositories --repository-names "$repo" --region "$AWS_REGION" &>/dev/null; then
    echo "  ✓ ECR repo '$repo' already exists"
  else
    aws ecr create-repository \
      --repository-name "$repo" \
      --region "$AWS_REGION" \
      --image-scanning-configuration scanOnPush=true \
      --encryption-configuration encryptionType=AES256 \
      --output text --query 'repository.repositoryUri'
    echo "  ✓ Created ECR repo '$repo'"
  fi

  # Lifecycle policy: keep only last 10 images
  aws ecr put-lifecycle-policy \
    --repository-name "$repo" \
    --region "$AWS_REGION" \
    --lifecycle-policy-text '{
      "rules": [{
        "rulePriority": 1,
        "description": "Keep last 10 images",
        "selection": {
          "tagStatus": "any",
          "countType": "imageCountMoreThan",
          "countNumber": 10
        },
        "action": { "type": "expire" }
      }]
    }' &>/dev/null
done

# ── 2. CloudWatch Log Groups ─────────────────────────────────────────────
echo "--- Creating CloudWatch log groups ---"

for group in "/ecs/${PROJECT}-frontend" "/ecs/${PROJECT}-backend"; do
  if aws logs describe-log-groups --log-group-name-prefix "$group" --region "$AWS_REGION" \
      --query "logGroups[?logGroupName=='$group']" --output text | grep -q "$group"; then
    echo "  ✓ Log group '$group' already exists"
  else
    aws logs create-log-group --log-group-name "$group" --region "$AWS_REGION"
    aws logs put-retention-policy --log-group-name "$group" --retention-in-days 30 --region "$AWS_REGION"
    echo "  ✓ Created log group '$group' (30d retention)"
  fi
done

# ── 3. Secrets Manager ───────────────────────────────────────────────────
echo "--- Setting up Secrets Manager ---"

SECRET_NAME="${PROJECT}/prod"
if aws secretsmanager describe-secret --secret-id "$SECRET_NAME" --region "$AWS_REGION" &>/dev/null; then
  echo "  ✓ Secret '$SECRET_NAME' already exists"
  echo "  → Update it with: aws secretsmanager put-secret-value --secret-id $SECRET_NAME --secret-string '\$(cat deploy/secrets-template.json)'"
else
  echo "  Creating secret '$SECRET_NAME' with placeholder values..."
  aws secretsmanager create-secret \
    --name "$SECRET_NAME" \
    --region "$AWS_REGION" \
    --secret-string '{
      "GHOST_DATABASE_URL": "REPLACE_ME",
      "ENCLIVIA_API_KEY": "REPLACE_ME",
      "AWS_ACCESS_KEY_ID": "REPLACE_ME",
      "AWS_SECRET_ACCESS_KEY": "REPLACE_ME",
      "AWS_REGION": "us-east-1",
      "OPENAI_API_KEY": "REPLACE_ME"
    }' \
    --output text --query 'ARN'
  echo "  ✓ Created secret '$SECRET_NAME' — UPDATE VALUES BEFORE DEPLOYING"
fi

# ── 4. IAM Roles ─────────────────────────────────────────────────────────
echo "--- Creating IAM roles ---"

# ECS Task Execution Role (pulls images, reads secrets, writes logs)
EXEC_ROLE_NAME="${PROJECT}-ecs-execution"
if aws iam get-role --role-name "$EXEC_ROLE_NAME" &>/dev/null; then
  echo "  ✓ Execution role '$EXEC_ROLE_NAME' already exists"
else
  aws iam create-role \
    --role-name "$EXEC_ROLE_NAME" \
    --assume-role-policy-document '{
      "Version": "2012-10-17",
      "Statement": [{
        "Effect": "Allow",
        "Principal": { "Service": "ecs-tasks.amazonaws.com" },
        "Action": "sts:AssumeRole"
      }]
    }' --output text --query 'Role.Arn'

  aws iam attach-role-policy \
    --role-name "$EXEC_ROLE_NAME" \
    --policy-arn "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"

  # Inline policy for Secrets Manager access
  aws iam put-role-policy \
    --role-name "$EXEC_ROLE_NAME" \
    --policy-name "${PROJECT}-secrets-access" \
    --policy-document "{
      \"Version\": \"2012-10-17\",
      \"Statement\": [{
        \"Effect\": \"Allow\",
        \"Action\": [
          \"secretsmanager:GetSecretValue\"
        ],
        \"Resource\": \"arn:aws:secretsmanager:${AWS_REGION}:${AWS_ACCOUNT_ID}:secret:${PROJECT}/*\"
      }]
    }"
  echo "  ✓ Created execution role '$EXEC_ROLE_NAME'"
fi

# ECS Task Role (what the running container can do — Bedrock access)
TASK_ROLE_NAME="${PROJECT}-ecs-task"
if aws iam get-role --role-name "$TASK_ROLE_NAME" &>/dev/null; then
  echo "  ✓ Task role '$TASK_ROLE_NAME' already exists"
else
  aws iam create-role \
    --role-name "$TASK_ROLE_NAME" \
    --assume-role-policy-document '{
      "Version": "2012-10-17",
      "Statement": [{
        "Effect": "Allow",
        "Principal": { "Service": "ecs-tasks.amazonaws.com" },
        "Action": "sts:AssumeRole"
      }]
    }' --output text --query 'Role.Arn'

  # Bedrock access for LLM calls
  aws iam put-role-policy \
    --role-name "$TASK_ROLE_NAME" \
    --policy-name "${PROJECT}-bedrock-access" \
    --policy-document '{
      "Version": "2012-10-17",
      "Statement": [{
        "Effect": "Allow",
        "Action": [
          "bedrock:InvokeModel",
          "bedrock:InvokeModelWithResponseStream"
        ],
        "Resource": "arn:aws:bedrock:*::foundation-model/anthropic.*"
      }]
    }'
  echo "  ✓ Created task role '$TASK_ROLE_NAME'"
fi

# ── 5. ECS Cluster ───────────────────────────────────────────────────────
echo "--- Creating ECS cluster ---"

CLUSTER_NAME="${PROJECT}-cluster"
if aws ecs describe-clusters --clusters "$CLUSTER_NAME" --region "$AWS_REGION" \
    --query "clusters[?status=='ACTIVE'].clusterName" --output text | grep -q "$CLUSTER_NAME"; then
  echo "  ✓ ECS cluster '$CLUSTER_NAME' already exists"
else
  aws ecs create-cluster \
    --cluster-name "$CLUSTER_NAME" \
    --region "$AWS_REGION" \
    --capacity-providers FARGATE FARGATE_SPOT \
    --default-capacity-provider-strategy capacityProvider=FARGATE,weight=1 \
    --setting name=containerInsights,value=enabled \
    --output text --query 'cluster.clusterArn'
  echo "  ✓ Created ECS cluster '$CLUSTER_NAME'"
fi

# ── 6. Service Discovery (Cloud Map) ─────────────────────────────────────
echo "--- Setting up Service Discovery ---"

NAMESPACE_NAME="${PROJECT}.local"
NAMESPACE_ID=$(aws servicediscovery list-namespaces --region "$AWS_REGION" \
  --query "Namespaces[?Name=='$NAMESPACE_NAME'].Id" --output text)

if [ -n "$NAMESPACE_ID" ] && [ "$NAMESPACE_ID" != "None" ]; then
  echo "  ✓ Namespace '$NAMESPACE_NAME' already exists ($NAMESPACE_ID)"
else
  # Get default VPC
  VPC_ID=$(aws ec2 describe-vpcs --filters "Name=isDefault,Values=true" \
    --region "$AWS_REGION" --query "Vpcs[0].VpcId" --output text)

  NAMESPACE_ID=$(aws servicediscovery create-private-dns-namespace \
    --name "$NAMESPACE_NAME" \
    --vpc "$VPC_ID" \
    --region "$AWS_REGION" \
    --query 'OperationId' --output text)

  echo "  ✓ Creating namespace '$NAMESPACE_NAME' (operation: $NAMESPACE_ID)"
  echo "    Wait for it to complete before registering services."
fi

# ── 7. Security Groups ───────────────────────────────────────────────────
echo "--- Creating Security Groups ---"

VPC_ID=$(aws ec2 describe-vpcs --filters "Name=isDefault,Values=true" \
  --region "$AWS_REGION" --query "Vpcs[0].VpcId" --output text)

# ALB Security Group
ALB_SG_NAME="${PROJECT}-alb-sg"
ALB_SG_ID=$(aws ec2 describe-security-groups --filters "Name=group-name,Values=$ALB_SG_NAME" "Name=vpc-id,Values=$VPC_ID" \
  --region "$AWS_REGION" --query "SecurityGroups[0].GroupId" --output text 2>/dev/null)

if [ -n "$ALB_SG_ID" ] && [ "$ALB_SG_ID" != "None" ]; then
  echo "  ✓ ALB security group already exists ($ALB_SG_ID)"
else
  ALB_SG_ID=$(aws ec2 create-security-group \
    --group-name "$ALB_SG_NAME" \
    --description "ZeroApp ALB - public HTTP/HTTPS" \
    --vpc-id "$VPC_ID" \
    --region "$AWS_REGION" \
    --query 'GroupId' --output text)

  aws ec2 authorize-security-group-ingress --group-id "$ALB_SG_ID" --region "$AWS_REGION" \
    --protocol tcp --port 80 --cidr 0.0.0.0/0
  aws ec2 authorize-security-group-ingress --group-id "$ALB_SG_ID" --region "$AWS_REGION" \
    --protocol tcp --port 443 --cidr 0.0.0.0/0
  echo "  ✓ Created ALB security group ($ALB_SG_ID)"
fi

# ECS Tasks Security Group
ECS_SG_NAME="${PROJECT}-ecs-sg"
ECS_SG_ID=$(aws ec2 describe-security-groups --filters "Name=group-name,Values=$ECS_SG_NAME" "Name=vpc-id,Values=$VPC_ID" \
  --region "$AWS_REGION" --query "SecurityGroups[0].GroupId" --output text 2>/dev/null)

if [ -n "$ECS_SG_ID" ] && [ "$ECS_SG_ID" != "None" ]; then
  echo "  ✓ ECS security group already exists ($ECS_SG_ID)"
else
  ECS_SG_ID=$(aws ec2 create-security-group \
    --group-name "$ECS_SG_NAME" \
    --description "ZeroApp ECS tasks" \
    --vpc-id "$VPC_ID" \
    --region "$AWS_REGION" \
    --query 'GroupId' --output text)

  # Allow ALB → frontend (port 3000)
  aws ec2 authorize-security-group-ingress --group-id "$ECS_SG_ID" --region "$AWS_REGION" \
    --protocol tcp --port 3000 --source-group "$ALB_SG_ID"

  # Allow frontend → backend (port 8000) within same SG
  aws ec2 authorize-security-group-ingress --group-id "$ECS_SG_ID" --region "$AWS_REGION" \
    --protocol tcp --port 8000 --source-group "$ECS_SG_ID"

  # Allow all outbound (for Ghost Postgres, Bedrock, etc.)
  echo "  ✓ Created ECS security group ($ECS_SG_ID)"
fi

# ── 8. Application Load Balancer ──────────────────────────────────────────
echo "--- Creating ALB ---"

ALB_NAME="${PROJECT}-alb"
ALB_ARN=$(aws elbv2 describe-load-balancers --names "$ALB_NAME" --region "$AWS_REGION" \
  --query "LoadBalancers[0].LoadBalancerArn" --output text 2>/dev/null || true)

if [ -n "$ALB_ARN" ] && [ "$ALB_ARN" != "None" ]; then
  echo "  ✓ ALB '$ALB_NAME' already exists"
else
  # Get default subnets
  SUBNET_IDS=$(aws ec2 describe-subnets --filters "Name=vpc-id,Values=$VPC_ID" "Name=default-for-az,Values=true" \
    --region "$AWS_REGION" --query "Subnets[].SubnetId" --output text | tr '\t' ',')

  ALB_ARN=$(aws elbv2 create-load-balancer \
    --name "$ALB_NAME" \
    --subnets $(echo "$SUBNET_IDS" | tr ',' ' ') \
    --security-groups "$ALB_SG_ID" \
    --region "$AWS_REGION" \
    --query 'LoadBalancers[0].LoadBalancerArn' --output text)
  echo "  ✓ Created ALB ($ALB_ARN)"
fi

# Target Group for frontend
TG_NAME="${PROJECT}-frontend-tg"
TG_ARN=$(aws elbv2 describe-target-groups --names "$TG_NAME" --region "$AWS_REGION" \
  --query "TargetGroups[0].TargetGroupArn" --output text 2>/dev/null || true)

if [ -n "$TG_ARN" ] && [ "$TG_ARN" != "None" ]; then
  echo "  ✓ Target group '$TG_NAME' already exists"
else
  TG_ARN=$(aws elbv2 create-target-group \
    --name "$TG_NAME" \
    --protocol HTTP \
    --port 3000 \
    --vpc-id "$VPC_ID" \
    --target-type ip \
    --health-check-path "/" \
    --health-check-interval-seconds 30 \
    --healthy-threshold-count 2 \
    --unhealthy-threshold-count 3 \
    --region "$AWS_REGION" \
    --query 'TargetGroups[0].TargetGroupArn' --output text)
  echo "  ✓ Created target group ($TG_ARN)"
fi

# HTTP listener (upgrade to HTTPS after adding ACM cert)
LISTENER_ARN=$(aws elbv2 describe-listeners --load-balancer-arn "$ALB_ARN" --region "$AWS_REGION" \
  --query "Listeners[?Port==\`80\`].ListenerArn" --output text 2>/dev/null || true)

if [ -n "$LISTENER_ARN" ] && [ "$LISTENER_ARN" != "None" ]; then
  echo "  ✓ HTTP listener already exists"
else
  aws elbv2 create-listener \
    --load-balancer-arn "$ALB_ARN" \
    --protocol HTTP \
    --port 80 \
    --default-actions Type=forward,TargetGroupArn="$TG_ARN" \
    --region "$AWS_REGION" --output text --query 'Listeners[0].ListenerArn'
  echo "  ✓ Created HTTP listener → frontend target group"
fi

# ── Summary ──────────────────────────────────────────────────────────────
echo ""
echo "=== Setup Complete ==="
echo ""
echo "Resources created:"
echo "  ECR:       ${PROJECT}-frontend, ${PROJECT}-backend"
echo "  ECS:       ${CLUSTER_NAME}"
echo "  IAM:       ${EXEC_ROLE_NAME}, ${TASK_ROLE_NAME}"
echo "  Logs:      /ecs/${PROJECT}-frontend, /ecs/${PROJECT}-backend"
echo "  Secret:    ${SECRET_NAME}"
echo "  Namespace: ${NAMESPACE_NAME}"
echo "  ALB:       ${ALB_NAME}"
echo "  SGs:       ${ALB_SG_NAME}, ${ECS_SG_NAME}"
echo ""
echo "NEXT STEPS:"
echo "  1. Update secrets:  aws secretsmanager put-secret-value --secret-id ${SECRET_NAME} --secret-string file://deploy/secrets.json"
echo "  2. Build & push:    ./deploy/push-images.sh"
echo "  3. Deploy services: ./deploy/deploy-services.sh"
echo "  4. Add HTTPS:       Request ACM cert, add HTTPS listener to ALB"
echo ""
