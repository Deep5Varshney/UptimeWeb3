"use client";
import { useEffect, useState, useRef } from "react";
import { CheckCircle, XCircle, Globe, Wifi, WifiOff, Clock, TrendingUp, AlertTriangle, Wallet, Zap } from "lucide-react";
import { API_BACKEND_URL } from "../../../config";
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui'
import naclUtil from 'tweetnacl-util';

export default function validatorDash() {
  const notificationsEndRef = useRef(null);
  const [notifications, setNotifications] = useState([]);
  const [sites, setSites] = useState([]);
  const [validatorStats, setValidatorStats] = useState({
    pendingPayouts: 0,
    websitesValidated: 0,
    avgUptime: 0
  });
  const [isConnecting, setIsConnecting] = useState(false);
  const wsRef = useRef(null);
  const pingIntervalRef = useRef({});
  const { publicKey, connected, connecting } = useWallet();
const signMessage = async (message) => {
  try {
    const messageBytes = new TextEncoder().encode(message);
    const signed = await window.solana.signMessage(messageBytes, "utf8");
    return Array.from(signed.signature);
  } catch (err) {
    console.error("Failed to sign message:", err);
    return null;
  }
};
useEffect(() => {
  if (!connected || !publicKey) return;
  const wsUrl = `ws://localhost:8081`;
  wsRef.current = new WebSocket(wsUrl);

  wsRef.current.onopen = async() => {
    console.log("Connected to Hub WebSocket");
    const callbackId = crypto.randomUUID();
    const message = `Signed message for ${callbackId}, ${publicKey.toBase58()}`;
    
  const signature = await signMessage(message);
    
    wsRef.current.send(JSON.stringify({
      type: "signup",
      data: {
        ip: "", 
        publicKey: publicKey.toBase58(),
        signedMessage: JSON.stringify(Array.from(signature)),
        callbackId
      }
    }));
  };

  wsRef.current.onmessage = (event) => {
    const data = JSON.parse(event.data);
    console.log("Raw WebSocket message:", event.data);
    
    if (data.type === "validate") {
      const { url, callbackId, message } = data.data;
      const now = new Date();

       setNotifications(prev => [
        {
          id: callbackId,
          text: message || `New validation request for ${url}`,
          timestamp: now.toLocaleTimeString(),
          receivedAt: now.getTime(),
          isError: false
        },
        ...prev.slice(0, 19) 
      ]);

      setSites(prev => {
        if (prev.some(s => s.url === url)) return prev;
        return [
          ...prev,
          {
            id: callbackId,
            url,
            name: url.replace(/^https?:\/\//, '').replace(/\/$/, ''),
            status: "Pinging...",
            uptime: "0%",
            responseTime: "-",
            lastCheck: new Date().toLocaleTimeString(),
            isActive: true
          }
        ];
      });
    }else if (data.type === "validation_result") {
      console.log("Validation RESULT:", {
        url: data.data.url,
        status: data.data.status,
        latency: data.data.latency
      });
        const { url, status, latency, callbackId } = data.data;
        const isHealthy = status === "Good" || status === "up";
        
        const normalizeUrl = (u) => u.replace(/\/$/, '');

      setSites(prev => prev.map(site => {
        if (normalizeUrl(site.url) === normalizeUrl(url)) {
          return {
            ...site,
            status: isHealthy ? "Online" : "Offline",
            uptime: isHealthy ? "100%" : "0%",
            responseTime: `${latency}ms`,
            lastCheck: new Date().toLocaleTimeString(),
            isHealthy
          };
        }
        return site;
      }));
      }
    
  };

  wsRef.current.onclose = () => {
    console.log("Disconnected from Hub WebSocket");
  };

wsRef.current.onerror = (event) => {
  console.error("WebSocket error event:", event);
}

  return () => {
    if (wsRef.current) {
      wsRef.current.close();
    }
    Object.values(pingIntervalRef.current).forEach(clearInterval);
    pingIntervalRef.current = {};
  };
}, [connected, publicKey]);

  const getStatusIcon = (status, isHealthy) => {
    if (status === "Online") return <CheckCircle className="text-green-400 w-5 h-5" />;
    if (status === "Offline" || status === "Error") return <XCircle className="text-red-400 w-5 h-5" />;
    if (status === "Pinging..." || status === "Connecting...") return <Globe className="text-blue-400 w-5 h-5 animate-spin" />;
    return <AlertTriangle className="text-yellow-400 w-5 h-5" />;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Online": return "text-green-400";
      case "Offline": case "Error": return "text-red-400";
      case "Pinging...": case "Connecting...": return "text-blue-400";
      default: return "text-yellow-400";
    }
  };

  useEffect(() => {
  notificationsEndRef.current?.scrollIntoView({ behavior: "smooth" });
}, [notifications]);

  if (!connected) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-6 p-8 bg-gradient-to-br from-gray-900/90 to-gray-800/90 backdrop-blur-sm border border-white/10 rounded-2xl">
          <Wallet className="w-16 h-16 mx-auto text-purple-400" />
          <h2 className="text-2xl font-bold text-white">Connect Your Wallet</h2>
          <p className="text-gray-400 max-w-md">
            Please connect your Solana wallet to access the validator dashboard and start monitoring websites.
          </p>
          <WalletMultiButton className="!bg-gradient-to-r !from-purple-500 !to-blue-500 !rounded-xl !font-semibold" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 space-y-8">

      {/* Hub Notifications */}
      {notifications.length > 0 && (
  <div className="bg-gradient-to-r from-amber-900/30 to-orange-900/30 backdrop-blur-sm border border-amber-500/30 rounded-2xl p-6">
    <div className="flex items-center space-x-3 mb-4">
      <div className="w-3 h-3 bg-amber-400 rounded-full animate-pulse"></div>
      <h2 className="text-xl font-semibold text-amber-100">Hub Notifications</h2>
      <button 
        onClick={() => setNotifications([])}
        className="ml-auto text-xs text-amber-400 hover:text-amber-300"
      >
        Clear All
      </button>
    </div>
    <div className="space-y-3 max-h-64 overflow-y-auto">
      {notifications.map((note, index) => {
        const isNew = Date.now() - note.receivedAt < 30000; 
        
        return (
          <div 
            key={note.id} 
            className={`p-4 rounded-xl border transition-all duration-300 ${
              note.isError 
                ? 'bg-red-900/20 border-red-500/30 text-red-200' 
                : isNew
                  ? 'bg-blue-900/20 border-blue-500/30 text-blue-100 animate-pulse'
                  : 'bg-amber-900/20 border-amber-500/30 text-amber-100'
            }`}
          >
            <div className="flex justify-between items-start">
              <p className="text-sm flex-1">{note.text}</p>
              <span className={`text-xs ml-2 ${
                isNew ? 'text-blue-300 font-medium' : 'opacity-70'
              }`}>
                {note.timestamp}
              </span>
            </div>
          </div>
        );
      })}
      <div ref={notificationsEndRef} />
    </div>
  </div>
)}
      <div className="bg-gradient-to-br from-gray-900/80 to-gray-800/60 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
        <div className="flex items-center space-x-3 mb-6">
          <Globe className="w-6 h-6 text-blue-400" />
          <h2 className="text-xl font-semibold text-white">Sites to Monitor Today</h2>
          <div className="ml-auto bg-blue-900/30 px-3 py-1 rounded-full">
            <span className="text-blue-300 text-sm">{sites.length} Active</span>
          </div>
        </div>

        {sites.length === 0 ? (
          <div className="text-center py-12">
            <WifiOff className="w-16 h-16 mx-auto text-gray-500 mb-4" />
            <p className="text-gray-400 text-lg">No sites to monitor yet...</p>
            <p className="text-gray-500 text-sm mt-2">Waiting for Hub to assign monitoring tasks</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {sites.map((site) => (
              <div key={site.id} className="group hover:bg-white/5 transition-all duration-300 bg-gradient-to-r from-gray-800/50 to-gray-700/30 border border-white/10 rounded-xl p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4 flex-1">
                    <div className="relative">
                      {getStatusIcon(site.status, site.isHealthy)}
                      {site.status === "Pinging..." && (
                        <div className="absolute -inset-1 rounded-full border border-blue-400/30 animate-ping"></div>
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <h3 className="font-medium text-white text-lg">{site.name}</h3>
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(site.status)}`}>
                          {site.status}
                        </span>
                      </div>
                      <p className="text-sm text-gray-400 mt-1">{site.url}</p>
                      <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                        <div className="flex items-center space-x-1">
                          <Clock className="w-3 h-3" />
                          <span>Last check: {site.lastCheck}</span>
                        </div>
                        {site.isActive && (
                          <div className="flex items-center space-x-1">
                            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                            <span>Monitoring active</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-6 text-right">
                    <div>
                      <p className="text-lg font-bold text-white">{site.uptime}</p>
                      <p className="text-xs text-gray-400">Uptime</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold text-white">{site.responseTime}</p>
                      <p className="text-xs text-gray-400">Response</p>
                    </div>
                    <div className="h-8 w-px bg-gray-600"></div>
                    <div className="w-16 h-8 bg-gray-700 rounded-lg overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-1000 ${
                          site.isHealthy ? 'bg-green-400' : 'bg-red-400'
                        }`}
                        style={{ width: site.uptime ? `${parseFloat(site.uptime)}%` : '0%' }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="fixed bottom-4 right-4 bg-gray-900/90 backdrop-blur-sm border border-white/10 rounded-xl p-3 text-sm">
        <div className="flex items-center space-x-2">
          {wsRef.current?.readyState === WebSocket.OPEN ? (
            <>
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-green-300">Connected to Hub</span>
            </>
          ) : (
            <>
              <div className="w-2 h-2 bg-red-400 rounded-full"></div>
              <span className="text-red-300">Disconnected</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}