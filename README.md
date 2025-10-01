# Anonymous - Sistema de Mensagens Anônimas

Sistema completo de mensagens anônimas com pagamentos PIX via BSPay e persistência no Supabase.

## 🚀 Características

- **Frontend Mobile-First**: Interface responsiva otimizada para celular
- **Mensagens Anônimas**: Sistema seguro de envio sem identificação
- **Pagamentos PIX**: Integração real com BSPay para QR Codes
- **Pistas Inteligentes**: Geração automática de estimativas sobre remetentes
- **Segurança Robusta**: Rate limiting, validação e proteção contra ataques
- **Deploy Simples**: Pronto para Vercel com configuração mínima

## 📋 Pré-requisitos

- Node.js 16+ 
- Conta no Supabase (banco de dados)
- Conta no BSPay (pagamentos PIX)
- Conta no Vercel (deploy)

## 🔧 Configuração Local

### 1. Instalar Dependências

```bash
npm install
```

### 2. Configurar Variáveis de Ambiente

Copie o arquivo `.env.example` para `.env.local`:

```bash
cp .env.example .env.local
```

Edite `.env.local` com suas credenciais reais:

```env
# BSPay Configuration
BSP_CLIENT_ID=sua_client_id_aqui
BSP_CLIENT_SECRET=sua_client_secret_aqui
BSP_API_URL=https://api.bspay.co
BSP_WEBHOOK_SECRET=seu_webhook_secret_aqui

# Supabase Configuration  
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_KEY=sua_api_key_aqui

# Application Configuration
JWT_SECRET=um_secret_muito_seguro_aqui
BASE_URL=http://localhost:3000
NODE_ENV=development
```

### 3. Configurar Banco de Dados

Execute o script SQL no seu projeto Supabase:

```bash
# Copie o conteúdo de sql_schema.sql e execute no SQL Editor do Supabase
```

### 4. Executar Localmente

```bash
npm run dev
```

Acesse: http://localhost:3000

## 🌐 Deploy no Vercel

### 1. Conectar Repositório

- Faça push do código para GitHub (sem arquivos .env)
- Conecte o repositório no Vercel

### 2. Configurar Variáveis de Ambiente

No painel do Vercel, vá em **Settings > Environment Variables** e adicione:

| Variável | Valor | Descrição |
|----------|-------|-----------|
| `BSP_CLIENT_ID` | Sua Client ID | Credencial BSPay |
| `BSP_CLIENT_SECRET` | Sua Client Secret | **NUNCA COMPARTILHE** |
| `BSP_API_URL` | `https://api.bspay.co` | URL da API BSPay |
| `BSP_WEBHOOK_SECRET` | Seu Webhook Secret | Para validar webhooks |
| `SUPABASE_URL` | URL do projeto | URL do Supabase |
| `SUPABASE_KEY` | API Key | Chave do Supabase |
| `JWT_SECRET` | Secret forte | Para assinar tokens |
| `BASE_URL` | URL de produção | Ex: `https://seu-app.vercel.app` |
| `NODE_ENV` | `production` | Ambiente de produção |

### 3. Deploy

O Vercel fará deploy automaticamente. Configure o webhook do BSPay para:

```
https://seu-app.vercel.app/api/webhook/bspay
```

## 🔐 Segurança

### Variáveis de Ambiente

**⚠️ NUNCA COMMITE CREDENCIAIS REAIS**

- Use `.env.local` para desenvolvimento
- Configure no Vercel para produção
- Mantenha `BSP_CLIENT_SECRET` seguro

### Medidas Implementadas

- **Rate Limiting**: 5 mensagens/hora por IP
- **Validação**: Todos os inputs são validados
- **Sanitização**: HTML escapado automaticamente
- **CORS**: Apenas origens permitidas
- **Helmet**: Headers de segurança
- **JWT**: Tokens com expiração
- **bcrypt**: Senhas com hash seguro

### Em Caso de Vazamento

Se suas credenciais vazarem:

1. **BSPay**: Revogue as chaves no painel
2. **Supabase**: Regenere a API Key
3. **JWT**: Mude o JWT_SECRET (invalida tokens)
4. **Vercel**: Atualize as variáveis

