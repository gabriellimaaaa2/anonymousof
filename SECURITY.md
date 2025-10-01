# Guia de Segurança - Anonymous Project

## 🔐 Configuração Segura

### Variáveis de Ambiente Críticas

**NUNCA commite estes valores:**

```env
BSP_CLIENT_SECRET=    # Credencial secreta BSPay
JWT_SECRET=          # Chave para assinar tokens
SUPABASE_KEY=        # API Key do Supabase
BSP_WEBHOOK_SECRET=  # Secret para validar webhooks
```

### Checklist de Segurança

#### ✅ Antes do Deploy

- [ ] Arquivo `.env` não está no repositório
- [ ] `.gitignore` inclui todos os arquivos sensíveis
- [ ] Credenciais configuradas apenas no Vercel
- [ ] JWT_SECRET tem pelo menos 32 caracteres
- [ ] BSP_WEBHOOK_SECRET é único e forte

#### ✅ Configuração de Produção

- [ ] NODE_ENV=production
- [ ] CORS configurado para domínio específico
- [ ] Rate limiting ativo
- [ ] Helmet configurado
- [ ] HTTPS obrigatório

#### ✅ Monitoramento

- [ ] Logs de webhook configurados
- [ ] Alertas de erro implementados
- [ ] Backup do banco de dados
- [ ] Rotação de credenciais agendada

## 🚨 Procedimentos de Emergência

### Se Credenciais Vazaram

#### 1. BSPay
```bash
# Acesse o painel BSPay imediatamente
# Revogue as credenciais comprometidas
# Gere novas credenciais
# Atualize no Vercel
```

#### 2. Supabase
```bash
# Acesse o painel Supabase
# Vá em Settings > API
# Regenere a API Key
# Atualize no Vercel
```

#### 3. JWT Secret
```bash
# Gere novo secret forte
openssl rand -base64 32
# Atualize no Vercel
# ATENÇÃO: Invalida todos os tokens existentes
```

### Rollback de Emergência

```bash
# 1. Pausar webhooks no BSPay
# 2. Reverter deploy no Vercel
# 3. Investigar o problema
# 4. Aplicar correção
# 5. Reativar webhooks
```

## 🛡️ Medidas de Proteção

### Rate Limiting

```javascript
// Configurado para:
- API geral: 100 req/15min por IP
- Webhooks: 50 req/min por IP
- Mensagens: 5 msg/hora por IP+slug
```

### Validação de Dados

```javascript
// Todos os inputs são validados:
- Email: formato válido
- Senha: mínimo 6 caracteres
- Mensagem: máximo 500 caracteres
- Valores: entre limites definidos
```

### Sanitização

```javascript
// Proteção contra XSS:
- HTML escapado automaticamente
- Scripts removidos
- Conteúdo ofensivo filtrado
```

## 🔍 Auditoria de Segurança

### Logs Importantes

```bash
# Monitorar estes eventos:
- Tentativas de login falhadas
- Rate limiting ativado
- Webhooks inválidos
- Erros de validação
- Acessos suspeitos
```

### Métricas de Segurança

```bash
# Acompanhar:
- Número de IPs bloqueados
- Tentativas de ataques
- Tempo de resposta das APIs
- Status dos webhooks
```

## 📋 Compliance

### LGPD (Lei Geral de Proteção de Dados)

- **Minimização**: Coletamos apenas dados essenciais
- **Anonimização**: Mensagens são anônimas por design
- **Consentimento**: Usuários concordam ao se cadastrar
- **Exclusão**: Dados podem ser removidos a pedido

### Boas Práticas

- **Criptografia**: Senhas com bcrypt
- **Tokens**: JWT com expiração
- **Comunicação**: HTTPS obrigatório
- **Armazenamento**: Dados sensíveis no Supabase (criptografado)

## 🔧 Configurações Avançadas

### Headers de Segurança (Helmet)

```javascript
// Configurado automaticamente:
- Content-Security-Policy
- X-Frame-Options: DENY
- X-Content-Type-Options: nosniff
- Referrer-Policy: same-origin
```

### CORS Restritivo

```javascript
// Apenas origens permitidas:
- Produção: domínio específico
- Desenvolvimento: localhost
```

### Validação de Webhook

```javascript
// BSPay webhooks são validados por:
- IP de origem (se disponível)
- Estrutura do payload
- Assinatura (se implementada)
```

## 📞 Contatos de Emergência

### Em caso de incidente de segurança:

1. **Imediato**: Revogue credenciais comprometidas
2. **Suporte BSPay**: Para questões de pagamento
3. **Suporte Supabase**: Para questões de banco
4. **Suporte Vercel**: Para questões de infraestrutura

## 🎯 Próximas Melhorias

### Segurança Adicional

- [ ] Implementar 2FA para usuários
- [ ] Adicionar captcha mais robusto
- [ ] Implementar detecção de fraude
- [ ] Adicionar logs de auditoria
- [ ] Implementar backup automático

### Monitoramento

- [ ] Alertas em tempo real
- [ ] Dashboard de segurança
- [ ] Relatórios automáticos
- [ ] Integração com SIEM

---

**⚠️ IMPORTANTE**: Este documento contém informações sensíveis sobre segurança. Mantenha-o atualizado e compartilhe apenas com pessoas autorizadas.
