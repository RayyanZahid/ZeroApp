#!/usr/bin/env bash
#
# Build and push Docker images to ECR
#
set -euo pipefail

PROJECT="zeroapp"
AWS_REGION="${AWS_REGION:-us-east-1}"
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
ECR_BASE="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"
TAG="${1:-latest}"

echo "=== Building & Pushing Images (tag: $TAG) ==="

# Login to ECR
aws ecr get-login-password --region "$AWS_REGION" | \
  docker login --username AWS --password-stdin "$ECR_BASE"

# Build frontend
echo "--- Building frontend ---"
docker build -t "${PROJECT}-frontend:${TAG}" -f Dockerfile .
docker tag "${PROJECT}-frontend:${TAG}" "${ECR_BASE}/${PROJECT}-frontend:${TAG}"
docker push "${ECR_BASE}/${PROJECT}-frontend:${TAG}"
echo "  ✓ Pushed ${PROJECT}-frontend:${TAG}"

# Build backend
echo "--- Building backend ---"
docker build -t "${PROJECT}-backend:${TAG}" -f backend/Dockerfile backend/
docker tag "${PROJECT}-backend:${TAG}" "${ECR_BASE}/${PROJECT}-backend:${TAG}"
docker push "${ECR_BASE}/${PROJECT}-backend:${TAG}"
echo "  ✓ Pushed ${PROJECT}-backend:${TAG}"

echo ""
echo "=== Done ==="
echo "Images pushed to ECR with tag: $TAG"
