FROM postgres:17-bookworm
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY .linux/node_modules/ node_modules/
RUN chmod +x node_modules/node-linux-x64/bin/node && ln -s /app/node_modules/node-linux-x64/bin/node /usr/local/bin/node && node --import tsx -e "require('next');require('express');require('bullmq')"
COPY package*.json ./
COPY backend backend
COPY database database
COPY app app
COPY next.config.mjs postcss.config.cjs tsconfig.json ./
ENTRYPOINT []
CMD ["node","--import","tsx","backend/start.ts"]
