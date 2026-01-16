const hre = require("hardhat");
const fs = require("fs");

async function main() {
    const [deployer] = await hre.ethers.getSigners();
    console.log("Deploying contracts with the account:", deployer.address);

    const UserRegistry = await hre.ethers.getContractFactory("UserRegistry");
    const userRegistry = await UserRegistry.deploy();
    await userRegistry.waitForDeployment();
    const userRegistryAddr = await userRegistry.getAddress();
    console.log("UserRegistry deployed to:", userRegistryAddr);

    const Chat = await hre.ethers.getContractFactory("Chat");
    const chat = await Chat.deploy(userRegistryAddr);
    await chat.waitForDeployment();
    const chatAddr = await chat.getAddress();
    console.log("Chat deployed to:", chatAddr);

    const config = `
export const USER_REGISTRY_ADDRESS = "${userRegistryAddr}";
export const CHAT_ADDRESS = "${chatAddr}";
  `;
    fs.writeFileSync("client/config/contracts.ts", config);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
