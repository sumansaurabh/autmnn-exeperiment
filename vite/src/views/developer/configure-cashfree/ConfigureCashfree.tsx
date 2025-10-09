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

export const ConfigureCashfree = () => {
	const { org, isLoading, mutate } = useOrg();
	const axiosInstance = useAxiosInstance();

	const [newCashfreeConfig, setNewCashfreeConfig] = useState<any>({
		app_id: org?.cashfree_connected ? "Cashfree connected" : "",
		secret_key: org?.cashfree_connected ? "Cashfree connected" : "",
	});

	const [connecting, setConnecting] = useState(false);

	useEffect(() => {
		setNewCashfreeConfig({
			cashfree_connected: org?.cashfree_connected,
		});
	}, [org]);

	const allowSave = () => {
		return (!org?.cashfree_connected && !!newCashfreeConfig.app_id && !!newCashfreeConfig.secret_key);
	};

	const handleConnectCashfree = async () => {
		if (!newCashfreeConfig.app_id || !newCashfreeConfig.secret_key) {
			toast.error("App ID and Secret Key are required");
			return;
		}

		setConnecting(true);

		try {
			await OrgService.connectCashfree(axiosInstance, {
				app_id: newCashfreeConfig.app_id,
				secret_key: newCashfreeConfig.secret_key,
			});
			await mutate();
			toast.success("Successfully connected to Cashfree");
		} catch (error) {
			toast.error(getBackendErr(error, "Failed to connect Cashfree"));
		} finally {
			setConnecting(false);
		}
	};

	if (isLoading) return <LoadingScreen />;

	return (
		<div className="flex flex-col gap-4">
			<PageSectionHeader title="Cashfree Settings" />
			<div className="px-10 max-w-[600px] flex flex-col gap-4">
				<div>
					<FieldLabel className="mb-1">
						<span className="text-t2">App ID</span>
					</FieldLabel>
					<p className="text-t3 text-sm mb-2">
						You can retrieve this from your Cashfree dashboard{" "}
						<a
							href="https://merchant.cashfree.com/merchant/pg/app"
							target="_blank"
							rel="noopener noreferrer"
							className="text-primary underline"
						>
							here
						</a>
						.
					</p>

					{org.cashfree_connected ? (
						<Input
							disabled
							value="Cashfree connected"
							endContent={<Check size={14} className="text-t3" />}
						/>
					) : (
						<Input
							placeholder="CF12345678901234567890"
							value={newCashfreeConfig.app_id}
							onChange={(e) =>
								setNewCashfreeConfig({
									...newCashfreeConfig,
									app_id: e.target.value,
								})
							}
						/>
					)}
				</div>

				<div>
					<FieldLabel className="mb-1">
						<span className="text-t2">Secret Key</span>
					</FieldLabel>
					<p className="text-t3 text-sm mb-2">
						You can retrieve this from your Cashfree dashboard{" "}
						<a
							href="https://merchant.cashfree.com/merchant/pg/app"
							target="_blank"
							rel="noopener noreferrer"
							className="text-primary underline"
						>
							here
						</a>
						.
					</p>

					{org.cashfree_connected ? (
						<Input
							disabled
							value="Cashfree connected"
							endContent={<Check size={14} className="text-t3" />}
						/>
					) : (
						<Input
							type="password"
							placeholder="Secret Key"
							value={newCashfreeConfig.secret_key}
							onChange={(e) =>
								setNewCashfreeConfig({
									...newCashfreeConfig,
									secret_key: e.target.value,
								})
							}
						/>
					)}
				</div>

				<div className="flex gap-2 mt-2">
					<Button
						className="w-6/12"
						disabled={!allowSave()}
						onClick={handleConnectCashfree}
						isLoading={connecting}
					>
						Save
					</Button>
				</div>
			</div>
		</div>
	);
};