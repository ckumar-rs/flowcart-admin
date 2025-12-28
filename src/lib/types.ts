export type ProductDto = {
	productId: string;
	businessId: string;
	categoryId: string;
	name: string;
	description?: string;
	price: number;
	comparePrice?: number;
	costPrice?: number;
	sku?: string;
	barcode?: string;
	stockLevel: number;
	reorderThreshold: number;
	trackInventory: boolean;
	isAvailable: boolean;
	isFeatured: boolean;
	imageUrl?: string;
	additionalImages?: string;
	preparationTime: number;
	allergens?: string;
	nutritionalInfo?: string;
	customFields?: string;
	status: string;
	createdAt: string;
	updatedAt: string;
	categoryName?: string;
};

export type ProductListDto = {
	products: ProductDto[];
	totalCount: number;
	pageNumber: number;
	pageSize: number;
	totalPages: number;
};

export type CategoryDto = {
	categoryId: string;
	businessId: string;
	name: string;
	status: string;
};

export type CategoryListDto = {
	categories: CategoryDto[];
	totalCount: number;
	pageNumber: number;
	pageSize: number;
	totalPages: number;
};

export type OrderDto = {
	orderId: string;
	businessId: string;
	customerId: string;
	orderNumber: string;
	orderType: string;
	orderStatus: string; // Changed from status to match backend
	paymentStatus: string;
	paymentMethod: string;
	subtotal: number;
	taxAmount: number;
	discountAmount: number;
	deliveryFee: number;
	totalAmount: number;
	currency: string;
	customerName: string;
	customerPhone: string;
	customerEmail: string;
	deliveryAddress: string;
	specialInstructions: string;
	source: string;
	orderDate: string;
	estimatedReadyTime: string;
	actualReadyTime: string;
	pickupTime: string;
	deliveryTime: string;
	createdAt: string;
	updatedAt: string;
	orderItems: OrderItemDto[]; // Added to match backend
	payments: PaymentDto[]; // Added to match backend
};

export type OrderItemDto = {
	orderItemId: string;
	orderId: string;
	productId: string;
	productName: string;
	quantity: number;
	unitPrice: number;
	totalPrice: number;
	specialInstructions?: string;
};

export type PaymentDto = {
	paymentId: string;
	orderId: string;
	amount: number;
	paymentMethod: string;
	paymentStatus: string;
	transactionId?: string;
	createdAt: string;
	updatedAt?: string;
};
