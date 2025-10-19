# Stripe Payment Gateway Implementation Guide

## Quick Start

The Autumn project **already includes a complete Stripe payment gateway**. Here's how to use it:

### 1. Environment Setup

```bash
# Clone and install
git clone <repository>
cd autumn
bun install

# Run setup script
bun setup

# Generate database tables
bun db:generate && bun db:migrate

# Start the application
docker compose -f docker-compose.unix.yml up  # Mac/Linux
# OR
docker compose -f docker-compose.dev.yml up   # Windows
```

### 2. Connect Your Stripe Account

1. Visit `http://localhost:3000` 
2. Sign in (OTP will appear in console)
3. Navigate to Settings → Stripe
4. Add your Stripe API keys:
   - Test Secret Key (for sandbox)
   - Live Secret Key (for production)
5. Configure webhook endpoint

### 3. Create Products and Pricing

Through the dashboard, create:
- **Products**: Your service tiers (Free, Pro, Enterprise)
- **Features**: Individual capabilities (API calls, storage, etc.)
- **Pricing Models**: How customers are charged

## Available Payment Models

### Subscription Models
```typescript
// Monthly/Annual subscriptions
const subscriptionProduct = {
  name: "Pro Plan",
  billing_interval: "month", // or "year"
  price: 2900, // $29.00
};
```

### Usage-Based Pricing
```typescript
// Track usage and charge overages
await track({
  featureId: "api_calls",
  value: 100, // 100 API calls used
});
```

### Credit Systems
```typescript
// Customers buy credits, features consume them
const creditPurchase = {
  product_type: "credits",
  amount: 5000, // $50.00 worth of credits
};
```

### Seat-Based Billing
```typescript
// Charge per user/seat
const seatBasedProduct = {
  name: "Team Plan",
  price_per_seat: 1500, // $15.00 per user
  minimum_seats: 3,
};
```

## Frontend Integration

### React Hook Usage
```tsx
import { useAutumn } from '@autumn/react';

function UpgradeButton() {
  const { attach, check, track } = useAutumn();
  
  // Check if user has access to a feature
  const { data: accessData } = await check({ 
    featureId: "advanced_analytics" 
  });
  
  // Purchase/upgrade flow
  const handleUpgrade = async () => {
    await attach({ 
      productId: "pro_plan",
      customerId: "cus_123" // optional, auto-detected if authenticated
    });
  };
  
  // Track feature usage
  const handleFeatureUse = async () => {
    await track({
      featureId: "ai_tokens",
      value: 1000, // tokens consumed
    });
  };
  
  return (
    <div>
      {!accessData?.allowed && (
        <button onClick={handleUpgrade}>
          Upgrade to Pro
        </button>
      )}
    </div>
  );
}
```

## Backend API Usage

### REST API Examples

```bash
# Check customer entitlements
curl -X POST "http://localhost:8080/v1/check" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "customer_id": "cus_123",
    "feature_id": "advanced_analytics"
  }'

# Create purchase/upgrade
curl -X POST "http://localhost:8080/v1/attach" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "customer_id": "cus_123",
    "product_id": "pro_plan"
  }'

# Track usage
curl -X POST "http://localhost:8080/v1/track" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "customer_id": "cus_123",
    "feature_id": "api_calls",
    "value": 50
  }'
```

### Node.js SDK
```typescript
import { AutumnSDK } from '@autumn/node-sdk';

const autumn = new AutumnSDK({
  apiKey: 'your_api_key',
  baseUrl: 'http://localhost:8080'
});

// Check entitlements
const entitlement = await autumn.check({
  customerId: 'cus_123',
  featureId: 'premium_features'
});

// Create subscription
const subscription = await autumn.attach({
  customerId: 'cus_123',
  productId: 'pro_plan'
});
```

## Webhook Handling

Webhooks are **automatically handled** by the system. The following Stripe events are processed:

- `checkout.session.completed` - Successful payments
- `customer.subscription.*` - Subscription lifecycle
- `invoice.*` - Invoice processing
- `customer.discount.deleted` - Discount changes

### Custom Webhook Processing
```typescript
// server/src/external/stripe/webhookHandlers/customHandler.ts
export const handleCustomEvent = async ({
  req,
  db,
  org,
  data,
  env,
  logger
}: WebhookHandlerParams) => {
  // Your custom logic here
  logger.info('Processing custom Stripe event', { data });
  
  // Update database, send notifications, etc.
};
```

## Advanced Configuration

### Custom Pricing Models
```typescript
// Complex tiered pricing
const tieredPricing = {
  usage_tiers: [
    { from: 0, to: 1000, amount: 0 },     // Free tier
    { from: 1001, to: 5000, amount: 5 },  // $0.05 per unit
    { from: 5001, to: -1, amount: 3 }     // $0.03 per unit (unlimited)
  ],
  billing_units: 100 // Charge per 100 units
};
```

### Multi-Organization Support
```typescript
// Each organization has isolated Stripe configuration
const orgStripeConfig = {
  organization_id: "org_123",
  test_api_key: "sk_test_...",
  live_api_key: "sk_live_...",
  webhook_secret: "whsec_..."
};
```

## Testing

### Test Mode
All operations support Stripe's test mode:
```typescript
// Set environment header for test mode
headers: {
  'app_env': 'sandbox'  // or 'production'
}
```

### Mock Webhooks
```bash
# Use Stripe CLI to forward webhooks locally
stripe listen --forward-to localhost:8080/webhooks/your_org_id/sandbox
```

## Security Features

- **API Key Encryption**: All Stripe keys are encrypted at rest
- **Webhook Validation**: All webhooks are cryptographically verified
- **Organization Isolation**: Complete data separation between organizations
- **Rate Limiting**: Built-in API rate limiting
- **Audit Logging**: Comprehensive request and event logging

## Monitoring and Analytics

### Built-in Analytics
- Revenue tracking
- Usage patterns
- Customer lifecycle metrics
- Churn analysis

### External Integrations
- **Axiom**: Structured logging
- **PostHog**: Product analytics
- **Sentry**: Error monitoring
- **ClickHouse**: Usage data warehousing

## Troubleshooting

### Common Issues

1. **Webhook Signature Validation Fails**
   ```bash
   # Check webhook secret in organization settings
   # Ensure localtunnel is configured properly
   ```

2. **API Key Invalid**
   ```bash
   # Verify keys are correctly encrypted and stored
   # Check environment (sandbox vs production)
   ```

3. **Customer Not Found**
   ```bash
   # Ensure customer exists in both your app and Stripe
   # Check organization context
   ```

### Debug Mode
```bash
NODE_ENV=development bun run dev
# Enables detailed logging and error traces
```

## Migration from Existing Stripe Integration

If you have an existing Stripe integration:

1. **Data Migration**: Use built-in migration tools to import existing customers/subscriptions
2. **API Transition**: Replace direct Stripe calls with Autumn's simplified API
3. **Webhook Updates**: Update webhook endpoints to use Autumn's handlers
4. **Frontend Updates**: Replace complex billing logic with simple `attach`/`check`/`track` calls

## Support

- **Documentation**: [https://docs.useautumn.com](https://docs.useautumn.com)
- **Discord**: [Join Community](https://discord.gg/53emPtY9tA)
- **Email**: hey@useautumn.com

## Conclusion

The Stripe payment gateway in Autumn provides a complete billing infrastructure that eliminates the complexity of direct Stripe integration while supporting any pricing model your business needs. The three-function API (`attach`, `check`, `track`) handles all billing scenarios, from simple subscriptions to complex usage-based pricing.
