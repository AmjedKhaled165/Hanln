/// User model
class User {
  final int id;
  final String uuid;
  final String username;
  final String nameAr;
  final String? phone;
  final String role;
  final int? supervisorId;
  final String? supervisorName;
  final bool isAvailable;
  final bool isActive;

  User({
    required this.id,
    required this.uuid,
    required this.username,
    required this.nameAr,
    this.phone,
    required this.role,
    this.supervisorId,
    this.supervisorName,
    this.isAvailable = true,
    this.isActive = true,
  });

  factory User.fromJson(Map<String, dynamic> json) {
    return User(
      id: json['id'],
      uuid: json['uuid'] ?? '',
      username: json['username'],
      nameAr: json['name_ar'],
      phone: json['phone'],
      role: json['role'],
      supervisorId: json['supervisor_id'],
      supervisorName: json['supervisor_name'],
      isAvailable: json['is_available'] ?? true,
      isActive: json['is_active'] ?? true,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'uuid': uuid,
      'username': username,
      'name_ar': nameAr,
      'phone': phone,
      'role': role,
      'supervisor_id': supervisorId,
      'supervisor_name': supervisorName,
      'is_available': isAvailable,
      'is_active': isActive,
    };
  }

  User copyWith({
    int? id,
    String? uuid,
    String? username,
    String? nameAr,
    String? phone,
    String? role,
    int? supervisorId,
    String? supervisorName,
    bool? isAvailable,
    bool? isActive,
  }) {
    return User(
      id: id ?? this.id,
      uuid: uuid ?? this.uuid,
      username: username ?? this.username,
      nameAr: nameAr ?? this.nameAr,
      phone: phone ?? this.phone,
      role: role ?? this.role,
      supervisorId: supervisorId ?? this.supervisorId,
      supervisorName: supervisorName ?? this.supervisorName,
      isAvailable: isAvailable ?? this.isAvailable,
      isActive: isActive ?? this.isActive,
    );
  }
}
