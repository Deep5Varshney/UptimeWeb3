"use client";
import { useEffect, useState, useRef } from "react";
import { CheckCircle, XCircle, Globe, Wifi, WifiOff, Clock, TrendingUp, AlertTriangle, Wallet, Zap, DollarSign, Monitor, Loader2 } from "lucide-react";
import { API_BACKEND_URL } from "../../../config";
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui'
import naclUtil from 'tweetnacl-util';

export default function validatorDash() {
  const notificationsEndRef = useRef(null);
  const [notifications, setNotifications] = useState([]);
  const [sites, setSites] = useState([]);
 const [validatorData, setValidatorData] = useState({
    status: "inactive",
    pendingPayouts: 0,
    websitesValidated: 0,
    avgUptime: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [dbLoaded, setDbLoaded] = useState(false);
  const [hubLoaded, setHubLoaded] = useState(false);
const [connectionStatus, setConnectionStatus] = useState('connecting'); 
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
    setConnectionStatus('signing');
    const callbackId = crypto.randomUUID();
    const message = `Signed message for ${callbackId}, ${publicKey.toBase58()}`;
    
  const signature = await signMessage(message);

   if (signature) {
        setConnectionStatus('authenticating');  
    wsRef.current.send(JSON.stringify({
      type: "signup",
      data: {
        ip: "", 
        publicKey: publicKey.toBase58(),
        signedMessage: JSON.stringify(Array.from(signature)),
        callbackId
      }
    }));
  }else {
        setConnectionStatus('error');
        console.error("Failed to sign message");
      }
  };

  wsRef.current.onmessage = (event) => {
    const data = JSON.parse(event.data);
    console.log("Raw WebSocket message:", event.data);

     if (data.type === "validate" || data.type === "validation_result") {
      setHubLoaded(true); // ✅ Hub has responded
      setConnectionStatus('connected');
    }
    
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
    setConnectionStatus('disconnected');
  };

wsRef.current.onerror = (event) => {
  console.error("WebSocket error event:", event);
  setConnectionStatus('error');
}

  return () => {
    if (wsRef.current) {
      wsRef.current.close();
    }
    Object.values(pingIntervalRef.current).forEach(clearInterval);
    pingIntervalRef.current = {};
  };
}, [connected, publicKey]);

// 🔹 Fetch validator info from backend (status + pending payouts)
useEffect(() => {
  const fetchValidatorData = async () => {
    try {
       setConnectionStatus('fetching');
      const session = JSON.parse(localStorage.getItem("validatorSession"));
      if (!session?.walletAddress) throw new Error("Validator session not found");

      const response = await fetch(
        `${API_BACKEND_URL}/api/v1/validator/dashboard/${session.walletAddress}`
      );
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const data = await response.json();
      console.log("Fetched validator data:", data);

      // only set payouts + status here, other stats come from sites
      setValidatorData(prev => ({
        ...prev,
        status: "active",
        pendingPayouts: data.pendingPayouts || 0,
      }));
      setDbLoaded(true);
    } catch (err) {
      console.error("Error fetching validator data:", err);
      setValidatorData(prev => ({ ...prev, status: "inactive" }));
      setDbLoaded(true);
    } 
  };

  if (connected) {
    fetchValidatorData();
    const intervalId = setInterval(fetchValidatorData, 30000);
    return () => clearInterval(intervalId);
  }
}, [connected]);

// 🔹 Compute stats from live sites
useEffect(() => {
  if (sites.length > 0) {
    const validatedCount = sites.length;

    // count how many sites are Online (uptime = 100%)
    const onlineCount = sites.filter(s => s.status === "Online").length;

    // avg uptime = percentage of online sites
    const avgUptime = ((onlineCount / validatedCount) * 100).toFixed(2);

    setValidatorData(prev => ({
      ...prev,
      websitesValidated: validatedCount,
      avgUptime,
    }));
  } else {
    // if no sites, reset values
    setValidatorData(prev => ({
      ...prev,
      websitesValidated: 0,
      avgUptime: 0,
    }));
  }
}, [sites]);

