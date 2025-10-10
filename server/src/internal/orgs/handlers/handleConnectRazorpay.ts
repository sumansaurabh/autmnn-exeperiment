import { routeHandler } from "@/utils/routerUtils.js";
import Razorpay from "razorpay";
import RecaseError from "@/utils/errorUtils.js";
import { encryptData } from "@/utils/encryptUtils.js";

import { ErrCode } from "@/errors/errCodes.js";

import { OrgService } from "../OrgService.js";
import { AppEnv } from "@autumn/shared";
import { notNullish, nullish } from "@/utils/genUtils.js";
import { clearOrgCache } from "../orgUtils/clearOrgCache.js";
import { z } from "zod";
import { isRazorpayConnected } from "../orgUtils.js";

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
	await checkRazorpayKeysValid(keyId, keySecret);

	// 2. Return encrypted keys
	if (env === AppEnv.Sandbox) {
		return {
			test_api_key: encryptData({ key_id: keyId, key_secret: keySecret }),
			env,
		};
	} else {
		return {
			live_api_key: encryptData({ key_id: keyId, key_secret: keySecret }),
			env,
		};
	}
};

const checkRazorpayKeysValid = async (keyId: string, keySecret: string) => {
	try {
		const razorpay = new Razorpay({
			key_id: keyId,
			key_secret: keySecret,
		});

		// Try to fetch account info to validate keys
		await razorpay.accounts.fetch(keyId);
	} catch (error: any) {
		throw new RecaseError({
			message: `Invalid Razorpay API keys: ${error.message}`,
			code: ErrCode.StripeKeyInvalid, // Using same error code for consistency
			statusCode: 400,
		});
	}
};

export const connectAllRazorpay = async ({
	db,
	orgId,
	logger,
	testKeyId,
	testKeySecret,
	liveKeyId,
	liveKeySecret,
	successUrl,
}: {
	db: any;
	orgId: string;
	logger: any;
	testKeyId: string;
	testKeySecret: string;
	liveKeyId: string;
	liveKeySecret: string;
	successUrl: string;
}) => {
	// 1. Check if API keys are valid
	try {
		await clearOrgCache({
			db,
			orgId,
			logger,
		});

		await checkRazorpayKeysValid(testKeyId, testKeySecret);
		await checkRazorpayKeysValid(liveKeyId, liveKeySecret);
	} catch (error: any) {
		throw new RecaseError({
			message: error.message || "Invalid Razorpay API keys",
			code: ErrCode.StripeKeyInvalid,
			statusCode: 500,
			data: error,
		});
	}

	return {
		razorpayConfig: {
			test_api_key: encryptData({ key_id: testKeyId, key_secret: testKeySecret }),
			live_api_key: encryptData({ key_id: liveKeyId, key_secret: liveKeySecret }),
			success_url: successUrl,
		},
	};
};

const connectRazorpayBody = z.object({
	key_id: z.string().optional(),
	key_secret: z.string().optional(),
	success_url: z.string().optional(),
});

export const handleConnectRazorpay = async (req: any, res: any) =>
	routeHandler({
		req,
		res,
		action: "connect razorpay",

		handler: async (req: any, res: any) => {
			// 1. Get body
			const { key_id, key_secret, success_url } =
				connectRazorpayBody.parse(req.body);

			if (!key_id && !key_secret && !success_url) {
				throw new RecaseError({
					message: "Missing required fields",
					code: ErrCode.InvalidRequest,
					statusCode: 400,
				});
			}

			// 2. If keys present, but razorpay not disconnected, throw an error
			if ((key_id || key_secret) && isRazorpayConnected({ org: req.org, env: req.env })) {
				throw new RecaseError({
					message:
						"Please disconnect Razorpay before connecting new API keys",
					code: ErrCode.InvalidRequest,
					statusCode: 400,
				});
			}

			if (success_url) {
				if (
					!success_url.startsWith("http://") &&
					!success_url.startsWith("https://")
				) {
					throw new RecaseError({
						message: `Success URL should start with http:// or https://, instead got ${success_url}`,
						code: ErrCode.InvalidRequest,
						statusCode: 400,
					});
				}
			}

			const { logger } = req;

			logger.info(`Connecting razorpay for org ${req.org.slug}, ENV: ${req.env}`);

			if (!isRazorpayConnected({ org: req.org, env: req.env }) && (!key_id || !key_secret)) {
				throw new RecaseError({
					message: "Please provide your Razorpay API keys",
					code: ErrCode.InvalidRequest,
					statusCode: 400,
				});
			}

			const curOrg = structuredClone(req.org);
			const isSandbox = req.env === AppEnv.Sandbox;

			// 1. Reconnect razorpay
			let updates: any = {};
			if (key_id && key_secret) {
				const result = await connectRazorpay({
					orgId: req.orgId,
					keyId: key_id,
					keySecret: key_secret,
					env: req.env,
				});

				logger.info(`Created new razorpay connection`);

				updates = {
					razorpay_config: {
						...curOrg.razorpay_config,
					},
				};

				if (isSandbox) {
					updates.razorpay_config.test_api_key = result.test_api_key;
				} else {
					updates.razorpay_config.live_api_key = result.live_api_key;
				}
			}

			// 2. If success url present, add it to the updates
			if (success_url !== undefined && success_url !== curOrg.success_url) {
				updates = {
					...updates,
					razorpay_config: {
						...curOrg.razorpay_config,
						...(updates?.razorpay_config || {}),
					},
				};

				if (isSandbox) {
					updates.razorpay_config.sandbox_success_url = success_url;
				} else {
					updates.razorpay_config.success_url = success_url;
				}

				logger.info(`Updated success URL to ${success_url}`);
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

export const handleDeleteRazorpay = async (req: any, res: any) =>
	routeHandler({
		req,
		res,
		action: "disconnect razorpay",

		handler: async (req: any, res: any) => {
			const { logger } = req;
			const isSandbox = req.env === AppEnv.Sandbox;

			logger.info(`Disconnecting razorpay for org ${req.org.slug}, ENV: ${req.env}`);

			let updates: any = {
				razorpay_config: {
					...req.org.razorpay_config,
				},
			};

			if (isSandbox) {
				updates.razorpay_config.test_api_key = null;
				updates.razorpay_config.test_webhook_secret = null;
			} else {
				updates.razorpay_config.live_api_key = null;
				updates.razorpay_config.live_webhook_secret = null;
			}

			await OrgService.update({
				db: req.db,
				orgId: req.orgId,
				updates: updates,
			});

			await clearOrgCache({
				db: req.db,
				orgId: req.orgId,
				logger,
			});

			res.status(200).json({
				message: "Razorpay disconnected",
			});
		},
	});