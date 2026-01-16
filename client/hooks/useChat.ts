import { useWriteContract, useWatchContractEvent, usePublicClient } from 'wagmi';
import { CHAT_ADDRESS } from '../config/contracts';
import ChatABI from '../abis/Chat.json';
import { useState, useEffect } from 'react';
import { parseAbiItem } from 'viem';

export interface Message {
    from: string;
    to: string;
    cid: string;
    timestamp: bigint;
    content?: string; // Resolved content
}

export function useChat() {
    const { writeContract, isPending, isSuccess } = useWriteContract();
    const [messages, setMessages] = useState<Message[]>([]);
    const publicClient = usePublicClient();

    // Fetch history
    useEffect(() => {
        if (!publicClient) return;

        const fetchHistory = async () => {
            try {
                const logs = await publicClient.getLogs({
                    address: CHAT_ADDRESS as `0x${string}`,
                    event: parseAbiItem('event MessageSent(address indexed from, address indexed to, string cid, uint256 timestamp)'),
                    fromBlock: BigInt(0),
                    toBlock: 'latest'
                });

                const history: Message[] = logs.map(log => ({
                    from: log.args.from!,
                    to: log.args.to!,
                    cid: log.args.cid!,
                    timestamp: log.args.timestamp!,
                    content: log.args.cid!
                }));

                setMessages(prev => {
                    const existing = new Set(prev.map(p => `${p.timestamp}-${p.from}`));
                    const unique = history.filter(m => !existing.has(`${m.timestamp}-${m.from}`));
                    // Sort by timestamp
                    return [...prev, ...unique].sort((a, b) => Number(a.timestamp - b.timestamp));
                });
            } catch (error) {
                console.error("Failed to fetch chat history:", error);
            }
        };

        fetchHistory();
    }, [publicClient]);

    useWatchContractEvent({
        address: CHAT_ADDRESS as `0x${string}`,
        abi: ChatABI.abi,
        eventName: 'MessageSent',
        onLogs(logs) {
            const newMessages = logs.map((log: any) => ({
                from: log.args.from,
                to: log.args.to,
                cid: log.args.cid,
                timestamp: log.args.timestamp,
                content: log.args.cid // In this demo, we store text directly in CID
            }));
            setMessages(prev => {
                // Simple dedup based on timestamp + from
                const existing = new Set(prev.map(p => `${p.timestamp}-${p.from}`));
                const unique = newMessages.filter((m: any) => !existing.has(`${m.timestamp}-${m.from}`));
                return [...prev, ...unique].sort((a, b) => Number(a.timestamp - b.timestamp));
            });
        },
    });

    const sendMessage = (to: string, text: string) => {
        // For this demo, we send the text directly as the "CID" to avoid IPFS complexity
        // In production, you would: ipfs.add(text) -> get CID -> send(to, cid)
        writeContract({
            address: CHAT_ADDRESS as `0x${string}`,
            abi: ChatABI.abi,
            functionName: 'sendMessage',
            args: [to, text],
        });
    };
    return { sendMessage, messages, isPending, isSuccess };
}
