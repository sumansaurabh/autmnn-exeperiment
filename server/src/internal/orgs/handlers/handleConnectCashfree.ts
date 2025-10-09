import { routeHandler } from "@/utils/routerUtils.js";
import RecaseError from "@/utils/errorUtils.js";
import { encryptData } from "@/utils/encryptUtils.js";
import { ErrCode } from "@/errors/errCodes.js";
import { checkCashfreeKeyValid, createCashfreeWebhook } from "@/external/cashfree/cashfreeOnboardingUtils.js";
import { OrgService } from "../OrgService.js";
import { AppEnv } from "@autumn/shared";
import { clearOrgCache } from "../orgUtils/clearOrgCache.js";
import { z } from "zod";

export const connectCashfree = async ({
	orgId,
	appId,
	secretKey,
	env,
}: {
	orgId: string;
	appId: string;
	secretKey: string;
	env: AppEnv;
}) => {
	// 1. Check if keys are valid
	await checkCashfreeKeyValid(appId, secretKey);

	// 2. Create webhook endpoint (mock for Cashfree)
	let webhook = await createCashfreeWebhook(appId, secretKey, env, orgId);

	// 3. Return encrypted keys
	if (env === AppEnv.Sandbox) {
		return {
			test_app_id: encryptData(appId),
			test_secret_key: encryptData(secretKey),
			test_webhook_secret: encryptData(""), // Webhook secret needs to be configured manually
			env,
		};
	} else {
		return {
			live_app_id: encryptData(appId),
			live_secret_key: encryptData(secretKey),
			live_webhook_secret: encryptData(""), // Webhook secret needs to be configured manually
			env,
		};
	}
};

const connectCashfreeBody = z.object({
	app_id: z.string().optional(),
	secret_key: z.string().optional(),
});

export const handleConnectCashfree = async (req: any, res: any) =>
	routeHandler({
		req,
		res,
		action: "connect cashfree",

		handler: async (req: any, res: any) => {
			// 1. Get body
			const { app_id, secret_key } = connectCashfreeBody.parse(req.body);

			if (!app_id || !secret_key) {
				throw new RecaseError({
					message: "Missing Cashfree app ID or secret key",
					code: ErrCode.InvalidRequest,
					statusCode: 400,
				});
			}

			const { logger } = req;

			logger.info(`Connecting Cashfree for org ${req.org.slug}, ENV: ${req.env}`);

			await clearOrgCache({
				db: req.db,
				orgId: req.orgId,
				logger,
			});

			const curOrg = structuredClone(req.org);
			const isSandbox = req.env === AppEnv.Sandbox;

			// Connect Cashfree
			const result = await connectCashfree({
				orgId: req.orgId,
				appId: app_id,
				secretKey: secret_key,
				env: req.env,
			});

			logger.info(`Created new Cashfree connection`);

			let updates: any = {
				cashfree_config: {
					...curOrg.cashfree_config,
				},
			};

			if (isSandbox) {
				updates.cashfree_config.test_app_id = result.test_app_id;
				updates.cashfree_config.test_secret_key = result.test_secret_key;
				updates.cashfree_config.test_webhook_secret = result.test_webhook_secret;
			} else {
				updates.cashfree_config.live_app_id = result.live_app_id;
				updates.cashfree_config.live_secret_key = result.live_secret_key;
				updates.cashfree_config.live_webhook_secret = result.live_webhook_secret;
			}

			const newOrg = await OrgService.update({
				db: req.db,
				orgId: req.orgId,
				updates: updates,
			});

			res.status(200).json({
				message: "Cashfree connected",
			});
		},
	});