S3_BUCKET := ferramentas.lauraesteves.com
CLOUDFRONT_DISTRIBUTION_ID ?= $(shell aws cloudfront list-distributions --query "DistributionList.Items[?Aliases.Items[?contains(@, '$(S3_BUCKET)')]] | [0].Id" --output text)

export AWS_PAGER :=

.PHONY: init dev build test check format stubs deploy infra clean

## Instala dependências e o hook de pre-push
init:
	bun install
	cp scripts/pre-push .git/hooks/pre-push
	chmod +x .git/hooks/pre-push

## Servidor de desenvolvimento (http://localhost:5009)
dev:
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

## Build + deploy para o S3 + invalidação do CloudFront
deploy: build
	@echo "Deploying to s3://$(S3_BUCKET)..."
	aws s3 sync dist/ s3://$(S3_BUCKET) \
		--delete \
		--cache-control "public, max-age=31536000, immutable" \
		--exclude "*.html" \
		--exclude "robots.txt" \
		--exclude "site.webmanifest" \
		--exclude "favicon.svg" \
		--exclude "og.webp"
	aws s3 sync dist/ s3://$(S3_BUCKET) \
		--delete \
		--cache-control "public, max-age=3600" \
		--exclude "*" \
		--include "*.html" \
		--include "robots.txt" \
		--include "site.webmanifest" \
		--include "favicon.svg" \
		--include "og.webp"
	@echo "Invalidating CloudFront cache..."
	aws cloudfront create-invalidation \
		--distribution-id $(CLOUDFRONT_DISTRIBUTION_ID) \
		--paths "/*"
	@echo "Deploy complete!"

## Bucket, CloudFront e DNS (infra/.env.prod)
infra:
	$(MAKE) -C infra frontend

## Limpar build
clean:
	rm -rf dist/ coverage/
