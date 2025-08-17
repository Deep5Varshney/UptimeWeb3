"use client";

import React, { useState, useEffect, useRef , useCallback} from 'react';
import { 
  Shield, 
  Globe, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  ChevronDown, 
  ChevronUp,
  Clock,
  Activity,
  Server,
  Bell,
  Plus,
  Settings,
  Eye,
  TrendingUp,
  Users,
  DollarSign,
  Monitor,
  Link,
  Trash2
} from 'lucide-react';
import { useWebsites } from '../hooks/useWebsites';
import { useAuth } from '@clerk/nextjs';
import axios from 'axios';
import { API_BACKEND_URL } from "../../../config";
import { useSearchParams } from "next/navigation";
import ValidatorDash from './validatorDash';

export default function DePINUptimeDashboard() {
  const [expandedSite, setExpandedSite] = useState([]);
  const [currentTime, setCurrentTime] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newWebsiteUrl, setNewWebsiteUrl] = useState('');
  const [isAddingWebsite, setIsAddingWebsite] = useState(false);
  const { websites, refreshWebsites, loading } = useWebsites();
  const [userRole, setUserRole] = useState(null);
  const {getToken} = useAuth();
  const [validatorData, setValidatorData] = useState(null);
  const searchParams = useSearchParams();
  const roleFromUrl = searchParams.get("role");
  const [processedWebsites, setProcessedWebsites] = useState([]);
  const [overallStatus, setOverallStatus] = useState('unknown');
  const [downtimeMap, setDowntimeMap] = useState({}); 
  const [activeAlerts, setActiveAlerts] = useState([]);
  const [expanded, setExpanded] = useState(false);
  const { isSignedIn } = useAuth(); 
const [isProcessingData, setIsProcessingData] = useState(true);
  console.log(roleFromUrl);

  useEffect(() => {
  const validatorData = JSON.parse(localStorage.getItem("validatorSession"));
  const pendingRole = localStorage.getItem('pendingUserRole');
  
  if (validatorData) {
    setUserRole("validator");
  } else if (isSignedIn) {
    setUserRole(pendingRole || "admin");
  } else {
    setUserRole(null);
  }
}, [isSignedIn, searchParams]);

useEffect(() => {
  if (roleFromUrl && roleFromUrl !== "null" && roleFromUrl !== "undefined") {
    setUserRole(roleFromUrl);
  } else {
    setUserRole(null);
  }
}, [roleFromUrl]);

  useEffect(() => {
    console.log("User role updated:", userRole);
  }, [userRole]);
    
      console.log(userRole);

 useEffect(() => {
    const session = JSON.parse(localStorage.getItem("validatorSession"));
    if (!session?.walletAddress) return;
    console.log(session.walletAddress);

    fetch(`${API_BACKEND_URL}/api/v1/validator/dashboard/${session.walletAddress}`)
      .then(res => res.json())
      .then(data => setValidatorData(data))
      .catch(err => console.error("Error fetching validator data:", err));
  }, []);

