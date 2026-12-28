FROM docker.io/library/node:24-bookworm

# Headless browser for checking the game, and fonts so that text and emoji render in screenshots.
# Chromium's own sandbox cannot start under the restrictions in devcontainer.json (runArgs), so run it with
# --no-sandbox, and open only this project's local pages with it. WebGL is rendered in software, because
# the container has no GPU.
RUN apt-get update \
 && apt-get install -y --no-install-recommends chromium fonts-noto-color-emoji fonts-dejavu-core \
 && rm -rf /var/lib/apt/lists/*