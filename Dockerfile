FROM node:20-alpine

# Install FFmpeg
RUN apk add --no-cache ffmpeg

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY . .

# Non-root user for security
RUN addgroup -S potatify && adduser -S potatify -G potatify \
  && mkdir -p /tmp/uploads /tmp/converted \
  && chown -R potatify:potatify /app /tmp/uploads /tmp/converted

USER potatify

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1

CMD ["node", "server.js"]