const wsRef = useRef(null); 
useEffect(() => {
   if (userRole !== 'admin') {
    setIsProcessingData(false); 
    return;
  }
  if (!wsRef.current || wsRef.current.readyState === WebSocket.CLOSED) {
    const wsUrl = `ws://localhost:8081`;
    wsRef.current = new WebSocket(wsUrl);

    wsRef.current.onopen = () => {
      console.log('WebSocket connected for admin dashboard');
    };

    wsRef.current.onmessage = (event) => {
  try {
    const msg = JSON.parse(event.data);

    if (msg.type === "validation_result") {
      const update = msg.data;
      const now = new Date();
      console.log('Received validation update:', update);

      setDowntimeMap(prev => {
            const prevState = prev[update.url] || { downSince: null, notified: false };

            if (update.status === "Bad") {
              if (!prevState.downSince) {
                return {
                  ...prev,
                  [update.url]: { downSince: now, notified: false }
                };
              } else {
                const diffMs = now - new Date(prevState.downSince);
                if (diffMs >= 2 * 60 * 1000 && !prevState.notified) {
                  sendNotification(update.url);
                  setActiveAlerts(prevAlerts => {
                const existingAlert = prevAlerts.find(a => a.url === update.url);
                if (!existingAlert) {
                  return [
                    ...prevAlerts,
                    {
                      id: `${update.url}-${Date.now()}`,
                      url: update.url,
                      downSince: prevState.downSince,
                      isActive: true,
                      timestamp: new Date().toLocaleTimeString(),
                      text: `ALERT: ${update.url} has been down for > 2 minutes! We've sent you an email.`
                    }
                  ];
                }
                return prevAlerts;
              });

                  return {
                    ...prev,
                    [update.url]: { downSince: prevState.downSince, notified: true }
                  };
                }
              }
            } else {
              return {
                ...prev,
                [update.url]: { downSince: null, notified: false }
              };
            }

            return prev;
          });
      
      setProcessedWebsites(prevWebsites => {
        const updatedWebsites = prevWebsites.map(site => {
          const isMatchingWebsite = 
            site.url === update.url || 
            site.id === update.websiteId ||
            (update.websiteId && site.id === update.websiteId);

          if (isMatchingWebsite) {
            console.log(`Updating website: ${site.url}`);
            let normalizedStatus;
            const rawStatus = update.status?.toLowerCase();
            
            if (rawStatus === 'up' || rawStatus === 'good') {
              normalizedStatus = 'good';
            } else if (rawStatus === 'down' || rawStatus === 'bad') {
              normalizedStatus = 'bad';
            } else {
              normalizedStatus = rawStatus || 'unknown';
            }
            
            const newTick = {
              status: normalizedStatus,
              latency: update.latency || 0,
              validatorId: update.validatorId,
              createdAt: update.timestamp || new Date().toISOString()
            };
            const updatedTicks = [...(site.ticks || []), newTick]
              .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
              .slice(-100);

            const updatedSite = {
              ...site,
              ticks: updatedTicks
            };
            const newStats = calculateWebsiteStats(updatedSite);
            
            return {
              ...updatedSite,
              ...newStats
            };
          }
          return site;
        });

        return updatedWebsites;
      });
      setIsProcessingData(false);
    }
  } catch (err) {
    console.error('Error processing WebSocket message:', err);
    setIsProcessingData(false);
  }
};

    wsRef.current.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    wsRef.current.onclose = (event) => {
      console.log('WebSocket connection closed:', event.code, event.reason);
      if (event.code !== 1000) { 
        setTimeout(() => {
          if (userRole === 'admin') {
            console.log('Attempting to reconnect WebSocket...');
            wsRef.current = null; 
          }
        }, 3000);
      }
    };
  }

  return () => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.close(1000, 'Component unmounting');
    }
  };
}, [userRole]); 

useEffect(() => {
  if (!websites || websites.length === 0) return;
  console.log('Processing websites from API:', websites.length);
  
  setProcessedWebsites(prevProcessed => {
    if (prevProcessed.length > 0) {
      const mergedWebsites = websites.map(apiWebsite => {
        const existingProcessed = prevProcessed.find(
          p => p.id === apiWebsite.id || p.url === apiWebsite.url
        );
        
        if (existingProcessed) {
          const mergedSite = {
            ...apiWebsite,
            ticks: existingProcessed.ticks || apiWebsite.ticks || []
          };
          const stats = calculateWebsiteStats(mergedSite);
          return { ...mergedSite, ...stats };
        } else {
          const stats = calculateWebsiteStats(apiWebsite);
          return { ...apiWebsite, ...stats };
        }
      });
      
      return mergedWebsites;
    } else {
      const processed = websites.map(website => {
        const stats = calculateWebsiteStats(website);
        return { ...website, ...stats };
      });
      return processed;
    }
  });
}, [websites]);

