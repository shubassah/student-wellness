.PHONY: install train test serve docker

install:
	python -m pip install -r requirements.txt

train:
	python train.py

test:
	pytest -q

serve:
	uvicorn main:app --host 0.0.0.0 --port 2200 --reload

docker:
	docker compose up --build
