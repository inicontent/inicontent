interface PricingData {
	plans: any[];
	additionalStorage: any;
	estimatedMonthly?: any;
}

interface SubscriptionData {
	status: string;
	plan: string;
	paypalSubscriptionId?: string;
	periodStart?: number;
	periodEnd?: number;
	database_storage_gb?: number;
	asset_storage_gb?: number;
	credit?: number;
	autoCharge?: boolean;
	autoRenew?: boolean;
	custom_monthly_amount_cents?: number;
	custom_usage_price_cents_per_gb?: number;
	emailsSent?: number;
	emailsLimit?: number;
	emailsExceeded?: number;
}

interface UsageData {
	database_storage_used_gb: number;
	asset_storage_used_gb: number;
	updated_at: number;
	emailsSent?: number;
	emailsLimit?: number;
	emailsExceeded?: number;
}

interface Database {
	id: string;
	slug: string;
	[key: string]: any;
}

// Shared in-flight promise so simultaneously mounted components don't trigger duplicate fetches
let loadSubscriptionDataPromise: Promise<void> | null = null;

// Paddle.js loader (loaded lazily, only when card checkout is chosen).
let paddleJsPromise: Promise<any> | null = null;
let paddleInitialized = false;
let paddleCheckoutEvent:
	| ((event: { name: string; data?: { transaction_id?: string } }) => void)
	| undefined;
function loadPaddleJs(): Promise<any> {
	if (typeof window === "undefined")
		return Promise.reject(new Error("paddleUnavailable"));
	const existing = (window as { Paddle?: any }).Paddle;
	if (existing) return Promise.resolve(existing);
	if (!paddleJsPromise) {
		paddleJsPromise = new Promise((resolve, reject) => {
			const script = document.createElement("script");
			// v2 Billing script (the unversioned /paddle/paddle.js URL serves
			// Classic v1, which has no Initialize/token support).
			script.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
			script.async = true;
			script.onload = () => resolve((window as { Paddle?: any }).Paddle);
			script.onerror = () => reject(new Error("paddleLoadFailed"));
			document.head.appendChild(script);
		});
	}
	return paddleJsPromise;
}

