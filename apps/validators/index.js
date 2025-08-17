import dotenv from "dotenv";
dotenv.config();
import { randomUUID } from "crypto";
import { Keypair } from "@solana/web3.js";
import nacl from "tweetnacl";
import nacl_util from "tweetnacl-util";
import bs58 from "bs58";
import WebSocket from "ws";

const HUB_WS_URL = "ws://localhost:8081";
const PING_INTERVAL = 30000; 

const activeValidations = new Map(); 
let validatorId = null;
let ws = null;

// Initialize validator
async function initValidator() {
  const keypair = loadKeypair();
  console.log(`✅ Validator running for ${keypair.publicKey.toBase58()}`);
  
  ws = new WebSocket(HUB_WS_URL);
  setupWebSocketHandlers(ws, keypair);
}

function loadKeypair() {
  if (!process.env.PRIVATE_KEY) throw new Error("❌ PRIVATE_KEY missing in .env");
  
  try {
    return Keypair.fromSecretKey(bs58.decode(process.env.PRIVATE_KEY));
  } catch (err) {
    throw new Error("❌ Failed to decode PRIVATE_KEY");
  }
}

function setupWebSocketHandlers(ws, keypair) {
  ws.on("open", () => handleSignup(ws, keypair));
  ws.on("message", (data) => handleMessage(data, keypair));
  ws.on("close", () => reconnect(keypair));
  ws.on("error", (err) => console.error("WebSocket error:", err));
}

async function handleSignup(ws, keypair) {
  const callbackId = randomUUID();
  const message = `Signed message for ${callbackId}, ${keypair.publicKey.toBase58()}`;
  
  ws.send(JSON.stringify({
    type: "signup",
    data: {
      callbackId,
      ip: await getPublicIp(),
      publicKey: keypair.publicKey.toBase58(),
      signedMessage: await signMessage(message, keypair)
    }
  }));
}

async function handleMessage(data, keypair) {
  try {
    const message = JSON.parse(data);
    console.log("Received message type:", message.type);
    
    if (message.type === "validate") {
      const { url, callbackId } = message.data;
      console.log(`Starting validation for ${url}`);
      await startValidation(url, callbackId, keypair);
    }
  } catch (error) {
    console.error("Error handling message:", error);
  }
}

async function startValidation(url, callbackId, keypair) {
  if (activeValidations.has(url)) return;

  const validate = async () => {
    try {
      const startTime = Date.now();
      const response = await fetch(url);
      const latency = Date.now() - startTime;
      const status = response.ok ? "up" : "down";
      
      reportValidationResult(url, callbackId, status, latency, keypair);
    } catch (error) {
      reportValidationResult(url, callbackId, "down", 0, keypair);
    }
  };
  await validate();

  const interval = setInterval(validate, PING_INTERVAL);
  activeValidations.set(url, { interval, callbackId });
}

async function reportValidationResult(url, callbackId, status, latency, keypair) {
  try {
    const signature = await signMessage(`Result for ${callbackId}`, keypair);
    
    const result = {
      type: "validation_result",
      data: {
        callbackId,
        url,
        status: status === "up" ? "Good" : "Bad", 
        latency,
        validatorId,
        signedMessage: signature
      }
    };
    
    console.log("Sending validation result:", result);
    ws.send(JSON.stringify(result));
  } catch (error) {
    console.error("Error reporting validation result:", error);
  }
}

async function signMessage(message, keypair) {
  const messageBytes = nacl_util.decodeUTF8(message);
  const signature = nacl.sign.detached(messageBytes, keypair.secretKey);
  return JSON.stringify(Array.from(signature));
}

async function getPublicIp() {
  try {
    const response = await fetch("https://api.ipify.org?format=json");
    const data = await response.json();
    return data.ip;
  } catch {
    return "unknown";
  }
}

function reconnect(keypair) {
  console.log("Attempting to reconnect...");
  setTimeout(() => initValidator(keypair), 5000);
}

initValidator().catch(console.error);