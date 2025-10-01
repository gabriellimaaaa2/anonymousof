const express = require('express');
const supabase = require('../config/supabase');
const { authenticateToken } = require('./auth');

const router = express.Router();

// Listar mensagens do usuário logado
router.get('/', authenticateToken, async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;
        const offset = (page - 1) * limit;

        // Buscar mensagens com informações de hints se existirem
        const { data: messages, error } = await supabase
            .from('messages')
            .select(`
                id,
                content,
                created_at,
                hints (
                    id,
                    first_name,
                    state,
                    city,
                    sentiment,
                    probability,
                    created_at
                )
            `)
            .eq('user_id', req.user.userId)
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);

        if (error) {
            console.error('Error fetching messages:', error);
            return res.status(500).json({ error: 'Erro ao buscar mensagens' });
        }

        // Contar total de mensagens
        const { count, error: countError } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', req.user.userId);

        if (countError) {
            console.error('Error counting messages:', countError);
            return res.status(500).json({ error: 'Erro ao contar mensagens' });
        }

        res.json({
            messages: messages || [],
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: count || 0,
                totalPages: Math.ceil((count || 0) / limit)
            }
        });

    } catch (error) {
        console.error('Get user messages error:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Buscar mensagem específica com hints
router.get('/:messageId', authenticateToken, async (req, res) => {
    try {
        const { messageId } = req.params;

        const { data: message, error } = await supabase
            .from('messages')
            .select(`
                id,
                content,
                created_at,
                hints (
                    id,
                    first_name,
                    state,
                    city,
                    sentiment,
                    probability,
                    created_at
                )
            `)
            .eq('id', messageId)
            .eq('user_id', req.user.userId)
            .single();

        if (error || !message) {
            return res.status(404).json({ error: 'Mensagem não encontrada' });
        }

        res.json({ message });

    } catch (error) {
        console.error('Get message error:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Buscar estatísticas do dashboard
router.get('/stats/overview', authenticateToken, async (req, res) => {
    try {
        // Contar mensagens totais
        const { count: totalMessages, error: messagesError } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', req.user.userId);

        if (messagesError) {
            console.error('Error counting messages:', messagesError);
            return res.status(500).json({ error: 'Erro ao buscar estatísticas' });
        }

        // Contar hints compradas
        const { count: totalHints, error: hintsError } = await supabase
            .from('hints')
            .select('*', { count: 'exact', head: true })
            .eq('message_id', 'IN', `(SELECT id FROM messages WHERE user_id = '${req.user.userId}')`);

        // Contar compras
        const { count: totalPurchases, error: purchasesError } = await supabase
            .from('purchases')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', req.user.userId)
            .eq('status', 'PAID');

        // Mensagens recentes (últimas 7 dias)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const { count: recentMessages, error: recentError } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', req.user.userId)
            .gte('created_at', sevenDaysAgo.toISOString());

        res.json({
            totalMessages: totalMessages || 0,
            totalHints: totalHints || 0,
            totalPurchases: totalPurchases || 0,
            recentMessages: recentMessages || 0
        });

    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
