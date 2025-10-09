import { routeHandler } from "@/utils/routerUtils.js";
import RecaseError from "@/utils/errorUtils.js";
import { encryptData } from "@/utils/encryptUtils.js";
import { ErrCode } from "@/errors/errCodes.js";
import { checkPaypalKeyValid, createPaypalWebhook } from "@/external/paypal/paypalOnboardingUtils.js";
import { OrgService } from "../OrgService.js";
import { AppEnv } from "@autumn/shared";
import { clearOrgCache } from "../orgUtils/clearOrgCache.js";
import { z } from "zod";

export const connectPaypal = async ({
  orgId,
  clientId,
  clientSecret,
  env,
}: {
  orgId: string;
  clientId: string;
  clientSecret: string;
  env: AppEnv;
}) => {
  const isTest = env === AppEnv.Sandbox;

  // 1. Check if keys are valid
  await checkPaypalKeyValid(clientId, clientSecret, isTest);

  // 2. Create webhook endpoint
  let webhook = await createPaypalWebhook(clientId, clientSecret, isTest, orgId, env);

  // 3. Return encrypted keys
  if (env === AppEnv.Sandbox) {
    return {
      test_client_id: encryptData(clientId),
      test_client_secret: encryptData(clientSecret),
      test_webhook_id: encryptData(webhook.id),
      env,
    };
  } else {
    return {
      live_client_id: encryptData(clientId),
      live_client_secret: encryptData(clientSecret),
      live_webhook_id: encryptData(webhook.id),
      env,
    };
  }
};

const connectPaypalBody = z.object({
  client_id: z.string().optional(),
  client_secret: z.string().optional(),
});

export const handleConnectPaypal = async (req: any, res: any) =>
  routeHandler({
    req,
    res,
    action: "connect paypal",

    handler: async (req: any, res: any) => {
      // 1. Get body
      const { client_id, client_secret } = connectPaypalBody.parse(req.body);

      if (!client_id || !client_secret) {
        throw new RecaseError({
          message: "Missing PayPal client ID or client secret",
          code: ErrCode.InvalidRequest,
          statusCode: 400,
        });
      }

      const { logger } = req;

      logger.info(`Connecting PayPal for org ${req.org.slug}, ENV: ${req.env}`);

      await clearOrgCache({
        db: req.db,
        orgId: req.orgId,
        logger,
      });

      const curOrg = structuredClone(req.org);
      const isSandbox = req.env === AppEnv.Sandbox;

      // Connect PayPal
      const result = await connectPaypal({
        orgId: req.orgId,
        clientId: client_id,
        clientSecret: client_secret,
        env: req.env,
      });

      logger.info(`Created new PayPal connection`);

      let updates: any = {
        paypal_config: {
          ...curOrg.paypal_config,
        },
      };

      if (isSandbox) {
        updates.paypal_config.test_client_id = result.test_client_id;
        updates.paypal_config.test_client_secret = result.test_client_secret;
        updates.paypal_config.test_webhook_id = result.test_webhook_id;
      } else {
        updates.paypal_config.live_client_id = result.live_client_id;
        updates.paypal_config.live_client_secret = result.live_client_secret;
        updates.paypal_config.live_webhook_id = result.live_webhook_id;
      }

      const newOrg = await OrgService.update({
        db: req.db,
        orgId: req.orgId,
        updates: updates,
      });

      res.status(200).json({
        message: "PayPal connected",
      });
    },
  });