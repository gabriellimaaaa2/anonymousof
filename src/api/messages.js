const express = require('express');
const supabase = require('../config/supabase');
const { authenticateToken } = require('./auth');

const router = express.Router();

// Rate limiting simples (em produção usar redis)
const rateLimitMap = new Map();

function checkRateLimit(ip, slug) {
    const key = `${ip}-${slug}`;
    const now = Date.now();
    const windowMs = 60 * 60 * 1000; // 1 hora
    const maxRequests = 5;

    if (!rateLimitMap.has(key)) {
        rateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
        return true;
    }

    const data = rateLimitMap.get(key);
    if (now > data.resetTime) {
        rateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
        return true;
    }

    if (data.count >= maxRequests) {
        return false;
    }

    data.count++;
    return true;
}

// Enviar mensagem anônima
router.post('/send/:slug', async (req, res) => {
    try {
        const { slug } = req.params;
        const { content } = req.body;
        const senderIp = req.ip || req.connection.remoteAddress;

        if (!content || content.trim().length === 0) {
            return res.status(400).json({ error: 'Mensagem não pode estar vazia' });
        }

        if (content.length > 500) {
            return res.status(400).json({ error: 'Mensagem muito longa (máximo 500 caracteres)' });
        }

        // Verificar rate limit
        if (!checkRateLimit(senderIp, slug)) {
            return res.status(429).json({ error: 'Muitas mensagens enviadas. Tente novamente em 1 hora.' });
        }

        // Buscar usuário pelo slug
        const { data: user, error: userError } = await supabase
            .from('users')
            .select('id')
            .eq('slug', slug)
            .single();

        if (userError || !user) {
            return res.status(404).json({ error: 'Usuário não encontrado' });
        }

        // Filtro básico de palavras ofensivas
        const offensiveWords = ['palavrão1', 'palavrão2']; // Adicionar palavras reais
        const hasOffensiveContent = offensiveWords.some(word => 
            content.toLowerCase().includes(word.toLowerCase())
        );

        if (hasOffensiveContent) {
            return res.status(400).json({ error: 'Mensagem contém conteúdo inadequado' });
        }

        // Salvar mensagem
        const { data: message, error } = await supabase
            .from('messages')
            .insert({
                user_id: user.id,
                content: content.trim(),
                sender_ip: senderIp.substring(0, 45) // Truncar IP se necessário
            })
            .select()
            .single();

        if (error) {
            console.error('Error saving message:', error);
            return res.status(500).json({ error: 'Erro ao salvar mensagem' });
        }

        res.status(201).json({
            message: 'Mensagem enviada com sucesso',
            id: message.id
        });

    } catch (error) {
        console.error('Send message error:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Buscar informações públicas do usuário
router.get('/user/:slug', async (req, res) => {
    try {
        const { slug } = req.params;

        const { data: user, error } = await supabase
            .from('users')
            .select('public_name, slug')
            .eq('slug', slug)
            .single();

        if (error || !user) {
            return res.status(404).json({ error: 'Usuário não encontrado' });
        }

        // Contar mensagens
        const { count, error: countError } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', (await supabase
                .from('users')
                .select('id')
                .eq('slug', slug)
                .single()).data.id);

        res.json({
            publicName: user.public_name,
            slug: user.slug,
            messageCount: count || 0
        });

    } catch (error) {
        console.error('Get user info error:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Reportar mensagem
router.post('/report/:messageId', async (req, res) => {
    try {
        const { messageId } = req.params;
        const { reason } = req.body;
        const reporterIp = req.ip || req.connection.remoteAddress;

        if (!reason) {
            return res.status(400).json({ error: 'Motivo da denúncia é obrigatório' });
        }

        // Verificar se mensagem existe
        const { data: message, error: messageError } = await supabase
            .from('messages')
            .select('id')
            .eq('id', messageId)
            .single();

        if (messageError || !message) {
            return res.status(404).json({ error: 'Mensagem não encontrada' });
        }

        // Salvar denúncia
        const { error } = await supabase
            .from('reports')
            .insert({
                message_id: messageId,
                reporter_ip: reporterIp.substring(0, 45),
                reason: reason.substring(0, 100)
            });

        if (error) {
            console.error('Error saving report:', error);
            return res.status(500).json({ error: 'Erro ao salvar denúncia' });
        }

        res.json({ message: 'Denúncia enviada com sucesso' });

    } catch (error) {
        console.error('Report message error:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

module.exports = router;
