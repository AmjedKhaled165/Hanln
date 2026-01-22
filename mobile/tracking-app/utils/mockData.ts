export const USERS_DB = {
    owner: [
        { id: 'o1', user: 'ahmed_owner', pass: 'Hala#Owner2026', name: 'أحمد المنشاوي', email: 'ahmed.owner@halan.com' }
    ],
    manager: [
        { id: 'm1', user: 'mohamed_admin', pass: 'Admin!789', name: 'محمد صبحي', email: 'm.sobhy@halan.com', zone: 'وسط البلد', status: 'Online' },
        { id: 'm2', user: 'sara_admin', pass: 'Admin!456', name: 'سارة محمود', email: 'sara.m@halan.com', zone: 'حي الجامعة', status: 'Online' },
        { id: 'm3', user: 'hesham_admin', pass: 'Admin!123', name: 'هشام حسن', email: 'h.hassan@halan.com', zone: 'شرق المدينة', status: 'Offline' },
        { id: 'm4', user: 'mayada_admin', pass: 'Admin!000', name: 'ميادة إبراهيم', email: 'mayada.i@halan.com', zone: 'غرب المدينة', status: 'Online' }
    ],
    driver: [
        { id: 'd1', user: 'mahmoud_01', pass: 'Ride@2026', name: 'محمود العربي', email: 'm.arabi@courier.com', status: 'Online', orderId: null, location: null },
        { id: 'd2', user: 'islam_02', pass: 'Ride@2026', name: 'إسلام رمضان', email: 'islam.r@courier.com', status: 'Online', orderId: null, location: null },
        { id: 'd3', user: 'mostafa_03', pass: 'Ride@2026', name: 'مصطفى كمال', email: 'mostafa.k@courier.com', status: 'Online', orderId: null, location: null },
        { id: 'd4', user: 'hany_04', pass: 'Ride@2026', name: 'هاني شاكر', email: 'hany.s@courier.com', status: 'Online', orderId: null, location: null },
        { id: 'd5', user: 'tarek_05', pass: 'Ride@2026', name: 'طارق يحيى', email: 'tarek.y@courier.com', status: 'Online', orderId: null, location: null },
        { id: 'd6', user: 'youssef_06', pass: 'Ride@2026', name: 'يوسف الشريف', email: 'youssef.s@courier.com', status: 'Online', orderId: null, location: null },
        { id: 'd7', user: 'karim_07', pass: 'Ride@2026', name: 'كريم عبد العزيز', email: 'karim.a@courier.com', status: 'Online', orderId: null, location: null },
        { id: 'd8', user: 'hassan_08', pass: 'Ride@2026', name: 'حسن الرداد', email: 'hassan.r@courier.com', status: 'Online', orderId: null, location: null },
        { id: 'd9', user: 'ali_09', pass: 'Ride@2026', name: 'علي ربيع', email: 'ali.r@courier.com', status: 'Online', orderId: null, location: null },
        { id: 'd10', user: 'sherif_10', pass: 'Ride@2026', name: 'شريف منير', email: 'sherif.m@courier.com', status: 'Online', orderId: null, location: null }
    ],
};

export const ORDERS_HISTORY: any[] = [
    // Example Collection of past orders (Currently Empty as requested)
    // Structure: { id: 'ord1', driverId: 'd1', date: '2023-10-25', deliveryFee: 50, items: [...], total: 150 }
];
