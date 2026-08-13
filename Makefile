.PHONY: help install backend frontend test verify benchmark docker-up docker-down

help:
	@echo "Available commands:"
	@echo "  make install     - Install backend & frontend dependencies"
	@echo "  make backend     - Run FastAPI backend server (port 8000)"
	@echo "  make frontend    - Run Vite frontend dev server (port 5173)"
	@echo "  make test        - Run backend automated test suite"
	@echo "  make verify      - Run model verification script"
	@echo "  make benchmark   - Run model latency benchmark"
	@echo "  make docker-up   - Start application via Docker Compose"
	@echo "  make docker-down - Stop Docker Compose containers"

install:
	pip install -r backend/requirements.txt
	cd frontend && npm install

backend:
	uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload

frontend:
	cd frontend && npm run dev

test:
	python -m pytest backend/tests/test_class_mapping_regression.py backend/tests/test_inference.py -v

verify:
	python scripts/verify_model.py

benchmark:
	python scripts/benchmark.py

docker-up:
	docker-compose up -d --build

docker-down:
	docker-compose down
