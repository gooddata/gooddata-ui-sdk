#!/usr/bin/env node
// (C) 2021-2026 GoodData Corporation

import { spawn } from "child_process";

async function main() {
    console.log("Process environment PWD", process.env.PWD);

    const editorNginxProcess = spawn("docker", [
        "run",
        "-p",
        "9500:9500",
        "--add-host=host.docker.internal:host-gateway",
        "-v",
        `${process.env.PWD}/scenarios/build:/usr/share/nginx/html/gooddata-ui-sdk:ro`,
        "-v",
        `${process.env.PWD}/nginx/nginx.conf:/etc/nginx/nginx.conf:ro`,
        "-v",
        `${process.env.PWD}/nginx/proxy-isolated-tests-local.conf:/etc/nginx/extra-conf.d/proxy-isolated-tests-local.conf:ro`,
        "nginx/nginx-unprivileged:1.31.10-alpine@sha256:2f67b750ab262c5821e067286dd0dc1adaee0ee8418fbe4956e751ac614b668a",
    ]);

    editorNginxProcess.stdout.on("data", (data) => {
        process.stdout.write(data);
    });
    editorNginxProcess.stderr.on("data", (data) => {
        process.stderr.write(data);
    });
    process.stdout.write("Started Scenarios in Nginx\n");
}

main();
