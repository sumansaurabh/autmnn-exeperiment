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
	if (!customer.processor || !customer.processor.id) {
		createNew = true;
	} else {
		try {
			const razorpayCus = await razorpayCli.customers.fetch(
				customer.processor.id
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
		logger.info(`Creating new razorpay customer for ${customer.id}`);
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
			contact: customer.email || undefined, // Assuming email as contact
			notes: {
				autumn_id: customer.id || null,
				autumn_internal_id: customer.internal_id,
			},
		});

		return razorpayCustomer;
	} catch (error: any) {
		throw new RecaseError({
			message: `Error creating customer in Razorpay. ${error.message}`,
			code: ErrCode.StripeCreateCustomerFailed, // Reuse error code or create new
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

	const razorpayCustomer = await razorpayCli.customers.delete(razorpayId);

	return razorpayCustomer;
};

// Razorpay doesn't have payment methods like Stripe; they use cards/tokens differently
// This might need to be adapted or removed
export const listCusCards = async ({
	razorpayCli,
	razorpayId,
}: {
	razorpayCli: Razorpay;
	razorpayId: string;
}) => {
	// Razorpay customers can have cards, but API might differ
	// Placeholder
	return [];
};

export const getCusCard = async ({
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

	// Placeholder - Razorpay card retrieval
	return null;
};

// Attach card to customer - Razorpay uses tokens
export const attachCardToCus = async ({
	db,
	customer,
	org,
	env,
}: {
	db: DrizzleCli;
	customer: Customer;
	org: Organization;
	env: AppEnv;
}) => {
	let razorpayCusId = customer.processor?.id;
	if (!razorpayCusId) {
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

		razorpayCusId = razorpayCustomer.id;
		customer.processor = {
			id: razorpayCustomer.id,
			type: ProcessorType.Razorpay,
		};
	}

	const razorpayCli = createRazorpayCli({ org, env });

	// Placeholder for attaching card - Razorpay uses card tokens
	try {
		// Example: create card with token
		// const card = await razorpayCli.cards.create({
		//   customer_id: razorpayCusId,
		//   method: 'card',
		//   'card[name]': 'Test Card',
		//   'card[number]': '4111111111111111',
		//   'card[expiry_month]': '12',
		//   'card[expiry_year]': '2025',
		//   'card[cvv]': '123'
		// });
	} catch (error) {
		console.log("   - Error attaching card", error);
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

	// Razorpay doesn't have a list customers API like Stripe
	// This might need to be handled differently
};