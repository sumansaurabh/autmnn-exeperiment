import { Request, Response } from "express";
import { PaymentService, PaymentIntentRequest, PaymentConfirmRequest, RefundRequest } from "./PaymentService.js";
import { Organization, AppEnv } from "@autumn/shared";
import { logger } from "@/external/logtail/logtailUtils.js";
import { z } from "zod";

// Validation schemas
const createPaymentIntentSchema = z.object({
  amount: z.number().positive(),
  currency: z.string().min(3).max(3),
  customerId: z.string().optional(),
  description: z.string().optional(),
  metadata: z.record(z.string()).optional(),
  paymentMethodTypes: z.array(z.string()).optional(),
});

const confirmPaymentSchema = z.object({
  paymentIntentId: z.string(),
  paymentMethodId: z.string(),
});

const refundSchema = z.object({
  paymentIntentId: z.string().optional(),
  chargeId: z.string().optional(),
  amount: z.number().positive().optional(),
  reason: z.enum(['duplicate', 'fraudulent', 'requested_by_customer']).optional(),
});

export const handleCreatePaymentIntent = async (req: Request & { org: Organization; env: AppEnv }, res: Response) => {
  try {
    const validatedData = createPaymentIntentSchema.parse(req.body);
    
    const paymentService = new PaymentService(req.org, req.env);
    const paymentIntent = await paymentService.createPaymentIntent(validatedData);
    
    logger.info('Payment intent created', { 
      paymentIntentId: paymentIntent.id,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      orgId: req.org.id 
    });
    
    res.json({
      id: paymentIntent.id,
      client_secret: paymentIntent.client_secret,
      status: paymentIntent.status,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
    });
  } catch (error) {
    logger.error('Failed to create payment intent', { error, orgId: req.org?.id });
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.errors,
      });
    }
    
    res.status(500).json({
      error: 'Failed to create payment intent',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export const handleConfirmPayment = async (req: Request & { org: Organization; env: AppEnv }, res: Response) => {
  try {
    const validatedData = confirmPaymentSchema.parse(req.body);
    
    const paymentService = new PaymentService(req.org, req.env);
    const paymentIntent = await paymentService.confirmPaymentIntent(validatedData);
    
    logger.info('Payment confirmed', {
      paymentIntentId: paymentIntent.id,
      status: paymentIntent.status,
      orgId: req.org.id
    });
    
    res.json({
      id: paymentIntent.id,
      status: paymentIntent.status,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
    });
  } catch (error) {
    logger.error('Failed to confirm payment', { error, orgId: req.org?.id });
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.errors,
      });
    }
    
    res.status(500).json({
      error: 'Failed to confirm payment',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export const handleGetPayment = async (req: Request & { org: Organization; env: AppEnv }, res: Response) => {
  try {
    const { paymentIntentId } = req.params;
    
    if (!paymentIntentId) {
      return res.status(400).json({ error: 'Payment intent ID is required' });
    }
    
    const paymentService = new PaymentService(req.org, req.env);
    const paymentIntent = await paymentService.getPaymentIntent(paymentIntentId);
    
    res.json({
      id: paymentIntent.id,
      status: paymentIntent.status,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      description: paymentIntent.description,
      metadata: paymentIntent.metadata,
      created: paymentIntent.created,
    });
  } catch (error) {
    logger.error('Failed to get payment intent', { error, paymentIntentId: req.params.paymentIntentId, orgId: req.org?.id });
    
    res.status(500).json({
      error: 'Failed to retrieve payment intent',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export const handleCancelPayment = async (req: Request & { org: Organization; env: AppEnv }, res: Response) => {
  try {
    const { paymentIntentId } = req.params;
    
    if (!paymentIntentId) {
      return res.status(400).json({ error: 'Payment intent ID is required' });
    }
    
    const paymentService = new PaymentService(req.org, req.env);
    const paymentIntent = await paymentService.cancelPaymentIntent(paymentIntentId);
    
    logger.info('Payment intent cancelled', {
      paymentIntentId: paymentIntent.id,
      orgId: req.org.id
    });
    
    res.json({
      id: paymentIntent.id,
      status: paymentIntent.status,
      cancellation_reason: paymentIntent.cancellation_reason,
    });
  } catch (error) {
    logger.error('Failed to cancel payment intent', { error, paymentIntentId: req.params.paymentIntentId, orgId: req.org?.id });
    
    res.status(500).json({
      error: 'Failed to cancel payment intent',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export const handleCreateRefund = async (req: Request & { org: Organization; env: AppEnv }, res: Response) => {
  try {
    const validatedData = refundSchema.parse(req.body);
    
    const paymentService = new PaymentService(req.org, req.env);
    const refund = await paymentService.createRefund(validatedData);
    
    logger.info('Refund created', {
      refundId: refund.id,
      amount: refund.amount,
      status: refund.status,
      orgId: req.org.id
    });
    
    res.json({
      id: refund.id,
      amount: refund.amount,
      status: refund.status,
      reason: refund.reason,
      created: refund.created,
    });
  } catch (error) {
    logger.error('Failed to create refund', { error, orgId: req.org?.id });
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.errors,
      });
    }
    
    res.status(500).json({
      error: 'Failed to create refund',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export const handleGetCustomerPaymentMethods = async (req: Request & { org: Organization; env: AppEnv }, res: Response) => {
  try {
    const { customerId } = req.params;
    const { type } = req.query;
    
    if (!customerId) {
      return res.status(400).json({ error: 'Customer ID is required' });
    }
    
    const paymentService = new PaymentService(req.org, req.env);
    const paymentMethods = await paymentService.getCustomerPaymentMethods(customerId, type as string);
    
    res.json({
      paymentMethods: paymentMethods.map(pm => ({
        id: pm.id,
        type: pm.type,
        card: pm.card ? {
          brand: pm.card.brand,
          last4: pm.card.last4,
          exp_month: pm.card.exp_month,
          exp_year: pm.card.exp_year,
        } : undefined,
        created: pm.created,
      })),
    });
  } catch (error) {
    logger.error('Failed to get customer payment methods', { error, customerId: req.params.customerId, orgId: req.org?.id });
    
    res.status(500).json({
      error: 'Failed to retrieve payment methods',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export const handleCreateSetupIntent = async (req: Request & { org: Organization; env: AppEnv }, res: Response) => {
  try {
    const { customerId } = req.body;
    const { paymentMethodTypes } = req.body;
    
    if (!customerId) {
      return res.status(400).json({ error: 'Customer ID is required' });
    }
    
    const paymentService = new PaymentService(req.org, req.env);
    const setupIntent = await paymentService.createSetupIntent(customerId, paymentMethodTypes);
    
    logger.info('Setup intent created', {
      setupIntentId: setupIntent.id,
      customerId,
      orgId: req.org.id
    });
    
    res.json({
      id: setupIntent.id,
      client_secret: setupIntent.client_secret,
      status: setupIntent.status,
    });
  } catch (error) {
    logger.error('Failed to create setup intent', { error, orgId: req.org?.id });
    
    res.status(500).json({
      error: 'Failed to create setup intent',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export const handleGetCustomerPayments = async (req: Request & { org: Organization; env: AppEnv }, res: Response) => {
  try {
    const { customerId } = req.params;
    const { limit } = req.query;
    
    if (!customerId) {
      return res.status(400).json({ error: 'Customer ID is required' });
    }
    
    const paymentService = new PaymentService(req.org, req.env);
    const payments = await paymentService.getCustomerPayments(customerId, limit ? parseInt(limit as string) : undefined);
    
    res.json({
      payments: payments.map(p => ({
        id: p.id,
        amount: p.amount,
        currency: p.currency,
        status: p.status,
        description: p.description,
        created: p.created,
        metadata: p.metadata,
      })),
    });
  } catch (error) {
    logger.error('Failed to get customer payments', { error, customerId: req.params.customerId, orgId: req.org?.id });
    
    res.status(500).json({
      error: 'Failed to retrieve payment history',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
