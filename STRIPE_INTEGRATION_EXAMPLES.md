# Stripe Payment Gateway Integration - Example Usage

## Overview

This document provides examples of how to use the newly implemented Stripe payment gateway integration.

## API Endpoints

### Create Payment Intent
```bash
POST /payments/payment-intents
Content-Type: application/json
Authorization: Bearer <your-auth-token>

{
  "amount": 2000,
  "currency": "usd",
  "description": "Product purchase",
  "customerId": "cus_example123",
  "metadata": {
    "order_id": "order_123",
    "product_id": "prod_456"
  }
}
```

### Confirm Payment
```bash
POST /payments/payment-intents/pi_example123/confirm
Content-Type: application/json
Authorization: Bearer <your-auth-token>

{
  "paymentIntentId": "pi_example123",
  "paymentMethodId": "pm_card_visa"
}
```

### Get Payment Status
```bash
GET /payments/payment-intents/pi_example123
Authorization: Bearer <your-auth-token>
```

### Create Refund
```bash
POST /payments/refunds
Content-Type: application/json
Authorization: Bearer <your-auth-token>

{
  "paymentIntentId": "pi_example123",
  "amount": 1000,
  "reason": "requested_by_customer"
}
```

### Get Customer Payment Methods
```bash
GET /payments/customers/cus_example123/payment-methods
Authorization: Bearer <your-auth-token>
```

### Create Setup Intent (for saving payment methods)
```bash
POST /payments/setup-intents
Content-Type: application/json
Authorization: Bearer <your-auth-token>

{
  "customerId": "cus_example123",
  "paymentMethodTypes": ["card"]
}
```

## Frontend Integration

### Create Payment Intent and Collect Payment

```javascript
// Create payment intent
const response = await fetch('/payments/payment-intents', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${authToken}`
  },
  body: JSON.stringify({
    amount: 2000, // $20.00 in cents
    currency: 'usd',
    description: 'Product purchase'
  })
});

const { client_secret } = await response.json();

// Use Stripe.js to confirm payment
const stripe = Stripe('pk_test_your_publishable_key');

const { error, paymentIntent } = await stripe.confirmCardPayment(client_secret, {
  payment_method: {
    card: cardElement,
    billing_details: {
      name: 'Customer Name',
      email: 'customer@example.com'
    }
  }
});

if (error) {
  console.error('Payment failed:', error);
} else if (paymentIntent.status === 'succeeded') {
  console.log('Payment succeeded!');
}
```

### Save Payment Method for Future Use

```javascript
// Create setup intent
const response = await fetch('/payments/setup-intents', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${authToken}`
  },
  body: JSON.stringify({
    customerId: 'cus_example123'
  })
});

const { client_secret } = await response.json();

// Confirm setup intent with Stripe.js
const { error, setupIntent } = await stripe.confirmCardSetup(client_secret, {
  payment_method: {
    card: cardElement,
    billing_details: {
      name: 'Customer Name'
    }
  }
});

if (error) {
  console.error('Setup failed:', error);
} else if (setupIntent.status === 'succeeded') {
  console.log('Payment method saved!');
}
```

## Webhook Handling

Webhooks are automatically handled at `/webhooks/payments/stripe`. The system processes the following events:

- `payment_intent.succeeded`
- `payment_intent.payment_failed`
- `payment_method.attached`
- `customer.created`
- `invoice.payment_succeeded`
- `invoice.payment_failed`

### Configure Webhook Endpoint in Stripe Dashboard

1. Go to Stripe Dashboard > Developers > Webhooks
2. Add endpoint: `https://yourdomain.com/webhooks/payments/stripe`
3. Select events to send
4. Copy the webhook signing secret to your environment variables

## Environment Variables

Add these to your `.env` file:

```bash
# Stripe Webhook Secret (get this from Stripe Dashboard)
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here
```

## Database Schema

The integration includes these new tables:

- `payments` - Stores payment intent records
- `refunds` - Stores refund records
- `payment_methods` - Stores customer payment methods
- `webhook_events` - Tracks processed webhook events

## Error Handling

All endpoints include comprehensive error handling with proper HTTP status codes:

- `400` - Bad Request (validation errors)
- `404` - Not Found (payment intent not found)
- `500` - Internal Server Error

Errors are logged using the application's logging system for debugging.

## Rate Limiting

The payment endpoints include rate limiting:

- General payment operations: 100 requests per 15 minutes
- Payment intent creation: 20 requests per 15 minutes

## Security Features

- Webhook signature verification
- Rate limiting
- Request validation with Zod schemas
- Proper error handling without sensitive data exposure
- Authentication middleware on all routes
