import {
	type AppEnv,
	type Customer,
	ErrCode,
	type Organization,
	ProcessorType,
} from "@autumn/shared";
import { StatusCodes } from "http-status-codes";
import type Razorpay from "razorpay";
import type { DrizzleCli } from "@/db/initDrizzle.js";
import { CusService } from "@/internal/customers/CusService.js";
import RecaseError from "@/utils/errorUtils.js";
import { createRazorpayCli } from "./utils.js";

export const getRazorpayCus = async ({
	razorpayCli,
	razorpayId,
}: {
	razorpayCli: Razorpay;
	razorpayId: string;
}) => {
	try {
		const razorpayCus = await razorpayCli.customers.fetch(razorpayId);
		return razorpayCus;
	} catch (error) {
		return undefined;
	}
};

export const createRazorpayCusIfNotExists = async ({
	db,
	org,
	env,
	customer,
	logger,
}: {
	db: DrizzleCli;
	org: Organization;
	env: AppEnv;
	customer: Customer;
	logger: any;
}) => {
	let createNew = false;
	const razorpayCli = createRazorpayCli({ org, env });

	if (!customer.processor || customer.processor.type !== "razorpay" || !customer.processor.id) {
		createNew = true;
	} else {
		try {
			const razorpayCus = await razorpayCli.customers.fetch(
				customer.processor.id,
			);
			if (razorpayCus) {
				return razorpayCus;
			} else {
				createNew = true;
			}
		} catch (error) {
			createNew = true;
		}
	}

	if (createNew) {
		logger.info(`Creating new Razorpay customer for ${customer.id}`);
		const razorpayCustomer = await createRazorpayCustomer({
			org,
			env,
			customer,
		});

		await CusService.update({
			db,
			internalCusId: customer.internal_id,
			update: {
				processor: {
					id: razorpayCustomer.id,
					type: ProcessorType.Razorpay,
				},
			},
		});

		customer.processor = {
			id: razorpayCustomer.id,
			type: ProcessorType.Razorpay,
		};

		return razorpayCustomer;
	}
};

export const createRazorpayCustomer = async ({
	org,
	env,
	customer,
}: {
	org: Organization;
	env: AppEnv;
	customer: Customer;
}) => {
	const razorpayCli = createRazorpayCli({ org, env });

	try {
		const razorpayCustomer = await razorpayCli.customers.create({
			name: customer.name || undefined,
			email: customer.email || undefined,
			notes: {
				autumn_id: customer.id || "",
				autumn_internal_id: customer.internal_id,
			},
		});

		return razorpayCustomer;
	} catch (error: any) {
		throw new RecaseError({
			message: `Error creating customer in Razorpay. ${error.message}`,
			code: ErrCode.StripeCreateCustomerFailed, // Reusing error code, can be customized
			statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
		});
	}
};

export const deleteRazorpayCustomer = async ({
	org,
	env,
	razorpayId,
}: {
	org: Organization;
	env: AppEnv;
	razorpayId: string;
}) => {
	const razorpayCli = createRazorpayCli({ org, env });

	// Note: Razorpay doesn't support customer deletion via API
	// This is a placeholder that could archive or mark the customer
	// For now, we'll just verify it exists
	const customer = await razorpayCli.customers.fetch(razorpayId);
	return customer;
};

export const getCusPaymentMethod = async ({
	razorpayCli,
	razorpayId,
	errorIfNone = false,
}: {
	razorpayCli: Razorpay;
	razorpayId?: string;
	errorIfNone?: boolean;
}) => {
	if (!razorpayId) {
		return null;
	}

	try {
		// Fetch customer tokens (saved payment methods)
		const tokens = await razorpayCli.customers.fetchTokens(razorpayId);

		if (!tokens || tokens.items.length === 0) {
			if (errorIfNone) {
				throw new RecaseError({
					code: ErrCode.StripeGetPaymentMethodFailed, // Reusing error code
					message: `No payment method found for customer ${razorpayId}`,
					statusCode: 500,
				});
			}
			return null;
		}

		// Return the most recent token
		const sortedTokens = tokens.items.sort(
			(a: any, b: any) => b.created_at - a.created_at,
		);
		return sortedTokens[0];
	} catch (error) {
		if (errorIfNone) {
			throw new RecaseError({
				code: ErrCode.StripeGetPaymentMethodFailed,
				message: `Error fetching payment method for customer ${razorpayId}`,
				statusCode: 500,
			});
		}
		return null;
	}
};

export const deleteAllRazorpayCustomers = async ({
	org,
	env,
}: {
	org: Organization;
	env: AppEnv;
}) => {
	const razorpayCli = createRazorpayCli({ org, env });

	// Razorpay doesn't support bulk deletion
	// This is a placeholder for consistency with Stripe implementation
	const customers = await razorpayCli.customers.all({
		count: 100,
	});

	if (customers.items.length === 0) {
		return;
	}

	console.log(
		`Note: Razorpay doesn't support customer deletion via API. Found ${customers.items.length} customers.`,
	);
};
