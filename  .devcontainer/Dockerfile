FROM docker.io/library/node:24-bookworm

# Headless browser, software WebGL support (Mesa/EGL), and fonts for UI/emoji screenshots.
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
    chromium \
    libgl1-mesa-dri \
    libegl1 \
    fonts-noto-color-emoji \
    fonts-dejavu-core \
 && rm -rf /var/lib/apt/lists/*

# Ensure Claude Code config directory exists with proper ownership for rootless/keep-id setups
RUN mkdir -p /home/node/.claude && chown -R node:node /home/node/.claude

USER node
