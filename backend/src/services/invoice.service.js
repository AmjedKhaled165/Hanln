const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// Ensure invoices directory exists
const invoicesDir = path.join(__dirname, '../../invoices');
if (!fs.existsSync(invoicesDir)) {
    fs.mkdirSync(invoicesDir, { recursive: true });
}

/**
 * Generate invoice PDF
 * @param {Object} order - Order object with items
 * @returns {Promise<string>} - Path to generated PDF
 */
const generateInvoice = async (order) => {
    return new Promise((resolve, reject) => {
        try {
            const fileName = `invoice-${order.order_number}.pdf`;
            const filePath = path.join(invoicesDir, fileName);

            const doc = new PDFDocument({
                size: 'A4',
                margin: 50,
                info: {
                    Title: `Invoice ${order.order_number}`,
                    Author: 'Hala Delivery',
                },
            });

            const writeStream = fs.createWriteStream(filePath);
            doc.pipe(writeStream);

            // Since PDFKit has limited Arabic support, we'll use a simple layout
            // For production, consider using arabic-reshaper or a specialized library

            // Header
            doc.fontSize(24)
                .text('HALA', { align: 'center' })
                .fontSize(12)
                .text('Hala Delivery Service', { align: 'center' })
                .moveDown(2);

            // Invoice details
            doc.fontSize(14)
                .text(`Invoice: ${order.order_number}`, { align: 'left' })
                .fontSize(10)
                .text(`Date: ${new Date(order.created_at).toLocaleString('ar-EG')}`)
                .moveDown();

            // Customer info
            doc.fontSize(12)
                .text('Customer Information:', { underline: true })
                .fontSize(10)
                .text(`Name: ${order.customer_name}`)
                .text(`Phone: ${order.customer_phone}`)
                .text(`Address: ${order.delivery_address}`)
                .moveDown();

            // Courier info (if assigned)
            if (order.courier_name) {
                doc.fontSize(12)
                    .text('Courier:', { underline: true })
                    .fontSize(10)
                    .text(`Name: ${order.courier_name}`)
                    .text(`Phone: ${order.courier_phone || 'N/A'}`)
                    .moveDown();
            }

            // Items table header
            const tableTop = doc.y + 10;
            const itemCol = 50;
            const qtyCol = 300;
            const priceCol = 380;
            const totalCol = 460;

            doc.fontSize(10).font('Helvetica-Bold');
            doc.text('Item', itemCol, tableTop);
            doc.text('Qty', qtyCol, tableTop);
            doc.text('Price', priceCol, tableTop);
            doc.text('Total', totalCol, tableTop);

            // Draw line
            doc.moveTo(50, tableTop + 15)
                .lineTo(550, tableTop + 15)
                .stroke();

            // Items
            doc.font('Helvetica');
            let yPosition = tableTop + 25;

            for (const item of order.items) {
                const itemTotal = (item.quantity || 0) * (item.unit_price || 0);

                doc.text(item.name_ar, itemCol, yPosition, { width: 240 });
                doc.text(String(item.quantity || 0), qtyCol, yPosition);
                doc.text(formatCurrency(item.unit_price || 0), priceCol, yPosition);
                doc.text(formatCurrency(itemTotal), totalCol, yPosition);

                yPosition += 20;
            }

            // Draw line
            doc.moveTo(50, yPosition + 5)
                .lineTo(550, yPosition + 5)
                .stroke();

            // Totals
            yPosition += 15;
            doc.text('Subtotal:', priceCol - 60, yPosition);
            doc.text(formatCurrency(order.subtotal), totalCol, yPosition);

            yPosition += 20;
            doc.font('Helvetica-Bold');
            doc.text('Delivery Fee:', priceCol - 60, yPosition);
            doc.text(formatCurrency(order.delivery_fee), totalCol, yPosition);

            yPosition += 20;
            doc.fontSize(12);
            doc.text('TOTAL:', priceCol - 60, yPosition);
            doc.text(formatCurrency(order.total), totalCol, yPosition);

            // Tracking link
            if (order.tracking_url) {
                doc.moveDown(3);
                doc.fontSize(10).font('Helvetica');
                doc.text('Track your order:', { align: 'center' });
                doc.fillColor('blue')
                    .text(order.tracking_url, { align: 'center', link: order.tracking_url });
            }

            // Footer
            doc.moveDown(2);
            doc.fillColor('black')
                .fontSize(8)
                .text('Thank you for using Hala Delivery!', { align: 'center' })
                .text('www.hala.app', { align: 'center' });

            doc.end();

            writeStream.on('finish', () => {
                resolve(filePath);
            });

            writeStream.on('error', (err) => {
                reject(err);
            });
        } catch (error) {
            reject(error);
        }
    });
};

/**
 * Format currency
 * @param {number} amount 
 * @returns {string}
 */
const formatCurrency = (amount) => {
    return `${parseFloat(amount || 0).toFixed(2)} EGP`;
};

module.exports = {
    generateInvoice,
};
