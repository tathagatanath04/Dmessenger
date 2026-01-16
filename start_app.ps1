# Start Hardhat Node in a new window
Start-Process powershell -ArgumentList "-NoExit", "-Command", "npx hardhat node"

# Wait for node to start
Write-Host "Waiting for Hardhat Node to start..."
Start-Sleep -Seconds 5

# Deploy Contracts
Write-Host "Deploying Contracts..."
npx hardhat run scripts/deploy.js --network localhost

# Start Frontend
Write-Host "Starting Frontend..."
cd client
npm run dev