useEffect(() => {
  if (processedWebsites.length === 0) {
    setOverallStatus('unknown');
    return;
  }

  const newStatus = processedWebsites.every(site => site.status === 'Good')
    ? 'Good'
    : processedWebsites.some(site => site.status === 'Bad')
    ? 'Bad'
    : 'warning';

  setOverallStatus(prevStatus => {
    return prevStatus !== newStatus ? newStatus : prevStatus;
  });
}, [processedWebsites]);

const sendNotification =  useCallback(async (url) => {
  console.log(`🚨 ALERT: ${url} has been down > 2 mins!`);
  try {
    const token = await getToken(); 
     const response = await axios.post(
      `${API_BACKEND_URL}/api/v1/notify`, 
      { url },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    console.log('Notification sent:', response.data);
  } catch (err) {
    console.error('Failed to send notification:', err);
  }
},[]);

const handleDeleteWebsite = async (websiteId) => {
  if (!confirm('Are you sure you want to disable this website? It will be removed from monitoring.')) {
    return;
  }

  try {
    const token = await getToken();
    const response = await axios.delete(`${API_BACKEND_URL}/api/v1/website`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      data: { websiteId } 
    });

    if (response.data.message) {
      await refreshWebsites();
      alert('Website disabled successfully');
    }
  } catch (error) {
    console.error('Failed to disable website:', error);
    alert('Failed to disable website. Please try again.');
  }
};

  const handleAddWebsite = async (url) => {
    if (!newWebsiteUrl.trim()) return;
    
    setIsAddingWebsite(true);
    try {
      const token = await getToken();
      const response = await axios.post(`${API_BACKEND_URL}/api/v1/website`,{
        url
      },{
        headers:{
          Authorization :`Bearer ${token}`
        }
      })
      if(response){
        alert("Website added successfully")
      }else{
          alert(`Error deleting blog: ${response.message}`);
      }
      await refreshWebsites();
      setNewWebsiteUrl('');
      setShowAddModal(false);
    } catch (error) {
      console.error('Failed to add website:', error);
    } finally {
      setIsAddingWebsite(false);
    }
  };

  const handleCloseModal = (url) => {
    setShowAddModal(false);
    setNewWebsiteUrl('');


  };
function aggregateUptimeData(checks = [], windowMinutes = 1, totalWindows = 30) {
  if (checks.length === 0) return Array(totalWindows).fill("No data");

  const now = new Date();
  const windows = [];

  for (let i = 0; i < totalWindows; i++) {
    const windowEnd = new Date(now.getTime() - (i * windowMinutes * 60 * 1000));
    const windowStart = new Date(windowEnd.getTime() - (windowMinutes * 60 * 1000));

    const checksInWindow = checks.filter(check => {
      const checkTime = new Date(check.createdAt || 0);
      return checkTime >= windowStart && checkTime < windowEnd;
    });

    if (checksInWindow.length === 0) {
      windows.unshift("No data");
    } else {
      const successfulChecks = checksInWindow.filter(check => {
        const status = check.status?.toLowerCase();
        return status === 'good' || status === 'up';
      }).length;
      const successRate = successfulChecks / checksInWindow.length;
      const windowStatus = successRate >= 0.7 ? "Good" : "Bad"; 
      windows.unshift(windowStatus);
    }
  }
  return windows;
}

