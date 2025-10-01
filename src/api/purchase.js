const express = require('express');
const supabase = require('../config/supabase');
const bspayAPI = require('../utils/bspay');
const hintGenerator = require('../utils/hintGenerator');
const { authenticateToken } = require('./auth');

const router = express.Router();

// Comprar pista para mensagem
router.post('/hint', authenticateToken, async (req, res) => {
    try {
        const { messageId } = req.body;
        const userId = req.user.userId;

        if (!messageId) {
            return res.status(400).json({ error: 'ID da mensagem é obrigatório' });
        }

        // Verificar se a mensagem pertence ao usuário
        const { data: message, error: messageError } = await supabase
            .from('messages')
            .select('id, content, user_id')
            .eq('id', messageId)
            .eq('user_id', userId)
            .single();

        if (messageError || !message) {
            return res.status(404).json({ error: 'Mensagem não encontrada' });
        }

        // Verificar se já existe uma pista para esta mensagem
        const { data: existingHint, error: hintError } = await supabase
            .from('hints')
            .select('id')
            .eq('message_id', messageId)
            .single();

        if (existingHint) {
            return res.status(400).json({ error: 'Pista já foi desbloqueada para esta mensagem' });
        }

        // Gerar ID único para a transação
        const externalId = `hint_${messageId}_${Date.now()}`;
        
        // Criar registro de compra
        const { data: purchase, error: purchaseError } = await supabase
            .from('purchases')
            .insert({
                user_id: userId,
                message_id: messageId,
                external_id: externalId,
                amount: 5.00,
                purchase_type: 'HINT',
                status: 'PENDING'
            })
            .select()
            .single();

        if (purchaseError) {
            console.error('Error creating purchase:', purchaseError);
            return res.status(500).json({ error: 'Erro ao criar compra' });
        }

        // Criar QR Code PIX via BSPay
        const paymentData = {
            amount: 5.00,
            external_id: externalId,
            payerQuestion: `Desbloquear pista - Anonymous`,
            payer: {
                name: "Usuario Anonymous",
                document: "00000000000",
                email: req.user.email || "user@anonymous.app"
            },
            postbackUrl: `${process.env.BASE_URL}/api/webhook/bspay`
        };

        try {
            const qrCodeResponse = await bspayAPI.createPixQRCode(paymentData);
            
            // Atualizar compra com dados do BSPay
            await supabase
                .from('purchases')
                .update({
                    bspay_data: qrCodeResponse
                })
                .eq('id', purchase.id);

            res.json({
                purchaseId: purchase.id,
                qrCode: qrCodeResponse.qrCode || qrCodeResponse.qr_code,
                qrCodeImage: qrCodeResponse.qrCodeImage || qrCodeResponse.qr_code_image,
                pixKey: qrCodeResponse.pixKey || qrCodeResponse.pix_key,
                amount: 5.00,
                externalId: externalId
            });

        } catch (bspayError) {
            console.error('BSPay error:', bspayError);
            
            // Remover compra se falhou
            await supabase
                .from('purchases')
                .delete()
                .eq('id', purchase.id);

            return res.status(500).json({ error: 'Erro ao processar pagamento. Tente novamente.' });
        }

    } catch (error) {
        console.error('Purchase hint error:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Comprar assinatura premium
router.post('/premium', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId;
        const externalId = `premium_${userId}_${Date.now()}`;
        
        // Criar registro de compra
        const { data: purchase, error: purchaseError } = await supabase
            .from('purchases')
            .insert({
                user_id: userId,
                external_id: externalId,
                amount: 9.90,
                purchase_type: 'PREMIUM',
                status: 'PENDING'
            })
            .select()
            .single();

        if (purchaseError) {
            console.error('Error creating premium purchase:', purchaseError);
            return res.status(500).json({ error: 'Erro ao criar compra' });
        }

        // Criar QR Code PIX via BSPay
        const paymentData = {
            amount: 9.90,
            external_id: externalId,
            payerQuestion: `Assinatura Premium - Anonymous`,
            payer: {
                name: "Usuario Anonymous",
                document: "00000000000",
                email: req.user.email || "user@anonymous.app"
            },
            postbackUrl: `${process.env.BASE_URL}/api/webhook/bspay`
        };

        try {
            const qrCodeResponse = await bspayAPI.createPixQRCode(paymentData);
            
            // Atualizar compra com dados do BSPay
            await supabase
                .from('purchases')
                .update({
                    bspay_data: qrCodeResponse
                })
                .eq('id', purchase.id);

            res.json({
                purchaseId: purchase.id,
                qrCode: qrCodeResponse.qrCode || qrCodeResponse.qr_code,
                qrCodeImage: qrCodeResponse.qrCodeImage || qrCodeResponse.qr_code_image,
                pixKey: qrCodeResponse.pixKey || qrCodeResponse.pix_key,
                amount: 9.90,
                externalId: externalId
            });

        } catch (bspayError) {
            console.error('BSPay error:', bspayError);
            
            // Remover compra se falhou
            await supabase
                .from('purchases')
                .delete()
                .eq('id', purchase.id);

            return res.status(500).json({ error: 'Erro ao processar pagamento. Tente novamente.' });
        }

    } catch (error) {
        console.error('Purchase premium error:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Fazer doação
router.post('/donation', authenticateToken, async (req, res) => {
    try {
        const { amount } = req.body;
        const userId = req.user.userId;

        if (!amount || amount < 1 || amount > 100) {
            return res.status(400).json({ error: 'Valor deve estar entre R$ 1,00 e R$ 100,00' });
        }

        const externalId = `donation_${userId}_${Date.now()}`;
        
        // Criar registro de compra
        const { data: purchase, error: purchaseError } = await supabase
            .from('purchases')
            .insert({
                user_id: userId,
                external_id: externalId,
                amount: parseFloat(amount),
                purchase_type: 'DONATION',
                status: 'PENDING'
            })
            .select()
            .single();

        if (purchaseError) {
            console.error('Error creating donation:', purchaseError);
            return res.status(500).json({ error: 'Erro ao criar doação' });
        }

        // Criar QR Code PIX via BSPay
        const paymentData = {
            amount: parseFloat(amount),
            external_id: externalId,
            payerQuestion: `Doação - Anonymous`,
            payer: {
                name: "Usuario Anonymous",
                document: "00000000000",
                email: req.user.email || "user@anonymous.app"
            },
            postbackUrl: `${process.env.BASE_URL}/api/webhook/bspay`
        };

        try {
            const qrCodeResponse = await bspayAPI.createPixQRCode(paymentData);
            
            // Atualizar compra com dados do BSPay
            await supabase
                .from('purchases')
                .update({
                    bspay_data: qrCodeResponse
                })
                .eq('id', purchase.id);

            res.json({
                purchaseId: purchase.id,
                qrCode: qrCodeResponse.qrCode || qrCodeResponse.qr_code,
                qrCodeImage: qrCodeResponse.qrCodeImage || qrCodeResponse.qr_code_image,
                pixKey: qrCodeResponse.pixKey || qrCodeResponse.pix_key,
                amount: parseFloat(amount),
                externalId: externalId
            });

        } catch (bspayError) {
            console.error('BSPay error:', bspayError);
            
            // Remover compra se falhou
            await supabase
                .from('purchases')
                .delete()
                .eq('id', purchase.id);

            return res.status(500).json({ error: 'Erro ao processar pagamento. Tente novamente.' });
        }

    } catch (error) {
        console.error('Donation error:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Consultar status de compra
router.get('/status/:purchaseId', authenticateToken, async (req, res) => {
    try {
        const { purchaseId } = req.params;
        const userId = req.user.userId;

        const { data: purchase, error } = await supabase
            .from('purchases')
            .select('*')
            .eq('id', purchaseId)
            .eq('user_id', userId)
            .single();

        if (error || !purchase) {
            return res.status(404).json({ error: 'Compra não encontrada' });
        }

        res.json({
            id: purchase.id,
            status: purchase.status,
            amount: purchase.amount,
            purchaseType: purchase.purchase_type,
            createdAt: purchase.created_at
        });

    } catch (error) {
        console.error('Get purchase status error:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Listar compras do usuário
router.get('/history', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId;
        const { page = 1, limit = 10 } = req.query;
        const offset = (page - 1) * limit;

        const { data: purchases, error } = await supabase
            .from('purchases')
            .select('id, amount, status, purchase_type, created_at')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);

        if (error) {
            console.error('Error fetching purchase history:', error);
            return res.status(500).json({ error: 'Erro ao buscar histórico' });
        }

        const { count, error: countError } = await supabase
            .from('purchases')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', userId);

        res.json({
            purchases: purchases || [],
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: count || 0,
                totalPages: Math.ceil((count || 0) / limit)
            }
        });

    } catch (error) {
        console.error('Get purchase history error:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
