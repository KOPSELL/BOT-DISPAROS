# Disparo Bot | Kopcode

## Fila automática
O arquivo workflow/Disparo-Bot.json está configurado para simulação, sem administrador por WhatsApp, na instância isolada KOPCODE-DISPAROS. Em Configurar e controlar e Comandos do painel preencha base com EVOLUTION_URL e mantenha teste=true até validar. Para enviar altere para teste=false nos dois nós e publique. Não ative duas versões. Atualize o fluxo existente com a fila vazia, preserve o ID e os descadastros e selecione as credenciais já salvas. Confirme o bloqueio de um contato de teste antes de enviar.

O primeiro envio é processado ao confirmar. Verificar fila roda a cada 15 segundos no servidor. O intervalo mínimo vale para cada nova campanha. O painel consulta o progresso a cada 6 segundos, sem iniciar envios. Falha de confirmação pausa os contatos restantes. Não há reenvio automático. O fluxo anterior continua com o ritmo antigo até a atualização. Rode node test-delay.cjs para testar a lógica.


Painel de um operador para uma conta WhatsApp. A sessão fica na Evolution. A senha do painel permite também parear e desconectar. Não compartilhe a senha. Use produção HTTPS e limite requisições na hospedagem.

## Configuração única

1. No n8n importe workflow/Disparo-Bot.json. Se o fluxo do painel já existe, mantenha o mesmo fluxo para preservar os descadastros e confira os caminhos dos webhooks. Não ative duas cópias. Finalize filas anteriores antes de alterar a instância.
3. Crie as credenciais Header Auth abaixo e publique o fluxo. Use valores aleatórios distintos de 32 caracteres alfanuméricos para os três segredos. Guarde os valores na Vercel, nunca no GitHub.

| Nó n8n | Nome do cabeçalho | Valor igual à variável na Vercel |
|---|---|---|
| Painel web | x-panel-token | N8N_TOKEN |
| Entrada WhatsApp | x-kop-token | WHATSAPP_WEBHOOK_TOKEN |
| Evolution API | apikey | EVOLUTION_INSTANCE_TOKEN |

4. Vercel → projeto BOT-DISPAROS → Settings → Environment Variables. Além dos três valores acima, salve as quatro variáveis abaixo somente em Production. Faça Redeploy. Framework Other, saída public.
- PANEL_PASSWORD senha aleatória ASCII de 16 ou mais caracteres sem espaços.
- N8N_URL URL HTTPS de produção do Painel web terminando em /webhook/disparo-painel. A entrada da Evolution usa o mesmo domínio e o caminho do JSON.
- EVOLUTION_URL URL da API v2 igual a base.
- EVOLUTION_API_KEY chave global da Evolution para criar e localizar a instância. Use um servidor dedicado se precisar de isolamento das chaves administrativas. O código só gerencia KOPCODE-DISPAROS. Não reutilize uma instância de outro projeto.

## Uso

Entre com a senha, clique em Conectar WhatsApp e leia o código em Aparelhos conectados. O painel configura MESSAGES_UPSERT. Se o código expirar, gere outro. Sair do painel mantém o número conectado. Desconectar encerra a sessão. Para trocar, finalize ou cancele primeiro a campanha. A lista de descadastros permanece no fluxo ao trocar de número.


Um operador e uma campanha por vez. O estado estático do n8n depende de execuções de produção concluídas. Execuções concorrentes podem sobrescrever dados. Se o telefone perder conexão durante o envio, pause a fila e confira os resultados antes de repetir. Não há reenvio automático. O QR exige Evolution v2 com Baileys, token por instância, ownerJid e QR em PNG base64.

Testes locais com Node 22 ou superior: node test.cjs e node test-qr.cjs.