function calculateWebsiteStats(website) {
  const checks = Array.isArray(website.ticks) ? website.ticks : [];
  const recentChecks = checks.slice(-100);

  const successfulChecks = recentChecks.filter(
    check => check.status?.toLowerCase() === 'good' || check.status?.toLowerCase() === 'up'
  ).length;
  const uptime = recentChecks.length > 0
    ? (successfulChecks / recentChecks.length) * 100
    : 0;

  const latestCheck = checks[checks.length - 1];
  const lastCheckTime = latestCheck ? new Date(latestCheck.createdAt || 0) : null;
  let lastCheck = 'Never';
  if (lastCheckTime) {
    const timeDiff = Math.floor((Date.now() - lastCheckTime.getTime()) / 1000);
    if (timeDiff < 60) lastCheck = `${timeDiff} seconds ago`;
    else if (timeDiff < 3600) lastCheck = `${Math.floor(timeDiff / 60)} minutes ago`;
    else lastCheck = `${Math.floor(timeDiff / 3600)} hours ago`;
  }

  let status = 'unknown';
  if (latestCheck) {
    const checkStatus = latestCheck.status?.toLowerCase();
    const latency = latestCheck.latency || 0;
    
    if (checkStatus === 'good' || checkStatus === 'up') {
      if (latency > 2000) { 
        status = 'warning';
      } else {
        status = 'Good';
      }
    } else if (checkStatus === 'bad' || checkStatus === 'down') {
      status = 'Bad';
    } else {
      status = 'unknown';
    }
  }

  let incidents = 0;
  if (recentChecks.length > 0) {
    let wasDown = false;
    let consecutiveDownCount = 0;

    for (const check of recentChecks) {
      const checkStatus = check.status?.toLowerCase();
      const isUp = checkStatus === 'good' || checkStatus === 'up';
      
      if (!isUp) {
        consecutiveDownCount++;
        if (!wasDown && consecutiveDownCount >= 1) { 
          incidents++;
          wasDown = true;
        }
      } else {
        if (wasDown) {
          wasDown = false;
        }
        consecutiveDownCount = 0;
      }
    }
  }
  const uptimeHistory = aggregateUptimeData(checks, 1, 30); 

  return {
    uptime: uptime.toFixed(2),
    lastCheck,
    responseTime: latestCheck?.latency || 0,
    status,
    incidents,
    uptickHistory: uptimeHistory,
    validators: new Set(checks.map(c => c.validatorId)).size
  };
}

  useEffect(() => {
    setMounted(true);
    setCurrentTime(new Date());
    
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);
  if (!mounted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-400"></div>
      </div>
    );
  }

  const toggleExpanded = (siteId) => {
  setExpandedSite((prev) =>
    prev.includes(siteId)
      ? prev.filter((id) => id !== siteId) 
      : [...prev, siteId] 
  );
};


  const getStatusColor = (status) => {
    switch (status) {
      case 'Good': return 'text-green-400';
      case 'Bad': return 'text-red-400';
      case 'warning': return 'text-yellow-400';
      default: return 'text-gray-400';
    }
  };

  const getStatusBg = (status) => {
    switch (status) {
      case 'Good': return 'bg-green-500';
      case 'Bad': return 'bg-red-500';
      case 'warning': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Good': return <CheckCircle className="w-5 h-5" />;
      case 'Bad': return <XCircle className="w-5 h-5" />;
      case 'warning': return <AlertTriangle className="w-5 h-5" />;
      default: return <Clock className="w-5 h-5" />;
    }
  };

  const averageUptime = processedWebsites.length > 0 ? 
    (processedWebsites.reduce((acc, site) => acc + parseFloat(site.uptime), 0) / processedWebsites.length).toFixed(2) : 
    '0.00';

if (!userRole) {
  return (
    <div className="flex justify-center items-center h-screen">
      <p className="text-lg font-semibold text-white">
        Please Sign In or Sign Up to proceed further.
      </p>
    </div>
  );
}