## 💳 Configuração BSPay

### Modo Sandbox (Desenvolvimento)

1. Acesse o painel BSPay
2. Use credenciais de sandbox
3. Configure webhook para testes

### Modo Produção

1. Solicite credenciais de produção
2. Configure webhook real
3. Teste com valores pequenos

### Webhook

Configure no BSPay:
- **URL**: `https://seu-app.vercel.app/api/webhook/bspay`
- **Eventos**: Pagamento aprovado/rejeitado

## 📱 Funcionalidades

### Para Usuários

1. **Criar Conta**: Email + senha + nome público
2. **Receber Mensagens**: Link personalizado para compartilhar
3. **Comprar Pistas**: R$ 5,00 via PIX para desbloquear estimativas
4. **Premium**: R$ 9,90/mês para remover anúncios
5. **Doações**: Valores livres para apoiar

### Para Visitantes

1. **Enviar Mensagens**: Totalmente anônimo
2. **Rate Limiting**: Máximo 5 mensagens/hora
3. **Filtros**: Conteúdo ofensivo bloqueado

## 🛠️ Estrutura do Projeto

```
anonymous-project/
├── public/
│   └── index.html          # Frontend single-file
├── src/
│   ├── api/
│   │   ├── auth.js         # Autenticação
│   │   ├── messages.js     # Mensagens anônimas
│   │   ├── user_messages.js # Dashboard
│   │   ├── purchase.js     # Pagamentos
│   │   └── webhook.js      # Confirmações BSPay
│   ├── config/
│   │   └── supabase.js     # Configuração DB
│   └── utils/
│       ├── bspay.js        # Cliente BSPay
│       └── hintGenerator.js # Gerador de pistas
├── data/
│   ├── names.json          # Nomes brasileiros
│   └── cities_by_state.json # Cidades por estado
├── server.js               # Servidor principal
├── package.json
├── vercel.json            # Configuração Vercel
├── sql_schema.sql         # Schema do banco
└── README.md
```

## 🧪 Testes

### Teste Local

```bash
# Iniciar servidor
npm start

# Testar health check
curl http://localhost:3000/api/health

# Testar frontend
open http://localhost:3000
```

### Teste de Pagamento

```bash
# Simular webhook (desenvolvimento)
curl -X POST http://localhost:3000/api/webhook/test \
  -H "Content-Type: application/json" \
  -d '{"external_id":"test_123","status":"PAID"}'
```

## 📊 Monitoramento

### Logs Importantes

- Pagamentos processados
- Webhooks recebidos
- Erros de API
- Rate limiting ativado

### Métricas

- Mensagens enviadas/dia
- Pistas compradas
- Taxa de conversão
- Usuários ativos

## 🆘 Solução de Problemas

### Erro: "Missing Supabase environment variables"

- Verifique se `SUPABASE_URL` e `SUPABASE_KEY` estão configuradas
- Confirme se o arquivo `.env.local` existe

### Erro: "BSPay credentials not configured"

- Configure `BSP_CLIENT_ID` e `BSP_CLIENT_SECRET`
- Verifique se as credenciais são válidas

### Webhook não funciona

- Confirme a URL no painel BSPay
- Verifique logs do Vercel
- Teste com `/api/webhook/test`

### Frontend não carrega

- Verifique se `public/index.html` existe
- Confirme se o servidor está rodando
- Teste com `curl http://localhost:3000`

## 📄 Licença

Este projeto é fornecido como exemplo. Adapte conforme necessário para seu uso.

## ⚖️ Aviso Legal

**Importante**: Este sistema gera pistas estimativas e não garante identificação real dos remetentes. Use com responsabilidade e respeite a privacidade dos usuários.

## 🤝 Suporte

Para dúvidas sobre:
- **BSPay**: Contate o suporte BSPay
- **Supabase**: Consulte a documentação oficial
- **Vercel**: Verifique os logs de deploy

---

**🔒 Lembre-se**: Nunca compartilhe suas credenciais BSPay em mensagens, commits ou locais públicos!
