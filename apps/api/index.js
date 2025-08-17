import express from "express"
import { authMiddleware } from "./middleware.js";
import cors from "cors";
import axios from 'axios';
// @ts-ignore
import { prismaClient } from "db";
import fetch from "node-fetch";
import dotenv from "dotenv";
import notifyRoutes from './routes/notify.js'

const app = express();
app.use(cors());
app.use(express.json());
app.set("trust proxy", true);

dotenv.config(); 

async function getPublicIp() {
    const res = await fetch("https://api.ipify.org?format=json");
    const data = await res.json();
    return data.ip;
}

console.log("going to route")
app.use("/api/v1/notify", notifyRoutes); 

app.post("/api/v1/website", authMiddleware, async (req, res) => {
    try {
        const userId = req.userId;
        const { url } = req.body;

        if (!url) {
            return res.status(400).json({ error: "URL is required" });
        }

        const data = await prismaClient.website.create({
            data: {
                userId,
                url
            }
        });

        res.json({
            id: data.id,
            message: "Website added successfully"
        });
    } catch (error) {
        console.error("Error creating website:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

app.get("/api/v1/website/status", authMiddleware, async(req,res)=>{
    const websiteId = req.query.websiteId;
    const userId = req.userId;
    const data = await prismaClient.website.findFirst({
        where:{
            id : websiteId,
            userId,
            disabled : false
        },
        include:{
            ticks: true
        }
    })

    if (!data) {
        return res.status(404).json({ error: "Website not found" });
    }
    const stats = calculateWebsiteStats(data);

   res.json({
        ...data,
        stats
    });
})

function calculateWebsiteStats(website) {
    const checks = website.ticks || [];
    const recentChecks = checks.slice(-100); 

    const upChecks = recentChecks.filter(c => c.status === 'up').length;
    const uptime = recentChecks.length > 0 ? (upChecks / recentChecks.length) * 100 : 0;

    const latestCheck = recentChecks[0];
    const lastCheckTime = latestCheck?.createdAt || null;

    const activeValidators = new Set(
        checks
            .filter(c => new Date() - new Date(c.createdAt) < 3600000) 
            .map(c => c.validatorId)
    ).size;

    return {
        uptime: uptime.toFixed(2),
        lastCheck: lastCheckTime,
        activeValidators,
        status: latestCheck?.status || 'unknown',
        responseTime: latestCheck?.latency || 0,
        checks 
    };
}

app.get("/api/v1/websites", authMiddleware, async(req,res)=>{
    const userId = req.userId;

    const websites = await prismaClient.website.findMany({
        where:{
            userId,
            disabled : false
        },
        include: { ticks: true }
    })

    res.json({
        websites
    })
})

app.delete("/api/v1/website", authMiddleware, async (req, res) => {
    const { websiteId } = req.body;
    const userId = req.userId;

    try {
        const website = await prismaClient.website.findFirst({
            where: {
                id: websiteId,
                userId
            }
        });

        if (!website) {
            return res.status(404).json({ error: "Website not found or not authorized" });
        }

        await prismaClient.website.update({
            where: {
                id: websiteId
            },
            data: {
                disabled: true 
            }
        });

        res.json({ message: "Website disabled successfully" });
    } catch (error) {
        console.error("Error disabling website:", error);
        res.status(500).json({ error: "Failed to disable website" });
    }
});

app.post("/api/v1/validator/login", async (req, res) => {
  const { publicKey } = req.body;
  const existing = await prismaClient.validator.findFirst({ where: { publicKey } });
  if (!existing) {
    return res.status(404).json({ error: "No validator found. Please signup first." });
  }
  res.json({ message: "Login successful", validator: existing });
});

app.post("/api/v1/validator", async (req, res) => {
  try {
    const { publicKey } = req.body;

    if (!publicKey) {
      return res.status(400).json({ error: "Public key is required" });
    }

    const existing = await prismaClient.validator.findFirst({ where: { publicKey } });
    if (existing) {
        return res.status(400).json({ error: "Validator already exists. Please signin to continue." });
    }

    let ip = req.headers["x-forwarded-for"]?.split(",")[0] || req.socket.remoteAddress;

    // If IPv6 localhost (::1), fallback to IPv4 localhost
    if (ip === "::1" || ip === "127.0.0.1") {
    ip =  await getPublicIp(); 
    }


    // Get location from IP (using ip-api.com)
    const geoResponse = await fetch(`http://ip-api.com/json/${ip}`);
    const geoData = await geoResponse.json();

    const location = geoData.status === "success"
      ? `${geoData.city}, ${geoData.regionName}, ${geoData.country}`
      : "unknown";

    const validator = await prismaClient.validator.create({
      data: {
        publicKey,
        location,
        ip
      }
    });

    res.json({
      id: validator.id,
      message: "Validator added successfully"
    });
    

  } catch (error) {
    console.error("Error creating validator:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/api/v1/validator/dashboard/:publicKey", async (req, res) => {
  try {
    const { publicKey } = req.params;

    const validator = await prismaClient.validator.findFirst({
      where: { publicKey },
      include: {
        ticks: {
          include: {
            website: true 
          }
        }
      },
    });

    if (!validator) {
      return res.status(404).json({ error: "Validator not found" });
    }

    const avgUptime = calculateAvgUptime(validator.ticks);
    const todaysSites = await prismaClient.website.findMany({
      where: { 
        disabled: false
      },
      include: {
        ticks: {
          where: {
            validatorId: validator.id,
            createdAt: {
              gte: new Date(new Date().setHours(0, 0, 0, 0)) 
            }
          },
          orderBy: {
            createdAt: 'desc'
          },
          take: 1 
        }
      }
    });

    res.json({
      publicKey: validator.publicKey,
      pendingPayouts: validator.pendingPayouts || 0,
      websitesValidated: validator.ticks.length,
      avgUptime: avgUptime,
      ip: validator.ip,
      location: validator.location,
      todaysSites: todaysSites.map(website => ({
        id: website.id,
        name: website.url.replace(/^https?:\/\//, '').replace(/\/$/, ''), 
        url: website.url,
        status: website.ticks.length > 0 ? website.ticks[0].status : 'unknown',
        nextCheck: new Date(Date.now() + 60000).toISOString(),
        lastCheck: website.ticks.length > 0 ? website.ticks[0].createdAt : null
      }))
    });
    
    console.log("Validator dashboard data sent:", {
      publicKey: validator.publicKey,
      sitesCount: todaysSites.length
    });
    
  } catch (err) {
    console.error("Error fetching validator dashboard:", err);
    res.status(500).json({ error: "Server error" });
  }
});

function calculateAvgUptime(ticks) {
  if (ticks.length === 0) return 0;
  
  const upTicks = ticks.filter(tick => tick.status === 'up').length;
  return Math.round((upTicks / ticks.length) * 100);
}



app.post("api/v1/payout/:validatorId", async(req,res)=>{
    const validatorId = req.params.validatorId;
    const userId = req.userId;

    const validator = await prismaClient.validator.findFirst({
        where:{
            id:validatorId
        }
    })

    if(!validator){
        return res.json({
            message:"Validator not found"
        })
    }

    const data  = await prismaClient.validator.update({
        where:{
            id:validatorId
        },
        data:{
            pendingPayouts:0
        }
    })
})

app.listen(8080);