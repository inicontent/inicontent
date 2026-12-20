export default {
	en: {
		signinIdentifier: "Username or email",
		offlinePersistenceDisabled:
			"Offline saving is unavailable. Reconnect before saving; a failed save has not been queued.",
		offlineQuarantineNotice:
			"Unsynced work from an earlier version is preserved on this device and cannot be replayed safely. Contact your administrator for recovery before clearing site data.",
		// Confirmation messages
		areYouSure: "Are you sure?",
		folderNameRequired: "Folder name is required",
		deleteSelectedAssetsConfirm:
			"Delete {count} selected item(s)? This action cannot be undone.",
		deleteAssetConfirm: "Delete this asset?",
		deleteFolderConfirm:
			'Delete folder "{name}" and everything inside it? This action cannot be undone.',
		theFollowingActionIsIrreversible: "The following action is irreversible",

		// HTTP Methods
		get: "Read",
		post: "Create",
		put: "Update",

		// Log actions
		created: "Created",
		updated: "Updated",
		deleted: "Deleted",
		removed: "Removed",
		set: "Set",
		unset: "Unset",
		add: "Added",
		update: "Updated",
		newItem: "New item",
		anItem: "An item",
		asFollow: "as follows",
		latestActivities: "Latest activities",
		revertedToVersion: "Reverted to version",
		revertToVersion: "Revert to version",
		revertConfirmMessage:
			"This will restore the item to its state at the selected time. Are you sure?",
		revert: "Revert",
		revertSuccess: "Item reverted successfully",
		revertFailed: "Failed to revert item",

		// API
		apiDocumentation: "API Documentation",

		// Admin
		auth: "Authentication",
		importedRows: "Imported {count} rows",
		databaseExport: "Database export",
		databaseExportDescription:
			"Create a private archive of all schemas and records. Asset files are not included.",
		startDatabaseExport: "Create export",
		databaseExportFailed: "Database export failed",
		databaseExportExpires: "Available until {date}",
		databaseExportState: {
			queued: "Export queued",
			running: "Exporting database",
			completed: "Export ready",
			failed: "Export failed",
			expired: "Export expired",
		},
		forgotPassword: "Forgot password?",
		passwordMinimumLength: "Password must be at least 8 characters.",
		passwordsDoNotMatch: "Passwords do not match.",
		invalidResetLink: "This password reset link is invalid or expired.",
		backToSignIn: "Back to sign in",

		// Copy / paste schema fields
		copyFields: "Copy fields",
		pasteFields: "Paste fields from clipboard",
		noFieldsInClipboard: "No fields found in the clipboard",
		noFieldsToCopy: "There are no fields to copy",
		cutSuccessfully: "Cut successfully",

		// Computed fields
		computedExpression: "Computed expression",
		computedExpressionPlaceholder: "e.g. sum(5 * 6)",
		computedExpressionDocs: {
			whatIsIt: "What is it?",
			whatIsItBody:
				"A computed column is recalculated by the engine every time the row is saved. The result is stored on the row, is read-only, and can never be sent when creating or updating records. Prefix and suffix only change how the value is displayed.",
			example: "Worked example — order total",
			exampleBody:
				"Give the table an array `items` with `quantity` (id 5) and `price` (id 6), then this field computes the total over every item:\n`total = sum(5 * 6)`\n`items: [{quantity: 2, price: 250}, {quantity: 1, price: 100}]`\n`→ total = (2 × 250) + (1 × 100) = 600`",
			referencing: "Referencing fields",
			referencingBody:
				"Each field is referenced by the number in parentheses shown under its name — e.g. `items.quantity (5)` means field #5, the `quantity` row inside `items`.\nA number that matches a field id IS that field; a number that matches no field is a plain number. So `6 / 4` divides field #6 by field #4, while `314 / 100` divides by 100 (there is no field #100).",
			operators: "Operators",
			operatorsBody:
				"`+` add, `-` subtract, `*` multiply, `/` divide, `%` modulo, `(...)` grouping.\n`* / %` bind tighter than `+ -`: `2 * 3 + 4` equals 10, `2 * (3 + 4)` equals 14.",
			functions: "Array functions",
			functionsBody:
				"`sum`, `count`, `avg`, `min` and `max` run over the elements of an array-of-objects field. The argument is a full expression evaluated once per element, then aggregated:\n`sum(5 * 6)` = sum of `quantity × price` per item; `count(5)` = number of elements; `avg(5)` = average; `min(5)` / `max(5)` = lowest / highest.",
			decimals: "Decimals",
			decimalsBody:
				"There are no decimal literals — `.` is reserved for links, so `3.14` is a path, never 3.14. Fractional results are fine: `314 / 100` gives 3.14.",
			tables: "Related tables",
			tablesBody:
				"Hop into a linked table with `.`: `3.4` reads field #4 of the row linked by field #3. Hops work inside functions too: `sum(5 * 4.2)` = `quantity × product.price`.",
			children: "Computed children",
			childrenBody:
				"A computed field on a child of an array-of-objects column is recalculated once per element. Reference the element's own fields by id and hop into linked tables with `.`: with `items.quantity` = 4 and `items.product` = 3 (products have `price` = 2), `lineTotal = 4 * 3.2` computes `quantity × product.price` for every element.\nMissing or null operands write 0 instead of failing. Child values are read-only — sending them back when saving is rejected — and the child field must be `number`.\nIn a dashboard counter, pick the dotted field (e.g. `items.lineTotal`) with the Sum operation.",
			notes: "Notes",
			notesBody:
				"A field can't be computed and required / unique / regex at the same time — those are cleared when you set an expression. Computed fields are evaluated in dependency order, so one computed field can use another. Invalid expressions are rejected when the schema is saved.",
		},
		computedPrefix: "Prefix",
		computedSuffix: "Suffix",
		computedAffixPlaceholder: "Display only — e.g. $ or %",

		// Field types that differ from default
		fields: {
			html: "Rich Editor",
			json: "JSON",
			dateTime: "Date & time",
			dateRange: "Date range",
			dateTimeRange: "Date & time range",
			monthRange: "Month range",
			yearRange: "Year range",
			quarterRange: "Quarter range",
			computed: "Computed number",
		},

		apiDocs: {
			availableMethods: "Available methods",
			sessionNoticeTitle: "Session authentication",
			sessionNoticeDescription:
				"Send your session id in the Authorization header (Bearer <sessionId>) or as the scoped HttpOnly cookie.",
			sessionAsQuery: "Send it in the Authorization header:",
			sessionAsCookie:
				"Or let the browser send the scoped HttpOnly cookie on every request.",
			sessionAuthLinkPrefix: "Need a session id? Read",
			viewAuthDocs: "the auth docs",
			schemaTitle: "Schema fields",
			endpointPath: "Endpoint",
			queryParams: "Query parameters",
			requestExample: "Request",
			responseExample: "Response",
			responseFormat: "Response format",
			statusCode: "Status code",
			localeParam: "locale — preferred language code (e.g. en, ar, fr, es)",
			pageParam: "page — page number for pagination (default: 1)",
			limitParam: "limit — number of items per page (default: 25)",
			isSignedInParam:
				"isSignedIn — set to true to check if the session is valid",
			searchParam: "search — search query encoded in Inison format",
			columnsParam: "columns — comma-separated list of fields to return",
			sumColumnsParam:
				"columns — a column or comma-separated list; with nested, a dotted path like items.quantity",
			sumWhereParam:
				"where — optional Inison-encoded criteria; keys that resolve as children of the array root become per-element predicates",
			sumNestedParam:
				"nested — set to true to sum element-wise over an array-of-objects column",
			assetsUploadTitle: "Uploading assets",
			assetsUploadIntro:
				"Send a POST request to /assets or /assets/<folder> with one or more objects that describe the files you plan to upload.",
			assetsUploadStep1:
				"Each object must contain name, size, type, and extension. Arrays are supported if you upload multiple files at once.",
			assetsUploadStep2:
				"The API responds with the same fields plus id, createdAt, publicURL, and uploadURL.",
			assetsUploadStep3:
				"Upload the binary file to the returned uploadURL using a standard POST request.",
			assetsUploadCustomEndpoint:
				"If you rely on a custom upload endpoint, include publicURL in the initial /assets request and the API will skip returning uploadURL.",
			noSchemaFields: "No schema fields were found for this table.",
			tableNotFoundTitle: "Table not found",
			tableNotFoundDescription:
				"Double-check the slug or pick another table from the list.",
			backToTables: "Back to API tables",
			realtime: {
				enabled: "Realtime enabled",
				title: "Realtime updates",
				description:
					"This table broadcasts live data changes over a WebSocket connection. Connect to the endpoint below and subscribe to receive create, update, and delete events as they happen.",
				endpointLabel: "WebSocket endpoint",
				subscribeLabel: "Subscribe message",
				subscribeHint:
					"Send this message right after the connection opens. {database} and {table} are the slugs of your database and table. The server authorizes the subscription from the WebSocket upgrade request (Authorization header or scoped cookie), not from this message.",
				eventsLabel: "Incoming events",
				eventsHint:
					"The server pushes data_change messages with an action of create, update, or delete. Lost connections are retried automatically.",
			},
			tableEndpoints: {
				title: "Table endpoints",
				listTitle: "List items",
				listDescription:
					"List all items in the {table} table with pagination and filtering.",
				singleTitle: "Get single item",
				singleDescription:
					"Get a single item by its ID from the {table} table.",
				createTitle: "Create item",
				createDescription: "Create a new item in the {table} table.",
				updateTitle: "Update item",
				updateDescription:
					"Update an existing item in the {table} table by its ID.",
				deleteTitle: "Delete item",
				deleteDescription: "Delete an item from the {table} table by its ID.",
				schemaTitle: "Get table schema",
				schemaDescription:
					"Returns the schema definition for the {table} table.",
				logsTitle: "Activity logs",
				logsDescription: "Returns recent activity logs for the {table} table.",
				sumTitle: "Sum columns",
				sumDescription:
					"Sum one or more columns of the {table} table. Pass a dotted column (e.g. items.quantity) with nested=true to sum element-wise over an array-of-objects column.",
			},
			auth: {
				title: "Authentication endpoints",
				description:
					"Use the following endpoints to create sessions. Send the session id as Authorization: Bearer <sessionID> on subsequent requests.",
				signinDescription:
					"Authenticate an existing user by providing username and password. Returns a session id that must be sent as a Bearer token on subsequent requests.",
				signinEndpoint: "/auth/signin",
				usernameField: "username — unique identifier for the account",
				passwordField:
					"password — plain text password that will be hashed on the server",
				signupDescription:
					"Create a new user by creating an item in the users table. There is no /auth/signup route.",
				signupEndpoint: "/users",
				currentDescription:
					"Returns the full user object for the session sent in the Authorization header or scoped cookie.",
				currentEndpoint: "/auth/current",
				signoutDescription:
					"Invalidates the active session and clears the related cookie. Add ?allDevices=true to revoke every session for the user.",
				signoutEndpoint: "/auth/signout",
				resetRequestDescription:
					"Request a password reset email. Sends a token to the registered email address.",
				resetRequestEndpoint: "/auth/reset",
				resetRequestEmailField: "email — the registered email address",
				resetCompleteDescription:
					"Set a new password using the token received via the password reset email. Revokes outstanding sessions.",
				resetCompleteEndpoint: "/auth/reset",
				resetTokenField: "token — the reset token from the email link",
				resetPasswordField: "password — new password (minimum 8 characters)",
				signupSchemaTitle: "Users schema",
				cookieHint:
					"A successful sign-in also sets the HttpOnly {param} cookie. Agents should send Authorization: Bearer <sessionID> instead; query-string sessions are not accepted.",
			},
			publicApi: {
				title: "Public API",
				description:
					"Read-only access to tables that have been made publicly visible. No authentication required.",
				collectionEndpoint: "List items",
				singleEndpoint: "Get single item",
			},
		},

		// Relative date terms
		relativeGroup: "Relative",
		relativePlaceholder: "e.g. 3 days ago",

		// Plural examples
		items: {
			zero: "No items",
			one: "{{count}} item",
			other: "{{count}} items",
		},

		compression: {
			label: "Compression",
			description: "Compression reduces used space but might slow down results",
			videoLarge:
				"Large video detected ({size}). We'll optimize it locally before uploading.",
			videoHuge:
				"Huge video detected ({size}). Compression happens locally and may take a while.",
			pdfLarge:
				"Large PDF detected ({size}). We'll rebuild it in your browser before upload.",
			pdfHuge:
				"Huge PDF detected ({size}). Rendering pages locally may take some time.",
		},

		// Schema fields - assets
		optimizeAssetsDescription:
			"Automatically compress and optimize uploaded files for better performance",

		// AI Chatbot
		chatNoChangesApplied:
			"No changes were applied by this reply. Review and apply a proposal to save changes.",
		chatAddAttachment: "Attach a file",
		chatRemoveAttachment: "Remove attachment",
		chatAttachmentOnlyRequest: "Work from the attached file.",
		chatAttachmentTooLarge: "Attachments must be {size} or smaller.",
		chatAttachmentsTooMany: "You can attach up to {count} files per message.",
		chatAttachmentsTotalTooLarge:
			"Attachments for one message must total {size} or less.",
		chatAttachmentUnsupported:
			"The assistant cannot read “{extension}” files, so {name} was not attached.",
		chatAttachmentEmpty: "{name} is empty, so it was not attached.",
		chatAttachmentUploadFailed: "Could not upload {name}. Try again.",
		chatbot: "AI Assistant",
		chatWelcomeDefault:
			"Hi! I can help you create new database tables or modify existing ones. Describe what you need and I'll generate the schemas for you.",
		chatWelcomeScopedDatabase:
			"Hi! I can help you create and update tables in this database. For creating a new database, use the Inicontent database workspace.",
		chatWelcomeTables:
			"I'm ready to help you design and manage your database tables. You can ask me to create new tables or edit existing ones.",
		chatWelcomePages:
			"I can help you build website pages. Describe the page you'd like and I'll generate the structure.",
		chatPlaceholder: "Describe a database you'd like to build...",
		chatPlaceholderScopedDatabase:
			"Describe the tables you want to create or update in this database...",
		chatPlaceholderShort: "Type a message...",
		applied: "Applied",
		billing: "Billing",
		chatPaidPlanRequired:
			"This AI assistant is available only with an active paid plan.",
		close: "Close",
		continue: "Continue",
		continued: "Continued",
		dataPreview: "Data Preview",
		generatingMoreTables: "Generating the remaining tables...",
		homePage: "Home page",
		namesUpdated: "Names updated",
		newChat: "New chat",
		pagePreviewUnavailable:
			"Live page preview is available in the Inicontent website builder.",
		published: "Published",
		role: "Role",
		applyChanges: "Apply changes",
		skipAiHelp: "Skip AI help",
		publishData: "Publish data",
		translateData: "Translate",
		// Table settings - realtime sync
		realtime: "Realtime sync",
		enableRealtimeSync: "Enable realtime data sync",
		realtimeEnabled: "Realtime sync enabled",
		connectingToRealtime: "Connecting to realtime sync...",
		cacheDescription:
			"Cache shows results faster but might increase database size",
		tableSchedules: "Table schedules",
		addSchedule: "Add schedule",
		runNow: "Run now",
		runAllActive: "Run all active",
		noActiveSchedules: "No active schedules to run",
		allActiveSchedulesRan: "All active schedules executed successfully",
		someSchedulesFailed: "{count} schedule(s) failed to execute",
		editSchedule: "Edit schedule",
		cronExpression: "Cron expression",
		payloadTemplate: "Payload template",
		nextRunAt: "Next run",
		lastRunAt: "Last run",
		lastError: "Last error",
		excludeDays: "Exclude days",
		excludeDaysHelp:
			"Checked days will be skipped even if the cron expression matches them.",
		excludedDays: "Excluded days",
		noExcludedDays: "None",
		payloadHelp:
			"Use a JSON object or an Inison-stringified object for the row you want to create.",
		payloadTemplateVariablesHelp:
			"Templates: {{ now }}, {{ now + 2h }}, {{ now|iso }}, {{ today|date }}, {{ schedule.id }}, {{ database.slug }}, {{ table.slug }}, {{ run.iso }}.",
		previewResolvedPayload: "Preview resolved payload",
		resolvedPayloadPreview: "Resolved payload preview",
		formatJSON: "Format as JSON",
		fillExample: "Fill example",
		customCronHint: "Use a standard 5-part cron expression in UTC.",
		presetDescriptionHourly: "Runs once every hour.",
		presetDescriptionDaily: "Runs once every day at midnight UTC.",
		presetDescriptionWeekly: "Runs every Monday at midnight UTC.",
		presetDescriptionMonthly:
			"Runs on the first day of each month at midnight UTC.",
		presetDescriptionCustom:
			"Use your own cron expression for advanced schedules.",
		scheduleSummaryNoExcluded: "This schedule will run on all matching days.",
		scheduleSummaryWithExcluded: "This schedule will skip: {days}.",
		tableDemo: "Table preview",

		billingUi: {
			title: "Billing & Subscription",
			subtitle: "Manage your plan, invoices, and payment settings.",
			noSubscriptionTitle: "No active subscription",
			noSubscriptionBody:
				"Choose a plan to enable billing and unlock storage features.",
			choosePlanTitle: "Choose your plan",
			currentPlanTitle: "Current plan",
			statusLabels: {
				past_due: "Past due",
			},
			upgradePlanTitle: "Upgrade or change plan",
			storageUsageTitle: "Storage usage",
			storageLimitExceededTitle: "Storage limit exceeded",
			storageLimitExceededBody:
				"You are exceeding your storage quota. Consider upgrading your plan or removing unused data.",
			invoicesEmpty: "No invoices yet.",
			paymentSettingsTitle: "Payment settings",
			paymentMethodTitle: "Payment Method",
			paymentMethodSubtitle: "Manage your payment method on PayPal",
			billingEmailTitle: "Billing Email",
			autoRenewalTitle: "Auto-renewal",
			autoRenewalMessage:
				"{{status}} - Your subscription will {{action}} at the end of the billing period.",
			autoRenew: {
				renew: "automatically renew",
				notRenew: "not renew",
				enable: "Enable Auto-renewal",
				disable: "Disable Auto-renewal",
			},
			cancelModalTitle: "Cancel Subscription",
			cancelModalBody:
				"Are you sure you want to cancel your subscription? You will lose access to paid features at the end of the current billing period.",
			cancelModalKeep: "Keep Subscription",
			cancelModalConfirm: "Yes, Cancel",
			invoiceId: "Transaction ID",
			downloadPdf: "Download PDF",
			checkoutSuccess: {
				processingPayment: "Processing your payment...",
				subscriptionActivated: "Subscription Activated!",
				thankYou: "Thank you for choosing Inicontent.",
				orderId: "Order ID",
				firstProject: "You can now create your first project.",
				confirmationEmail:
					"A confirmation email has been sent to your PayPal email address. To get started, head to your dashboard and create your first CMS database.",
				errors: {
					noPaymentToken: "No payment token found. Please try again.",
					failedToProcess: "Failed to process payment. Please contact support.",
					paymentProcessingFailed: "Payment processing failed",
				},
			},
			checkoutCanceled: {
				title: "Checkout Canceled",
				description:
					"Your subscription was not completed. No charges were made.",
				supportMessage:
					"If you encountered any issues during checkout, please contact our support team:",
			},
			credit: {
				balance: "Credit Balance",
				balanceSubtitle: "Your account credit used for monthly charges.",
				topupTitle: "Add Account Credit",
				topupDescription:
					"Add credit via PayPal. Your credit will be used to pay monthly charges automatically.",
				amount: "Amount (USD)",
				amountPlaceholder: "Enter amount",
				youWillAdd: "You will add",
				payWithPayPal: "Pay with PayPal",
				amountTooLow: "Minimum amount is $1",
				amountTooHigh: "Maximum amount is $1,000",
				topupFailed: "Failed to initiate top-up. Please try again.",
				topupSuccess: "Credit Added Successfully",
				topupSuccessDescription: "Your account credit has been updated.",
				topupCanceled: "Top-up Canceled",
				topupCanceledDescription:
					"Your PayPal payment was canceled. No charges were made.",
				processingTopup: "Processing your payment…",
				orderId: "Order ID",
				requestTitle: "Request Bank Transfer Credit",
				requestDescription:
					"Submit a bank transfer request. An admin will verify and apply the credit to your account.",
				note: "Transfer Reference / Note",
				notePlaceholder: "Enter bank transfer reference or additional notes",
				noteRequired: "Please provide a transfer reference or note",
				requestSubmitted:
					"Your credit request has been submitted. An admin will review it shortly.",
				requestFailed: "Failed to submit credit request. Please try again.",
				pendingRequests: "Pending Credit Requests",
				noPendingRequests: "No pending credit requests",
				refreshRequests: "Refresh",
				requestUser: "User",
				requestAmount: "Amount",
				requestNote: "Note",
				requestStatus: "Status",
				graceWarning:
					"Your subscription is in a grace period. Please add credit before the grace period expires to avoid suspension.",
			},
			autoCharge: {
				title: "PayPal Auto-Charge",
				subtitle:
					"Automatically charge your PayPal account when credit is insufficient.",
				statusEnabled: "Enabled",
				enable: "Enable Auto-Charge",
				disable: "Disable Auto-Charge",
				activating: "Activating auto-charge…",
				activatedTitle: "Auto-Charge Enabled",
				activatedDescription:
					"Your PayPal account has been saved. Monthly charges will be collected automatically.",
				activationFailed: "Failed to activate auto-charge",
				missingApprovalSession: "Missing approval session. Please try again.",
				setupCanceled: "Auto-Charge Setup Canceled",
				setupCanceledDescription:
					"You canceled the PayPal authorization. Auto-charge was not enabled.",
			},
		},

		pricingUi: {
			title: "Choose Your Plan",
			subtitle: "Simple, transparent pricing with no hidden fees.",
			databaseStorageLabel: "Database Storage (GB)",
			assetStorageLabel: "Asset Storage (GB)",
			currentUsage: "Current Storage Usage",
			usageWarning:
				"You are exceeding your storage quota. Consider upgrading your plan.",
			faqTitle: "Frequently Asked Questions",
			faq: {
				changePlanTitle: "Can I change my storage plan anytime?",
				changePlanBody:
					"Yes. You can upgrade or downgrade your storage plan at any time. Changes take effect on your next billing cycle.",
				exceedQuotaTitle: "What happens if I exceed my storage quota?",
				exceedQuotaBody:
					"You will be notified when you approach your limit. If you exceed it, we will bill you for the additional storage at our stated rates.",
				contractTitle: "Is there a long-term contract?",
				contractBody:
					"No. All plans are month-to-month with no long-term commitment. You can cancel anytime.",
				annualDiscountTitle: "Do you offer annual discounts?",
				annualDiscountBody:
					"Contact our sales team for custom enterprise pricing and volume discounts.",
			},
		},

		pricingPageUi: {
			headerTitle: "Pricing Plans",
			headerSubtitle:
				"Simple, transparent pricing with no hidden fees. Pay only for what you use.",
			ctaTitle: "Ready to get started?",
			ctaSubtitle:
				"Join thousands of developers using Inicontent to manage their content.",
			viewSubscription: "View Your Subscription",
		},

		// JSON Field

		// Dashboards
		databases: "Databases",
		region: "Region",
		selectRegion: "Select a region",
		regionNotFound: "That region was not found",
		regionMismatch: "This deployment is pinned to a different region",
		regionDisabled: "That region is not available",
		regionUnavailable: "This deployment's region is unavailable",
		regionCatalogUnavailable: "The region catalog is unavailable",
		regionNotAcceptingDatabases: "This region is not accepting new databases",
		createDatabase: "Create database",
		create: "Create",
		adminUsername: "Administrator username",
		adminPassword: "Administrator password",
		adminPasswordConfirm: "Confirm administrator password",
		adminEmail: "Administrator email",
		databaseSlugHint:
			"Letters, numbers, hyphens and underscores. A double hyphen (--) is reserved for the region.",
		databaseAdminUsernameHint:
			"The username for this database's first administrator. It is separate from your global account.",
		databaseAdminEmailHint:
			"The first administrator's email address, used for account recovery inside this database.",
		databaseAdminPasswordHint:
			"At least 8 characters. Stored as a hash; never copied from your global account.",
		databaseCreatedTitle: "Database created",
		databaseCreatedHint:
			"Sign in at the database's own address to save these credentials in your browser.",
		databaseLoginUrlLabel: "Sign-in address",
		openDatabaseLogin: "Open database login",
		basicInformation: "Basic information",
		basicInformationDescription: "Set database details and default locale.",
		buildTables: "Build tables",
		buildTablesDescription:
			"Describe your tables and we will generate a starter schema.",
		languages: {
			ar: "Arabic",
			en: "English",
			fr: "French",
			es: "Spanish",
		},
		dashboardName: "Dashboard name",
		dashboardSettings: "Dashboard settings",
		editDashboard: "Edit dashboard",
		createDashboard: "Create dashboard",
		dashboardPreview: "Dashboard preview",
		addWidget: "Add widget",
		editWidget: "Edit widget",
		widgetTitle: "Widget title",
		untitledWidget: "Untitled widget",
		noWidgets: "No widgets yet. Add one to get started.",
		widgetCount: {
			zero: "No widgets",
			one: "{count} widget",
			other: "{count} widgets",
		},
		line: "Line chart",
		bar: "Bar chart",
		pie: "Pie chart",
		table: "Table",
		lineChart: "Line chart",
		barChart: "Bar chart",
		pieChart: "Pie chart",
		sourceTable: "Source table",
		selectTable: "Select table",
		selectField: "Select field",
		selectType: "Select type",
		groupBy: "Group by",
		dateField: "Date field",
		dateRange: "Date range",
		last7Days: "Last 7 days",
		last30Days: "Last 30 days",
		last90Days: "Last 90 days",
		lastYear: "Last year",
		allTime: "All time",
		limit: "Limit",
		noData: "No data",
		otherSlices: "Other",
		columnsToDisplay: "Columns to display",
		sortField: "Sort by",
		sortOrder: "Sort order",
		asc: "Ascending",
		desc: "Descending",

		// Translation drawer
		translateItem: "Translate item",
		original: "Original",
		noSecondaryLanguages:
			"No secondary languages are configured for this database.",
		noTranslatableFields: "No translatable text fields found in this table.",
		translationPlaceholder: "Enter translation…",
		translationsSaved: "Translations saved",
		translationCount: "{count} translations",
		translated: "Translated",

		passkey: {
			securityTitle: "Passkey Security",
			description:
				"Register a passkey to sign in using your device verification.",
			register: "Register passkey",
			enrollmentTitle: "Set up a passkey",
			enrollmentPrompt:
				"Would you like to set up a passkey for faster, more secure sign-in on this device?",
			notNow: "Not now",
			notSupported: "This browser or device does not support passkeys.",
			hint: "You can use Face ID, Touch ID, or a security key after registration.",
			registeredSuccessfully: "Passkey registered successfully.",
			registrationFailed: "Passkey registration failed.",
			signin: "Sign in with passkey",
			signinHintUsername:
				"Enter your username or email, then continue with passkey.",
			signinHintDevice:
				"Use your device verification (Face ID, Touch ID, or security key).",
			signinFailed: "Passkey sign-in failed.",
		},

		// Email settings
		emailConfig: {
			use_custom_smtp: "Use Custom SMTP",
			from_name: "Sender Name",
			smtp_host: "SMTP Host",
			smtp_port: "SMTP Port",
			smtp_user: "SMTP Username",
			smtp_pass: "SMTP Password",
			smtp_secure: "Secure Connection (TLS)",
		},
		smtpPasswordUnchanged: "Leave blank to keep the current password",
		emailSendFailed: "The email could not be sent. Check the email settings.",

		// Email template editor
		templates: "Email templates",
		emailTemplates: {
			variables: "Variables",
			variableName: "Variable name (e.g. booking_date)",
			add: "Add",
			contentPlaceholder:
				"<mjml>…</mjml> markup (or plain text) — placeholders like {{@user.email}} and {{@data.field}} are replaced on send.",
			preview: "Preview with sample data",
			previewLoading: "Rendering preview…",
			previewSubject: "Subject",
			previewEmpty: "Start writing to see the preview.",
			recordFieldsHint:
				"Every field of the record that triggers the email is available as {{field}} or {{@data.field}}; the current user as {{@user.field}}.",
			sendTest: "Send test",
			sendTestHint:
				"Sends the current template (even unsaved) to the email address below.",
			testRecipient: "Recipient email",
		},
		emailTemplatesUi: {
			settings: "Template settings",
			name: "Name",
			namePlaceholder: "e.g. welcome",
			subject: "Subject",
			subjectPlaceholder: "e.g. Welcome {{@user.username}}!",
			content: "Content",
			nameRequired: "A template name is required",
			saveFailed: "Save failed",
			back: "Back",
			new: "New template",
			empty:
				"No email templates yet. Create your first one to use it in flow email rules.",
			rowsHint:
				"Referenced by flow email rules — the name is used in your automation.",
		},
		mjmlBuilder: {
			visual: "Visual",
			code: "Code",
			addBlock: "Add block",
			props: "Block settings",
			categories: {
				basic: "Basics",
				layout: "Layout",
				sections: "Sections",
			},
			blocks: {
				text: "Text",
				heading: "Heading",
				image: "Image",
				video: "Video",
				button: "Button",
				divider: "Divider",
				spacer: "Spacer",
				columns: "Two columns",
				emailHero: "Hero",
				emailHeader: "Header",
				emailFeatures: "Features",
				emailCta: "Call to action",
				emailSocial: "Social links",
				emailFooter: "Footer",
				emailLogos: "Logos",
				emailQuote: "Quote",
				emailTicket: "Ticket",
				raw: "Custom markup",
			},
			variant: "Design",
			drag: "Drag to reorder",
			socialLinks: "links",
			previewHidden: "Preview hidden — pick a device to show it.",
			thumbnailLoading: "Rendering…",
			thumbnailEmpty: "No preview",
			moveUp: "Move up",
			moveDown: "Move down",
			addAbove: "Add above",
			addBelow: "Add below",
			delete: "Delete",
			cancel: "Cancel",
			deleteConfirm: "Delete this block?",
			empty: "Your email is empty — pick a block from the palette to start.",
			columnEmpty: "Empty column",
			columnHint:
				"Blocks you add from the palette are inserted into this column.",
			rawSummary: "Custom markup kept as-is",
			codeHint:
				"Paste or edit MJML markup. Switching back to Visual rebuilds the blocks from this code.",
			duplicate: "Duplicate",
			fullPreview: "Full-email preview",
			backToEditor: "Back to editor",
			previewSample: "Sample data",
		},

		// Offline / sync
		offlineReconnect: "Connection restored. Sync your saved changes now.",
		offlineBlockedIntro:
			"Sync is blocked by this change. Edit and retry it, or discard it to continue.",
		offlineDiscard: "Discard change",
		offlineEditRetry: "Save and retry",
		offlineInvalidJson: "Enter a valid JSON object.",
		offlineNoSearchColumns:
			"This reference table has no searchable columns. Enter an ID or configure searchable columns.",
		offlinePickManually:
			"Multiple matches found. Pick manually by entering the exact item ID.",
		offlineReferenceNotFound:
			"No matching item found. Enter an ID or correct the search text.",
		offlineInvalidReference: "The reference could not be resolved.",
		offlineMissingDependency:
			"A referenced offline item is missing. Replace its temporary ID or discard this change.",
		offlineDependencyCycle:
			"Offline items reference each other in a cycle. Edit their references.",
		offlineMissingCreatedId:
			"The server did not return the created item ID. Check the server before retrying.",
		offlineSyncFailed: "Sync failed. Review the change and retry.",
		online: "Online",
		offline: "Offline",
		"This {url} is not allowed": "This {url} is not allowed",
		onlineTooltip: "Connected to the server",
		offlineTooltip:
			"You are offline. Changes are saved locally. Use Sync now when connected.",
		syncingPending: "Syncing…",
		pendingChanges: "{count} pending change(s)",
		syncNow: "Sync now",
		conflictsPending: "{count} conflict(s) to resolve",
		updateAvailable: "Update available",
		updateAvailableHint:
			"A new version is ready. Update to get the latest fixes.",
		installApp: "Install app",
		resolveConflicts: "Resolve conflicts",
		conflictModalIntro:
			"Your offline change conflicts with a newer version on the server. Choose which version to keep.",
		noConflicts: "No conflicts to resolve",
		discardAll: "Discard all",
		localVersion: "Your version",
		serverVersion: "Server version",
		keepLocal: "Keep mine",
		keepServer: "Keep server",
		changeQueuedForSync: "Change queued for sync",
		localChangeDiscarded: "Local change discarded",
		allLocalChangesDiscarded: "All local changes discarded",
		queuedOfflineToast: "Change saved locally. Use Sync now when connected.",
		createFailed: "Could not create the item.",
		updateFailed: "Could not update the item.",
		deleteFailed: "Could not delete the item.",
		logoutLocalOnly:
			"Signed out on this device, but the server could not confirm it.",
		errorFetchingSchema: "Could not fetch the table schema.",

		// Document scanner
		documentScanner: "Document scanner",
		camera: "Camera",
		uploadImage: "Upload image",
		openCamera: "Open camera",
		capture: "Capture",
		retake: "Retake",
		reset: "Reset",
		cameraUnavailable: "Camera unavailable",
		loadingScanner: "Loading document scanner",
		error: "Error",
		retry: "Retry",
		dropImageOrClick: "Drop an image here, or click to browse",
		preview: "Preview",
		extractingDocument: "Extracting document",
		ocr: "OCR",
		language: "Language",
		extractedText: "Extracted text",
		copy: "Copy",
		insertAsText: "Insert as text",
		insertAsImage: "Insert as image",
		useThisScan: "Use this scan",
		documentNotDetected: "Document not detected",
		adjustCorners: "Adjust corners",
		dragHandlesToAdjust:
			"Drag the green handles to outline the card, then apply.",
		cancel: "Cancel",
		applyCrop: "Apply crop",
		scanDocument: "Scan document",

		// Platform workspaces (pages, blocks, templates, billing)
		openInPlatform: "Open in Inicontent",
		platformFeatureIntro:
			"The {{feature}} workspace is part of the Inicontent platform.",
		platformFeatureAt: "Open it at:",
		platformFeatureHint:
			"You'll be signed in automatically with your current session.",

		// Backups
		backups: "Backups",
		backupsAdminOnly: "Only the database owner (admin) can manage backups.",
		createBackup: "Create backup",
		backupName: "Backup name",
		backupNamePlaceholder: "e.g. Before launch day",
		backupNameHelp:
			"Leave empty to auto-generate a name with the date and time.",
		backupType: "Backup type",
		fullBackup: "Full database",
		tableBackup: "Table",
		fullBackupHelp:
			"Snapshot the whole database folder (all tables and metadata) as a raw archive.",
		tableBackupHelp: "Snapshot a single table folder as a raw archive.",
		backupCreatedSuccessfully:
			"Backup started. It will appear here when finished.",
		backupDeletedSuccessfully: "Backup deleted",
		backupOrigin: "Origin",
		automaticBackup: "Automatic",
		manualBackup: "Manual",
		backupSize: "Size",
		backupState: "State",
		queued: "Queued",
		running: "Running",
		completed: "Completed",
		failed: "Failed",
		restoring: "Restoring",
		restoreBackup: "Restore backup",
		restoreScope: "Restore scope",
		restoreWarning:
			"Restoring overwrites existing data with the content of this backup. This action cannot be undone.",
		restoreConfirmation: "Confirmation",
		restoreConfirmationHelp: "I understand this will overwrite existing data.",
		restoreStarted: "Restore started. You will be notified when it completes.",
		restore: "Restore",
		backupScopeTable: "Table (whole folder)",
		backupScopeTableSchema: "Table schema only",
		backupScopeTableData: "Table data only",
		backupScopeDatabaseSchema: "All table schemas",
		backupScopeDatabaseData: "All table data",
		backupScopeDatabaseFull: "Entire database (schemas + data)",
		folder: "Folder",
		folderName: "Folder name",
		refresh: "Refresh",
		delete: "Delete",
		rename: "Rename",
		renameFolder: "Rename folder",
		renameAsset: "Rename file",
		newName: "New name",
		assetRenamedSuccessfully: "Renamed successfully",
		assetRenameFailed: "Could not rename this item",
		assetNameRequired: "Name is required",
		assetNameInvalid: 'A name cannot contain "/"',
		assetNameUnchanged: "That is already the current name",
		createdAt: "Created at",
		actions: "Actions",
		accessDenied: "Access denied",
		backToAdmin: "Back to admin",
		checkoutFailed: "Checkout failed. Please try again.",
		errorDomainHint: "This address is not allowed to open Inicontent here. Open the app from its own domain instead.",
		errorOfflineHint: "Check your internet connection, then try again. Anything you already saved on this device is still here.",
		errorRegionHint: "This link may be outdated, or the region may be temporarily unavailable. Try again in a moment, or return home.",
		errorNotFoundHint: "This page does not exist. Check the address for typos, or use the buttons below to get back.",
		errorAccessHint: "You do not have permission to view this page. Sign in with an account that has access, or return home.",
		errorGenericHint: "Something went wrong on our side. Please try again in a moment — if it keeps happening, contact support.",
		playgroundAssetTooLarge: "Demo files are limited to 5 MB each",
		playgroundAssetTypeNotAllowed: "This file type is not allowed in the demo (images and PDF only)",
		playgroundAssetQuotaExceeded: "Demo storage limit reached (25 files / 25 MB) — delete a file or start a new demo",
		playgroundAssetImportDisabled: "Importing files by URL is disabled in the demo — upload files directly",
		folderCreatedSuccessfully: "Folder created successfully",
		deleteBackupConfirm:
			'Delete backup "{name}"? This action cannot be undone.',
		// ── Page builder ─────────────────────────────────────
		itemsLabel: "Items",
		builder: "Builder",
		style: "Style",
		config: "Config",
		type: "Type",
		clear: "Clear",
		pageConfig: "Page config",
		save: "Save",
		saveSuccess: "Saved successfully",
		duplicate: "Duplicate",
		clonePage: "Clone page",
		clonePageHint:
			"Choose which components of this page to clone. Static copies are independent; live references stay shared.",
		cloneFailed: "Clone failed",
		translation: {
			sharedBlockNotice:
				"This block is shared across pages — translating it here will show everywhere it is used.",
			translatedFields: "{count} fields translated",
			noFieldTranslations:
				"No translations for this block yet — showing the default text.",
			resetFields: "Reset to default",
			translatedPageFields:
				"Translated: {paths} — remaining fields fall back to the default text.",
			noPageTranslations:
				"No translations for this page yet — showing the default text.",
			slugTaken: 'The slug "{slug}" is already used in this language.',
		},
		publish: "Publish",
		newBlock: "New block",
		moveUp: "Move up",
		moveDown: "Move down",
		addAbove: "Add above",
		addBelow: "Add below",
		deleteGlobally: "Delete globally",
		removeFromPage: "Remove from page",
		blocks: "Blocks",
		blocksHint: "Reuse a block already saved on this site.",
		blocksLinkLive: "Link (live)",
		blocksCopyStatic: "Copy (static)",
		noBlocks: "No saved blocks to reuse yet.",
		device: "Device",
		desktop: "Desktop",
		tablet: "Tablet",
		mobile: "Mobile",
		hidePreview: "Hide preview",
		inputsAreInvalid: "Inputs are invalid",
		label: "Label",
		link: "Link",
		preHeadingLink: "Pre-heading Link",
		preHeading: "Pre-heading",
		heading: "Heading",
		description: "Description",
		tag: "Tag",
		design: "Design",
		announcement: "Announcement",
		text: "Text",
		button: "Button",
		icon: "Icon",
		logo: "Logo",
		logoType: "Logo Type",
		menu: "Menu",
		buttons: "Buttons",
		newsletter: "Newsletter",
		title: "Title",
		placeholder: "Placeholder",
		copyright: "Copyright",
		social: "Social",
		images: "Images",
		currency: "Currency",
		name: "Name",
		price: "Price",
		yearlyPrice: "Yearly Price",
		features: "Features",
		isFeatured: "Featured",
		quote: "Quote",
		position: "Position",
		question: "Question",
		answer: "Answer",
		image: "Image",
		loop: {
			setupHint:
				"Pick a data table in the settings to loop through your content.",
			dataSource: "Data Source",
			sourceMode: "Source mode",
			modeTable: "Table",
			modeManual: "Manual",
			manualCards: "Cards (JSON)",
			manualPlaceholder:
				'[{ "image": "https://…", "title": "Card title", "subtitle": "…", "tag": "…", "meta": "…", "description": "…", "link": "…" }]',
			manualHint:
				"Edit cards directly — one object per card. Optional fields: image, subtitle, tag, meta, description, link.",
			invalidJson: "Invalid JSON — make sure it's a valid array of objects.",
			formatJson: "Format JSON",
			clearCards: "Clear all cards",
			table: "Table",
			selectTable: "Select a table",
			items: "Items",
			loading: "Loading…",
			imageField: "Image column",
			titleField: "Title column",
			subtitleField: "Subtitle column",
			tagsField: "Badge column",
			metaField: "Meta column",
			logosStyle: "Logo strip",
			logosFilter: "Logo filter",
			logosMarquee: "Marquee scroll",
			filterNone: "None",
			filterGrayscale: "Grayscale",
			filterSepia: "Sepia",
			filterBrand: "Colorize (brand)",
			descriptionField: "Description column",
			linkField: "Link column",
			selectColumn: "Select a column",
			noMatchingColumns: "No columns of this type in the selected table.",
			buttonLabel: "Button label",
			buttonCard: "Card button",
			clickableHint:
				"Leave the button label empty and set a link to make the entire card clickable.",
			linkToPage: "Link to a page",
			selectPage: "Select a page",
			linkHint:
				"Dynamic page — its [segment] slots are filled from each item automatically (matching column → slug → id).",
			cardHeaderTemplate: "Card header template",
			cardHeaderPlaceholder: "e.g. {{price}} $",
			cardHeaderHint:
				"Extra line above the title. Use {{columnName}} to pull values from each row/item.",
			tagFilter: "Show tag filter",
			tagFilterHint:
				"Renders a clickable tag bar between the heading and the cards when tags exist.",
			allTags: "All",
			limit: "Number of items",
			noTableSelected: "Select a table to map columns.",
			heading: "Heading",
			responsive: "Responsive",
		},
		form: {
			setupHint: "Pick a data table in the settings to collect submissions.",
			dataSource: "Data Source",
			table: "Table",
			selectTable: "Select a table",
			columnsHint:
				"Columns show in the form in the order of your table schema.",
			fieldLabel: "Label",
			required: "Required",
			noTableSelected: "Select a table to start mapping fields.",
			media: "Media",
			heading: "Heading",
			submit: "Submit",
			submitting: "Submitting…",
			submitLabel: "Submit button label",
			successMessage: "Success message",
			submitSuccess: "Thanks! Your submission has been received.",
			submitFailed: "Submission failed. Please try again.",
			requiredError: "is required",
			selectOption: "Select an option",
			step: "Step",
			steps: "Steps",
			stepSize: "Fields per step",
			stepTitles: "Step titles",
			next: "Next",
			back: "Back",
			demoName: "Name",
			demoEmail: "Email",
			demoSubject: "Subject",
			demoMessage: "Message",
			demoConsent: "I agree to the processing of my data",
			demoSubjectGeneral: "General inquiry",
			demoSubjectSupport: "Support",
			demoSubjectSales: "Sales",
			responsive: "Responsive",
		},
		product: {
			setupHint:
				"Pick a data table in the settings to render one product's details.",
			dataSource: "Data Source",
			table: "Table",
			selectTable: "Select a table",
			pageHint:
				"On a single-product page the renderer reads the table bound to this page and maps the columns above onto the current item.",
			noTableSelected: "Select a table to map columns.",
			galleryField: "Images column",
			titleField: "Title column",
			taglineField: "Tagline column",
			priceField: "Price column",
			oldPriceField: "Old price column",
			descriptionField: "Description column",
			ratingField: "Rating column",
			reviewsField: "Reviews column",
			badgeField: "Badge column",
			selectColumn: "Select a column",
			buyCard: "Buy button",
			buttonLabel: "Button label",
			addToCart: "Add to cart",
			linkToPage: "Link to a page",
			selectPage: "Select a page",
			currency: "Currency",
			specs: "Specifications & settings",
			heading: "Heading",
			responsive: "Responsive",
			reviews: "reviews",
			youSave: "You save",
			ratingReviews: "Rating & reviews",
			ratingReviewsHint:
				"Compute values from a linked table (e.g. a reviews table) instead of single columns. Pick the table, the column linking rows to this product, and the math to apply.",
			rating: "Rating",
			reviewsTitle: "Reviews",
			images: "Product images",
			imagesHint:
				"The first image is the primary image; the rest show as thumbnails.",
		},
		dataTable: {
			heading: "Heading",
			columns: "Columns",
			columnLabel: "Column label",
			columnType: "Value type",
			addColumn: "Add column",
			removeColumn: "Remove column",
			typeText: "Text",
			typeTextarea: "Textarea",
			typeImage: "Image",
			typeToggle: "Toggle",
			typeTags: "Tags",
			rows: "Rows",
			addRow: "Add row",
			removeRow: "Remove row",
			addColumnFirstHint: "Add a column first to start adding rows.",
			emptyMessage: "Empty message",
			responsive: "Responsive",
		},
		metric: {
			table: "Table",
			selectTable: "Select a table",
			productColumn: "Product column",
			valueColumn: "Value column",
			selectColumn: "Select a column",
			aggregation: "Calculate",
			avg: "Average",
			sum: "Sum",
			count: "Count rows",
			min: "Minimum",
			max: "Maximum",
			hint: "Rows are matched to the current product through the product column. The value column feeds average/sum/min/max; count uses the number of matching rows.",
			noTableSelected: "Select a table to choose its columns.",
		},
		template: "Dynamic page",
		templateTable: "Data table",
		templateHint:
			"Pages with [bracketed] slug segments can be bound to a data table — they then render one of its items. Use {{item.column}} inside block values to output that item's data.",
		templateSegments: {
			title: "Dynamic page segments",
			hint: "Each [segment] in the slug is filled by a table column when the page is visited. The value is used to look up the item (e.g. articles/[slug] fetches the article by its slug column).",
			tableRequired: "Select a data table to bind the dynamic page.",
			selectColumn: "Select a column…",
			columnNotFound:
				'Column "{column}" does not exist in the bound table "{table}".',
			columnTypeUnsupported:
				'Column "{column}" has type {type}, which cannot be used in a URL. Use a string, number, email, url, ip, date or id column.',
			columnNotUnique:
				'Column "{column}" is not unique — several items may match. Prefer a unique column.',
			uselessBinding:
				"A table is bound, but the slug has no [segment] slot — the page will render nothing. Add one, e.g. articles/[slug].",
			noColumns: "No URL-safe columns in this table.",
		},
		pageLink: {
			dynamicHint: "Dynamic page — segments filled from the item:",
		},
		marketingLayout: {
			emailBuilder: "Email Builder",
			newLabel: "New",
		},
		homePageUi: {
			emailBuilderItems: {
				mjmlTitle: "MJML-Based Templates",
				mjmlText:
					"Design responsive email templates with MJML markup or plain text and reuse them from any flow.",
				variablesTitle: "Context-Aware Variables",
				variablesText:
					"Use {{@user.field}} for the current user and {{@data.field}} for the triggering record — replaced automatically at send time.",
				previewTitle: "Live Sandboxed Preview",
				previewText:
					"Render a safe, sandboxed preview of your template with sample data before you ever hit send.",
				flowTitle: "Flow-Driven Sends",
				flowText:
					"Trigger emails from your automation rules when records are created or updated — no code required.",
				testTitle: "Send Tests in One Click",
				testText:
					"Send the current template — even unsaved — to any address to check final rendering in real inboxes.",
				meteredTitle: "Fair Usage Metering",
				meteredText:
					"1,000 emails are included every month. Beyond that, you pay only a fraction of a cent per email — sends are never blocked.",
			},
			emailBuilderSubtitle:
				"Design reusable email templates once and trigger them from your flows. Included with every subscription — only emails beyond your monthly allowance are metered.",
			emailBuilderTitle: "Transactional & Flow Emails That Just Work",
		},
		domainUi: {
			title: "Custom Domains",
			subtitle:
				"Allow apps on these origins to call this database’s API. Exact domains are also used for SEO and Amplify.",
			domainHint:
				"Accepted: example.com, *.example.com, *.com, *, *.*, localhost, localhost:* and localhost:<port>.",
			removeFailed: "Failed to remove domain",
			addDomain: "Add Domain",
			domainName: "Domain",
			domainPlaceholder: "example.com or *.example.com",
			add: "Add",
			addFailed: "Failed to add domain",
			domainRequired: "Domain name is required",
			domainInvalid:
				"Enter a valid domain or wildcard without a protocol or path",
			linkedDomains: "Linked Domains",
			noDomains: "No domains linked yet",
			refresh: "Refresh",
			remove: "Remove",
			confirmRemoveTitle: "Remove Domain",
			confirmRemoveBody: "Are you sure you want to remove {domain}?",
			cname: "CNAME Name",
			cnameValue: "CNAME Value",
			broadWarningTitle: "This is a broad origin rule",
			broadWarning:
				"Every matching site will be able to make credentialed requests as a signed-in user of this database. Only add this if you understand and accept that risk.",
			broadAck: "I understand that this rule trusts a broad share of the web.",
			broadAckRequired:
				"Tick the acknowledgement before adding a broad origin rule.",
			broadBadge: "Broad",
			wildcardBadge: "Wildcard",
			status: {
				AVAILABLE: "Active",
				PENDING_VERIFICATION: "Pending Verification",
				CREATING: "Creating",
				UPDATING: "Updating",
				FAILED: "Failed",
				DELETING: "Deleting",
				PENDING: "Pending",
			},
		},
		complianceSettings: "Compliance",
		phi: "PHI",
		phiDescription:
			"Marks this database as holding protected health information. When on — or left unset — offline saving, queued edits and browser caching stay disabled. Turn it off to explicitly classify the database as non-PHI and enable offline persistence.",
	},
} as const;
