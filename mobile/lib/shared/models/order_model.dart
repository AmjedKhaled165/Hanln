/// Order status enum
enum OrderStatus {
  pending,
  assigned,
  pickedUp,
  outForDelivery,
  delivered,
  cancelled;

  static OrderStatus fromString(String status) {
    switch (status) {
      case 'pending':
        return OrderStatus.pending;
      case 'assigned':
        return OrderStatus.assigned;
      case 'picked_up':
        return OrderStatus.pickedUp;
      case 'out_for_delivery':
        return OrderStatus.outForDelivery;
      case 'delivered':
        return OrderStatus.delivered;
      case 'cancelled':
        return OrderStatus.cancelled;
      default:
        return OrderStatus.pending;
    }
  }

  String toApiString() {
    switch (this) {
      case OrderStatus.pending:
        return 'pending';
      case OrderStatus.assigned:
        return 'assigned';
      case OrderStatus.pickedUp:
        return 'picked_up';
      case OrderStatus.outForDelivery:
        return 'out_for_delivery';
      case OrderStatus.delivered:
        return 'delivered';
      case OrderStatus.cancelled:
        return 'cancelled';
    }
  }

  String get arabicLabel {
    switch (this) {
      case OrderStatus.pending:
        return 'في انتظار التعيين';
      case OrderStatus.assigned:
        return 'تم تعيين السائق';
      case OrderStatus.pickedUp:
        return 'تم استلام الطلب';
      case OrderStatus.outForDelivery:
        return 'الطلب في الطريق';
      case OrderStatus.delivered:
        return 'تم التوصيل';
      case OrderStatus.cancelled:
        return 'تم الإلغاء';
    }
  }
}

/// Order item model
class OrderItem {
  final int? id;
  final int? orderId;
  final String nameAr;
  final int quantity;
  final double unitPrice;
  final double totalPrice;
  final String? notes;

  OrderItem({
    this.id,
    this.orderId,
    required this.nameAr,
    this.quantity = 1,
    this.unitPrice = 0,
    this.totalPrice = 0,
    this.notes,
  });

  factory OrderItem.fromJson(Map<String, dynamic> json) {
    return OrderItem(
      id: json['id'],
      orderId: json['order_id'],
      nameAr: json['name_ar'] ?? '',
      quantity: json['quantity'] ?? 1,
      unitPrice: double.tryParse(json['unit_price']?.toString() ?? '0') ?? 0,
      totalPrice: double.tryParse(json['total_price']?.toString() ?? '0') ?? 0,
      notes: json['notes'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      if (id != null) 'id': id,
      'name_ar': nameAr,
      'quantity': quantity,
      'unit_price': unitPrice,
      if (notes != null) 'notes': notes,
    };
  }

  OrderItem copyWith({
    int? id,
    int? orderId,
    String? nameAr,
    int? quantity,
    double? unitPrice,
    double? totalPrice,
    String? notes,
  }) {
    return OrderItem(
      id: id ?? this.id,
      orderId: orderId ?? this.orderId,
      nameAr: nameAr ?? this.nameAr,
      quantity: quantity ?? this.quantity,
      unitPrice: unitPrice ?? this.unitPrice,
      totalPrice: totalPrice ?? (this.quantity * this.unitPrice),
      notes: notes ?? this.notes,
    );
  }
}

/// Order model
class Order {
  final int? id;
  final String? orderNumber;
  final String customerName;
  final String customerPhone;
  final String deliveryAddress;
  final double? deliveryLat;
  final double? deliveryLng;
  final double deliveryFee;
  final double subtotal;
  final double total;
  final OrderStatus status;
  final String? notes;
  final int? supervisorId;
  final String? supervisorName;
  final int? courierId;
  final String? courierName;
  final String? courierPhone;
  final String? invoiceUrl;
  final String? trackingToken;
  final DateTime? createdAt;
  final DateTime? assignedAt;
  final DateTime? pickedUpAt;
  final DateTime? deliveredAt;
  final List<OrderItem> items;

  Order({
    this.id,
    this.orderNumber,
    required this.customerName,
    required this.customerPhone,
    required this.deliveryAddress,
    this.deliveryLat,
    this.deliveryLng,
    this.deliveryFee = 0,
    this.subtotal = 0,
    this.total = 0,
    this.status = OrderStatus.pending,
    this.notes,
    this.supervisorId,
    this.supervisorName,
    this.courierId,
    this.courierName,
    this.courierPhone,
    this.invoiceUrl,
    this.trackingToken,
    this.createdAt,
    this.assignedAt,
    this.pickedUpAt,
    this.deliveredAt,
    this.items = const [],
  });

