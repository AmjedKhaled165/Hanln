const express = require('express');
const router = express.Router();

/**
 * @route   POST /api/webhook/evolution
 * @desc    Receive WhatsApp events from EvolutionAPI
 * @access  Public (Webhook)
 */
router.post('/evolution', (req, res) => {
    try {
        const event = req.body;

        // Log the event for now
        // console.log('📩 WhatsApp Webhook Received:', JSON.stringify(event, null, 2));

        // You can handle incoming messages here later (e.g., customer replies)

        res.status(200).json({ success: true });
    } catch (error) {
        console.error('Webhook Error:', error);
        res.status(500).json({ success: false });
    }
});

module.exports = router;
