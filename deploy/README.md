# ZeroApp Deployment Guide

Deploys ZeroApp (Next.js frontend + FastAPI backend) to AWS ECS Fargate.

## Architecture

```
Internet → ALB (HTTPS) → ECS Frontend (port 3000)
                              ↓ (service discovery)
                         ECS Backend (port 8000, internal only)
                              ↓
                         Ghost Postgres (managed, external)
```

## Prerequisites

- AWS CLI v2 (`aws configure` with admin-level credentials)
- Docker
- jq
- Ghost Postgres database created with connection string ready

## First-Time Setup

### 1. Provision AWS Infrastructure

```bash
chmod +x deploy/*.sh
./deploy/setup-aws.sh
```

Creates: ECR repos, ECS cluster, ALB, security groups, IAM roles, Secrets Manager, Cloud Map namespace.

### 2. Set Secrets

Create `deploy/secrets.json` (gitignored):

```json
{
  "GHOST_DATABASE_URL": "postgresql://...",
  "ENCLIVIA_API_KEY": "your-secret-key",
  "AWS_ACCESS_KEY_ID": "AKIA...",
  "AWS_SECRET_ACCESS_KEY": "...",
  "AWS_REGION": "us-east-1",
  "OPENAI_API_KEY": "sk-..."
}
```

Push to Secrets Manager:

```bash
aws secretsmanager put-secret-value \
  --secret-id zeroapp/prod \
  --secret-string file://deploy/secrets.json
```

Then delete `deploy/secrets.json`.

### 3. Build & Push Images

```bash
./deploy/push-images.sh
```

### 4. Deploy Services

```bash
./deploy/deploy-services.sh
```

After completion, the ALB DNS name is printed. Access the app at `http://<alb-dns>`.

## Adding HTTPS (Custom Domain)

### Request ACM Certificate

```bash
aws acm request-certificate \
  --domain-name enclivia.yourdomain.com \
  --validation-method DNS \
  --region us-east-1
```

Validate via DNS (add the CNAME record ACM gives you).

### Add HTTPS Listener

```bash
CERT_ARN="arn:aws:acm:us-east-1:...:certificate/..."
ALB_ARN=$(aws elbv2 describe-load-balancers --names zeroapp-alb --query "LoadBalancers[0].LoadBalancerArn" --output text)
TG_ARN=$(aws elbv2 describe-target-groups --names zeroapp-frontend-tg --query "TargetGroups[0].TargetGroupArn" --output text)

# HTTPS listener
aws elbv2 create-listener \
  --load-balancer-arn "$ALB_ARN" \
  --protocol HTTPS --port 443 \
  --certificates CertificateArn="$CERT_ARN" \
  --default-actions Type=forward,TargetGroupArn="$TG_ARN"

# Redirect HTTP → HTTPS
LISTENER_ARN=$(aws elbv2 describe-listeners --load-balancer-arn "$ALB_ARN" --query "Listeners[?Port==\`80\`].ListenerArn" --output text)
aws elbv2 modify-listener \
  --listener-arn "$LISTENER_ARN" \
  --default-actions 'Type=redirect,RedirectConfig={Protocol=HTTPS,Port=443,StatusCode=HTTP_301}'
```

### Route 53

```bash
aws route53 change-resource-record-sets --hosted-zone-id ZXXXXX --change-batch '{
  "Changes": [{
    "Action": "UPSERT",
    "ResourceRecordSet": {
      "Name": "enclivia.yourdomain.com",
      "Type": "A",
      "AliasTarget": {
        "HostedZoneId": "ALB_HOSTED_ZONE_ID",
        "DNSName": "ALB_DNS_NAME",
        "EvaluateTargetHealth": true
      }
    }
  }]
}'
```

## CI/CD (GitHub Actions)

The workflow at `.github/workflows/deploy.yml` auto-deploys on push to `main`.

### Required GitHub Secrets

| Secret | Description |
|--------|-------------|
| `AWS_ACCESS_KEY_ID` | IAM user with ECR + ECS permissions |
| `AWS_SECRET_ACCESS_KEY` | Corresponding secret key |

The workflow:
1. Detects which parts changed (frontend/backend)
2. Builds only changed images
3. Pushes to ECR
4. Updates ECS services (rolling deployment)

### Manual Deploy

Trigger via GitHub Actions → "Run workflow" button, or:

```bash
gh workflow run deploy.yml
```

## Updating

```bash
# Quick deploy after code changes
./deploy/push-images.sh
./deploy/deploy-services.sh

# Or just push to main and let CI/CD handle it
git push origin main
```

## Monitoring

```bash
# View logs
aws logs tail /ecs/zeroapp-frontend --follow
aws logs tail /ecs/zeroapp-backend --follow

# Check service status
aws ecs describe-services --cluster zeroapp-cluster \
  --services zeroapp-frontend zeroapp-backend \
  --query 'services[].{name:serviceName,status:status,running:runningCount,desired:desiredCount}'
```

## Cost Estimate

| Resource | ~Monthly |
|----------|----------|
| ECS Fargate (2 small tasks) | $20 |
| ALB | $18 |
| ECR | $1 |
| CloudWatch Logs | $2 |
| **Total** | **~$40** |

Ghost Postgres: free tier (100 compute hrs).
