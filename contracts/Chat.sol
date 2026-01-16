// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "./UserRegistry.sol";

contract Chat {
    UserRegistry public userRegistry;

    event MessageSent(
        address indexed from,
        address indexed to,
        string cid,
        uint256 timestamp
    );

    error UserNotRegistered();
    error NotFriends();

    constructor(address _userRegistry) {
        userRegistry = UserRegistry(_userRegistry);
    }

    function sendMessage(address _to, string calldata _cid) external {
        // Check if sender is registered
        (,, bool senderRegistered) = userRegistry.profiles(msg.sender);
        if (!senderRegistered) {
            revert UserNotRegistered();
        }
        // Check if recipient is registered
        (,, bool recipientRegistered) = userRegistry.profiles(_to);
        if (!recipientRegistered) {
            revert UserNotRegistered();
        }
        
        // Check if they are friends
        if (!userRegistry.isFriend(msg.sender, _to)) {
            revert NotFriends();
        }

        emit MessageSent(msg.sender, _to, _cid, block.timestamp);
    }
}
