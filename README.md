# Disparo Bot | Kopcode

Painel de um operador para uma conta WhatsApp. A sessão fica na Evolution. A senha do painel permite também parear e desconectar. Não compartilhe a senha. Use produção HTTPS e limite requisições na hospedagem.

## Configuração única

1. No n8n importe workflow/Disparo-Bot.json. Se o fluxo do painel já existe, mantenha o mesmo fluxo para preservar os descadastros e confira os caminhos dos webhooks. Não ative duas cópias. Finalize filas anteriores antes de alterar a instância.
2. Em Configurar e controlar e Comandos do painel use a mesma primeira linha. admin é um segundo WhatsApp com 55 e DDD para os comandos e o relatório. instancia deve ser KOPCODE-DISPAROS. base é a URL HTTPS da Evolution sem /manager. Mantenha teste=true em ambos no primeiro teste.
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

Simule com um contato próprio. Verifique que SAIR recebido de um segundo contato de teste o exclui da simulação. Para liberar envios, altere teste=false nos dois nós e publique novamente. Confira o número e teste um envio autorizado. Aceite da API não garante entrega.

Um operador e uma campanha por vez. O estado estático do n8n depende de execuções de produção concluídas. Execuções concorrentes podem sobrescrever dados. Se o telefone perder conexão durante o envio, pause a fila e confira os resultados antes de repetir. Não há reenvio automático. O QR exige Evolution v2 com Baileys, token por instância, ownerJid e QR em PNG base64.

Testes locais com Node 22 ou superior: node test.cjs e node test-qr.cjs.