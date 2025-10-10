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
			notes: {
				autumn_id: customer.id || null,
				autumn_internal_id: customer.internal_id,
			},
		});

		return razorpayCustomer;
	} catch (error: any) {
		throw new RecaseError({
			message: `Error creating customer in Razorpay. ${error.message}`,
			code: ErrCode.StripeCreateCustomerFailed, // Using same error code for consistency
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

	// Note: Razorpay doesn't have a direct delete customer API
	// We can edit the customer to mark as inactive or just return
	try {
		const customer = await razorpayCli.customers.edit(razorpayId, {
			notes: { status: "deleted" },
		});
		return customer;
	} catch (error) {
		throw new RecaseError({
			message: "Error deleting customer in Razorpay",
			code: ErrCode.StripeDeleteCustomerFailed,
			statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
		});
	}
};

export const listCusPaymentMethods = async ({
	razorpayCli,
	razorpayId,
}: {
	razorpayCli: Razorpay;
	razorpayId: string;
}) => {
	// Razorpay doesn't have direct payment methods API like Stripe
	// Payment methods are associated with orders/payments
	// This is a placeholder - would need to be implemented based on specific use case
	return [];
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

	// Razorpay handles payment methods differently
	// This would need to be implemented based on how you store payment method info
	return null;
};

export const attachPmToCus = async ({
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

	// Razorpay payment methods are handled differently
	// This would typically be done during order creation
	return razorpayCusId;
};

export const deleteAllRazorpayCustomers = async ({
	org,
	env,
}: {
	org: Organization;
	env: AppEnv;
}) => {
	const razorpayCli = createRazorpayCli({ org, env });

	// Note: Razorpay doesn't provide a list all customers API
	// This would need to be handled differently, perhaps by maintaining
	// a local record of created customers
	console.log("Razorpay customer deletion not implemented - no bulk API available");
};