export const useSubscription = () => {
	// useState keeps this reactive state shared across every component using the composable
	const pricing = useState<PricingData | null>(
		"subscription-pricing",
		() => null,
	);
	const subscription = useState<SubscriptionData | null>(
		"subscription-data",
		() => null,
	);
	const usage = useState<UsageData | null>("subscription-usage", () => null);
	const loading = useState("subscription-loading", () => false);
	const error = useState<string | null>("subscription-error", () => null);
	const config = useRuntimeConfig();
	const database = useState<Database>("database");
	const sessionID = useScopedCookie<string>("sid", database.value?.slug);
	const checkoutUser = useState<User | null>("user", () => null);

	// Storage configuration
	const selectedDatabaseStorage = useState(
		"subscription-selected-database-storage",
		() => 0.5,
	);
	const selectedAssetStorage = useState(
		"subscription-selected-asset-storage",
		() => 5,
	);

	// Computed properties
	const isDatabaseStorageExceeded = computed(() => {
		if (!subscription.value || !usage.value) return false;
		const limit = subscription.value.database_storage_gb || 0.5;
		return usage.value.database_storage_used_gb > limit;
	});

	const isAssetStorageExceeded = computed(() => {
		if (!subscription.value || !usage.value) return false;
		const limit = subscription.value.asset_storage_gb || 5;
		return usage.value.asset_storage_used_gb > limit;
	});

	const hasActiveSubscription = computed(
		() => subscription.value?.status === "active",
	);

	const storagePercentageDB = computed(() => {
		if (!usage.value || !subscription.value) return 0;
		const limit = subscription.value.database_storage_gb || 0.5;
		return Math.min(100, (usage.value.database_storage_used_gb / limit) * 100);
	});

	const storagePercentageAsset = computed(() => {
		if (!usage.value || !subscription.value) return 0;
		const limit = subscription.value.asset_storage_gb || 5;
		return Math.min(100, (usage.value.asset_storage_used_gb / limit) * 100);
	});

	const fetchPricing = async (databaseGb?: number, assetGb?: number) => {
		loading.value = true;
		error.value = null;

		try {
			const query: Record<string, any> = {};
			if (databaseGb) query.storageDB = databaseGb;
			if (assetGb) query.storageAsset = assetGb;

			const response = await $fetch<apiResponse<PricingData>>(
				`${useMainApiBase()}inicontent/billing/pricing`,
				{
					credentials: "include",
					params: {
						[`${database.value.slug}_sid`]: sessionID.value,
					},
					query,
				},
			);

			pricing.value = response.result;
		} catch (err) {
			error.value =
				err instanceof Error ? err.message : "Failed to load pricing";
			console.error("Error fetching pricing:", err);
		} finally {
			loading.value = false;
		}
	};

	const fetchSubscription = async () => {
		loading.value = true;
		error.value = null;

		try {
			const response = await $fetch<apiResponse<SubscriptionData>>(
				`${useMainApiBase()}inicontent/billing/subscription`,
				{
					credentials: "include",
					params: {
						[`${database.value.slug}_sid`]: sessionID.value,
					},
				},
			);
			const data = response.result;
			subscription.value = data;

			if (data.status === "active") {
				selectedDatabaseStorage.value = data.database_storage_gb || 0.5;
				selectedAssetStorage.value = data.asset_storage_gb || 5;
			}
		} catch (err) {
			console.error("Error fetching subscription:", err);
			subscription.value = {
				status: "free",
				plan: "base",
			};
		} finally {
			loading.value = false;
		}
	};

	const fetchUsage = async () => {
		loading.value = true;
		error.value = null;

		try {
			const response = await $fetch<apiResponse<UsageData>>(
				`${useMainApiBase()}inicontent/billing/usage`,
				{
					credentials: "include",
					params: {
						[`${database.value.slug}_sid`]: sessionID.value,
					},
				},
			);
			usage.value = response.result;
		} catch (err) {
			error.value = err instanceof Error ? err.message : "Failed to load usage";
			console.error("Error fetching usage:", err);
		} finally {
			loading.value = false;
		}
	};

	/**
	 * Revalidate (and if needed rotate) the local session before checkout.
	 * A just-completed sign-in can transiently fail to resolve on the very
	 * next billing POST (cold session cache / rotated SID), which used to
	 * bounce the user back to signup and force a second sign-in. Checking
	 * auth/current first captures any rotated SID and distinguishes a real
	 * expiry (redirect to signin) from a cold cache (checkout proceeds).
	 * Network failures are transient: proceed and let checkout decide.
	 */
	const refreshSessionBeforeCheckout = async (): Promise<boolean> => {
		if (!sessionID.value) return false;
		try {
			const response = await $fetch<apiResponse<User & { sessionID?: string }>>(
				`${useMainApiBase()}inicontent/auth/current`,
				{
					credentials: "include",
					method: "POST",
					body: {},
					headers: { Authorization: `Bearer ${sessionID.value}` },
				},
			);
			if (!response.result?.id) return false;
			checkoutUser.value = response.result;
			if (
				response.result.sessionID &&
				response.result.sessionID !== sessionID.value
			)
				sessionID.value = response.result.sessionID;
			return true;
		} catch {
			return true;
		}
	};

	const redirectToAuthForCheckout = async (
		hadSession: boolean,
		databaseGb: number,
		assetGb: number,
	) => {
		const authPath =
			database.value?.slug === "inicontent"
				? "/auth"
				: `/${database.value?.slug}/auth`;
		const redirectTo = `/checkout?databaseStorage=${encodeURIComponent(String(databaseGb))}&assetStorage=${encodeURIComponent(String(assetGb))}`;
		// Someone who already had an account/session goes to Signin; only a
		// first-time visitor with no session goes to Signup.
		const tab = hadSession ? "signin" : "signup";
		await navigateTo(
			`${authPath}?tab=${tab}&redirectTo=${encodeURIComponent(redirectTo)}`,
		);
	};

	const createCheckoutSession = async (
		databaseGb: number = selectedDatabaseStorage.value,
		assetGb: number = selectedAssetStorage.value,
	) => {
		loading.value = true;
		error.value = null;

		try {
			const hadSession = Boolean(sessionID.value);
			if (hadSession && !(await refreshSessionBeforeCheckout())) {
				await redirectToAuthForCheckout(true, databaseGb, assetGb);
				return;
			}

			const response = await $fetch<
				apiResponse<{ url?: string; approval_url?: string }>
			>(`${useMainApiBase()}inicontent/billing/checkout`, {
				credentials: "include",
				params: {
					[`${database.value.slug}_sid`]: sessionID.value,
				},
				method: "POST",
				body: {
					database_storage_gb: databaseGb,
					asset_storage_gb: assetGb,
				},
			});

			if (response?.code === "loginFirst") {
				await redirectToAuthForCheckout(hadSession, databaseGb, assetGb);
				return;
			}

			const approvalUrl = response.result?.url || response.result?.approval_url;
			if (approvalUrl) window.location.href = approvalUrl;

			return response;
		} catch (err) {
			error.value =
				err instanceof Error
					? err.message
					: "Failed to create checkout session";
			console.error("Error creating checkout session:", err);
			throw err;
		} finally {
			loading.value = false;
		}
	};

	/** Paddle client-side token ("" = card checkout not offered). */
	const paddleClientToken = computed(() =>
		String(config.public?.paddleClientToken ?? ""),
	);

	/**
	 * Card subscription checkout via Paddle: create the transaction through
	 * the gateway-checkout endpoint (amounts are matched server-side
	 * against the catalog — only the exact monthly/annual base prices are
	 * supported), then open the Paddle.js overlay for the transaction. On
	 * overlay completion, capture (which activates the subscription) and
	 * land on the billing page; the webhook activates independently as a
	 * safety net.
	 */
	const createPaddleCheckoutSession = async (
		amountCents: number,
		options?: {
			frameTarget: string;
			email?: string;
			locale?: string;
			theme?: "light" | "dark";
			onError?: () => void;
		},
	) => {
		loading.value = true;
		error.value = null;
		try {
			const hadSession = Boolean(sessionID.value);
			if (
				!hadSession ||
				(!(await refreshSessionBeforeCheckout()) &&
					!(await refreshSessionBeforeCheckout()))
			) {
				await redirectToAuthForCheckout(
					hadSession,
					selectedDatabaseStorage.value,
					selectedAssetStorage.value,
				);
				return;
			}

			const origin =
				typeof window !== "undefined" ? window.location.origin : "";
			const response = await $fetch<
				apiResponse<{
					gateway?: string;
					intentId?: string;
					externalId?: string;
					approvalUrl?: string;
					status?: string;
				}>
			>(`${useMainApiBase()}inicontent/billing/gateway-checkout`, {
				credentials: "include",
				headers: { Authorization: `Bearer ${sessionID.value}` },
				method: "POST",
				body: {
					subscription: true,
					databaseStorage: selectedDatabaseStorage.value,
					assetStorage: selectedAssetStorage.value,
					amountCents,
					currency: "USD",
					method: "card",
					returnUrl: `${origin}/admin/billing`,
					cancelUrl: `${origin}/admin/billing/canceled`,
					availabilityRules: [
						{
							gatewayId: "paddle",
							priority: 10,
							mode: "production",
							capabilities: ["checkout", "recurring"],
						},
					],
				},
			});

			const result = response.result;
			// The overlay needs only the transaction ID; the approval URL is
			// just the redirect fallback. Reused intents may omit the URL.
			if (!result?.externalId && !result?.approvalUrl) {
				const envelopeCode = response?.code as { code?: number } | string;
				if (
					!hadSession ||
					response?.code === "loginFirst" ||
					(typeof envelopeCode === "object" && envelopeCode?.code === 401)
				) {
					await redirectToAuthForCheckout(
						hadSession,
						selectedDatabaseStorage.value,
						selectedAssetStorage.value,
					);
					return;
				}
				throw new Error(t("checkoutFailed"));
			}

			const billingUrl = result.intentId
				? `${origin}/checkout-confirmation?intent=${encodeURIComponent(result.intentId)}`
				: `${origin}/admin/billing`;
			try {
				if (!result.externalId) throw new Error(t("checkoutFailed"));
				const Paddle = await loadPaddleJs();
				if (paddleClientToken.value.startsWith("test_")) {
					try {
						Paddle.Environment?.set("sandbox");
					} catch {
						// Builds that auto-detect the environment from the token.
					}
				}
				// The paddle.js loader stub appears before Initialize is
				// defined (the real bundle loads async behind it) — calling
				// Initialize immediately on script onload throws. Poll briefly.
				for (let attempt = 0; attempt < 50; attempt++) {
					if (typeof Paddle.Initialize === "function") break;
					await new Promise((resolve) => setTimeout(resolve, 100));
				}
				if (typeof Paddle.Initialize !== "function")
					throw new Error(t("checkoutFailed"));
				paddleCheckoutEvent = async (event) => {
					if (event.name === "checkout.error") options?.onError?.();
					if (
						event.name !== "checkout.completed" ||
						event.data?.transaction_id !== result.externalId
					)
						return;
					for (let attempt = 0; attempt < 3; attempt++) {
						try {
							const capture = await $fetch<apiResponse<{ status?: string }>>(
								`${useMainApiBase()}inicontent/billing/gateway-capture`,
								{
									credentials: "include",
									headers: { Authorization: `Bearer ${sessionID.value}` },
									method: "POST",
									body: { intentId: result.intentId },
								},
							);
							if (capture.result?.status === "captured") break;
						} catch {
							// The signed webhook is also responsible for activation.
						}
						await new Promise((resolve) => setTimeout(resolve, 2000));
					}
				};
				if (!paddleInitialized) {
					Paddle.Initialize({
						token: paddleClientToken.value,
						eventCallback: (event: {
							name: string;
							data?: { transaction_id?: string };
						}) => paddleCheckoutEvent?.(event),
					});
					paddleInitialized = true;
				}
				Paddle.Checkout.open({
					transactionId: result.externalId,
					customer:
						options?.email ||
						(checkoutUser.value as { email?: string } | null)?.email
							? {
									email:
										options?.email ||
										(checkoutUser.value as { email?: string } | null)?.email,
								}
							: undefined,
					settings: {
						displayMode: options ? "inline" : "overlay",
						variant: "one-page",
						...(options
							? {
									frameTarget: options.frameTarget,
									frameInitialHeight: "450",
									frameStyle:
										"width: 100%; min-width: 286px; background-color: transparent; border: none;",
									locale: options.locale,
									theme: options.theme,
									allowLogout: false,
								}
							: {}),
						successUrl: billingUrl,
					},
				});
			} catch {
				if (!options && result.approvalUrl) {
					window.location.href = result.approvalUrl;
				} else {
					throw new Error(t("checkoutFailed"));
				}
			}
			return response;
		} catch (err) {
			error.value =
				err instanceof Error
					? err.message
					: "Failed to create checkout session";
			console.error("Error creating Paddle checkout session:", err);
			throw err;
		} finally {
			loading.value = false;
		}
	};

	const loadSubscriptionData = async () => {
		if (loadSubscriptionDataPromise) return loadSubscriptionDataPromise;

		loading.value = true;
		error.value = null;

		loadSubscriptionDataPromise = (async () => {
			try {
				await Promise.all([fetchPricing(), fetchSubscription(), fetchUsage()]);
			} catch (err) {
				error.value =
					err instanceof Error ? err.message : "Failed to load data";
				console.error("Error loading subscription data:", err);
			} finally {
				loading.value = false;
			}
		})().finally(() => {
			loadSubscriptionDataPromise = null;
		});

		return loadSubscriptionDataPromise;
	};

	const cancelSubscription = async () => {
		loading.value = true;
		error.value = null;

		try {
			const response = await $fetch<apiResponse>(
				`${useMainApiBase()}inicontent/billing/cancel`,
				{
					credentials: "include",
					params: {
						[`${database.value.slug}_sid`]: sessionID.value,
					},
					method: "POST",
				},
			);

			if (response?.code === "subscriptionCanceled") {
				subscription.value = { status: "canceled", plan: "base" };
				return response.result;
			}
			throw new Error(
				(response?.code as string) || "Failed to cancel subscription",
			);
		} catch (err) {
			error.value =
				err instanceof Error ? err.message : "Failed to cancel subscription";
			console.error("Error canceling subscription:", err);
			throw err;
		} finally {
			loading.value = false;
		}
	};

	const upgradeSubscription = async (
		databaseGb: number = selectedDatabaseStorage.value,
		assetGb: number = selectedAssetStorage.value,
	) => {
		loading.value = true;
		error.value = null;

		try {
			const hadSession = Boolean(sessionID.value);
			if (hadSession && !(await refreshSessionBeforeCheckout())) {
				await redirectToAuthForCheckout(true, databaseGb, assetGb);
				return;
			}

			const response = await $fetch<
				apiResponse<{ url?: string; approval_url?: string }>
			>(`${useMainApiBase()}inicontent/billing/upgrade`, {
				credentials: "include",
				params: {
					[`${database.value.slug}_sid`]: sessionID.value,
				},
				method: "POST",
				body: {
					database_storage_gb: databaseGb,
					asset_storage_gb: assetGb,
				},
			});

			if (response?.code === "loginFirst") {
				await redirectToAuthForCheckout(hadSession, databaseGb, assetGb);
				return;
			}

			const result = response.result;
			if (result?.url || result?.approval_url)
				window.location.href = (result.url || result.approval_url) as string;

			return result;
		} catch (err) {
			error.value =
				err instanceof Error ? err.message : "Failed to upgrade subscription";
			console.error("Error upgrading subscription:", err);
			throw err;
		} finally {
			loading.value = false;
		}
	};

	const fetchTransactions = async () => {
		loading.value = true;
		error.value = null;
		try {
			const response = await $fetch<
				apiResponse<
					| { transactions: unknown[]; total: number }[]
					| { transactions: unknown[]; total: number }
				>
			>(`${useMainApiBase()}inicontent/billing/transactions`, {
				credentials: "include",
				params: {
					[`${database.value.slug}_sid`]: sessionID.value,
					limit: 50,
				},
			});
			const result = response.result;
			if (Array.isArray(result)) {
				return { transactions: result, total: result.length };
			}

			return result || { transactions: [], total: 0 };
		} catch (err) {
			error.value =
				err instanceof Error ? err.message : "Failed to fetch transactions";
			console.error("Error fetching transactions:", err);
			return { transactions: [], total: 0, error: error.value };
		} finally {
			loading.value = false;
		}
	};

	const initiateCreditTopup = async (amountUsd: number) => {
		loading.value = true;
		error.value = null;
		try {
			const response = await $fetch<
				apiResponse<{ url?: string; approval_url?: string }>
			>(`${useMainApiBase()}inicontent/billing/credit/topup`, {
				credentials: "include",
				params: { [`${database.value.slug}_sid`]: sessionID.value },
				method: "POST",
				body: { amount_usd: amountUsd },
			});
			const result = response.result;
			if (result?.url || result?.approval_url)
				window.location.href = (result.url || result.approval_url) as string;

			return result;
		} catch (err) {
			error.value =
				err instanceof Error ? err.message : "Failed to initiate credit top-up";
			console.error("Error initiating credit top-up:", err);
			throw err;
		} finally {
			loading.value = false;
		}
	};

	const submitCreditRequest = async (amountUsd: number, note: string) => {
		loading.value = true;
		error.value = null;
		try {
			const response = await $fetch<apiResponse>(
				`${useMainApiBase()}inicontent/billing/credit/request`,
				{
					credentials: "include",
					params: { [`${database.value.slug}_sid`]: sessionID.value },
					method: "POST",
					body: { amount_usd: amountUsd, note },
				},
			);
			return response.result;
		} catch (err) {
			error.value =
				err instanceof Error ? err.message : "Failed to submit credit request";
			console.error("Error submitting credit request:", err);
			throw err;
		} finally {
			loading.value = false;
		}
	};

	const fetchCreditRequests = async (status = "pending") => {
		loading.value = true;
		error.value = null;
		try {
			const response = await $fetch<
				apiResponse<{ requests: any[]; total: number }>
			>(`${useMainApiBase()}inicontent/billing/credit/requests`, {
				credentials: "include",
				params: { [`${database.value.slug}_sid`]: sessionID.value, status },
			});
			return response.result || { requests: [], total: 0 };
		} catch (err) {
			error.value =
				err instanceof Error ? err.message : "Failed to fetch credit requests";
			console.error("Error fetching credit requests:", err);
			return { requests: [], total: 0 };
		} finally {
			loading.value = false;
		}
	};

	const setupAutoCharge = async () => {
		loading.value = true;
		error.value = null;
		try {
			const response = await $fetch<apiResponse<{ approval_url?: string }>>(
				`${useMainApiBase()}inicontent/billing/autocharge/setup`,
				{
					method: "POST",
					credentials: "include",
					params: { [`${database.value.slug}_sid`]: sessionID.value },
				},
			);
			if (response.result.approval_url)
				window.location.href = response.result.approval_url as string;
		} catch (err) {
			error.value =
				err instanceof Error ? err.message : "Failed to set up auto-charge";
			throw err;
		} finally {
			loading.value = false;
		}
	};

	const activateAutoCharge = async (approvalSessionId: string) => {
		loading.value = true;
		error.value = null;
		try {
			const response = await $fetch<apiResponse<{ approval_url?: string }>>(
				`${useMainApiBase()}inicontent/billing/autocharge/activate`,
				{
					method: "POST",
					credentials: "include",
					params: {
						[`${database.value.slug}_sid`]: sessionID.value,
						approval_session_id: approvalSessionId,
					},
				},
			);
			await fetchSubscription();
			return response.result;
		} catch (err) {
			error.value =
				err instanceof Error ? err.message : "Failed to activate auto-charge";
			throw err;
		} finally {
			loading.value = false;
		}
	};

	const disableAutoCharge = async () => {
		loading.value = true;
		error.value = null;
		try {
			await $fetch<apiResponse>(
				`${useMainApiBase()}inicontent/billing/autocharge/disable`,
				{
					method: "POST",
					credentials: "include",
					params: { [`${database.value.slug}_sid`]: sessionID.value },
				},
			);
			await fetchSubscription();
		} catch (err) {
			error.value =
				err instanceof Error ? err.message : "Failed to disable auto-charge";
			throw err;
		} finally {
			loading.value = false;
		}
	};

	const approveCreditRequest = async (id: string) => {
		loading.value = true;
		error.value = null;
		try {
			const response = await $fetch<apiResponse>(
				`${useMainApiBase()}inicontent/billing/credit/request/${id}/approve`,
				{
					credentials: "include",
					params: { [`${database.value.slug}_sid`]: sessionID.value },
					method: "POST",
				},
			);
			return response.result;
		} catch (err) {
			error.value =
				err instanceof Error ? err.message : "Failed to approve credit request";
			throw err;
		} finally {
			loading.value = false;
		}
	};

	const rejectCreditRequest = async (id: string, reason?: string) => {
		loading.value = true;
		error.value = null;
		try {
			const response = await $fetch<apiResponse>(
				`${useMainApiBase()}inicontent/billing/credit/request/${id}/reject`,
				{
					credentials: "include",
					params: { [`${database.value.slug}_sid`]: sessionID.value },
					method: "POST",
					body: { reason },
				},
			);
			return response.result;
		} catch (err) {
			error.value =
				err instanceof Error ? err.message : "Failed to reject credit request";
			throw err;
		} finally {
			loading.value = false;
		}
	};

	const adminAdjustCredit = async (
		userId: string,
		amountCents: number,
		note?: string,
	) => {
		loading.value = true;
		error.value = null;
		try {
			const response = await $fetch<apiResponse>(
				`${useMainApiBase()}inicontent/billing/credit/adjust`,
				{
					credentials: "include",
					params: { [`${database.value.slug}_sid`]: sessionID.value },
					method: "POST",
					body: { userId, amount_cents: amountCents, note },
				},
			);
			return response.result;
		} catch (err) {
			error.value =
				err instanceof Error ? err.message : "Failed to adjust credit";
			throw err;
		} finally {
			loading.value = false;
		}
	};

	const setCustomPlan = async (
		userId: string,
		monthlyAmountUsd: number,
		usagePriceUsdPerGb: number,
	) => {
		loading.value = true;
		error.value = null;
		try {
			const response = await $fetch<apiResponse>(
				`${useMainApiBase()}inicontent/billing/custom-plan`,
				{
					credentials: "include",
					params: { [`${database.value.slug}_sid`]: sessionID.value },
					method: "POST",
					body: {
						userId,
						monthly_amount_cents: Math.round(monthlyAmountUsd * 100),
						usage_price_cents_per_gb: Math.round(usagePriceUsdPerGb * 100),
					},
				},
			);

			if (response?.code === "customPlanUpdated") {
				await fetchSubscription();
				return response.result;
			}

			throw new Error(
				(response?.code as string) || "Failed to update custom plan",
			);
		} catch (err) {
			error.value =
				err instanceof Error ? err.message : "Failed to update custom plan";
			throw err;
		} finally {
			loading.value = false;
		}
	};

	return {
		// State
		pricing,
		subscription,
		usage,
		loading,
		error,
		selectedDatabaseStorage,
		selectedAssetStorage,

		// Computed
		isDatabaseStorageExceeded,
		isAssetStorageExceeded,
		hasActiveSubscription,
		storagePercentageDB,
		storagePercentageAsset,

		// Methods
		paddleClientToken,
		createPaddleCheckoutSession,
		fetchPricing,
		fetchSubscription,
		fetchUsage,
		createCheckoutSession,
		loadSubscriptionData,
		cancelSubscription,
		upgradeSubscription,
		fetchTransactions,
		initiateCreditTopup,
		submitCreditRequest,
		fetchCreditRequests,
		approveCreditRequest,
		rejectCreditRequest,
		adminAdjustCredit,
		setCustomPlan,
		setupAutoCharge,
		activateAutoCharge,
		disableAutoCharge,
	};
};
