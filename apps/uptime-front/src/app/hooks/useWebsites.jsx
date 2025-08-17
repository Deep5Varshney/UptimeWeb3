// hooks/useWebsites.js
"use client";
import { API_BACKEND_URL } from "../../../config";
import { useAuth } from "@clerk/nextjs";
import axios from "axios";
import { useEffect, useState, useRef } from "react";

export function useWebsites() {
  const { getToken, isSignedIn } = useAuth();
  const [websites, setWebsites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const lastRefreshRef = useRef(null);
  const refreshTimeoutRef = useRef(null);

  async function refreshWebsites(forceRefresh = false) {
    if (!isSignedIn) {
      setWebsites([]);
      setLoading(false);
      return;
    }
    const now = Date.now();
    if (!forceRefresh && lastRefreshRef.current && (now - lastRefreshRef.current) < 30000) {
      return; 
    }

    try {
      setLoading(true); 
      setError(null);
      const token = await getToken();
      if (!token) {
        setWebsites([]);
        setLoading(false);
        return;
      }

      const response = await axios.get(`${API_BACKEND_URL}/api/v1/websites`, {
        headers: { Authorization: `Bearer ${token}` },
        params:{
          disabled : false
        }
      });

      if (response.data?.websites) {
        setWebsites((prevWebsites) => {
          const incomingWebsites = response.data.websites;
          if (prevWebsites.length === 0) {
            return incomingWebsites.map(site => ({
              ...site,
              ticks: site.ticks || []
            }));
          }

          const mergedWebsites = incomingWebsites.map((incomingSite) => {
            const existingSite = prevWebsites.find((s) => s.id === incomingSite.id || s.url === incomingSite.url);
            
            if (existingSite) {
              return {
                ...incomingSite, 
                ticks: existingSite.ticks || incomingSite.ticks || [], 
                uptime: existingSite.uptime || incomingSite.uptime,
                lastCheck: existingSite.lastCheck || incomingSite.lastCheck,
                responseTime: existingSite.responseTime || incomingSite.responseTime,
                status: existingSite.status || incomingSite.status,
                incidents: existingSite.incidents || incomingSite.incidents,
                uptickHistory: existingSite.uptickHistory || incomingSite.uptickHistory,
                validators: existingSite.validators || incomingSite.validators
              };
            }

            return {
              ...incomingSite,
              ticks: incomingSite.ticks || []
            };
          });

          const removedWebsites = prevWebsites.filter(prevSite => 
            !incomingWebsites.find(incoming => incoming.id === prevSite.id || incoming.url === prevSite.url)
          );
          if (removedWebsites.length > 0) {
            console.log('Websites may have been removed:', removedWebsites.map(w => w.url));
          }

          return mergedWebsites;
        });
      }
      
      lastRefreshRef.current = now;
    } catch (err) {
      console.error("Failed to fetch websites:", err);
      setError(err.message);
      setLoading(false);
    } finally {
      setLoading(false);
    }
  }
  async function forceRefreshWebsites() {
    await refreshWebsites(true);
  }

  useEffect(() => {
    if (isSignedIn) {
      refreshWebsites(true);
      const scheduleNextRefresh = () => {
        refreshTimeoutRef.current = setTimeout(() => {
          refreshWebsites(false);
          scheduleNextRefresh();
        }, 5 * 60 * 1000); 
      };

      scheduleNextRefresh();

      return () => {
        if (refreshTimeoutRef.current) {
          clearTimeout(refreshTimeoutRef.current);
        }
      };
    } else {
      setWebsites([]);
      setLoading(false);
    }
  }, [isSignedIn]);
  useEffect(() => {
    return () => {
      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
      }
    };
  }, []);

  return { 
    websites, 
    refreshWebsites: forceRefreshWebsites, 
    loading, 
    error 
  };
}