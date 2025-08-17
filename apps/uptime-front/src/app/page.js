"use client"
import React, { useState, useEffect } from 'react';
import { Shield, Zap, Globe, TrendingUp, Eye, Bell, CheckCircle, ArrowRight, Star, Users, Clock, Server, Coins, Network, BarChart3, Wallet } from 'lucide-react';
import { useRouter } from "next/navigation";
import { useAuth } from '@clerk/nextjs';
export default function RoleBasedLanding() {
  const [isVisible, setIsVisible] = useState(false);
  const [uptimePercentage, setUptimePercentage] = useState(99.0);
  const [earnings, setEarnings] = useState(0);
  const [userRole, setUserRole] = useState(null);
  const { isSignedIn } = useAuth(); 

const updateRoleFromStorage = () => {
  const validatorData = JSON.parse(localStorage.getItem("validatorSession"));
  const pendingRole = localStorage.getItem('pendingUserRole');
  
  if (validatorData) {
    setUserRole("validator");
  } else if (isSignedIn && pendingRole === "admin") {
    setUserRole("admin");
  } else if (isSignedIn) {
    setUserRole("admin");
  } else {
    setUserRole(null);
  }
};

  useEffect(() => {
    updateRoleFromStorage();
    window.addEventListener("storage", updateRoleFromStorage);
    return () => window.removeEventListener("storage", updateRoleFromStorage);
  }, [isSignedIn]);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);


  useEffect(() => {
    console.log("User role updated:", userRole);
  }, [userRole]);

  console.log(userRole);

  const adminFeatures = [
    {
      icon: <Shield className="w-8 h-8" />,
      title: "Decentralized Monitoring",
      description: "Distributed network of validators ensures no single point of failure"
    },
    {
      icon: <Zap className="w-8 h-8" />,
      title: "Real-time Alerts",
      description: "Instant notifications via Hub & Validators when issues are detected"
    },
    {
      icon: <Globe className="w-8 h-8" />,
      title: "Global Coverage",
      description: "Monitor from 50+ locations worldwide for comprehensive insights"
    },
    {
      icon: <TrendingUp className="w-8 h-8" />,
      title: "Advanced Analytics",
      description: "Detailed performance metrics and historical uptime data"
    }
  ];

  const validatorFeatures = [
    {
      icon: <Coins className="w-8 h-8" />,
      title: "Earn Crypto Rewards",
      description: "Get paid in USDC for validating website uptime and performance"
    },
    {
      icon: <Network className="w-8 h-8" />,
      title: "Decentralized Network",
      description: "Join a global network of validators securing web infrastructure"
    },
    {
      icon: <BarChart3 className="w-8 h-8" />,
      title: "Performance Tracking",
      description: "Monitor your validation performance and earnings in real-time"
    },
    {
      icon: <Globe className="w-8 h-8" />,
      title: "Global Participation",
      description: "Validate websites from your location and contribute to network diversity"
    }
  ];

  const adminStats = [
    { label: "Websites Monitored", value: "10K+", icon: <Eye /> },
    { label: "Global Validators", value: "500+", icon: <Users /> },
    { label: "Average Response Time", value: "<50ms", icon: <Clock /> },
    { label: "Network Uptime", value: "99.98%", icon: <Server /> }
  ];

  const validatorStats = [
    { label: "Active Validators", value: "500+", icon: <Users /> },
    { label: "Monthly Earnings", value: `${earnings.toFixed(2)}`, icon: <Coins /> },
    { label: "Validation Success", value: "99.9%", icon: <CheckCircle /> },
    { label: "Network Coverage", value: "50+ Countries", icon: <Globe /> }
  ];

  const features = userRole === 'validator' ? validatorFeatures : adminFeatures;
  const stats = userRole === 'validator' ? validatorStats : adminStats;

  const getHeroContent = () => {
    console.log(userRole)
    if (userRole === 'validator') {
      return {
        badge: { icon: <Coins className="w-4 h-4 text-green-400" />, text: "Validator Network", color: "from-green-500/20 to-emerald-500/20 border-green-500/30" },
        title: "Earn Crypto by Validating Web Infrastructure",
        subtitle: "Join our decentralized validator network and earn USDC rewards for monitoring website uptime and performance across the globe.",
        primaryButton: "Start Validating",
        secondaryButton: "View Earnings Calculator"
      };
    }
    
    return {
      badge: { icon: <Zap className="w-4 h-4 text-blue-400" />, text: "Decentralized Infrastructure", color: "from-blue-500/20 to-purple-500/20 border-blue-500/30" },
      title: "Monitor Your Infrastructure Like Never Before",
      subtitle: "Experience the future of website monitoring with our decentralized DePIN network. Get real-time insights, instant alerts, and unparalleled reliability across the globe.",
      primaryButton: "Start Monitoring Free",
      secondaryButton: "View Live Demo"
    };
  };

  const getTestimonials = () => {
    if (userRole === 'validator') {
      return [
        {
          name: "Maria Rodriguez",
          role: "Validator, Mexico City",
          content: "I've earned over $500 this month just by running validation nodes. The setup was simple and the rewards are consistent.",
          rating: 5
        },
        {
          name: "James Chen",
          role: "Validator, Singapore",
          content: "Being part of the DePIN network feels like contributing to the future of web infrastructure while earning passive income.",
          rating: 5
        }
      ];
    }

    return [
      {
        name: "Alex Chen",
        role: "CTO, TechFlow",
        content: "DePIN Uptime has revolutionized how we monitor our infrastructure. The decentralized approach gives us confidence that our monitoring is truly reliable.",
        rating: 5
      },
      {
        name: "Sarah Williams",
        role: "DevOps Lead, CloudNine",
        content: "Finally, a monitoring solution that matches the reliability of our decentralized applications. The global coverage is unmatched.",
        rating: 5
      }
    ];
  };

  const heroContent = getHeroContent();
  const testimonials = getTestimonials();

  const router = useRouter();

  const handleClick = () => {
   router.push(`/dashboard?role=${userRole}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white overflow-hidden">
      {/* Animated Background */}
      <div className="fixed inset-0 opacity-30">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 animate-pulse"></div>
        <div className="absolute top-0 -left-4 w-72 h-72 bg-purple-500/30 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
        <div className="absolute top-0 -right-4 w-72 h-72 bg-yellow-500/30 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-500/30 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
      </div>

      {/* Hero Section */}
      <section className="relative z-10 px-6 py-20">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className={`transition-all duration-1000 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
              <div className={`inline-flex items-center space-x-2 bg-gradient-to-r ${heroContent.badge.color} rounded-full px-4 py-2 mb-6 border`}>
                {heroContent.badge.icon}
                <span className="text-sm">{heroContent.badge.text}</span>
              </div>
              <h1 className="text-5xl lg:text-7xl font-bold mb-6 leading-tight">
                {userRole === 'validator' ? (
                  <>
                    Earn Crypto by 
                    <span className="bg-gradient-to-r from-green-400 via-emerald-400 to-blue-400 bg-clip-text text-transparent">
                      {" "}Validating
                    </span>
                    <br />Web Infrastructure
                  </>
                ) : (
                  <>
                    Monitor Your 
                    <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                      {" "}Infrastructure
                    </span>
                    <br />Like Never Before
                  </>
                )}
              </h1>
              <p className="text-xl text-gray-300 mb-8 leading-relaxed">
                {heroContent.subtitle}
              </p>
              <div className="flex flex-col sm:flex-row gap-4 mb-12">
                <button onClick={handleClick} className={`group bg-gradient-to-r ${userRole === 'validator' ? 'from-green-500 to-emerald-600' : 'from-blue-500 to-purple-600'} px-8 py-4 rounded-xl hover:shadow-lg transition-all font-semibold flex items-center justify-center space-x-2`}>
                  <span>{heroContent.primaryButton}</span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
              
              {/* Stats */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat, index) => (
                  <div key={index} className="text-center">
                    <div className={`flex justify-center mb-2 ${userRole === 'validator' ? 'text-green-400' : 'text-blue-400'}`}>
                      {stat.icon}
                    </div>
                    <div className="text-2xl font-bold text-white">{stat.value}</div>
                    <div className="text-sm text-gray-400">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Dashboard Preview */}
            <div className={`relative transition-all duration-1000 delay-300 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
              <div className="relative">
                <div className={`absolute inset-0 bg-gradient-to-r ${userRole === 'validator' ? 'from-green-500/20 to-emerald-500/20' : 'from-blue-500/20 to-purple-500/20'} rounded-3xl blur-xl`}></div>
                <div className="relative bg-gradient-to-br from-gray-900/90 to-gray-800/90 backdrop-blur-sm rounded-3xl p-6 border border-white/10">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold">
                      {userRole === 'validator' ? 'Validator Dashboard' : 'Uptime Dashboard'}
                    </h3>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="text-green-400 font-mono">
                        {userRole === 'validator' ? `${earnings.toFixed(2)}` : `${uptimePercentage.toFixed(2)}%`}
                      </span>
                    </div>
                  </div>
                  
                  {/* Mock Content */}
                  <div className="space-y-4">
                    {userRole === 'validator' ? (
                      <>
                        <div className="flex items-center justify-between py-3 px-4 bg-gray-800/50 rounded-lg border border-gray-700/50">
                          <div className="flex items-center space-x-3">
                            <Wallet className="w-5 h-5 text-green-400" />
                            <span>Today's Earnings</span>
                          </div>
                          <span className="text-green-400 font-mono">$12.47</span>
                        </div>
                        <div className="flex items-center justify-between py-3 px-4 bg-gray-800/50 rounded-lg border border-gray-700/50">
                          <div className="flex items-center space-x-3">
                            <CheckCircle className="w-5 h-5 text-green-400" />
                            <span>Validations Complete</span>
                          </div>
                          <span className="text-green-400 font-mono">847</span>
                        </div>
                        <div className="flex items-center justify-between py-3 px-4 bg-gray-800/50 rounded-lg border border-gray-700/50">
                          <div className="flex items-center space-x-3">
                            <Network className="w-5 h-5 text-blue-400" />
                            <span>Network Status</span>
                          </div>
                          <span className="text-blue-400 font-mono">Active</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-center justify-between py-3 px-4 bg-gray-800/50 rounded-lg border border-gray-700/50">
                          <div className="flex items-center space-x-3">
                            <CheckCircle className="w-5 h-5 text-green-400" />
                            <span>api.example.com</span>
                          </div>
                          <span className="text-green-400 font-mono">99.99%</span>
                        </div>
                        <div className="flex items-center justify-between py-3 px-4 bg-gray-800/50 rounded-lg border border-gray-700/50">
                          <div className="flex items-center space-x-3">
                            <CheckCircle className="w-5 h-5 text-green-400" />
                            <span>app.example.com</span>
                          </div>
                          <span className="text-green-400 font-mono">99.95%</span>
                        </div>
                        <div className="flex items-center justify-between py-3 px-4 bg-gray-800/50 rounded-lg border border-gray-700/50">
                          <div className="flex items-center space-x-3">
                            <Bell className="w-5 h-5 text-yellow-400 animate-pulse" />
                            <span>cdn.example.com</span>
                          </div>
                          <span className="text-yellow-400 font-mono">99.89%</span>
                        </div>
                      </>
                    )}
                  </div>
                  
                  <div className={`mt-6 p-4 bg-gradient-to-r ${userRole === 'validator' ? 'from-green-500/20 to-emerald-500/20 border-green-500/30' : 'from-green-500/20 to-blue-500/20 border-green-500/30'} rounded-lg border`}>
                    <div className="text-sm text-green-300 mb-1">
                      {userRole === 'validator' ? 'Validator Status' : 'Global Network Status'}
                    </div>
                    <div className="text-2xl font-bold text-green-400">
                      {userRole === 'validator' ? 'Earning Rewards' : 'All Systems Operational'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="relative z-10 px-6 py-20">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl lg:text-5xl font-bold mb-6">
              Built for the 
              <span className={`bg-gradient-to-r ${userRole === 'validator' ? 'from-green-400 to-emerald-400' : 'from-blue-400 to-purple-400'} bg-clip-text text-transparent`}> Future</span>
            </h2>
            <p className="text-xl text-gray-300 max-w-3xl mx-auto">
              {userRole === 'validator' 
                ? 'Our validator network provides sustainable earning opportunities while securing web infrastructure' 
                : 'Our decentralized infrastructure provides unmatched reliability and transparency in website monitoring'
              }
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="group relative">
                <div className={`absolute inset-0 bg-gradient-to-r ${userRole === 'validator' ? 'from-green-500/10 to-emerald-500/10' : 'from-blue-500/10 to-purple-500/10'} rounded-2xl blur-xl group-hover:blur-2xl transition-all opacity-0 group-hover:opacity-100`}></div>
                <div className="relative bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm p-8 rounded-2xl border border-white/10 hover:border-white/20 transition-all group-hover:translate-y-[-4px]">
                  <div className={`${userRole === 'validator' ? 'text-green-400' : 'text-blue-400'} mb-4 group-hover:scale-110 transition-transform`}>
                    {feature.icon}
                  </div>
                  <h3 className="text-xl font-semibold mb-3 text-white">{feature.title}</h3>
                  <p className="text-gray-300 leading-relaxed">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative z-10 px-6 py-20">
        <div className="max-w-4xl mx-auto text-center">
          <div className="relative">
            <div className={`absolute inset-0 bg-gradient-to-r ${userRole === 'validator' ? 'from-green-500/20 to-emerald-500/20' : 'from-blue-500/20 to-purple-500/20'} rounded-3xl blur-xl`}></div>
            <div className="relative bg-gradient-to-br from-gray-900/90 to-gray-800/90 backdrop-blur-sm rounded-3xl p-12 border border-white/10">
              <h2 className="text-4xl lg:text-5xl font-bold mb-6">
                {userRole === 'validator' ? (
                  <>
                    Ready to Start 
                    <span className="bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent"> Earning?</span>
                  </>
                ) : (
                  <>
                    Ready to Revolutionize Your 
                    <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent"> Monitoring?</span>
                  </>
                )}
              </h2>
              <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
                {userRole === 'validator' 
                  ? 'Join thousands of validators earning crypto rewards while securing the future of web infrastructure.'
                  : 'Join thousands of developers who trust DePIN Uptime for their critical infrastructure monitoring needs.'
                }
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button className={`group bg-gradient-to-r ${userRole === 'validator' ? 'from-green-500 to-emerald-600' : 'from-blue-500 to-purple-600'} px-8 py-4 rounded-xl hover:shadow-lg transition-all font-semibold flex items-center justify-center space-x-2`}>
                  <span>{userRole === 'validator' ? 'Join Validator Network' : 'Start Monitoring Free '}</span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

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