// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract UserRegistry {
    struct Profile {
        string username;
        string publicKey; // Public key for encryption
        bool isRegistered;
    }

    mapping(address => Profile) public profiles;
    mapping(string => address) public usernameToAddress;
    
    // Friend system mappings
    mapping(address => mapping(address => bool)) public isFriend;
    mapping(address => mapping(address => bool)) public hasIncomingRequest;

    event UserRegistered(address indexed user, string username, string publicKey);
    event FriendRequestSent(address indexed from, address indexed to);
    event FriendRequestAccepted(address indexed from, address indexed to);

    error UserAlreadyRegistered();
    error UsernameTaken();
    error InvalidUsername();
    error UserNotRegistered();
    error AlreadyFriends();
    error RequestAlreadySent();
    error NoRequestFound();

    function register(string calldata _username, string calldata _publicKey) external {
        if (profiles[msg.sender].isRegistered) revert UserAlreadyRegistered();
        if (usernameToAddress[_username] != address(0)) revert UsernameTaken();
        if (bytes(_username).length == 0) revert InvalidUsername();

        profiles[msg.sender] = Profile({
            username: _username,
            publicKey: _publicKey,
            isRegistered: true
        });

        usernameToAddress[_username] = msg.sender;

        emit UserRegistered(msg.sender, _username, _publicKey);
    }

    function getUser(address _user) external view returns (Profile memory) {
        return profiles[_user];
    }

    function sendFriendRequest(address _to) external {
        if (!profiles[msg.sender].isRegistered) revert UserNotRegistered();
        if (!profiles[_to].isRegistered) revert UserNotRegistered();
        if (isFriend[msg.sender][_to]) revert AlreadyFriends();
        if (hasIncomingRequest[_to][msg.sender]) revert RequestAlreadySent();
        if (msg.sender == _to) revert("Cannot add self");

        // If the other person already sent a request, just accept it? 
        // For simplicity, we'll keep strict request/accept flow or require them to accept the existing one.
        // Actually, let's keep it simple: just mark the request.
        
        hasIncomingRequest[_to][msg.sender] = true;
        emit FriendRequestSent(msg.sender, _to);
    }

    function acceptFriendRequest(address _from) external {
        if (!profiles[msg.sender].isRegistered) revert UserNotRegistered();
        if (!hasIncomingRequest[msg.sender][_from]) revert NoRequestFound();

        isFriend[msg.sender][_from] = true;
        isFriend[_from][msg.sender] = true;
        
        hasIncomingRequest[msg.sender][_from] = false; // clear request
        
        emit FriendRequestAccepted(msg.sender, _from);
    }
}