  factory Order.fromJson(Map<String, dynamic> json) {
    return Order(
      id: json['id'],
      orderNumber: json['order_number'],
      customerName: json['customer_name'] ?? '',
      customerPhone: json['customer_phone'] ?? '',
      deliveryAddress: json['delivery_address'] ?? '',
      deliveryLat: double.tryParse(json['delivery_lat']?.toString() ?? ''),
      deliveryLng: double.tryParse(json['delivery_lng']?.toString() ?? ''),
      deliveryFee: double.tryParse(json['delivery_fee']?.toString() ?? '0') ?? 0,
      subtotal: double.tryParse(json['subtotal']?.toString() ?? '0') ?? 0,
      total: double.tryParse(json['total']?.toString() ?? '0') ?? 0,
      status: OrderStatus.fromString(json['status'] ?? 'pending'),
      notes: json['notes'],
      supervisorId: json['supervisor_id'],
      supervisorName: json['supervisor_name'],
      courierId: json['courier_id'],
      courierName: json['courier_name'],
      courierPhone: json['courier_phone'],
      invoiceUrl: json['invoice_url'],
      trackingToken: json['tracking_token'],
      createdAt: json['created_at'] != null
          ? DateTime.tryParse(json['created_at'])
          : null,
      assignedAt: json['assigned_at'] != null
          ? DateTime.tryParse(json['assigned_at'])
          : null,
      pickedUpAt: json['picked_up_at'] != null
          ? DateTime.tryParse(json['picked_up_at'])
          : null,
      deliveredAt: json['delivered_at'] != null
          ? DateTime.tryParse(json['delivered_at'])
          : null,
      items: (json['items'] as List<dynamic>?)
              ?.map((item) => OrderItem.fromJson(item))
              .toList() ??
          [],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'customer_name': customerName,
      'customer_phone': customerPhone,
      'delivery_address': deliveryAddress,
      if (deliveryLat != null) 'delivery_lat': deliveryLat,
      if (deliveryLng != null) 'delivery_lng': deliveryLng,
      'delivery_fee': deliveryFee,
      if (notes != null) 'notes': notes,
      'items': items.map((item) => item.toJson()).toList(),
    };
  }

  Order copyWith({
    int? id,
    String? orderNumber,
    String? customerName,
    String? customerPhone,
    String? deliveryAddress,
    double? deliveryLat,
    double? deliveryLng,
    double? deliveryFee,
    double? subtotal,
    double? total,
    OrderStatus? status,
    String? notes,
    int? supervisorId,
    String? supervisorName,
    int? courierId,
    String? courierName,
    String? courierPhone,
    String? invoiceUrl,
    String? trackingToken,
    DateTime? createdAt,
    DateTime? assignedAt,
    DateTime? pickedUpAt,
    DateTime? deliveredAt,
    List<OrderItem>? items,
  }) {
    return Order(
      id: id ?? this.id,
      orderNumber: orderNumber ?? this.orderNumber,
      customerName: customerName ?? this.customerName,
      customerPhone: customerPhone ?? this.customerPhone,
      deliveryAddress: deliveryAddress ?? this.deliveryAddress,
      deliveryLat: deliveryLat ?? this.deliveryLat,
      deliveryLng: deliveryLng ?? this.deliveryLng,
      deliveryFee: deliveryFee ?? this.deliveryFee,
      subtotal: subtotal ?? this.subtotal,
      total: total ?? this.total,
      status: status ?? this.status,
      notes: notes ?? this.notes,
      supervisorId: supervisorId ?? this.supervisorId,
      supervisorName: supervisorName ?? this.supervisorName,
      courierId: courierId ?? this.courierId,
      courierName: courierName ?? this.courierName,
      courierPhone: courierPhone ?? this.courierPhone,
      invoiceUrl: invoiceUrl ?? this.invoiceUrl,
      trackingToken: trackingToken ?? this.trackingToken,
      createdAt: createdAt ?? this.createdAt,
      assignedAt: assignedAt ?? this.assignedAt,
      pickedUpAt: pickedUpAt ?? this.pickedUpAt,
      deliveredAt: deliveredAt ?? this.deliveredAt,
      items: items ?? this.items,
    );
  }
}