useEffect(() => {
  if (dbLoaded && hubLoaded) {
    setIsLoading(false);
  }
}, [dbLoaded, hubLoaded]);

 const getStatusMessage = () => {
    switch (connectionStatus) {
      case 'connecting': return "Connecting to validation hub...";
      case 'signing': return "Signing authentication message...";
      case 'authenticating': return "Authenticating with hub...";
      case 'fetching': return "Fetching validator data...";
      case 'connected': return "Connected and ready!";
      case 'error': return "Connection error - retrying...";
      case 'disconnected': return "Disconnected from hub";
      default: return "Initializing...";
    }
  };
  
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

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="flex flex-col items-center space-y-6 p-8 bg-gray-800/50 rounded-2xl border border-white/10">
          <Loader2 className="w-12 h-12 text-blue-400 animate-spin" />
          <div className="text-center">
            <p className="text-gray-300 text-lg font-semibold mb-2">Setting up validator...</p>
            <p className="text-gray-400 text-sm">{getStatusMessage()}</p>
          </div>
          <div className="w-64 h-2 bg-gray-700 rounded-full overflow-hidden">
            <div 
              className="h-full bg-blue-500 transition-all duration-300"
              style={{ 
                width: connectionStatus === 'connecting' ? '25%' : 
                       connectionStatus === 'signing' ? '50%' : 
                       connectionStatus === 'authenticating' ? '75%' : 
                       connectionStatus === 'fetching' ? '90%' : '100%' 
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-5 space-y-4">

    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                  <div className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-white/10">
                    <div className="flex items-center justify-between mb-4">
                      <div className="text-gray-400">Overall Status</div>
                      <div className={`w-4 h-4 rounded-full ${
                        validatorData.status === 'active' ? 'bg-green-500' : 
                        validatorData.status === 'inactive' ? 'bg-red-500' : 'bg-yellow-500'
                      } animate-pulse`}></div>
                    </div>
                    <div className={`text-2xl font-bold ${
                      validatorData.status === 'active' ? 'text-green-400' : 
                      validatorData.status === 'inactive' ? 'text-red-400' : 'text-yellow-400'
                    } capitalize`}>
                      {validatorData.status === 'active' ? 'Active' : 'Inactive'}
                    </div>
                    <div className="text-sm text-gray-400 mt-1">
                      Validator {validatorData.status === 'active' ? 'Online' : 'Offline'}
                    </div>
                  </div>
    
                  <div className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-white/10">
                    <div className="flex items-center justify-between mb-4">
                      <div className="text-gray-400">Pending Payouts</div>
                      <DollarSign className="w-5 h-5 text-green-400" />
                    </div>
                    <div className="text-2xl font-bold text-green-400">
                      ${validatorData.pendingPayouts.toFixed(2)}
                    </div>
                    <div className="text-sm text-gray-400 mt-1">USDC rewards</div>
                  </div>
    
                  <div className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-white/10">
                    <div className="flex items-center justify-between mb-4">
                      <div className="text-gray-400">Websites Validated</div>
                      <Monitor className="w-5 h-5 text-blue-400" />
                    </div>
                    <div className="text-2xl font-bold text-white">
                      {validatorData.websitesValidated}
                    </div>
                    <div className="text-sm text-gray-400 mt-1">Total validated</div>
                  </div>
    
                  <div className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-white/10">
                    <div className="flex items-center justify-between mb-4">
                      <div className="text-gray-400">Avg Uptime</div>
                      <TrendingUp className="w-5 h-5 text-green-400" />
                    </div>
                    <div className="text-2xl font-bold text-green-400">
                      {validatorData.avgUptime}%
                    </div>
                    <div className="text-sm text-gray-400 mt-1">Your performance</div>
                  </div>
                </div>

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