import { Router } from "express";
import { stripeWebhookMiddleware, handleStripeWebhook } from "./stripeWebhookHandlers.js";
import { authMiddleware } from "@/middleware/authMiddleware.js";
import bodyParser from "body-parser";

const webhookRouter = Router();

// For Stripe webhooks, we need raw body
webhookRouter.use('/stripe', bodyParser.raw({ type: 'application/json' }));

// Stripe webhook route - uses raw body for signature verification
webhookRouter.post('/stripe', authMiddleware, stripeWebhookMiddleware, handleStripeWebhook);

export { webhookRouter };
