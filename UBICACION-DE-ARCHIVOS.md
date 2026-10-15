# Dónde va cada archivo

Copiar respetando esta estructura en la raíz del repositorio:

```
petfree/
├── compose.yaml                  ← docker/compose.yaml
├── compose.override.yaml         ← docker/compose.override.yaml
├── compose.prod.yaml             ← docker/compose.prod.yaml
├── .env.example                  ← docker/.env.example
├── .env                          ← copia de .env.example con valores reales (NO versionar)
├── Makefile                      ← docker/Makefile
├── backend/
│   ├── Dockerfile                ← docker/backend/Dockerfile
│   ├── Dockerfile.dev            ← docker/backend/Dockerfile.dev
│   └── .dockerignore             ← docker/backend/.dockerignore
└── frontend/
    ├── Dockerfile                ← docker/frontend/Dockerfile
    ├── Dockerfile.dev            ← docker/frontend/Dockerfile.dev
    └── .dockerignore             ← docker/frontend/.dockerignore
```

## Pasos de puesta en marcha

```bash
cp .env.example .env
# editar .env con las claves reales
docker compose watch
```

## Antes de levantar, verificar

1. `docker compose version` devuelve 2.22 o superior (necesario para watch).
2. `frontend/next.config.js` tiene `output: "standalone"`:

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
};

module.exports = nextConfig;
```

3. El `.gitignore` de la raíz incluye:

```
.env
.env.local
.env.production
```

4. El backend tiene el wrapper de Maven (`mvnw`, `mvnw.cmd`, `.mvn/`). Si no está:
   `mvn wrapper:wrapper` dentro de `backend/`.
