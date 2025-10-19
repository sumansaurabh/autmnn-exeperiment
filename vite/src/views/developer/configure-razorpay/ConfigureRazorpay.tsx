import FieldLabel from "@/components/general/modal-components/FieldLabel";
import { InfoTooltip } from "@/components/general/modal-components/InfoTooltip";
import { PageSectionHeader } from "@/components/general/PageSectionHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useOrg } from "@/hooks/common/useOrg";
import { useAxiosInstance } from "@/services/useAxiosInstance";
import { getBackendErr } from "@/utils/genUtils";
import LoadingScreen from "@/views/general/LoadingScreen";
import { CurrencySelect } from "@/views/onboarding/ConnectStripe";
import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppEnv } from "@autumn/shared";
import { useEnv } from "@/utils/envUtils";

export const ConfigureRazorpay = () => {
	const env = useEnv();
	const { org, isLoading, mutate } = useOrg();
	const axiosInstance = useAxiosInstance();

	const [newRazorpayConfig, setNewRazorpayConfig] = useState<any>({
		success_url: org?.success_url,
		default_currency: org?.default_currency,
		api_key: org?.razorpay_connected ? "Razorpay connected" : "",
		api_secret: "",
	});

	const [connecting, setConnecting] = useState(false);

	useEffect(() => {
		setNewRazorpayConfig({
			success_url: org?.success_url,
			default_currency: org?.default_currency,
			razorpay_connected: org?.razorpay_connected,
		});
	}, [org]);

	const allowSave = () => {
		return (
			newRazorpayConfig.success_url !== org?.success_url ||
			newRazorpayConfig.default_currency !== org?.default_currency ||
			(!org?.razorpay_connected &&
				!!newRazorpayConfig.api_key &&
				!!newRazorpayConfig.api_secret)
		);
	};

	const handleConnectRazorpay = async () => {
		if (!newRazorpayConfig.success_url) {
			toast.error("Success URL is required");
			return;
		}

		if (!org?.razorpay_connected && !newRazorpayConfig.api_key) {
			toast.error("Razorpay API Key is required");
			return;
		}

		if (!org?.razorpay_connected && !newRazorpayConfig.api_secret) {
			toast.error("Razorpay API Secret is required");
			return;
		}

		setConnecting(true);

		try {
			await axiosInstance.post("/api/organization/razorpay", newRazorpayConfig);
			await mutate();
			toast.success("Successfully connected to Razorpay");
		} catch (error) {
			toast.error(getBackendErr(error, "Failed to connect Razorpay"));
		} finally {
			setConnecting(false);
		}
	};

	const handleDisconnectRazorpay = async () => {
		try {
			await axiosInstance.delete("/api/organization/razorpay");
			await mutate();
			toast.success("Successfully disconnected Razorpay");
			setNewRazorpayConfig({
				...newRazorpayConfig,
				api_key: "",
				api_secret: "",
			});
		} catch (error) {
			toast.error(getBackendErr(error, "Failed to disconnect Razorpay"));
		}
	};

	if (isLoading) return <LoadingScreen />;

	return (
		<div className="flex flex-col gap-4">
			<PageSectionHeader title="Razorpay Settings" />
			<div className="px-10 max-w-[600px] flex flex-col gap-4">
				<div>
					<FieldLabel className="mb-1">
						<span className="text-t2">Success URL</span>
					</FieldLabel>
					<p className="text-t3 text-sm mb-2">
						This will be the default URL that users are redirected to after a
						successful payment. It can be overridden through the API.
					</p>
					<Input
						value={newRazorpayConfig.success_url}
						onChange={(e) =>
							setNewRazorpayConfig({
								...newRazorpayConfig,
								success_url: e.target.value,
							})
						}
						placeholder="eg. https://useautumn.com"
					/>
				</div>

				<div>
					<FieldLabel className="mb-1">
						<span className="text-t2">Default Currency</span>
					</FieldLabel>
					<p className="text-t3 text-sm mb-2">
						This currency that your prices will be created in. This setting is
						shared between your sandbox and production environment. Razorpay
						primarily supports INR.
					</p>
					<CurrencySelect
						currency={newRazorpayConfig.default_currency}
						setCurrency={(currency: string) =>
							setNewRazorpayConfig({
								...newRazorpayConfig,
								default_currency: currency,
							})
						}
					/>
				</div>

				{!org?.razorpay_connected && (
					<>
						<div>
							<FieldLabel className="mb-1 flex gap-2">
								<span className="text-t2">
									Razorpay {env === AppEnv.Sandbox ? "Test" : "Live"} API Key
								</span>
								<InfoTooltip text="Your Razorpay API Key ID. You can find this in your Razorpay dashboard under Settings > API Keys." />
							</FieldLabel>
							<Input
								value={newRazorpayConfig.api_key}
								onChange={(e) =>
									setNewRazorpayConfig({
										...newRazorpayConfig,
										api_key: e.target.value,
									})
								}
								placeholder="rzp_test_..."
								type="password"
							/>
						</div>

						<div>
							<FieldLabel className="mb-1 flex gap-2">
								<span className="text-t2">
									Razorpay {env === AppEnv.Sandbox ? "Test" : "Live"} API Secret
								</span>
								<InfoTooltip text="Your Razorpay API Secret. Keep this secure and never share it publicly." />
							</FieldLabel>
							<Input
								value={newRazorpayConfig.api_secret}
								onChange={(e) =>
									setNewRazorpayConfig({
										...newRazorpayConfig,
										api_secret: e.target.value,
									})
								}
								placeholder="Enter your API Secret"
								type="password"
							/>
						</div>
					</>
				)}

				<div className="flex items-center gap-2">
					<Button
						onClick={handleConnectRazorpay}
						disabled={!allowSave() || connecting}
					>
						{org?.razorpay_connected ? (
							<>
								<Check className="h-4 w-4 mr-2" />
								Save Changes
							</>
						) : (
							"Connect Razorpay"
						)}
					</Button>

					{org?.razorpay_connected && (
						<Button
							onClick={handleDisconnectRazorpay}
							variant="destructive"
							disabled={connecting}
						>
							Disconnect Razorpay
						</Button>
					)}
				</div>

				{org?.razorpay_connected && (
					<div className="bg-green-50 border border-green-200 rounded-lg p-4">
						<p className="text-sm text-green-800">
							<Check className="h-4 w-4 inline mr-2" />
							Razorpay is connected for{" "}
							{env === AppEnv.Sandbox ? "test" : "live"} mode
						</p>
					</div>
				)}
			</div>
		</div>
	);
};
