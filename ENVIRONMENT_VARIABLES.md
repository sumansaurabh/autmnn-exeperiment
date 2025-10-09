# Environment Variables

This document outlines the required environment variables for the application.

## Stripe Configuration

### Required Variables
- `STRIPE_WEBHOOK_SECRET` - Webhook secret for Stripe events
- `STRIPE_API_KEY` - Stripe API key (test or live)

### Setup
1. Go to your [Stripe Dashboard](https://dashboard.stripe.com/apikeys)
2. Copy your API keys
3. Set up webhooks in your Stripe dashboard
4. Add the webhook secret to your environment

## Razorpay Configuration

### Required Variables
- `RAZORPAY_KEY_ID` - Razorpay Key ID (test or live)
- `RAZORPAY_KEY_SECRET` - Razorpay Key Secret (test or live)
- `RAZORPAY_WEBHOOK_SECRET` - Webhook secret for Razorpay events

### Setup
1. Go to your [Razorpay Dashboard](https://dashboard.razorpay.com/app/keys)
2. Copy your API keys (Key ID and Key Secret)
3. Set up webhooks in your Razorpay dashboard pointing to `/webhooks/razorpay/{orgId}/{env}`
4. Add the webhook secret to your environment

## Cashfree Configuration

### Required Variables
- `CASHFREE_APP_ID` - Cashfree App ID (test or live)
- `CASHFREE_SECRET_KEY` - Cashfree Secret Key (test or live)
- `CASHFREE_WEBHOOK_SECRET` - Webhook secret for Cashfree events

### Setup
1. Go to your [Cashfree Merchant Dashboard](https://merchant.cashfree.com/merchant/pg/app)
2. Copy your App ID and Secret Key
3. Set up webhooks in your Cashfree dashboard pointing to `/webhooks/cashfree/{orgId}/{env}`
4. Note the webhook secret from your dashboard and add it to your environment as `CASHFREE_WEBHOOK_SECRET`

## Webhook URLs

### Development
- Stripe: `http://localhost:3000/webhooks/stripe/{orgId}/{env}`
- Razorpay: `http://localhost:3000/webhooks/razorpay/{orgId}/{env}`
- Cashfree: `http://localhost:3000/webhooks/cashfree/{orgId}/{env}`

### Production
- Stripe: `https://your-domain.com/webhooks/stripe/{orgId}/{env}`
- Razorpay: `https://your-domain.com/webhooks/razorpay/{orgId}/{env}`
- Cashfree: `https://your-domain.com/webhooks/cashfree/{orgId}/{env}`

## Additional Configuration

Make sure to set the following environment variables:

```bash
# Base configuration
NODE_ENV=development|production
WEBHOOK_URL=https://your-domain.com

# Database
DATABASE_URL=your-database-url

# Payment Gateways
STRIPE_API_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=your-razorpay-key-secret
RAZORPAY_WEBHOOK_SECRET=your-razorpay-webhook-secret

CASHFREE_APP_ID=CF12345678901234567890
CASHFREE_SECRET_KEY=your-cashfree-secret-key
CASHFREE_WEBHOOK_SECRET=your-cashfree-webhook-secret
```

## Testing

For testing webhooks locally, you can use tools like:
- [ngrok](https://ngrok.com/) to expose your local server
- [Stripe CLI](https://stripe.com/docs/stripe-cli) for Stripe webhook testing
- [Razorpay CLI](https://razorpay.com/docs/webhooks/test/) for Razorpay webhook testing
- [Cashfree Webhook Testing](https://docs.cashfree.com/docs/webhooks) for Cashfree webhook testing
