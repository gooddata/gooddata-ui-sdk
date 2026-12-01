#!/bin/bash

# Absolute root dir .. for the docker volumes
ROOT_DIR=$(echo $(cd $(dirname $0)/.. && pwd -P))

STORYBOOK_ASSETS="${ROOT_DIR}/dist"
STORYBOOK_CONF="${ROOT_DIR}/stories/storybook.conf"
PORT=${1:-"8666"}

echo "Starting nginx to serve contents of dist on localhost:${PORT}."

docker run --rm \
        --volume ${STORYBOOK_ASSETS}:/usr/share/nginx/html:ro,Z \
        --volume ${STORYBOOK_CONF}:/etc/nginx/conf.d/storybook.conf:ro,Z \
        -p ${PORT}:8080 \
        nginx/nginx-unprivileged:1.31.10-alpine@sha256:86628f2c9eaa5e84e3b98d25e26563c4a4f9b0ead9cf5656da4731d86e0621de
