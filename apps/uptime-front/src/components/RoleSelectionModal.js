"use client"
import React, { useState } from 'react';
import { Shield, Users, Monitor, Wallet, MapPin, ArrowRight, X } from 'lucide-react';
import { API_BACKEND_URL } from "../../config";

export default function RoleSelectionModal({ isOpen, onClose, onRoleSelect,authAction  }) {
  const [selectedRole, setSelectedRole] = useState(null);
  const [validatorData, setValidatorData] = useState({
    walletAddress: '',
    location: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const roles = [
    {
      id: 'validator',
      title: 'Validator',
      icon: <Users className="w-8 h-8" />,
      description: 'Monitor websites and earn crypto rewards for validating uptime',
      benefits: [
        'Earn crypto rewards for validation',
        'Contribute to decentralized monitoring',
        'Minimal setup required',
        'Global network participation'
      ],
      color: 'from-green-500 to-emerald-600'
    },
    {
      id: 'admin',
      title: 'Admin',
      icon: <Monitor className="w-8 h-8" />,
      description: 'Add and manage websites for monitoring by the validator network',
      benefits: [
        'Monitor your websites 24/7',
        'Real-time alerts and notifications',
        'Detailed analytics and reports',
        'Decentralized reliability'
      ],
      color: 'from-blue-500 to-purple-600'
    }
  ];

  const handleRoleSelection = (roleId) => {
    setSelectedRole(roleId);
    if (roleId === 'admin') {
      onRoleSelect('admin');
    }
  };

  const handleValidatorSubmit = async () => {
  if (!validatorData.walletAddress) return;

  setIsSubmitting(true);
  try {
    if (authAction === "signup") {
      const res = await fetch(`${API_BACKEND_URL}/api/v1/validator`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publicKey: validatorData.walletAddress
        })
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "Error creating validator");
        return;
      }
      localStorage.setItem("validatorSession", JSON.stringify({
        walletAddress: validatorData.walletAddress
      }));
      onRoleSelect("validator", validatorData);
      window.location.reload();

    } else if (authAction === "signin") {
      const res = await fetch(`${API_BACKEND_URL}/api/v1/validator/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicKey: validatorData.walletAddress })
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "Login failed");
        return;
      }

      localStorage.setItem("validatorSession", JSON.stringify({
        walletAddress: data.validator.publicKey
      }));
      onRoleSelect("validator", { walletAddress: data.validator.publicKey });
    }
  } catch (error) {
    console.error("Error submitting validator data:", error);
    alert("Something went wrong");
  } finally {
    setIsSubmitting(false);
  }
};


  const resetForm = () => {
    setSelectedRole(null);
    setValidatorData({ walletAddress: '', location: '' });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-sm rounded-3xl border border-white/10 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold text-white">Choose Your Role</h2>
            <p className="text-gray-400 mt-1">Select how you want to participate in the DePIN network</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {!selectedRole ? (
            // Role Selection
            <div className="grid md:grid-cols-2 gap-6">
              {roles.map((role) => (
                <div
                  key={role.id}
                  className="group relative cursor-pointer"
                  onClick={() => handleRoleSelection(role.id)}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-2xl blur-xl group-hover:blur-2xl transition-all opacity-0 group-hover:opacity-100" />
                  <div className="relative bg-gradient-to-br from-gray-800/50 to-gray-700/50 backdrop-blur-sm p-8 rounded-2xl border border-white/10 hover:border-white/20 transition-all group-hover:translate-y-[-4px]">
                    <div className={`inline-flex p-3 rounded-xl bg-gradient-to-r ${role.color} mb-4`}>
                      <div className="text-white">
                        {role.icon}
                      </div>
                    </div>
                    
                    <h3 className="text-xl font-semibold text-white mb-3">{role.title}</h3>
                    <p className="text-gray-300 mb-6 leading-relaxed">{role.description}</p>
                    
                    <ul className="space-y-2 mb-6">
                      {role.benefits.map((benefit, index) => (
                        <li key={index} className="flex items-center text-sm text-gray-300">
                          <div className="w-1.5 h-1.5 bg-blue-400 rounded-full mr-3" />
                          {benefit}
                        </li>
                      ))}
                    </ul>
                    
                    <div className={`flex items-center justify-center space-x-2 py-3 rounded-lg bg-gradient-to-r ${role.color} text-white font-medium group-hover:shadow-lg transition-all`}>
                      <span>Select {role.title}</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : selectedRole === 'validator' ? (
            // Validator Form
            <div className="max-w-md mx-auto">
              <div className="text-center mb-8">
                <div className="inline-flex p-4 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 mb-4">
                  <Users className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-semibold text-white mb-2">Validator Setup</h3>
                <p className="text-gray-300">Complete your validator profile to start earning rewards</p>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    <Wallet className="w-4 h-4 inline mr-2" />
                    Solana Wallet Public Key
                  </label>
                  <input
                    type="text"
                    required
                    value={validatorData.walletAddress}
                    onChange={(e) => setValidatorData(prev => ({ ...prev, walletAddress: e.target.value }))}
                    placeholder="Enter your Solana wallet public key"
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  />
                  <p className="text-xs text-gray-400 mt-1">This is where you'll receive your validation rewards</p>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="flex-1 px-6 py-3 border border-gray-600 rounded-lg text-gray-300 hover:bg-gray-800/50 transition-colors"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleValidatorSubmit}
                    disabled={isSubmitting || !validatorData.walletAddress }
                    className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-3 rounded-lg text-white font-medium hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    {isSubmitting ? 'Setting up...' : 'Complete Setup'}
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}