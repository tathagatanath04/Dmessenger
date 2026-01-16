import { useState, useEffect, useRef } from 'react';
import { useChat } from '../hooks/useChat';
import { useUserRegistry } from '../hooks/useUserRegistry';
import { useAccount, useWatchContractEvent } from 'wagmi';
import { Address } from 'viem';
import { createPublicClient, http, parseAbiItem } from 'viem';
import { hardhat } from 'viem/chains';
import { USER_REGISTRY_ADDRESS } from '../config/contracts';

// Quick client for fetching logs
const publicClient = createPublicClient({
    chain: hardhat,
    transport: http()
});

type FriendStatus = 'friend' | 'incoming' | 'outgoing' | 'none';

interface DirectoryUser {
    user: string;
    username: string;
    status: FriendStatus;
}

export function ChatInterface() {
    const { address } = useAccount();
    const { sendMessage, messages } = useChat();
    const { profile, sendFriendRequest, acceptFriendRequest } = useUserRegistry();
    const [targetAddress, setTargetAddress] = useState('');
    const [text, setText] = useState('');
    const [directory, setDirectory] = useState<DirectoryUser[]>([]);
    const [activeChat, setActiveChat] = useState<string | null>(null);

    const [addAddress, setAddAddress] = useState('');
    const [addError, setAddError] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    // Initial Fetch
    useEffect(() => {
        const fetchData = async () => {
            if (!address) return;

            // 1. Fetch Users
            const userLogs = await publicClient.getLogs({
                address: USER_REGISTRY_ADDRESS as Address,
                event: parseAbiItem('event UserRegistered(address indexed user, string username, string publicKey)'),
                fromBlock: BigInt(0)
            });

            const users = userLogs
                .map(l => ({
                    user: (l.args.user as string).toLowerCase(),
                    username: l.args.username as string
                }))
                .filter(u => u.user !== address.toLowerCase());

            const uniqueUsers = Array.from(new Map(users.map(u => [u.user, u])).values());

            // 2. Fetch Friend Events
            const sentLogs = await publicClient.getLogs({
                address: USER_REGISTRY_ADDRESS as Address,
                event: parseAbiItem('event FriendRequestSent(address indexed from, address indexed to)'),
                fromBlock: BigInt(0)
            });

            const acceptedLogs = await publicClient.getLogs({
                address: USER_REGISTRY_ADDRESS as Address,
                event: parseAbiItem('event FriendRequestAccepted(address indexed from, address indexed to)'),
                fromBlock: BigInt(0)
            });

            // 3. Build State
            // Friends: Accepted events where from==me or to==me
            const friends = new Set<string>();
            acceptedLogs.forEach(l => {
                const p1 = (l.args.from as string).toLowerCase();
                const p2 = (l.args.to as string).toLowerCase();
                if (p1 === address.toLowerCase()) friends.add(p2);
                if (p2 === address.toLowerCase()) friends.add(p1);
            });

            // Incoming: Sent to me, not yet accepted
            // Outgoing: Sent by me, not yet accepted
            const incoming = new Set<string>();
            const outgoing = new Set<string>();

            sentLogs.forEach(l => {
                const from = (l.args.from as string).toLowerCase();
                const to = (l.args.to as string).toLowerCase();

                if (friends.has(from) || friends.has(to)) return; // Already friends

                if (to === address.toLowerCase()) {
                    incoming.add(from);
                } else if (from === address.toLowerCase()) {
                    outgoing.add(to);
                }
            });

            // 4. Map Users to Status
            const userDirectory: DirectoryUser[] = uniqueUsers.map(u => {
                let status: FriendStatus = 'none';
                if (friends.has(u.user)) status = 'friend';
                else if (incoming.has(u.user)) status = 'incoming';
                else if (outgoing.has(u.user)) status = 'outgoing';

                return { ...u, status };
            });

            setDirectory(userDirectory);
        };

        if (address) {
            fetchData();
            // Removed polling!
        }
    }, [address]);

    // Live Listeners
    useWatchContractEvent({
        address: USER_REGISTRY_ADDRESS as Address,
        abi: parseAbiItem('event UserRegistered(address indexed user, string username, string publicKey)') as any, // using raw abi item for quick usage or import ABI
        eventName: 'UserRegistered',
        onLogs(logs) {
            logs.forEach((log: any) => {
                const newUser = log.args.user.toLowerCase();
                if (newUser === address?.toLowerCase()) return;

                setDirectory(prev => {
                    if (prev.find(u => u.user === newUser)) return prev;
                    return [...prev, {
                        user: newUser,
                        username: log.args.username,
                        status: 'none'
                    }];
                });
            });
        },
    });

    useWatchContractEvent({
        address: USER_REGISTRY_ADDRESS as Address,
        abi: parseAbiItem('event FriendRequestSent(address indexed from, address indexed to)') as any,
        eventName: 'FriendRequestSent',
        onLogs(logs) {
            // Refresh list on ANY friend activity to be safe and simple, or implement granular update
            // For simplicity in this demo, triggering a re-fetch of statuses is safer than partial state updates that might conflict
            // But partial update is better for performance. Let's do partial.
            if (!address) return;

            logs.forEach((log: any) => {
                const from = log.args.from.toLowerCase();
                const to = log.args.to.toLowerCase();

                setDirectory(prev => prev.map(u => {
                    if (to === address.toLowerCase() && u.user === from) {
                        // Incoming to me
                        return { ...u, status: 'incoming' };
                    }
                    if (from === address.toLowerCase() && u.user === to) {
                        // Outgoing from me
                        return { ...u, status: 'outgoing' };
                    }
                    return u;
                }));
            });
        },
    });

    useWatchContractEvent({
        address: USER_REGISTRY_ADDRESS as Address,
        abi: parseAbiItem('event FriendRequestAccepted(address indexed from, address indexed to)') as any,
        eventName: 'FriendRequestAccepted',
        onLogs(logs) {
            if (!address) return;

            logs.forEach((log: any) => {
                const from = log.args.from.toLowerCase();
                const to = log.args.to.toLowerCase();

                if (from === address.toLowerCase() || to === address.toLowerCase()) {
                    const friendAddr = from === address.toLowerCase() ? to : from;
                    setDirectory(prev => prev.map(u => {
                        if (u.user === friendAddr) {
                            return { ...u, status: 'friend' };
                        }
                        return u;
                    }));
                }
            });
        },
    });

    const handleAddFriend = () => {
        if (!addAddress) return;
        setAddError('');

        const target = directory.find(u => u.user === addAddress.toLowerCase());

        if (!target) {
            setAddError('User not found');
            return;
        }

        if (target.status === 'friend') {
            setAddError('Already friends');
            return;
        }

        if (target.status === 'outgoing') {
            setAddError('Request already sent');
            return;
        }

        sendFriendRequest(target.user);
        setAddAddress('');
    };

    const activeUser = directory.find(u => u.user === activeChat);

    // Filter messages
    const filteredMessages = messages.filter(m =>
        (m.to.toLowerCase() === address?.toLowerCase() && m.from.toLowerCase() === activeChat?.toLowerCase()) ||
        (m.from.toLowerCase() === address?.toLowerCase() && m.to.toLowerCase() === activeChat?.toLowerCase())
    );

    useEffect(() => {
        scrollToBottom();
    }, [filteredMessages]);

    // Only show contacts with some relation
    const visibleContacts = directory.filter(u => u.status !== 'none' || u.user === activeChat);

    const [lastRead, setLastRead] = useState<Record<string, number>>({});

    // Load lastRead from local storage on mount
    useEffect(() => {
        const stored = localStorage.getItem('dmessenger_lastRead');
        if (stored) {
            setLastRead(JSON.parse(stored));
        }
    }, []);

    // Update lastRead when entering a chat
    useEffect(() => {
        if (activeChat) {
            const now = Date.now();
            setLastRead(prev => {
                const updated = { ...prev, [activeChat.toLowerCase()]: now };
                localStorage.setItem('dmessenger_lastRead', JSON.stringify(updated));
                return updated;
            });
        }
    }, [activeChat, messages]); // Update even if new message comes while active

    const getUnreadCount = (userAddr: string) => {
        if (activeChat?.toLowerCase() === userAddr.toLowerCase()) return 0;

        const userLastRead = lastRead[userAddr.toLowerCase()] || 0;
        return messages.filter(m =>
            m.from.toLowerCase() === userAddr.toLowerCase() &&
            Number(m.timestamp) * 1000 > userLastRead
        ).length;
    };

    return (
        <div className="flex h-screen bg-gray-950 text-white">
            {/* Sidebar */}
            <div className="w-80 border-r border-gray-800 flex flex-col">
                <div className="p-6 border-b border-gray-800">
                    <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 text-transparent bg-clip-text">DMessenger</h1>
                </div>

                {/* Add Friend Section */}
                <div className="p-4 border-b border-gray-800 bg-gray-900/10">
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Add Contact</div>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            placeholder="User Address (0x...)"
                            value={addAddress}
                            onChange={(e) => setAddAddress(e.target.value)}
                            className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-blue-500 font-mono"
                        />
                        <button
                            onClick={handleAddFriend}
                            className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-2 rounded-lg text-xs font-bold transition-all"
                        >
                            +
                        </button>
                    </div>
                    {addError && <div className="text-red-500 text-[10px] mt-1">{addError}</div>}
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Contacts</h3>
                    {visibleContacts.map(u => (
                        <button
                            key={u.user}
                            onClick={() => { setActiveChat(u.user); setTargetAddress(u.user); }}
                            className={`w-full text-left p-3 rounded-xl transition-all flex items-center gap-3 ${activeChat === u.user ? 'bg-blue-600/20 text-blue-400' : 'hover:bg-gray-900 text-gray-300'}`}
                        >
                            <div className="relative">
                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-700 to-gray-800 flex items-center justify-center text-xs font-bold">
                                    {u.username.substring(0, 2).toUpperCase()}
                                </div>
                                {u.status === 'incoming' && (
                                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                                )}
                                {u.status === 'friend' && (
                                    <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border border-gray-950"></div>
                                )}
                            </div>
                            <div className="truncate flex-1">
                                <div className="font-medium flex items-center justify-between">
                                    {u.username}
                                    {u.status === 'incoming' && <span className="text-[10px] bg-red-500/20 text-red-500 px-1.5 py-0.5 rounded">Req</span>}
                                    {u.status === 'outgoing' && <span className="text-[10px] bg-gray-700 text-gray-400 px-1.5 py-0.5 rounded">Sent</span>}
                                    {u.status === 'friend' && getUnreadCount(u.user) > 0 && (
                                        <span className="text-[10px] bg-blue-600 text-white px-2 py-0.5 rounded-full font-bold">
                                            {getUnreadCount(u.user)}
                                        </span>
                                    )}
                                </div>
                                <div className="text-xs text-gray-600 truncate">{u.user.substring(0, 6)}...{u.user.substring(38)}</div>
                            </div>
                        </button>
                    ))}
                    {visibleContacts.length === 0 && (
                        <div className="text-sm text-gray-600 text-center py-4">No contacts added.</div>
                    )}
                </div>

                {/* My Profile Section */}
                <div className="p-4 border-t border-gray-800 bg-gray-900/30">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center font-bold">
                            {profile?.username?.substring(0, 2).toUpperCase() || 'ME'}
                        </div>
                        <div className="overflow-hidden">
                            <div className="font-bold text-sm">{profile?.username || 'Loading...'}</div>
                            <div className="text-xs text-gray-500 truncate font-mono">{address}</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 flex flex-col">
                {activeChat ? (
                    <>
                        <div className="p-4 border-b border-gray-800 flex items-center justify-between">
                            <span className="font-bold flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${activeUser?.status === 'friend' ? 'bg-green-500' : 'bg-gray-500'}`}></span>
                                {activeUser?.username || activeChat}
                            </span>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-600 font-mono bg-gray-900 px-2 py-1 rounded">{activeChat?.substring(0, 6)}...{activeChat?.substring(38)}</span>
                                <button
                                    onClick={() => setActiveChat(null)}
                                    className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white transition-colors"
                                >
                                    ✕
                                </button>
                            </div>
                        </div>

                        {/* Action Bar for Non-Friends */}
                        {activeUser?.status !== 'friend' && (
                            <div className="p-4 bg-gray-900/50 border-b border-gray-800 flex flex-col items-center justify-center gap-2 py-8">
                                <div className="text-gray-400 mb-2">
                                    {activeUser?.status === 'incoming' ? `${activeUser?.username} sent you a friend request!` :
                                        activeUser?.status === 'outgoing' ? `Friend request sent to ${activeUser?.username}.` :
                                            `Request sent or waiting for approval.`}
                                </div>
                                {activeUser?.status === 'incoming' && (
                                    <button
                                        onClick={() => acceptFriendRequest(activeUser.user)}
                                        className="bg-green-600 hover:bg-green-500 text-white px-6 py-2 rounded-full font-bold transition-all"
                                    >
                                        Accept Request
                                    </button>
                                )}
                                {activeUser?.status === 'outgoing' && (
                                    <button disabled className="bg-gray-700 text-gray-400 px-6 py-2 rounded-full font-bold cursor-not-allowed">
                                        Request Pending
                                    </button>
                                )}
                            </div>
                        )}

                        <div className="flex-1 overflow-y-auto p-8 space-y-4">
                            {filteredMessages.map((msg, idx) => {
                                const isMe = msg.from.toLowerCase() === address?.toLowerCase();
                                return (
                                    <div key={idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                        <div className={`max-w-[70%] p-4 rounded-2xl ${isMe ? 'bg-blue-600 text-white rounded-br-none' : 'bg-gray-800 text-gray-200 rounded-bl-none'} break-words whitespace-pre-wrap break-all`}>
                                            <p>{msg.content || msg.cid}</p>
                                            <p className="text-[10px] opacity-50 mt-1 text-right">{new Date(Number(msg.timestamp) * 1000).toLocaleTimeString()}</p>
                                        </div>
                                    </div>
                                );
                            })}
                            <div ref={messagesEndRef} />
                        </div>

                        {activeUser?.status === 'friend' && (
                            <div className="p-4 border-t border-gray-800 bg-gray-900/50 backdrop-blur">
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={text}
                                        onChange={e => setText(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && (sendMessage(activeChat, text), setText(''))}
                                        placeholder="Type a message..."
                                        className="flex-1 bg-gray-950 border border-gray-800 rounded-xl p-4 focus:outline-none focus:border-blue-500 transition-colors"
                                    />
                                    <button
                                        onClick={() => { sendMessage(activeChat, text); setText(''); }}
                                        className="bg-blue-600 hover:bg-blue-500 text-white p-4 rounded-xl font-bold transition-all"
                                    >
                                        Send
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="flex-1 flex items-center justify-center text-gray-700 flex-col">
                        <div className="text-6xl mb-4">👋</div>
                        <p>Add a friend by address to start chatting.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
