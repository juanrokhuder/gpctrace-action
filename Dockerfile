FROM node:22-bookworm-slim

ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

RUN npm install -g gpctrace@0.1.1 \
  && npx playwright install --with-deps chromium \
  && chmod -R a+rX /ms-playwright \
  && rm -rf /var/lib/apt/lists/*

USER node

ENTRYPOINT ["gpctrace", "mcp"]
