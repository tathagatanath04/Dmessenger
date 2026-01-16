const { loadFixture, time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("DChat", function () {
    async function deployFixture() {
        const [owner, otherAccount, receiver] = await ethers.getSigners();

        const UserRegistry = await ethers.getContractFactory("UserRegistry");
        const userRegistry = await UserRegistry.deploy();

        const Chat = await ethers.getContractFactory("Chat");
        const chat = await Chat.deploy(await userRegistry.getAddress());

        return { userRegistry, chat, owner, otherAccount, receiver };
    }

    describe("UserRegistry", function () {
        it("Should register a user", async function () {
            const { userRegistry, owner } = await loadFixture(deployFixture);

            await userRegistry.register("alice", "pubkey_alice");
            const profile = await userRegistry.getUser(owner.address);

            expect(profile.username).to.equal("alice");
            expect(profile.publicKey).to.equal("pubkey_alice");
            expect(profile.isRegistered).to.be.true;
        });

        it("Should fail if username is taken", async function () {
            const { userRegistry } = await loadFixture(deployFixture);

            await userRegistry.register("alice", "pubkey_alice");
            await expect(
                userRegistry.register("alice", "pubkey_bob")
            ).to.be.revertedWithCustomError(userRegistry, "UserAlreadyRegistered");
        });
    });

    describe("Chat", function () {
        it("Should emit MessageSent event", async function () {
            const { userRegistry, chat, owner, receiver } = await loadFixture(deployFixture);

            await userRegistry.connect(owner).register("alice", "pubkey_alice");
            await userRegistry.connect(receiver).register("bob", "pubkey_bob");

            const cid = "QmTest123";
            await expect(chat.sendMessage(receiver.address, cid))
                .to.emit(chat, "MessageSent");
        });

        it("Should fail if sender not registered", async function () {
            const { chat, receiver } = await loadFixture(deployFixture);
            await expect(
                chat.sendMessage(receiver.address, "cid")
            ).to.be.revertedWithCustomError(chat, "UserNotRegistered");
        });
    });
});
