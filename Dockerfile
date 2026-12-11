FROM python:3.14-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

COPY autoposition/backend/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt

COPY autoposition/backend /app/autoposition/backend
COPY index.html style.css script.js public.css login.html dashboard.html autoposition.html autoposition.js autoposition-api.js autoposition.css /app/
COPY images /app/images

CMD ["sh", "-c", "cd /app/autoposition/backend && gunicorn run:app --bind 0.0.0.0:$PORT"]
