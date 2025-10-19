import { Router } from "express";
import {
  handleCreatePaymentIntent,
  handleConfirmPayment,
  handleGetPayment,
  handleCancelPayment,
  handleCreateRefund,
  handleGetCustomerPaymentMethods,
  handleCreateSetupIntent,
  handleGetCustomerPayments,
} from "./paymentsController.js";
import { authMiddleware } from "@/middleware/authMiddleware.js";
import rateLimit from "express-rate-limit";

const paymentsRouter = Router();

// Rate limiting for payment operations
const paymentRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many payment requests from this IP, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const createPaymentRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes  
  max: 20, // Limit payment intent creation to 20 per 15 minutes
  message: {
    error: 'Too many payment creation requests, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiting and auth middleware to all routes
paymentsRouter.use(paymentRateLimit);
paymentsRouter.use(authMiddleware);

// Payment Intent routes
paymentsRouter.post("/payment-intents", createPaymentRateLimit, handleCreatePaymentIntent);
paymentsRouter.post("/payment-intents/:paymentIntentId/confirm", handleConfirmPayment);
paymentsRouter.get("/payment-intents/:paymentIntentId", handleGetPayment);
paymentsRouter.post("/payment-intents/:paymentIntentId/cancel", handleCancelPayment);

// Refund routes
paymentsRouter.post("/refunds", handleCreateRefund);

// Payment Methods routes
paymentsRouter.get("/customers/:customerId/payment-methods", handleGetCustomerPaymentMethods);
paymentsRouter.post("/setup-intents", handleCreateSetupIntent);

// Payment History routes
paymentsRouter.get("/customers/:customerId/payments", handleGetCustomerPayments);

export { paymentsRouter };