if ((loading || (userRole === 'admin' && isProcessingData)) && processedWebsites.length === 0) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-400 mx-auto mb-4"></div>
        <h2 className="text-xl font-semibold mb-2">Fetching Website Details</h2>
        <p className="text-gray-400">
          {loading ? "Loading initial data..." : "Processing real-time updates..."}
        </p>
      </div>
    </div>
  );
}

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white">
      {/* Animated Background */}
      <div className="fixed inset-0 opacity-20">
        <div className="absolute top-0 -left-4 w-72 h-72 bg-purple-500/30 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
        <div className="absolute top-0 -right-4 w-72 h-72 bg-blue-500/30 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-500/30 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
      </div>

      <div className="relative z-10 px-6 py-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold mb-2">
                {userRole === 'admin' ? 'Dashboard' : 'Validator Dashboard'}
              </h1>
              <p className="text-gray-300">
                {userRole === 'admin' 
                  ? 'Monitor your infrastructure across the decentralized network'
                  : 'Your validation assignments and earnings overview'
                }
              </p>
            </div>
            {userRole === 'admin' && (
              <button 
                onClick={() => setShowAddModal(true)}
                className="bg-gradient-to-r from-blue-500 to-purple-600 px-6 py-3 rounded-lg hover:shadow-lg hover:shadow-purple-500/25 transition-all flex items-center space-x-2"
              >
                <Plus className="w-5 h-5" />
                <span>Add Website</span>
              </button>
            )}
          </div>

          {/* Overview Stats */}
          {userRole === 'admin' ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-white/10">
              <div className="flex items-center justify-between mb-4">
                <div className="text-gray-400">Overall Status</div>
                <div className={`w-4 h-4 rounded-full ${getStatusBg(overallStatus)} animate-pulse`}></div>
              </div>
              <div className={`text-2xl font-bold ${getStatusColor(overallStatus)} capitalize`}>
                {overallStatus}
              </div>
              <div className="text-sm text-gray-400 mt-1">
                 All Systems {overallStatus === 'Good' ? 'Operational' : overallStatus === 'Bad' ? 'Down' : overallStatus === 'warning' ? 'Degraded' : 'Unknown'}
              </div>
            </div>

            <div className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-white/10">
              <div className="flex items-center justify-between mb-4">
                <div className="text-gray-400">Avg Uptime</div>
                <TrendingUp className="w-5 h-5 text-green-400" />
              </div>
              <div className="text-2xl font-bold text-green-400">
                {averageUptime}%
              </div>
              <div className="text-sm text-gray-400 mt-1">Last 30 days</div>
            </div>

            <div className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-white/10">
              <div className="flex items-center justify-between mb-4">
                <div className="text-gray-400">Active Sites</div>
                <Eye className="w-5 h-5 text-blue-400" />
              </div>
              <div className="text-2xl font-bold text-white">
                {processedWebsites.filter(site => site.status === 'Good').length}/{processedWebsites.length}
              </div>
              <div className="text-sm text-gray-400 mt-1">Monitored endpoints</div>
            </div>

            <div className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-white/10">
              <div className="flex items-center justify-between mb-4">
                <div className="text-gray-400">Validators</div>
                <Users className="w-5 h-5 text-purple-400" />
              </div>
              <div className="text-2xl font-bold text-white">
                {processedWebsites.reduce((acc, site) => acc + (site.validators || 0), 0)}
              </div>
              <div className="text-sm text-gray-400 mt-1">Global network</div>
            </div>
          </div>
          ) : (
            /* Validator Stats */
             !validatorData ? (
    <p>Loading validator dashboard...</p>
  ) : (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <div className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-white/10">
                <div className="flex items-center justify-between mb-4">
                  <div className="text-gray-400">Overall Status</div>
                  <div className={`w-4 h-4 rounded-full bg-green-500 animate-pulse`}></div>
                </div>
                <div className="text-2xl font-bold text-green-400 capitalize">
                  Active
                </div>
                <div className="text-sm text-gray-400 mt-1">
                  Validator Online
                </div>
              </div>

              <div className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-white/10">
                <div className="flex items-center justify-between mb-4">
                  <div className="text-gray-400">Pending Payouts</div>
                  <DollarSign className="w-5 h-5 text-green-400" />
                </div>
                <div className="text-2xl font-bold text-green-400">
                  ${validatorData.pendingPayouts}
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
  )
          )}
{activeAlerts.length > 0 && (
  <div className="fixed bottom-6 right-6 z-50">
    <div className="relative">
      {/* Robot Icon that waves */}
      <div 
        className="w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center cursor-pointer border-2 border-blue-300 dark:border-blue-700 shadow-lg animate-bounce"
        onClick={() => setExpanded(!expanded)}
      >
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          viewBox="0 0 24 24" 
          fill="currentColor" 
          className="w-8 h-8 text-blue-600 dark:text-blue-300"
        >
          <path d="M12 2a2 2 0 00-2 2v1H8a2 2 0 00-2 2v1H4a2 2 0 00-2 2v7a2 2 0 002 2h16a2 2 0 002-2v-7a2 2 0 00-2-2h-2V7a2 2 0 00-2-2h-2V4a2 2 0 00-2-2zm-3 9a1 1 0 011-1h4a1 1 0 110 2h-4a1 1 0 01-1-1z" />
        </svg>
      </div>
      
      {/* Speech bubble */}
      {!expanded && (
        <div className="absolute bottom-full right-0 mb-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-3 border border-blue-200 dark:border-blue-700">
          <div className="text-sm font-medium text-gray-900 dark:text-white">
            Hey Admin! 👋
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-300 mt-1">
            I have {activeAlerts.length} important message{activeAlerts.length > 1 ? 's' : ''} for you!
          </div>
          <button 
            className="mt-2 text-xs bg-blue-100 dark:bg-blue-900 hover:bg-blue-200 dark:hover:bg-blue-800 text-blue-700 dark:text-blue-300 px-2 py-1 rounded"
            onClick={() => setExpanded(true)}
          >
            Show me
          </button>
        </div>
      )}
      
      {/* Expanded alert panel */}
      {expanded && (
        <div className="absolute bottom-full right-0 mb-2 w-80 bg-white dark:bg-gray-800 rounded-lg shadow-xl overflow-hidden border border-red-200 dark:border-red-700">
          {/* Header */}
          <div className="bg-blue-50 dark:bg-blue-900/30 px-4 py-3 border-b border-blue-100 dark:border-blue-800 flex items-center">
            <div className="w-2 h-2 bg-blue-500 rounded-full mr-2 animate-pulse"></div>
            <h3 className="font-semibold text-blue-700 dark:text-blue-300">Urgent Alerts</h3>
            <button 
              onClick={() => setExpanded(false)}
              className="ml-auto text-xs text-blue-500 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
            >
              Minimize
            </button>
          </div>

          {/* Alert Content */}
          <div className="p-4 max-h-64 overflow-y-auto">
            {activeAlerts.map((alert) => (
              <div key={alert.id} className="mb-4 last:mb-0">
                <div className="flex items-start">
                  <div className="flex-shrink-0 pt-0.5">
                    <div className="w-3 h-3 bg-red-500 rounded-full mt-1"></div>
                  </div>
                  <div className="ml-3 flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      ALERT: {alert.url} has been down for &gt; 2 minutes!
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      We've sent you an email notification.
                    </p>
                    <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                      <span className="font-medium">Down since:</span> {new Date(alert.downSince).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="bg-gray-50 dark:bg-gray-700/30 px-4 py-2 border-t border-gray-100 dark:border-gray-700 text-center">
            <button 
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
              onClick={() => setExpanded(false)}
            >
              Minimize Alerts
            </button>
          </div>
        </div>
      )}
    </div>
  </div>
)}

          {/* Websites List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
               <h2 className="text-xl font-semibold">
                {userRole === 'admin' ? 'Monitored Websites' : 'Sites to Monitor Today'}
              </h2>
              <button 
                onClick={refreshWebsites}
                className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
              >
                Refresh Data
              </button>
            </div>

            {userRole === 'validator' ? (
              /* Validator Sites List */
              !validatorData ? (
              <p>Loading validator dashboard...</p>
            ) : (
             <ValidatorDash></ValidatorDash>
            )
            ) : (
            processedWebsites.length === 0 ? (
              <div className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm rounded-2xl p-12 border border-white/10 text-center">
                <Globe className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-300 mb-2">No websites monitored yet</h3>
                <p className="text-gray-400 mb-4">Add your first website to start monitoring</p>
                <button 
                  onClick={() => setShowAddModal(true)}
                  className="bg-gradient-to-r from-blue-500 to-purple-600 px-6 py-2 rounded-lg hover:shadow-lg hover:shadow-purple-500/25 transition-all"
                >
                  Add Website
                </button>
              </div>
            ) : (
              processedWebsites.map((site) => (
              <div key={site.id} className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm rounded-2xl border border-white/10 overflow-hidden">
                {/* Website Header */}
                 {isProcessingData && (
      <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-10 rounded-2xl">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-400"></div>
      </div>
    )}
                <div 
                  className="p-6 cursor-pointer hover:bg-white/5 transition-all"
                  onClick={() => toggleExpanded(site.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className={`${getStatusColor(site.status)}`}>
                        {getStatusIcon(site.status)}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-white">{site.name}</h3>
                        <p className="text-sm text-gray-400">{site.url}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-6">
                      <div className="text-right">
                        <div className={`text-lg font-semibold ${getStatusColor(site.status)}`}>
                          {site.uptime}%
                        </div>
                        <div className="text-sm text-gray-400">Uptime</div>
                      </div>
                      
                      <div className="text-right">
                        <div className="text-lg font-semibold text-white">
                          {site.responseTime}ms
                        </div>
                        <div className="text-sm text-gray-400">Response</div>
                      </div>
                      
                      <div className="text-right">
                        <div className="text-sm text-gray-300">{site.lastCheck}</div>
                        <div className="text-sm text-gray-400">Last check</div>
                      </div>
                      
                      <div className="text-gray-400">
                        {expandedSite.includes(site.id)?<ChevronUp /> : <ChevronDown />}
                      </div>

                      {userRole === 'admin' && (
                        <button 
                          onClick={(e) => {
                            e.stopPropagation(); 
                            handleDeleteWebsite(site.id);
                          }}
                          className="text-red-400 hover:text-red-300 transition-colors ml-4"
                          title="Disable website"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded Details */}
                {expandedSite.includes(site.id) && (
                  <div className="border-t border-white/10 p-6 bg-black/20">
                    <div className="grid md:grid-cols-2 gap-8">
                      {/* Uptime History */}
                      <div>
                        <h4 className="text-lg font-semibold mb-4 flex items-center space-x-2">
                          <Activity className="w-5 h-5 text-blue-400" />
                          <span>Last 30 minutes status </span>
                        </h4>
                        <div className="bg-gray-800/30 rounded-lg p-4">
                          {/* Time labels */}
                          <div className="flex justify-between text-xs text-gray-500 mb-2">
                            <span>30m ago</span>
                            <span>15m ago</span>
                            <span>Now</span>
                          </div>
                          
                          {/* Status bars */}
                          <div className="flex space-x-1">
                            {site.uptickHistory.map((status, index) => {
                              console.log(status)
                              const minutesAgo = 30 - index;
                              let bgColor = 'bg-gray-600'; // unknown
                              let tooltip = `${minutesAgo}m ago: No data`;
                              
                              if (status === 'Good') {
                                bgColor = 'bg-green-500';
                                console.log("Green")
                                tooltip = `${minutesAgo}m ago: Up`;
                              } else if (status === 'Bad') {
                                bgColor = 'bg-red-500';
                                tooltip = `${minutesAgo}m ago: Down`;
                              } else if (status === 'No data') {
                                bgColor = 'bg-gray-600';
                                tooltip = `${minutesAgo}m ago: No data`;
                              }
                              
                              return (
                                <div
                                  key={index}
                                  className={`flex-1 h-8 ${bgColor} rounded-sm transition-all hover:opacity-80 cursor-pointer`}
                                  title={tooltip}
                                />
                              );
                            })}
                          </div>
                          
                          {/* Legend */}
                          <div className="flex items-center justify-center space-x-6 mt-3 text-xs text-gray-400">
                            <div className="flex items-center space-x-2">
                              <div className="w-3 h-3 bg-green-500 rounded-sm"></div>
                              <span>Good</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <div className="w-3 h-3 bg-red-500 rounded-sm"></div>
                              <span>Bad</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <div className="w-3 h-3 bg-gray-600 rounded-sm"></div>
                              <span>No data</span>
                            </div>
                          </div>
                        </div>
                        <div className="mt-3 text-sm text-gray-400">
                          Last checked: {site.lastCheck}
                        </div>
                      </div>

                      {/* Additional Stats */}
                      <div className="space-y-4">
                        <h4 className="text-lg font-semibold flex items-center space-x-2">
                          <Server className="w-5 h-5 text-purple-400" />
                          <span>Statistics</span>
                        </h4>
                        
                        <div className="space-y-3">
                          <div className="flex justify-between items-center py-2 px-4 bg-gray-800/50 rounded-lg">
                            <span className="text-gray-300">Incidents (30d)</span>
                            <span className="text-white font-semibold">{site.incidents}</span>
                          </div>
                          
                          <div className="flex justify-between items-center py-2 px-4 bg-gray-800/50 rounded-lg">
                            <span className="text-gray-300">Active Validators</span>
                            <span className="text-white font-semibold">{site.validators}</span>
                          </div>
                          
                          <div className="flex justify-between items-center py-2 px-4 bg-gray-800/50 rounded-lg">
                            <span className="text-gray-300">Avg Response Time</span>
                            <span className="text-white font-semibold">{site.responseTime || 0}ms</span>
                          </div>
                          
                          <div className="flex justify-between items-center py-2 px-4 bg-gray-800/50 rounded-lg">
                            <span className="text-gray-300">Status</span>
                            <span className={`font-semibold capitalize ${getStatusColor(site.status)}`}>
                              {site.status}
                            </span>
                          </div>
                        </div>

                        {/* Overall Status Circle */}
                        <div className="mt-6 flex justify-center">
                          <div className="relative">
                            <div className={`w-20 h-20 rounded-full ${getStatusBg(site.status)} flex items-center justify-center`}>
                              <div className="text-white font-bold text-lg">
                                {site.status === 'Good' ? '✓' : site.status === 'Bad' ? '✗' : '!'}
                              </div>
                            </div>
                            <div className={`absolute inset-0 rounded-full ${getStatusBg(site.status)} animate-ping opacity-20`}></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))
          )
        )}
          </div>
        </div>
      </div>

      {/* Add Website Modal */}
      { userRole === 'admin' && showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-sm rounded-2xl border border-white/10 p-8 max-w-md w-full mx-4">
            <h2 className="text-2xl font-bold text-white mb-6">Add New Website</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  URL
                </label>
                <input
                  type="url"
                  value={newWebsiteUrl}
                  onChange={(e) => setNewWebsiteUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  autoFocus
                />
              </div>
            </div>
            
            <div className="flex space-x-3 mt-8">
              <button
                onClick={handleCloseModal}
                className="flex-1 px-4 py-3 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-800/50 transition-all"
                disabled={isAddingWebsite}
              >
                Cancel
              </button>
              <button
                onClick={()=>handleAddWebsite(newWebsiteUrl)}
                disabled={!newWebsiteUrl.trim() || isAddingWebsite}
                className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 px-4 py-3 rounded-lg text-white font-medium hover:shadow-lg hover:shadow-purple-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                {isAddingWebsite ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>Adding...</span>
                  </>
                ) : (
                  <span>Add Website</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes blob {
          0% {
            transform: translate(0px, 0px) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
          100% {
            transform: translate(0px, 0px) scale(1);
          }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </div>
  );
}