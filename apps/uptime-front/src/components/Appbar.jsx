// components/Appbar.jsx
"use client";

import React, { useState, useEffect } from 'react';
import {
  SignInButton,
  SignUpButton,
  SignedIn,
  SignedOut,
  UserButton,
  useUser
} from '@clerk/nextjs';
import { Shield, Clock, Bell, Settings } from 'lucide-react';
import RoleSelectionModal from './RoleSelectionModal';
import { usePathname, useRouter } from 'next/navigation';
import {API_BACKEND_URL} from "../../config";

export function Appbar() {
   const pathname = usePathname();
  const isDashboard = pathname.startsWith('/dashboard'); 
  const [mounted, setMounted] = useState(false);
  const [validator, setValidator] = useState(null);
  const [showRoleModal, setShowRoleModal] = useState(false);
   const [currentTime, setCurrentTime] = useState(new Date());
  const [userRole, setUserRole] = useState(null);
  const [authAction, setAuthAction] = useState(null); 
  const { user } = useUser();
  const router = useRouter();

  const handleLogout = () => {
    if (validator) {
      localStorage.removeItem("validatorSession");
    }
    window.location.href = '/';
  };

   useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);


  useEffect(() => {
    setMounted(true);
    const storedValidator = localStorage.getItem("validatorSession");
    console.log(storedValidator);
    if (storedValidator) {
      setValidator(JSON.parse(storedValidator));
    }
  }, []);

  const handleAuthClick = (action) => {
    setAuthAction(action);
    setShowRoleModal(true);
  };

  const handleRoleSelect = async (role, validatorData = null) => {
  try {
    if (role === 'validator') {
      if (authAction === 'signin') {
        const res = await fetch(`${API_BACKEND_URL}/api/v1/validator/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ publicKey: validatorData.walletAddress })
        });

        const data = await res.json();
        if (res.ok) {
          localStorage.setItem("validatorSession", JSON.stringify({
            walletAddress: data.validator.publicKey
          }));
          setValidator({ walletAddress: data.validator.publicKey });
           setUserRole("validator");
          setShowRoleModal(false); 
          window.location.reload();
        } else {
          alert(data.error);
        }
      } else {
        localStorage.setItem("validatorSession", JSON.stringify({
          walletAddress: validatorData.walletAddress
        }));
        setValidator({ walletAddress: validatorData.walletAddress });
        setShowRoleModal(false); 
      }
    } 
    
    else if (role === 'admin') {
      localStorage.setItem('pendingUserRole', 'admin');
      setShowRoleModal(false);
      setTimeout(() => {
        if (authAction === 'signin') {
          document.querySelector('[data-clerk-signin]')?.click();
        } else {
          document.querySelector('[data-clerk-signup]')?.click();
        }
      }, 100);
    }
  } catch (error) {
    console.error('Error handling role selection:', error);
  }
};

  useEffect(() => {
    if (user) {
      const pendingRole = localStorage.getItem('pendingUserRole');
      const pendingValidatorData = localStorage.getItem('pendingValidatorData');
      
      if (pendingRole === 'admin') {
        console.log('User signed up as admin:', user);
        localStorage.removeItem('pendingUserRole');
      } else if (pendingValidatorData) {
        const validatorData = JSON.parse(pendingValidatorData);
        console.log('Processing validator data:', validatorData);
        localStorage.removeItem('pendingValidatorData');
      }
    }
  }, [user]);

  if (!mounted) {
    return (
      <nav className="relative z-50 px-6 py-4 backdrop-blur-sm bg-white/5 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-500 rounded-lg flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              DePIN Uptime
            </span>
          </div>
          <div className="w-8 h-8 bg-gray-200 rounded-full animate-pulse"></div>
        </div>
      </nav>
    );
  }

 return (
    <>
      <nav className="relative z-50 px-6 py-4 backdrop-blur-sm bg-white/5 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-500 rounded-lg flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              DePIN Uptime
            </span>
          </div>

          <div className="flex items-center space-x-4">
            {isDashboard && (
              <>
                <div className="flex items-center space-x-2 text-sm text-gray-300">
                  <Clock className="w-4 h-4" />
                  <span>{currentTime?.toLocaleTimeString() || '--:--:--'}</span>
                </div>
                <button className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                  <Bell className="w-5 h-5" />
                </button>
                <button className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                  <Settings className="w-5 h-5" />
                </button>
              </>
            )}

            {/* Auth section (shown on both home and dashboard) */}
            {validator ? (
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white font-bold">
                  {validator.walletAddress.slice(0, 2)}
                </div>
                <span className="text-white">{validator.walletAddress.slice(0, 6)}...</span>
                <button
                  onClick={handleLogout}
                  className="text-sm text-red-400 hover:text-red-600"
                >
                  Logout
                </button>
              </div>
            ) : (
              <>
                <SignedOut>
                  <button
                    onClick={() => handleAuthClick('signin')}
                    className="text-sm text-white hover:text-blue-400 transition-colors"
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => handleAuthClick('signup')}
                    className="bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg font-medium text-sm px-4 py-2 hover:shadow-lg hover:shadow-purple-500/25 transition-all cursor-pointer"
                  >
                    Sign Up
                  </button>

                  {/* Hidden Clerk buttons for programmatic triggering */}
                  <div className="hidden">
                    <SignInButton>
                      <button data-clerk-signin>Hidden SignIn</button>
                    </SignInButton>
                    <SignUpButton>
                      <button data-clerk-signup>Hidden SignUp</button>
                    </SignUpButton>
                  </div>
                </SignedOut>
                <SignedIn>
                  <UserButton
                    appearance={{
                      elements: {
                        avatarBox: "w-8 h-8"
                      }
                    }}
                       afterSignOutUrl="/"
                  />
                </SignedIn>
              </>
            )}
          </div>
        </div>
      </nav>

      <RoleSelectionModal
        isOpen={showRoleModal}
        onClose={() => setShowRoleModal(false)}
        onRoleSelect={handleRoleSelect}
        authAction={authAction}
      />
    </>
  );

}