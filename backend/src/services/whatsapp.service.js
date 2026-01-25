const axios = require('axios');
const config = require('../config');

/**
 * Send WhatsApp Invoice via EvolutionAPI
 * @param {Object} order - The order object with all details 
 */
const sendInvoice = async (order) => {
    try {
        // Debug config
        console.log('📱 WhatsApp Config:', {
            url: config.evolutionApiUrl,
            instance: config.evolutionInstanceName,
            tokenPresent: !!config.evolutionApiToken
        });

        if (!config.evolutionApiUrl || !config.evolutionApiToken) {
            console.log('⚠️ EvolutionAPI not configured (Missing URL or Token).');
            return;
        }

        // Format Phone Number (Assume Egypt 20+)
        // If starts with 01, replace 0 with 20. e.g. 010123... -> 2010123...
        // If mostly international, leave as is.
        let phone = order.customer_phone.replace(/\D/g, ''); // Remove non-digits
        if (phone.startsWith('01')) {
            phone = '2' + phone;
        }

        console.log(`📱 Customer Phone: ${order.customer_phone} -> Formatted: ${phone}`);

        // Format Invoice Message
        const itemsList = order.items.map(item =>
            `- ${item.name_ar} (x${item.quantity}): ${item.total_price} EGP`
        ).join('\n');

        const deliveryTime = new Date().toLocaleString('ar-EG'); // Current time as delivery time

        const message = `🧾 *فاتورة طلب - Halan Delivery*
------------------------------
👤 *العميل:* ${order.customer_name}
📱 *رقم الهاتف:* ${order.customer_phone}
📍 *العنوان:* ${order.delivery_address}
------------------------------
🛒 *الأصناف:*
${itemsList}

🚚 *خدمة التوصيل:* ${order.delivery_fee} EGP
------------------------------
💰 *الإجمالي:* ${order.total} EGP
------------------------------
🏍️ *المندوب:* ${order.courier_name}
📱 *رقم المندوب:* ${order.courier_phone}
⏰ *وقت التوصيل:* ${deliveryTime}
------------------------------
        شكراً لاستخدامكم تطبيق حالا للتوصيل! 🌹`;

        // Send to EvolutionAPI
        const instanceName = config.evolutionInstanceName || 'Halan'; // Default instance name
        const url = `${config.evolutionApiUrl}/message/sendText/${instanceName}`;

        console.log(`📤 Sending invoice to ${url} for ${phone}`);

        const payload = {
            number: phone,
            options: {
                delay: 1200,
                presence: 'composing'
            },
            text: message
        };

        await axios.post(url, payload, {
            headers: {
                'apikey': config.evolutionApiToken,
                'Content-Type': 'application/json'
            }
        });

        console.log('✅ WhatsApp Invoice Sent Successfully');

    } catch (error) {
        console.error('❌ Failed to send WhatsApp invoice:', error.message);
        console.error('   Error Code:', error.code);
        if (error.response) {
            console.error('   Response Status:', error.response.status);
            console.error('   Response Data:', JSON.stringify(error.response.data));
        } else if (error.request) {
            console.error('   No response received from EvolutionAPI (Connection error?)');
        }
    }
};

module.exports = {
    sendInvoice
};
