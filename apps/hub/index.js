import { randomUUID } from "crypto";
import WebSocket, { WebSocketServer } from "ws";
import { prismaClient } from "db";
// import { IncomingMessage, SignupIncomingMessage } from "../../packages/common/index";
import { PublicKey } from "@solana/web3.js";
import nacl from "tweetnacl";
import nacl_util from "tweetnacl-util";

const availableValidators = []; // { validatorId, socket, publicKey }
const CALLBACKS = {};
const COST_PER_VALIDATION = 0.000001;

const wss = new WebSocketServer({ port: 8081 });

wss.on("connection", (ws) => {
    ws.on("message", async (message) => {
        const data = JSON.parse(message);

        if (data.type === "signup") {
            const verified = await verifyMessage(
                `Signed message for ${data.data.callbackId}, ${data.data.publicKey}`,
                data.data.publicKey,
                data.data.signedMessage
            );
            if (verified) {
                await signupHandler(ws, data.data);
            }
        } else if (data.type === "validate") {
            if (CALLBACKS[data.data.callbackId]) {
                CALLBACKS[data.data.callbackId](data);
                delete CALLBACKS[data.data.callbackId];
            }
        }
        else if (data.type === "validation_result") {
             if (CALLBACKS[data.data.callbackId]) {
            CALLBACKS[data.data.callbackId](data);
            delete CALLBACKS[data.data.callbackId];
        }
                wss.clients.forEach(client => {
                    if (client !== ws && client.readyState === WebSocket.OPEN) {
                        client.send(JSON.stringify(data));
                    }
                });
        }
    });

    ws.on("close", () => {
        const index = availableValidators.findIndex((v) => v.socket === ws);
        if (index !== -1) {
            availableValidators.splice(index, 1);
        }
    });
});

async function signupHandler(ws, { ip, publicKey, signedMessage, callbackId }) {
    const validatorDb = await prismaClient.validator.findFirst({
        where: { publicKey },
    });

    if (validatorDb) {
        ws.send(JSON.stringify({
            type: "signup",
            data: {
                validatorId: validatorDb.id,
                callbackId,
            },
        }));

        availableValidators.push({
            validatorId: validatorDb.id,
            socket: ws,
            publicKey: validatorDb.publicKey,
        });
        return;
    }

    const validator = await prismaClient.validator.create({
        data: {
            ip,
            publicKey,
            location: "unknown",
        },
    });

    ws.send(JSON.stringify({
        type: "signup",
        data: {
            validatorId: validator.id,
            callbackId,
        },
    }));

    availableValidators.push({
        validatorId: validator.id,
        socket: ws,
        publicKey: validator.publicKey,
    });
}

async function verifyMessage(message, publicKey, signature) {
    const messageBytes = nacl_util.decodeUTF8(message);
    const result = nacl.sign.detached.verify(
        messageBytes,
        new Uint8Array(JSON.parse(signature)),
        new PublicKey(publicKey).toBytes()
    );
    return result;
}

setInterval(async () => {
    const websitesToMonitor = await prismaClient.website.findMany({
        where: { disabled: false },
    });

    console.log(websitesToMonitor);

    for (const website of websitesToMonitor) {
        availableValidators.forEach((validator) => {
            console.log(validator);
            console.log(website.url);
            const callbackId = randomUUID();
            console.log(`Sending validate to ${validator.validatorId} ${website.url}`);

            validator.socket.send(JSON.stringify({
                type: "validate",
                data: {
                    message: `Hey validator! Hub this side. Please validate this website -> ${website.url}`,
                    url: website.url,
                    callbackId,
                },
            }));

            CALLBACKS[callbackId] = async (data) => {
                if (data.type === "validation_result") {
                    const { validatorId, status, latency, signedMessage } = data.data;
                    const verified = await verifyMessage(
                        `Replying to ${callbackId}`,
                        validator.publicKey,
                        signedMessage
                    );
                    if (!verified) return;

                const normalizedStatus = status.toLowerCase() === 'good' || status.toLowerCase() === 'up' ? 'good' : 'bad';

                    await prismaClient.$transaction(async (tx) => {
                        const tick = await tx.websiteTick.create({
                            data: {
                                websiteId: website.id,
                                validatorId,
                                status,
                                latency,
                                createdAt: new Date(),
                            },
                        });

                        console.log(`Updating validator ${validatorId} payout from ${validator.pendingPayouts} to ${validator.pendingPayouts + COST_PER_VALIDATION}`);

                        await tx.validator.update({
                            where: { id: validatorId },
                            data: {
                                pendingPayouts: { increment: COST_PER_VALIDATION },
                            },
                        });
                         console.log(`Validator payout updated successfully`);

                          wss.clients.forEach(client => {
                                if (client.readyState === WebSocket.OPEN) {
                                    client.send(JSON.stringify({
                                        type: "validation_result",
                                        data: {
                                            websiteId: website.id,
                                            url: website.url,
                                            status: normalizedStatus,
                                            latency,
                                            validatorId,
                                            payout: COST_PER_VALIDATION,
                                            timestamp: new Date().toISOString()
                                        }
                                    }));
                                }
                            });
                    });
                     console.log(`Transaction completed successfully for callback ${callbackId}`);
                }
            };
        });
    }
}, 60 * 1000);