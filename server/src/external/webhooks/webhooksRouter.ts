import express, { Router } from "express";

import { stripeWebhookRouter } from "../stripe/stripeWebhooks.js";
import { autumnWebhookRouter } from "../autumn/autumnWebhookRouter.js";
import { webhookRouter as paymentsWebhookRouter } from "../../internal/payments/webhookRouter.js";

const webhooksRouter: Router = express.Router();

webhooksRouter.use("/stripe", stripeWebhookRouter);
webhooksRouter.use("/payments", paymentsWebhookRouter);

webhooksRouter.use("/autumn", autumnWebhookRouter);

export default webhooksRouter;
