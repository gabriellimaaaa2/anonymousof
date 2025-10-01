const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware de segurança
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'", "https://api.bspay.co"],
        },
    },
}));

// CORS
app.use(cors({
    origin: process.env.NODE_ENV === 'production' 
        ? [process.env.BASE_URL] 
        : ['http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 100, // máximo 100 requests por IP
    message: {
        error: 'Muitas requisições. Tente novamente em 15 minutos.'
    }
});

app.use('/api/', limiter);

// Rate limiting específico para webhooks (mais permissivo)
const webhookLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minuto
    max: 50, // máximo 50 requests por minuto
    skip: (req) => {
        // Pular rate limit para IPs do BSPay (adicionar IPs reais em produção)
        const bspayIPs = ['127.0.0.1']; // Adicionar IPs reais do BSPay
        return bspayIPs.includes(req.ip);
    }
});

app.use('/api/webhook', webhookLimiter);

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Trust proxy (importante para Vercel/produção)
app.set('trust proxy', 1);

// Middleware para capturar IP real
app.use((req, res, next) => {
    req.ip = req.headers['x-forwarded-for'] || 
             req.headers['x-real-ip'] || 
             req.connection.remoteAddress || 
             req.socket.remoteAddress ||
             (req.connection.socket ? req.connection.socket.remoteAddress : null);
    next();
});

// Servir arquivos estáticos
app.use(express.static(path.join(__dirname, 'public')));

// Importar rotas da API
const { router: authRouter } = require('./src/api/auth');
const messagesRouter = require('./src/api/messages');
const userMessagesRouter = require('./src/api/user_messages');
const purchaseRouter = require('./src/api/purchase');
const webhookRouter = require('./src/api/webhook');

// Rotas da API
app.use('/api/auth', authRouter);
app.use('/api/messages', messagesRouter);
app.use('/api/user_messages', userMessagesRouter);
app.use('/api/purchase', purchaseRouter);
app.use('/api/webhook', webhookRouter);

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development'
    });
});

// Rota para páginas públicas (/u/:slug)
app.get('/u/:slug', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Rota principal
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Outras rotas específicas podem ser adicionadas aqui

// Middleware de tratamento de erros
app.use((error, req, res, next) => {
    console.error('Unhandled error:', error);
    
    res.status(500).json({
        error: process.env.NODE_ENV === 'production' 
            ? 'Erro interno do servidor' 
            : error.message
    });
});

// Middleware para rotas não encontradas
app.use((req, res) => {
    res.status(404).json({
        error: 'Rota não encontrada'
    });
});

// Iniciar servidor
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`🚀 Servidor rodando na porta ${PORT}`);
        console.log(`📱 Ambiente: ${process.env.NODE_ENV || 'development'}`);
        console.log(`🔗 URL: ${process.env.BASE_URL || `http://localhost:${PORT}`}`);
        
        // Verificar variáveis de ambiente essenciais
        const requiredEnvVars = [
            'SUPABASE_URL',
            'SUPABASE_KEY',
            'JWT_SECRET'
        ];
        
        const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
        
        if (missingVars.length > 0) {
            console.warn('⚠️  Variáveis de ambiente faltando:', missingVars.join(', '));
        }
        
        if (!process.env.BSP_CLIENT_ID || !process.env.BSP_CLIENT_SECRET) {
            console.warn('⚠️  Credenciais BSPay não configuradas - pagamentos não funcionarão');
        }
    });
}

module.exports = app;
