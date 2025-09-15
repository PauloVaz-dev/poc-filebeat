# POC: Express + Pino + Filebeat (Docker Compose)

Aplicação simples em Node/Express com rota de saúde e logs em JSON via Pino, acompanhada de um Filebeat 7.17.2 coletando logs de containers Docker e enviando para um mock TCP (simulando Logstash/Elastic) na porta 5077.

## Componentes

- **app (Express)**: expõe `GET /health` e loga em JSON (stdout) via Pino.
- **tcp-mock (Node TCP)**: servidor TCP na porta 5077 que imprime os chunks recebidos (frames do protocolo Beats/Logstash).
- **filebeat (7.17.2)**: autodiscover Docker, lê logs dos containers e envia via `output.logstash` para `tcp-mock:5077`.

## Requisitos

- Docker e Docker Compose (plugin `docker compose`)
- Opcional (execução local): Node 18+ e npm

## Como subir com Docker Compose

```bash
# Build das imagens
docker compose build

# Sobe os serviços (app, tcp-mock, filebeat)
docker compose up -d
```

### Verificar serviços

- App (Express):

```bash
curl -sS http://localhost:3000/health
# Esperado: {"status":"ok"}
```

- Logs da aplicação (Pino JSON):

```bash
docker compose logs -n 50 app
```

- TCP mock recebendo frames do Filebeat:

```bash
docker compose logs -n 50 tcp-mock
```

- Logs do Filebeat:

```bash
docker compose logs -n 100 filebeat
```

## Execução local (opcional)

```bash
npm install
npm run build
npm start          # inicia Express na porta 3000
npm run tcp        # inicia o TCP mock na porta 5077 (em outro terminal)
```

## Estrutura

```text
.
├─ src/
│  ├─ server.ts        # Express + /health + Pino
│  ├─ tcp-mock.ts      # Servidor TCP na 5077 (mock de Logstash)
│  ├─ pino.ts          # Implementação de logger baseada em Pino (já existente)
│  └─ logger.abstract.ts
├─ filebeat.yml        # Config do Filebeat (autodiscover Docker + output.logstash)
├─ docker-compose.yml  # Orquestra app, tcp-mock, filebeat
├─ Dockerfile          # Build da imagem Node para app/tcp-mock
├─ package.json        # Scripts e dependências
└─ tsconfig.json
```

## Sobre o Filebeat

- Versão utilizada: `docker.elastic.co/beats/filebeat:7.17.2` (compatível com o cenário e config fornecida).
- `filebeat.yml` foi adaptado de Kubernetes para **Docker Autodiscover**, coletando logs em:
  - `/var/lib/docker/containers/${data.docker.container.id}/*.log`
- Parsing de logs como JSON habilitado (`json.keys_under_root`, `json.message_key: log`).
- `output.logstash` apontando para `tcp-mock:5077` (o protocolo Beats/Logstash é binário; o mock apenas imprime os chunks recebidos para comprovar tráfego).
- `processors.drop_event` evita coletar logs do próprio Filebeat e do `tcp-mock` para não criar loops.
- `--strict.perms=false` no Filebeat para permitir montar `filebeat.yml` como somente leitura sem erro de ownership.

## Troubleshooting

- Filebeat não inicia por permissão do arquivo:
  - Já está passando `--strict.perms=false`, mas confira o mount em `docker-compose.yml`.
- Muitos logs binários no `tcp-mock`:
  - É esperado; é o framing do protocolo Beats. Serve apenas para validação de fluxo. Se quiser “entender” os eventos, utilize um Logstash real.
- `curl /health` não responde:
  - Verifique se o container `app` está rodando: `docker compose ps`.
  - Veja logs: `docker compose logs app`.

## Comandos úteis

```bash
# Subir/derrubar
docker compose up -d
docker compose down -v

# Reconstruir após mudanças de código
docker compose build --no-cache

# Logs
docker compose logs -f app
docker compose logs -f filebeat
docker compose logs -f tcp-mock
```

## Próximos passos (opcional)

- Substituir `tcp-mock` por Logstash real em container e um pipeline simples (`logstash.conf`).
- Publicar os logs em um Elasticsearch/OpenSearch e criar dashboards no Kibana/OpenSearch Dashboards.

docker logs -f filebeat

### Forma de testar a conexao com logstash

docker compose exec -T filebeat filebeat test output -e --strict.perms=false | cat
