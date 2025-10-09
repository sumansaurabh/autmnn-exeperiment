import express, { Router } from "express";

import { stripeWebhookRouter } from "../stripe/stripeWebhooks.js";
import { razorpayWebhookRouter } from "../razorpay/razorpayWebhooks.js";
import { autumnWebhookRouter } from "../autumn/autumnWebhookRouter.js";

const webhooksRouter: Router = express.Router();

webhooksRouter.use("/stripe", stripeWebhookRouter);

webhooksRouter.use("/razorpay", razorpayWebhookRouter);

webhooksRouter.use("/autumn", autumnWebhookRouter);

export default webhooksRouter;
