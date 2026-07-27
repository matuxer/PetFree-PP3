.PHONY: dev up down logs sh db reset prod prod-down

dev:
	docker compose watch

up:
	docker compose up -d

down:
	docker compose down

logs:
	docker compose logs -f

sh:
	docker compose exec backend sh

db:
	docker compose exec db psql -U $${DB_USER:-petuser} -d $${DB_NAME:-petfree}

reset:
	docker compose down -v && docker compose up -d --build

prod:
	docker compose -f compose.yaml -f compose.prod.yaml up -d --build

prod-down:
	docker compose -f compose.yaml -f compose.prod.yaml down
