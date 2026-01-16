const fs = require('fs');
const path = require('path');

const contracts = ['UserRegistry', 'Chat'];
const artifactDir = path.join(__dirname, '../artifacts/contracts');
const clientAbiDir = path.join(__dirname, '../client/abis');

contracts.forEach(contract => {
    const artifactPath = path.join(artifactDir, `${contract}.sol`, `${contract}.json`);
    const clientPath = path.join(clientAbiDir, `${contract}.json`);

    if (fs.existsSync(artifactPath)) {
        fs.copyFileSync(artifactPath, clientPath);
        console.log(`Copied ${contract}.json to client/abis`);
    } else {
        console.error(`Artifact not found: ${artifactPath}`);
    }
});
