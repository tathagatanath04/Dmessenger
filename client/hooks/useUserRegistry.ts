import { useReadContract, useWriteContract, useAccount, useWaitForTransactionReceipt } from 'wagmi';
import { useEffect } from 'react';
import { USER_REGISTRY_ADDRESS } from '../config/contracts';
import UserRegistryABI from '../abis/UserRegistry.json';

export function useUserRegistry() {
    const { address } = useAccount();
    const { writeContract, data: hash, isPending } = useWriteContract();

    // Refetch profile when transaction is confirmed
    const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
        hash
    });

    const { data: profileData, refetch, isLoading: isReading } = useReadContract({
        address: USER_REGISTRY_ADDRESS as `0x${string}`,
        abi: UserRegistryABI.abi,
        functionName: 'getUser',
        args: address ? [address] : undefined,
        query: {
            enabled: !!address,
        }
    });

    useEffect(() => {
        if (isConfirmed) {
            refetch();
        }
    }, [isConfirmed, refetch]);

    // Safe parsing of profile data (handle Array vs Object return)
    const profile = profileData ? {
        username: (profileData as any)[0] || (profileData as any).username,
        publicKey: (profileData as any)[1] || (profileData as any).publicKey,
        isRegistered: (profileData as any)[2] || (profileData as any).isRegistered,
    } : undefined;

    const register = (username: string) => {
        const mockPubKey = "mock_pubkey_" + Date.now();
        writeContract({
            address: USER_REGISTRY_ADDRESS as `0x${string}`,
            abi: UserRegistryABI.abi,
            functionName: 'register',
            args: [username, mockPubKey],
        });
    };

    const sendFriendRequest = (to: string) => {
        writeContract({
            address: USER_REGISTRY_ADDRESS as `0x${string}`,
            abi: UserRegistryABI.abi,
            functionName: 'sendFriendRequest',
            args: [to],
        });
    };

    const acceptFriendRequest = (from: string) => {
        writeContract({
            address: USER_REGISTRY_ADDRESS as `0x${string}`,
            abi: UserRegistryABI.abi,
            functionName: 'acceptFriendRequest',
            args: [from],
        });
    };

    return {
        profile,
        register,
        sendFriendRequest,
        acceptFriendRequest,
        isPending: isPending || isConfirming,
        isSuccess: isConfirmed,
        refetch,
        isLoading: isReading
    };
}
