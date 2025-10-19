import { Request, Response, NextFunction } from "express";
import { createStripeCli } from "@/external/stripe/utils.js";
import { Organization, AppEnv } from "@autumn/shared";
import { logger } from "@/external/logtail/logtailUtils.js";
import crypto from "crypto";
import RecaseError from "@/utils/errorUtils.js";
import { ErrCode } from "@/errors/errCodes.js";

export const stripeWebhookMiddleware = (req: Request & { org: Organization; env: AppEnv }, res: Response, next: NextFunction) => {
  // For webhook routes, we need raw body
  if (req.originalUrl.includes('/webhooks/stripe')) {
    const signature = req.get('stripe-signature');
    
    if (!signature) {
      logger.error('Missing Stripe webhook signature');
      return res.status(400).json({ error: 'Missing Stripe webhook signature' });
    }

    try {
      const stripe = createStripeCli({ org: req.org, env: req.env });
      const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
      
      if (!endpointSecret) {
        logger.error('Missing Stripe webhook secret');
        return res.status(500).json({ error: 'Webhook secret not configured' });
      }

      // Verify webhook signature
      const event = stripe.webhooks.constructEvent(req.body, signature, endpointSecret);
      
      // Attach the verified event to the request
      (req as any).stripeEvent = event;
      
      logger.info('Stripe webhook received and verified', { 
        eventType: event.type,
        eventId: event.id,
        orgId: req.org?.id 
      });
      
      next();
    } catch (error) {
      logger.error('Stripe webhook signature verification failed', { 
        error: error instanceof Error ? error.message : 'Unknown error',
        orgId: req.org?.id 
      });
      
      return res.status(400).json({ error: 'Invalid webhook signature' });
    }
  } else {
    next();
  }
};

export const handleStripeWebhook = async (req: Request & { stripeEvent: any; org: Organization }, res: Response) => {
  try {
    const event = req.stripeEvent;
    
    logger.info('Processing Stripe webhook', {
      eventType: event.type,
      eventId: event.id,
      orgId: req.org?.id
    });

    switch (event.type) {
      case 'payment_intent.succeeded':
        await handlePaymentSucceeded(event);
        break;
        
      case 'payment_intent.payment_failed':
        await handlePaymentFailed(event);
        break;
        
      case 'payment_method.attached':
        await handlePaymentMethodAttached(event);
        break;
        
      case 'customer.created':
        await handleCustomerCreated(event);
        break;
        
      case 'invoice.payment_succeeded':
        await handleInvoicePaymentSucceeded(event);
        break;
        
      case 'invoice.payment_failed':
        await handleInvoicePaymentFailed(event);
        break;
        
      default:
        logger.info('Unhandled webhook event type', { eventType: event.type });
        break;
    }

    res.json({ received: true });
  } catch (error) {
    logger.error('Error processing Stripe webhook', {
      error: error instanceof Error ? error.message : 'Unknown error',
      eventType: req.stripeEvent?.type,
      eventId: req.stripeEvent?.id,
      orgId: req.org?.id
    });
    
    res.status(500).json({ error: 'Webhook processing failed' });
  }
};

async function handlePaymentSucceeded(event: any) {
  const paymentIntent = event.data.object;
  
  logger.info('Payment succeeded', {
    paymentIntentId: paymentIntent.id,
    amount: paymentIntent.amount,
    currency: paymentIntent.currency,
    customerId: paymentIntent.customer,
  });

  // TODO: Update your database with payment success
  // - Mark order as paid
  // - Send confirmation email
  // - Update user's subscription status
  // - Grant access to purchased features
}

async function handlePaymentFailed(event: any) {
  const paymentIntent = event.data.object;
  
  logger.error('Payment failed', {
    paymentIntentId: paymentIntent.id,
    amount: paymentIntent.amount,
    currency: paymentIntent.currency,
    customerId: paymentIntent.customer,
    lastPaymentError: paymentIntent.last_payment_error,
  });

  // TODO: Handle payment failure
  // - Send notification email to customer
  // - Retry payment logic if applicable
  // - Update order status
}

async function handlePaymentMethodAttached(event: any) {
  const paymentMethod = event.data.object;
  
  logger.info('Payment method attached', {
    paymentMethodId: paymentMethod.id,
    customerId: paymentMethod.customer,
    type: paymentMethod.type,
  });

  // TODO: Handle new payment method
  // - Update customer's default payment method
  // - Trigger any necessary workflows
}

async function handleCustomerCreated(event: any) {
  const customer = event.data.object;
  
  logger.info('Customer created', {
    customerId: customer.id,
    email: customer.email,
  });

  // TODO: Handle new customer
  // - Sync with your user database
  // - Send welcome email
  // - Set up default preferences
}

async function handleInvoicePaymentSucceeded(event: any) {
  const invoice = event.data.object;
  
  logger.info('Invoice payment succeeded', {
    invoiceId: invoice.id,
    customerId: invoice.customer,
    amount: invoice.amount_paid,
    subscriptionId: invoice.subscription,
  });

  // TODO: Handle successful invoice payment
  // - Update subscription status
  // - Send receipt
  // - Grant or extend access
}

async function handleInvoicePaymentFailed(event: any) {
  const invoice = event.data.object;
  
  logger.error('Invoice payment failed', {
    invoiceId: invoice.id,
    customerId: invoice.customer,
    amount: invoice.amount_due,
    subscriptionId: invoice.subscription,
  });

  // TODO: Handle failed invoice payment
  // - Send dunning emails
  // - Implement grace period logic
  // - Suspend service if necessary
}
