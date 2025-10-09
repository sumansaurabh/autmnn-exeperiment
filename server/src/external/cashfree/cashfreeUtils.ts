import { decryptData } from "@/utils/encryptUtils.js";
import { AppEnv } from "@autumn/shared";

export class CashfreeService {
	static getCashfreeInstance(org: any, env: AppEnv) {
		const isTest = env === AppEnv.Sandbox;

		const appId = isTest
			? decryptData(org.cashfree_config?.test_app_id)
			: decryptData(org.cashfree_config?.live_app_id);

		const secretKey = isTest
			? decryptData(org.cashfree_config?.test_secret_key)
			: decryptData(org.cashfree_config?.live_secret_key);

		return {
			appId,
			secretKey,
			baseUrl: isTest
				? "https://sandbox.cashfree.com/pg"
				: "https://api.cashfree.com/pg"
		};
	}

	static async createOrder(org: any, env: AppEnv, orderData: any) {
		const { appId, secretKey, baseUrl } = this.getCashfreeInstance(org, env);

		const response = await fetch(`${baseUrl}/orders`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"x-api-version": "2022-09-01",
				"x-client-id": appId,
				"x-client-secret": secretKey,
			},
			body: JSON.stringify(orderData),
		});

		if (!response.ok) {
			throw new Error(`Cashfree API error: ${response.statusText}`);
		}

		return await response.json();
	}

	static async createSubscription(org: any, env: AppEnv, subscriptionData: any) {
		const { appId, secretKey, baseUrl } = this.getCashfreeInstance(org, env);

		const response = await fetch(`${baseUrl}/subscriptions`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"x-api-version": "2022-09-01",
				"x-client-id": appId,
				"x-client-secret": secretKey,
			},
			body: JSON.stringify(subscriptionData),
		});

		if (!response.ok) {
			throw new Error(`Cashfree API error: ${response.statusText}`);
		}

		return await response.json();
	}

	static async fetchOrder(org: any, env: AppEnv, orderId: string) {
		const { appId, secretKey, baseUrl } = this.getCashfreeInstance(org, env);

		const response = await fetch(`${baseUrl}/orders/${orderId}`, {
			method: "GET",
			headers: {
				"x-api-version": "2022-09-01",
				"x-client-id": appId,
				"x-client-secret": secretKey,
			},
		});

		if (!response.ok) {
			throw new Error(`Cashfree API error: ${response.statusText}`);
		}

		return await response.json();
	}

	static async fetchPayment(org: any, env: AppEnv, paymentId: string) {
		const { appId, secretKey, baseUrl } = this.getCashfreeInstance(org, env);

		const response = await fetch(`${baseUrl}/payments/${paymentId}`, {
			method: "GET",
			headers: {
				"x-api-version": "2022-09-01",
				"x-client-id": appId,
				"x-client-secret": secretKey,
			},
		});

		if (!response.ok) {
			throw new Error(`Cashfree API error: ${response.statusText}`);
		}

		return await response.json();
	}

	static async fetchSubscription(org: any, env: AppEnv, subscriptionId: string) {
		const { appId, secretKey, baseUrl } = this.getCashfreeInstance(org, env);

		const response = await fetch(`${baseUrl}/subscriptions/${subscriptionId}`, {
			method: "GET",
			headers: {
				"x-api-version": "2022-09-01",
				"x-client-id": appId,
				"x-client-secret": secretKey,
			},
		});

		if (!response.ok) {
			throw new Error(`Cashfree API error: ${response.statusText}`);
		}

		return await response.json();
	}

	static async cancelSubscription(org: any, env: AppEnv, subscriptionId: string) {
		const { appId, secretKey, baseUrl } = this.getCashfreeInstance(org, env);

		const response = await fetch(`${baseUrl}/subscriptions/${subscriptionId}/cancel`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"x-api-version": "2022-09-01",
				"x-client-id": appId,
				"x-client-secret": secretKey,
			},
		});

		if (!response.ok) {
			throw new Error(`Cashfree API error: ${response.statusText}`);
		}

		return await response.json();
	}
}