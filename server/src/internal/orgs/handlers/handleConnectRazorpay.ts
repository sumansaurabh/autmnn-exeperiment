import { routeHandler } from "@/utils/routerUtils.js";
import RecaseError from "@/utils/errorUtils.js";
import { encryptData } from "@/utils/encryptUtils.js";
import { ErrCode } from "@/errors/errCodes.js";
import { checkRazorpayKeyValid, createRazorpayWebhook } from "@/external/razorpay/razorpayOnboardingUtils.js";
import { OrgService } from "../OrgService.js";
import { AppEnv } from "@autumn/shared";
import { clearOrgCache } from "../orgUtils/clearOrgCache.js";
import { z } from "zod";

export const connectRazorpay = async ({
	orgId,
	keyId,
	keySecret,
	env,
}: {
	orgId: string;
	keyId: string;
	keySecret: string;
	env: AppEnv;
}) => {
	// 1. Check if keys are valid
	await checkRazorpayKeyValid(keyId, keySecret);

	// 2. Create webhook endpoint
	let webhook = await createRazorpayWebhook(keyId, keySecret, env, orgId);

	// 3. Return encrypted keys
	if (env === AppEnv.Sandbox) {
		return {
			test_key_id: encryptData(keyId),
			test_key_secret: encryptData(keySecret),
			test_webhook_secret: encryptData(webhook.secret || ""),
			env,
		};
	} else {
		return {
			live_key_id: encryptData(keyId),
			live_key_secret: encryptData(keySecret),
			live_webhook_secret: encryptData(webhook.secret || ""),
			env,
		};
	}
};

const connectRazorpayBody = z.object({
	key_id: z.string().optional(),
	key_secret: z.string().optional(),
});

export const handleConnectRazorpay = async (req: any, res: any) =>
	routeHandler({
		req,
		res,
		action: "connect razorpay",

		handler: async (req: any, res: any) => {
			// 1. Get body
			const { key_id, key_secret } = connectRazorpayBody.parse(req.body);

			if (!key_id || !key_secret) {
				throw new RecaseError({
					message: "Missing Razorpay key ID or key secret",
					code: ErrCode.InvalidRequest,
					statusCode: 400,
				});
			}

			const { logger } = req;

			logger.info(`Connecting Razorpay for org ${req.org.slug}, ENV: ${req.env}`);

			await clearOrgCache({
				db: req.db,
				orgId: req.orgId,
				logger,
			});

			const curOrg = structuredClone(req.org);
			const isSandbox = req.env === AppEnv.Sandbox;

			// Connect Razorpay
			const result = await connectRazorpay({
				orgId: req.orgId,
				keyId: key_id,
				keySecret: key_secret,
				env: req.env,
			});

			logger.info(`Created new Razorpay connection`);

			let updates: any = {
				razorpay_config: {
					...curOrg.razorpay_config,
				},
			};

			if (isSandbox) {
				updates.razorpay_config.test_key_id = result.test_key_id;
				updates.razorpay_config.test_key_secret = result.test_key_secret;
				updates.razorpay_config.test_webhook_secret = result.test_webhook_secret;
			} else {
				updates.razorpay_config.live_key_id = result.live_key_id;
				updates.razorpay_config.live_key_secret = result.live_key_secret;
				updates.razorpay_config.live_webhook_secret = result.live_webhook_secret;
			}

			const newOrg = await OrgService.update({
				db: req.db,
				orgId: req.orgId,
				updates: updates,
			});

			res.status(200).json({
				message: "Razorpay connected",
			});
		},
	});
