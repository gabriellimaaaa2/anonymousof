const express = require('express');
const supabase = require('../config/supabase');
const bspayAPI = require('../utils/bspay');
const hintGenerator = require('../utils/hintGenerator');

const router = express.Router();

// Webhook do BSPay
router.post('/bspay', async (req, res) => {
    try {
        console.log('BSPay webhook received:', JSON.stringify(req.body, null, 2));
        
        const webhookData = req.body;
        
        // Validar estrutura do webhook
        if (!webhookData.requestBody) {
            console.error('Invalid webhook structure');
            return res.status(400).json({ error: 'Invalid webhook structure' });
        }
        
        const paymentData = webhookData.requestBody;
        
        // Extrair dados importantes
        const {
            transactionId,
            external_id,
            amount,
            status,
            dateApproval,
            paymentType
        } = paymentData;
        
        if (!external_id || !transactionId) {
            console.error('Missing required fields in webhook');
            return res.status(400).json({ error: 'Missing required fields' });
        }
        
        // Buscar compra pelo external_id
        const { data: purchase, error: purchaseError } = await supabase
            .from('purchases')
            .select('*')
            .eq('external_id', external_id)
            .single();
        
        if (purchaseError || !purchase) {
            console.error('Purchase not found for external_id:', external_id);
            return res.status(404).json({ error: 'Purchase not found' });
        }
        
        // Verificar se já foi processado
        if (purchase.status === 'PAID') {
            console.log('Payment already processed:', external_id);
            return res.status(200).json({ message: 'Already processed' });
        }
        
        // Processar apenas pagamentos aprovados
        if (status === 'PAID' || status === 'APPROVED') {
            
            // Atualizar status da compra
            const { error: updateError } = await supabase
                .from('purchases')
                .update({
                    status: 'PAID',
                    transaction_id: transactionId,
                    bspay_data: {
                        ...purchase.bspay_data,
                        webhook_data: paymentData
                    },
                    updated_at: new Date().toISOString()
                })
                .eq('id', purchase.id);
            
            if (updateError) {
                console.error('Error updating purchase:', updateError);
                return res.status(500).json({ error: 'Error updating purchase' });
            }
            
            // Processar baseado no tipo de compra
            try {
                await processPurchase(purchase, paymentData);
                
                console.log(`Payment processed successfully: ${external_id}`);
                res.status(200).json({ message: 'Payment processed successfully' });
                
            } catch (processError) {
                console.error('Error processing purchase:', processError);
                
                // Reverter status se falhou o processamento
                await supabase
                    .from('purchases')
                    .update({ status: 'FAILED' })
                    .eq('id', purchase.id);
                
                return res.status(500).json({ error: 'Error processing purchase' });
            }
            
        } else {
            console.log(`Payment not approved: ${status} for ${external_id}`);
            
            // Atualizar com status de falha se necessário
            if (status === 'FAILED' || status === 'CANCELLED') {
                await supabase
                    .from('purchases')
                    .update({
                        status: 'FAILED',
                        transaction_id: transactionId,
                        updated_at: new Date().toISOString()
                    })
                    .eq('id', purchase.id);
            }
            
            res.status(200).json({ message: 'Payment not approved' });
        }
        
    } catch (error) {
        console.error('Webhook processing error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Processar compra baseado no tipo
async function processPurchase(purchase, paymentData) {
    switch (purchase.purchase_type) {
        case 'HINT':
            await processHintPurchase(purchase);
            break;
            
        case 'PREMIUM':
            await processPremiumPurchase(purchase);
            break;
            
        case 'DONATION':
            await processDonation(purchase);
            break;
            
        default:
            console.log(`Unknown purchase type: ${purchase.purchase_type}`);
    }
}

// Processar compra de pista
async function processHintPurchase(purchase) {
    if (!purchase.message_id) {
        throw new Error('Message ID required for hint purchase');
    }
    
    // Buscar mensagem
    const { data: message, error: messageError } = await supabase
        .from('messages')
        .select('content')
        .eq('id', purchase.message_id)
        .single();
    
    if (messageError || !message) {
        throw new Error('Message not found');
    }
    
    // Gerar pista
    const hint = hintGenerator.generateHint(message.content);
    
    // Salvar pista no banco
    const { error: hintError } = await supabase
        .from('hints')
        .insert({
            purchase_id: purchase.id,
            message_id: purchase.message_id,
            first_name: hint.firstName,
            state: hint.state,
            city: hint.city,
            sentiment: hint.sentiment,
            probability: hint.probability
        });
    
    if (hintError) {
        throw new Error('Error saving hint: ' + hintError.message);
    }
    
    console.log(`Hint generated for message ${purchase.message_id}`);
}

// Processar compra premium
async function processPremiumPurchase(purchase) {
    // Ativar premium para o usuário
    const { error: userError } = await supabase
        .from('users')
        .update({ is_premium: true })
        .eq('id', purchase.user_id);
    
    if (userError) {
        throw new Error('Error activating premium: ' + userError.message);
    }
    
    console.log(`Premium activated for user ${purchase.user_id}`);
}

// Processar doação
async function processDonation(purchase) {
    // Para doações, apenas registrar o recebimento
    console.log(`Donation received: R$ ${purchase.amount} from user ${purchase.user_id}`);
    
    // Aqui poderia enviar email de agradecimento, etc.
}

// Webhook de teste (para desenvolvimento)
router.post('/test', async (req, res) => {
    try {
        const { external_id, status = 'PAID' } = req.body;
        
        if (!external_id) {
            return res.status(400).json({ error: 'external_id required' });
        }
        
        // Simular webhook do BSPay
        const mockWebhookData = {
            requestBody: {
                transactionType: "RECEIVEPIX",
                transactionId: `test_${Date.now()}`,
                external_id: external_id,
                amount: 5.00,
                paymentType: "PIX",
                status: status,
                dateApproval: new Date().toISOString(),
                creditParty: {
                    name: "Test User",
                    email: "test@example.com",
                    taxId: "00000000000"
                },
                debitParty: {
                    bank: "BSPAY SOLUCOES DE PAGAMENTOS LTDA",
                    taxId: "46872831000154"
                }
            }
        };
        
        // Processar como webhook real
        req.body = mockWebhookData;
        
        // Chamar o processamento do webhook
        const mockReq = { body: mockWebhookData };
        const mockRes = {
            status: (code) => ({
                json: (data) => {
                    res.status(code).json({
                        message: 'Test webhook processed',
                        result: data
                    });
                }
            })
        };
        
        // Buscar compra
        const { data: purchase } = await supabase
            .from('purchases')
            .select('*')
            .eq('external_id', external_id)
            .single();
        
        if (!purchase) {
            return res.status(404).json({ error: 'Purchase not found' });
        }
        
        // Processar
        await processPurchase(purchase, mockWebhookData.requestBody);
        
        // Atualizar status
        await supabase
            .from('purchases')
            .update({
                status: 'PAID',
                transaction_id: mockWebhookData.requestBody.transactionId,
                updated_at: new Date().toISOString()
            })
            .eq('id', purchase.id);
        
        res.json({
            message: 'Test webhook processed successfully',
            external_id: external_id,
            status: status
        });
        
    } catch (error) {
        console.error('Test webhook error:', error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
