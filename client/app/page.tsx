'use client';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount } from 'wagmi';
import { useUserRegistry } from '../hooks/useUserRegistry';
import { RegistrationModal } from '../components/RegistrationModal';
import { ChatInterface } from '../components/ChatInterface';
import { useEffect, useState } from 'react';

export default function Home() {
  const { isConnected } = useAccount();
  const { profile, isLoading } = useUserRegistry();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  if (!isConnected) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-gray-950 text-white relative overflow-hidden">
        {/* Background blobs */}
        <div className="absolute top-0 left-0 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl translate-x-1/2 translate-y-1/2"></div>

        <h1 className="z-10 text-6xl font-extrabold mb-8 tracking-tighter bg-gradient-to-br from-white to-gray-400 text-transparent bg-clip-text">
          DMessenger
        </h1>
        <p className="z-10 mb-12 text-gray-400 text-xl font-light text-center max-w-lg">
          Zero servers. Zero surveillance.<br />
          <span className="text-blue-400 font-medium">Just you and the blockchain.</span>
        </p>
        <div className="z-10 scale-125 shadow-2xl shadow-blue-900/20">
          <ConnectButton />
        </div>
      </main>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center text-white">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
      </div>
    );
  }

  // Tuple return might need safe access if wagmi returns array or struct object
  // profile is likely array: [username, publicKey, isRegistered] or object if ABI defines struct
  // In newer wagmi + viem, it returns object/array based on ABI. 
  // Our ABI defines struct in return.
  const isRegistered = profile ? profile.isRegistered : false;

  if (!isRegistered) {
    return <RegistrationModal />;
  }

  return <ChatInterface />;
}
