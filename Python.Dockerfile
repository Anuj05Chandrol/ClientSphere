FROM postgres:17-bookworm
WORKDIR /app
COPY .linux/python.tar.gz /tmp/python.tar.gz
COPY .linux/wheels /wheels
RUN mkdir /runtime && tar -xzf /tmp/python.tar.gz -C /runtime && /runtime/python/bin/python3 -m venv --copies /app/.venv && .venv/bin/python3 -m pip install --no-index --no-cache-dir --find-links /wheels fastapi==0.168.1 uvicorn==0.58.0 setuptools==84.2.1 && .venv/bin/python3 -m pip check
COPY intelligence.py ./
ENTRYPOINT []
CMD ["/app/.venv/bin/python3","-B","-m","uvicorn","intelligence:app","--host","0.0.0.0","--port","8100"]
