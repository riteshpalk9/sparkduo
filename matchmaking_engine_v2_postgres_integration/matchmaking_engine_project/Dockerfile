FROM python:3.11-slim

WORKDIR /app

# Copy only the needed files
COPY requirements-postgres.txt requirements-postgres.txt
RUN pip install --no-cache-dir -r requirements-postgres.txt

COPY matchmaking_engine_v2.py matchmaking_engine_v2.py
COPY service.py service.py
COPY questionnaire_catalog_v2.json questionnaire_catalog_v2.json
COPY questionnaire_mapping.py questionnaire_mapping.py

EXPOSE 8001

CMD ["uvicorn", "service:app", "--host", "0.0.0.0", "--port", "8001"]

