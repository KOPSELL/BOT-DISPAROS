# Disparo Bot | Kopcode

Projeto independente. Sem banco externo. Use uma instância Evolution dedicada. Não altere o webhook de uma instância do Menu. O fluxo substitui o anterior para este bot, não compartilha o histórico nem os descadastros antigos. Se já tiver bloqueios, exclua esses números das listas antes da migração.

## n8n
1. Importe workflow/Disparo-Bot.json. Em Configurar e controlar e Comandos do painel copie a mesma primeira linha configurada. admin é o número de outro WhatsApp com 55 e DDD, instancia é o nome exato na Evolution, base é a URL HTTPS sem /manager. Mantenha teste=true em ambos.
2. Crie três credenciais Header Auth distintas. Em Painel web use x-panel-token com valor aleatório de 32 caracteres ou mais. Em Entrada WhatsApp use x-kop-token com outro segredo. Em Evolution API use apikey com a chave da instância.
3. Publique. Na instância dedicada configure MESSAGES_UPSERT sem separar por evento, com a URL de produção de Entrada WhatsApp e o cabeçalho x-kop-token correspondente. Se o seu Manager não aceitar cabeçalhos, configure pelo endpoint de configuração da Evolution antes de liberar envios. Verifique que uma resposta SAIR bloqueia esse número na simulação.
4. Use a URL de produção de Painel web na Vercel.

## Vercel
Importe a raiz como novo projeto Other, sem build, saída public. Configure no servidor, sem prefixo público, e faça deploy.
- PANEL_PASSWORD senha aleatória ASCII de pelo menos 16 caracteres, sem espaços.
- N8N_URL URL HTTPS de produção terminando em /webhook/disparo-painel.
- N8N_TOKEN mesmo valor de x-panel-token.

Abra o site, conecte, cole números brasileiros ou importe texto/CSV de uma coluna sem título e simule. Para enviar de verdade altere teste=false nos dois nós e publique. Confira a indicação Envio real e teste primeiro com um contato próprio autorizado. O relatório final vai ao administrador. Atualizar consulta a fila. Aceite pela API não garante entrega.

## Limites
Um operador e uma campanha por vez. Evite ações simultâneas. O estado estático do n8n depende de execuções de produção concluídas com sucesso. Execuções concorrentes podem sobrescrever dados e causar repetições ou perda de bloqueios. Não use para alto volume. Se houver falha, confira a Evolution antes de repetir. Não compartilhe senhas ou exportações configuradas. Use limite de requisições na hospedagem.
Teste local com Node 22+ executando node test.cjs.