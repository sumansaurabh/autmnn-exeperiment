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

export const checkRazorpayKeyValid = async (
	keyId: string,
	keySecret: string,
) => {
	try {
		const razorpay = new Razorpay({
			key_id: keyId,
			key_secret: keySecret,
		});

		// Test the credentials by fetching account info
		// Razorpay doesn't have a direct "accounts.retrieve()" like Stripe,
		// so we'll try to fetch something to validate credentials
		await razorpay.customers.all({ count: 1 });
		return true;
	} catch (error: any) {
		throw new RecaseError({
			message: `Invalid Razorpay API credentials: ${error.message}`,
			code: ErrCode.StripeKeyInvalid, // Reusing error code
			statusCode: 400,
		});
	}
};

export const isRazorpayConnected = ({
	org,
	env,
}: {
	org: any;
	env: AppEnv;
}) => {
	if (env === AppEnv.Sandbox) {
		return !!(
			org.razorpay_config?.test_api_key && org.razorpay_config?.test_api_secret
		);
	} else {
		return !!(
			org.razorpay_config?.live_api_key && org.razorpay_config?.live_api_secret
		);
	}
};

export const connectRazorpay = async ({
	orgId,
	apiKey,
	apiSecret,
	env,
}: {
	orgId: string;
	apiKey: string;
	apiSecret: string;
	env: AppEnv;
}) => {
	// 1. Check if keys are valid
	await checkRazorpayKeyValid(apiKey, apiSecret);

	// 2. Return encrypted credentials
	if (env === AppEnv.Sandbox) {
		return {
			test_api_key: encryptData(apiKey),
			test_api_secret: encryptData(apiSecret),
			env,
		};
	} else {
		return {
			live_api_key: encryptData(apiKey),
			live_api_secret: encryptData(apiSecret),
			env,
		};
	}
};

const connectRazorpayBody = z.object({
	api_key: z.string().optional(),
	api_secret: z.string().optional(),
	success_url: z.string().optional(),
	default_currency: z.string().optional(),
});

export const handleConnectRazorpay = async (req: any, res: any) =>
	routeHandler({
		req,
		res,
		action: "connect razorpay",

		handler: async (req: any, res: any) => {
			// 1. Get body
			const { api_key, api_secret, success_url, default_currency } =
				connectRazorpayBody.parse(req.body);

			if (!api_key && !api_secret && !success_url && !default_currency) {
				throw new RecaseError({
					message: "Missing required fields",
					code: ErrCode.InvalidRequest,
					statusCode: 400,
				});
			}

			// 2. If api_key/api_secret present, but razorpay already connected, throw an error
			if (
				(api_key || api_secret) &&
				isRazorpayConnected({ org: req.org, env: req.env })
			) {
				throw new RecaseError({
					message:
						"Please disconnect Razorpay before connecting new credentials",
					code: ErrCode.InvalidRequest,
					statusCode: 400,
				});
			}

			// Both api_key and api_secret must be provided together
			if ((api_key && !api_secret) || (!api_key && api_secret)) {
				throw new RecaseError({
					message: "Both api_key and api_secret are required",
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

			logger.info(`Connecting Razorpay for org ${req.org.slug}, ENV: ${req.env}`);

			if (
				!isRazorpayConnected({ org: req.org, env: req.env }) &&
				(!api_key || !api_secret)
			) {
				throw new RecaseError({
					message: "Please provide your Razorpay API key and secret",
					code: ErrCode.InvalidRequest,
					statusCode: 400,
				});
			}

			const curOrg = structuredClone(req.org);
			const isSandbox = req.env === AppEnv.Sandbox;
			const curDefaultCurrency = curOrg.default_currency;

			// 1. Connect Razorpay
			let updates: any = {};
			if (api_key && api_secret) {
				const result = await connectRazorpay({
					orgId: req.orgId,
					apiKey: api_key,
					apiSecret: api_secret,
					env: req.env,
				});

				logger.info(`Created new Razorpay connection`);

				updates = {
					razorpay_config: {
						...curOrg.razorpay_config,
					},
					razorpay_connected: true,
					// Set default currency to INR if not already set
					default_currency:
						nullish(curDefaultCurrency) ? "inr" : curDefaultCurrency,
				};

				if (isSandbox) {
					updates.razorpay_config.test_api_key = result.test_api_key;
					updates.razorpay_config.test_api_secret = result.test_api_secret;
				} else {
					updates.razorpay_config.live_api_key = result.live_api_key;
					updates.razorpay_config.live_api_secret = result.live_api_secret;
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

			// 3. Default currency
			if (default_currency && default_currency !== curOrg.default_currency) {
				updates = {
					...updates,
					default_currency: default_currency,
				};

				logger.info(`Updated default currency to ${default_currency}`);
			}

			const newOrg = await OrgService.update({
				db: req.db,
				orgId: req.orgId,
				updates: updates,
			});

			await clearOrgCache({
				db: req.db,
				orgId: req.orgId,
				logger: req.logger,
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
		action: "delete razorpay",

		handler: async (req: any, res: any) => {
			const { logger } = req;

			logger.info(
				`Disconnecting Razorpay for org ${req.org.slug}, ENV: ${req.env}`,
			);

			const curOrg = structuredClone(req.org);
			const isSandbox = req.env === AppEnv.Sandbox;

			let updates: any = {
				razorpay_config: {
					...curOrg.razorpay_config,
				},
			};

			if (isSandbox) {
				updates.razorpay_config.test_api_key = null;
				updates.razorpay_config.test_api_secret = null;
				updates.razorpay_config.test_webhook_secret = null;
			} else {
				updates.razorpay_config.live_api_key = null;
				updates.razorpay_config.live_api_secret = null;
				updates.razorpay_config.live_webhook_secret = null;
			}

			// Check if both environments are disconnected
			const isFullyDisconnected =
				!updates.razorpay_config.test_api_key &&
				!updates.razorpay_config.live_api_key;

			if (isFullyDisconnected) {
				updates.razorpay_connected = false;
			}

			await OrgService.update({
				db: req.db,
				orgId: req.orgId,
				updates: updates,
			});

			await clearOrgCache({
				db: req.db,
				orgId: req.orgId,
				logger: req.logger,
			});

			res.status(200).json({
				message: "Razorpay disconnected",
			});
		},
	});
