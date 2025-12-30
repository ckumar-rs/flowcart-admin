import * as signalR from '@microsoft/signalr';

class SignalRService {
	private hubConnection: signalR.HubConnection | null = null;
	private isConnected = false;
	private reconnectAttempts = 0;
	private maxReconnectAttempts = 5;
	private reconnectInterval = 5000; // 5 seconds
	private currentBusinessId: string | null = null;

	// Event handlers
	private onNewOrderHandler: ((order: any) => void) | null = null;
	private onOrderStatusUpdateHandler: ((orderId: string, status: string) => void) | null = null;
	private onInventoryUpdateHandler: ((productId: string, newStock: number) => void) | null = null;
	private onLowStockAlertHandler: ((productId: string, productName: string, currentStock: number) => void) | null = null;
	private onPromotionUsageHandler: ((promotionId: string, usageCount: number) => void) | null = null;
	private onPromotionStatusChangeHandler: ((promotionId: string, isActive: boolean) => void) | null = null;
	private onConnectionChangeHandler: ((connected: boolean) => void) | null = null;

	constructor() {
		// Don't auto-connect on instantiation
		// Connection will be established when explicitly requested
	}

	private initializeConnection() {
		const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://flowcartapi.azurewebsites.net';
		
		// Get authentication token
		const token = typeof window !== 'undefined' ? localStorage.getItem('fc_token') : null;
		
		this.hubConnection = new signalR.HubConnectionBuilder()
			.withUrl(`${baseUrl}/hubs/orders`, {
				skipNegotiation: true,
				transport: signalR.HttpTransportType.WebSockets,
				accessTokenFactory: () => token || '',
			})
			.withAutomaticReconnect([0, 2000, 5000, 10000, 30000]) // Retry intervals
			.configureLogging(signalR.LogLevel.Information)
			.build();

		this.setupEventHandlers();
	}

	private setupEventHandlers() {
		if (!this.hubConnection) return;

		// Connection events
		this.hubConnection.onreconnecting((error) => {
			console.log('SignalR: Reconnecting...', error);
			this.isConnected = false;
			this.onConnectionChangeHandler?.(false);
		});

		this.hubConnection.onreconnected((connectionId) => {
			console.log('SignalR: Reconnected with connection ID:', connectionId);
			this.isConnected = true;
			this.reconnectAttempts = 0;
			this.onConnectionChangeHandler?.(true);
			
			// Re-join business group after reconnection
			if (this.currentBusinessId) {
				this.joinBusinessGroup(this.currentBusinessId);
			}
		});

		this.hubConnection.onclose((error) => {
			console.log('SignalR: Connection closed', error);
			this.isConnected = false;
			this.onConnectionChangeHandler?.(false);
			this.attemptReconnect();
		});

		// Business events
		this.hubConnection.on('NewOrder', (order: any) => {
			console.log('SignalR: New order received', order);
			this.onNewOrderHandler?.(order);
		});

		this.hubConnection.on('OrderStatusUpdated', (orderId: string, status: string) => {
			console.log('SignalR: Order status updated', orderId, status);
			this.onOrderStatusUpdateHandler?.(orderId, status);
		});

		this.hubConnection.on('InventoryUpdated', (productId: string, newStock: number) => {
			console.log('SignalR: Inventory updated', productId, newStock);
			this.onInventoryUpdateHandler?.(productId, newStock);
		});

		this.hubConnection.on('LowStockAlert', (productId: string, productName: string, currentStock: number) => {
			console.log('SignalR: Low stock alert', productId, productName, currentStock);
			this.onLowStockAlertHandler?.(productId, productName, currentStock);
		});

		// Promotion events
		this.hubConnection.on('PromotionUsageUpdated', (promotionId: string, usageCount: number) => {
			console.log('SignalR: Promotion usage updated', promotionId, usageCount);
			this.onPromotionUsageHandler?.(promotionId, usageCount);
		});

		this.hubConnection.on('PromotionStatusChanged', (promotionId: string, isActive: boolean) => {
			console.log('SignalR: Promotion status changed', promotionId, isActive);
			this.onPromotionStatusChangeHandler?.(promotionId, isActive);
		});
	}

