const axios = require('axios');

class BSPayAPI {
    constructor() {
        this.baseURL = process.env.BSP_API_URL || 'https://api.bspay.co';
        this.clientId = process.env.BSP_CLIENT_ID;
        this.clientSecret = process.env.BSP_CLIENT_SECRET;
        this.webhookSecret = process.env.BSP_WEBHOOK_SECRET;
        
        if (!this.clientId || !this.clientSecret) {
            throw new Error('Missing BSPay credentials');
        }
    }

    async getAccessToken() {
        try {
            const response = await axios.post(`${this.baseURL}/oauth/token`, {
                grant_type: 'client_credentials',
                client_id: this.clientId,
                client_secret: this.clientSecret
            });
            
            return response.data.access_token;
        } catch (error) {
            console.error('Error getting BSPay access token:', error.response?.data || error.message);
            throw new Error('Failed to get BSPay access token');
        }
    }

    async createPixQRCode(paymentData) {
        try {
            const token = await this.getAccessToken();
            
            const response = await axios.post(`${this.baseURL}/v2/pix/qrcode`, paymentData, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            return response.data;
        } catch (error) {
            console.error('Error creating PIX QR Code:', error.response?.data || error.message);
            throw new Error('Failed to create PIX QR Code');
        }
    }

    async makePayment(paymentData) {
        try {
            const token = await this.getAccessToken();
            
            const response = await axios.post(`${this.baseURL}/v2/pix/payment`, paymentData, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            return response.data;
        } catch (error) {
            console.error('Error making payment:', error.response?.data || error.message);
            throw new Error('Failed to make payment');
        }
    }

    async consultTransaction(transactionId) {
        try {
            const token = await this.getAccessToken();
            
            const response = await axios.post(`${this.baseURL}/v2/pix/consult`, {
                transactionId: transactionId
            }, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            return response.data;
        } catch (error) {
            console.error('Error consulting transaction:', error.response?.data || error.message);
            throw new Error('Failed to consult transaction');
        }
    }

    validateWebhook(payload, signature) {
        // Implementar validação de webhook se necessário
        // Por enquanto, retorna true para desenvolvimento
        return true;
    }
}

module.exports = new BSPayAPI();
