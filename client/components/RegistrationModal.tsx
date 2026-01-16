import { useState } from 'react';
import { useUserRegistry } from '../hooks/useUserRegistry';

export function RegistrationModal() {
    const [username, setUsername] = useState('');
    const { register, isPending } = useUserRegistry();

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm">
            <div className="bg-gray-900 border border-gray-800 p-8 rounded-2xl w-full max-w-md shadow-2xl">
                <h2 className="text-2xl font-bold mb-6 text-white text-center">Welcome to DMessenger</h2>
                <p className="text-gray-400 mb-6 text-center">Register a username to start messaging.</p>

                <input
                    type="text"
                    placeholder="Choose a username..."
                    className="w-full p-4 bg-gray-800 border border-gray-700 rounded-xl text-white mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-mono"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                />

                <button
                    onClick={() => register(username)}
                    disabled={!username || isPending}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isPending ? 'Registering...' : 'Create Identity'}
                </button>
            </div>
        </div>
    );
}