	private async startConnection() {
		if (!this.hubConnection) return;

		// Check connection state before attempting to start
		if (this.hubConnection.state === signalR.HubConnectionState.Connected) {
			console.log('SignalR: Already connected, skipping connection attempt');
			return;
		}

		if (this.hubConnection.state === signalR.HubConnectionState.Connecting) {
			console.log('SignalR: Connection already in progress, skipping');
			return;
		}

		try {
			console.log('SignalR: Attempting to connect...');
			await this.hubConnection.start();
			this.isConnected = true;
			this.reconnectAttempts = 0;
			console.log('SignalR: Connected successfully');
			this.onConnectionChangeHandler?.(true);
		} catch (error) {
			console.error('SignalR: Failed to start connection', error);
			this.isConnected = false;
			this.onConnectionChangeHandler?.(false);
			
			// Don't attempt reconnect if it's an authentication error
			if (error instanceof Error && error.message.includes('401')) {
				console.log('SignalR: Authentication failed, not attempting reconnect');
				return;
			}
			
			this.attemptReconnect();
		}
	}

	private async attemptReconnect() {
		if (this.reconnectAttempts >= this.maxReconnectAttempts) {
			console.log('SignalR: Max reconnection attempts reached');
			return;
		}

		this.reconnectAttempts++;
		console.log(`SignalR: Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

		setTimeout(() => {
			this.startConnection();
		}, this.reconnectInterval);
	}

	// Public methods
	public async connect(businessId: string) {
		if (!businessId) {
			console.warn('SignalR: Cannot connect - no business ID provided');
			return;
		}

		// Check if we have authentication token
		const token = typeof window !== 'undefined' ? localStorage.getItem('fc_token') : null;
		if (!token) {
			console.warn('SignalR: Cannot connect - no authentication token available');
			return;
		}

		// Check if already connected to the same business
		if (this.isConnected && this.currentBusinessId === businessId) {
			console.log(`SignalR: Already connected to business ${businessId}`);
			return;
		}

		console.log(`SignalR: Connecting to business ${businessId}...`);
		this.currentBusinessId = businessId;
		
		// Initialize connection if not already done
		if (!this.hubConnection) {
			this.initializeConnection();
		}

		// Start connection
		await this.startConnection();
		
		// Join business group after successful connection
		if (this.isConnected) {
			await this.joinBusinessGroup(businessId);
		}
	}

	public async joinBusinessGroup(businessId: string) {
		if (!this.hubConnection || !this.isConnected) {
			console.warn('SignalR: Cannot join business group - not connected');
			return;
		}

		try {
			await this.hubConnection.invoke('JoinBusinessGroup', businessId);
			console.log(`SignalR: Joined business group: ${businessId}`);
		} catch (error) {
			console.error('SignalR: Failed to join business group', error);
		}
	}

	public async leaveBusinessGroup(businessId: string) {
		if (!this.hubConnection || !this.isConnected) return;

		try {
			await this.hubConnection.invoke('LeaveBusinessGroup', businessId);
			console.log(`SignalR: Left business group: ${businessId}`);
		} catch (error) {
			console.error('SignalR: Failed to leave business group', error);
		}
	}

	public async joinOrderGroup(orderId: string) {
		if (!this.hubConnection || !this.isConnected) return;

		try {
			await this.hubConnection.invoke('JoinOrderGroup', orderId);
			console.log(`SignalR: Joined order group: ${orderId}`);
		} catch (error) {
			console.error('SignalR: Failed to join order group', error);
		}
	}

	public async leaveOrderGroup(orderId: string) {
		if (!this.hubConnection || !this.isConnected) return;

		try {
			await this.hubConnection.invoke('LeaveOrderGroup', orderId);
			console.log(`SignalR: Left order group: ${orderId}`);
		} catch (error) {
			console.error('SignalR: Failed to leave order group', error);
		}
	}

	// Event setters
	public onNewOrder(callback: (order: any) => void) {
		this.onNewOrderHandler = callback;
	}

	public onOrderStatusUpdate(callback: (orderId: string, status: string) => void) {
		this.onOrderStatusUpdateHandler = callback;
	}

	public onInventoryUpdate(callback: (productId: string, newStock: number) => void) {
		this.onInventoryUpdateHandler = callback;
	}

	public onLowStockAlert(callback: (productId: string, productName: string, currentStock: number) => void) {
		this.onLowStockAlertHandler = callback;
	}

	public onPromotionUsage(callback: (promotionId: string, usageCount: number) => void) {
		this.onPromotionUsageHandler = callback;
	}

	public onPromotionStatusChange(callback: (promotionId: string, isActive: boolean) => void) {
		this.onPromotionStatusChangeHandler = callback;
	}

	public onConnectionChange(callback: (connected: boolean) => void) {
		this.onConnectionChangeHandler = callback;
	}

	public isConnectionActive() {
		return this.isConnected;
	}

	public async disconnect() {
		if (this.hubConnection) {
			await this.hubConnection.stop();
			this.hubConnection = null;
			this.isConnected = false;
			this.currentBusinessId = null;
		}
	}
}

// Create singleton instance
const signalRService = new SignalRService();

export default signalRService;
