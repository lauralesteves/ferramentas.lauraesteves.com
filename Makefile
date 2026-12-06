S3_BUCKET := ferramentas.lauraesteves.com
CLOUDFRONT_DISTRIBUTION_ID ?= $(shell aws cloudfront list-distributions --query "DistributionList.Items[?Aliases.Items[?contains(@, '$(S3_BUCKET)')]] | [0].Id" --output text)

export AWS_PAGER :=

.PHONY: init server build test check format stubs clean

## Instala dependências e o hook de pre-push
init:
	bun install
	cp scripts/pre-push .git/hooks/pre-push
	chmod +x .git/hooks/pre-push

## Servidor de desenvolvimento (http://localhost:5009)
server:
	bun dev

## Build do site
build:
	bun run build

## Testes (vitest)
test:
	bun run test

## Biome (lint + format, sem escrever)
check:
	bun run lint

## Biome escrevendo as correções
format:
	bun run check

## Cria placeholders para ferramentas novas do catálogo
stubs:
	bun scripts/gen-stubs.ts

## Limpar build
clean:
	rm -rf dist/ coverage/
