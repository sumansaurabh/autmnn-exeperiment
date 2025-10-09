import FieldLabel from "@/components/general/modal-components/FieldLabel";
import { InfoTooltip } from "@/components/general/modal-components/InfoTooltip";
import { PageSectionHeader } from "@/components/general/PageSectionHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useOrg } from "@/hooks/common/useOrg";
import { OrgService } from "@/services/OrgService";
import { useAxiosInstance } from "@/services/useAxiosInstance";
import { getBackendErr } from "@/utils/genUtils";
import LoadingScreen from "@/views/general/LoadingScreen";
import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export const ConfigureRazorpay = () => {
	const { org, isLoading, mutate } = useOrg();
	const axiosInstance = useAxiosInstance();

	const [newRazorpayConfig, setNewRazorpayConfig] = useState<any>({
		key_id: org?.razorpay_connected ? "Razorpay connected" : "",
		key_secret: org?.razorpay_connected ? "Razorpay connected" : "",
	});

	const [connecting, setConnecting] = useState(false);

	useEffect(() => {
		setNewRazorpayConfig({
			razorpay_connected: org?.razorpay_connected,
		});
	}, [org]);

	const allowSave = () => {
		return (!org?.razorpay_connected && !!newRazorpayConfig.key_id && !!newRazorpayConfig.key_secret);
	};

	const handleConnectRazorpay = async () => {
		if (!newRazorpayConfig.key_id || !newRazorpayConfig.key_secret) {
			toast.error("Key ID and Key Secret are required");
			return;
		}

		setConnecting(true);

		try {
			await OrgService.connectRazorpay(axiosInstance, {
				key_id: newRazorpayConfig.key_id,
				key_secret: newRazorpayConfig.key_secret,
			});
			await mutate();
			toast.success("Successfully connected to Razorpay");
		} catch (error) {
			toast.error(getBackendErr(error, "Failed to connect Razorpay"));
		} finally {
			setConnecting(false);
		}
	};

	if (isLoading) return <LoadingScreen />;

	return (
		<div className="flex flex-col gap-4">
			<PageSectionHeader title="Razorpay Settings" />
			<div className="px-10 max-w-[600px] flex flex-col gap-4">
				<div>
					<FieldLabel className="mb-1">
						<span className="text-t2">Key ID</span>
					</FieldLabel>
					<p className="text-t3 text-sm mb-2">
						You can retrieve this from your Razorpay dashboard{" "}
						<a
							href="https://dashboard.razorpay.com/app/keys"
							target="_blank"
							rel="noopener noreferrer"
							className="text-primary underline"
						>
							here
						</a>
						.
					</p>

					{org.razorpay_connected ? (
						<Input
							disabled
							value="Razorpay connected"
							endContent={<Check size={14} className="text-t3" />}
						/>
					) : (
						<Input
							placeholder="rzp_test_..."
							value={newRazorpayConfig.key_id}
							onChange={(e) =>
								setNewRazorpayConfig({
									...newRazorpayConfig,
									key_id: e.target.value,
								})
							}
						/>
					)}
				</div>

				<div>
					<FieldLabel className="mb-1">
						<span className="text-t2">Key Secret</span>
					</FieldLabel>
					<p className="text-t3 text-sm mb-2">
						You can retrieve this from your Razorpay dashboard{" "}
						<a
							href="https://dashboard.razorpay.com/app/keys"
							target="_blank"
							rel="noopener noreferrer"
							className="text-primary underline"
						>
							here
						</a>
						.
					</p>

					{org.razorpay_connected ? (
						<Input
							disabled
							value="Razorpay connected"
							endContent={<Check size={14} className="text-t3" />}
						/>
					) : (
						<Input
							type="password"
							placeholder="Key Secret"
							value={newRazorpayConfig.key_secret}
							onChange={(e) =>
								setNewRazorpayConfig({
									...newRazorpayConfig,
									key_secret: e.target.value,
								})
							}
						/>
					)}
				</div>

				<div className="flex gap-2 mt-2">
					<Button
						className="w-6/12"
						disabled={!allowSave()}
						onClick={handleConnectRazorpay}
						isLoading={connecting}
					>
						Save
					</Button>
				</div>
			</div>
		</div>
	);
};
