# TrueMark — Fake Product Verification

TrueMark checks whether a physical product is genuine. Scan a QR code or barcode, or type a serial, and the app looks that serial up on a local blockchain ledger.

Each registered unit has:

- a unique serial
- a manufacturer identity
- a hash of the product metadata
- a custody history (factory → distributor → retailer)
- a status of active, recalled, or destroyed

Verification fails closed when the serial is missing, the metadata hash does not match, or the unit was recalled or destroyed.

## What is in this repo

| Folder | Stack | Role |
| --- | --- | --- |
| `blockchain/` | Solidity + Hardhat | `ProductLedger` contract and local chain |
| `web/` | Next.js | Public verification, catalog, manufacturer desk, ledger explorer |
| `mobile/` | React Native + Expo | Phone scanner and serial check |
| `shared/` | JSON files | Deployment address, product metadata, scan log |

The mobile app talks to the Next.js API. The API reads the chain and the files in `shared/`. The mobile app is **not** part of Docker Compose. Run it with Expo on the laptop, then open it in Expo Go on a phone.

## Prerequisites

Install these before the first run:

- [Node.js 22](https://nodejs.org/) (v22.16 or newer)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) for the recommended run path
- [Expo Go](https://expo.dev/go) on the phone, if you want the mobile scanner
- Git, if you clone the repo

On Windows, use PowerShell. Run each command on its own line. PowerShell does not accept `&&`.

## Install dependencies

From the project root:

```powershell
cd C:\Users\kollu\Desktop\projects\blockchain\project1

cd blockchain
npm install
cd ..

cd web
npm install
cd ..

cd mobile
npm install
cd ..
```

Docker builds the chain and web images from those folders, so `npm install` in `blockchain/` and `web/` is required for the local (non-Docker) path. Install `mobile/` either way if you will run the phone app.

## Ports

| Service | Port | URL on this laptop |
| --- | --- | --- |
| Web app / API | 3000 | http://localhost:3000 |
| Hardhat JSON-RPC | 8545 | http://localhost:8545 |
| Expo Metro | 8081, or 8082 if 8081 is busy | http://localhost:8082 |

Only one process can own 3000 and 8545. Stop a local Hardhat node and `npm run dev` before starting Docker, and stop Docker before starting the local chain and web app.

## Run with Docker (recommended)

1. Start Docker Desktop and wait until the engine is running.

2. From the project root:

```powershell
cd C:\Users\kollu\Desktop\projects\blockchain\project1
docker compose up --build
```

The same start command is also:

```powershell
npm run docker:up
```

3. Wait until the chain logs `Ledger ready` and the web container logs `Ready`. The first build can take several minutes.

4. Open the web app:

- Laptop: [http://localhost:3000](http://localhost:3000)
- Health check: [http://localhost:3000/api/health](http://localhost:3000/api/health)

5. In a second terminal, start the mobile app (see [Run the mobile app](#run-the-mobile-app)).

Stop the stack:

```powershell
docker compose down
```

or:

```powershell
npm run docker:down
```

Useful Docker checks:

```powershell
docker compose ps
docker compose logs chain
docker compose logs web
```

Restarting the chain container wipes the in-memory Hardhat ledger and reseeds the demo products. Products registered after the last start are lost.

## Run without Docker

Use four terminals. Keep the chain running the whole time.

**Terminal 1 — local chain**

```powershell
cd C:\Users\kollu\Desktop\projects\blockchain\project1\blockchain
npx hardhat node --hostname 0.0.0.0 --port 8545
```

From the project root this is also:

```powershell
npm run chain
```

**Terminal 2 — compile, deploy, and seed**

```powershell
cd C:\Users\kollu\Desktop\projects\blockchain\project1\blockchain
npx hardhat build
npm run seed
```

From the project root:

```powershell
npm run seed
```

Seed writes `shared/deployment.json`, `shared/metadata.json`, and `shared/scans.json`.

**Terminal 3 — web app**

```powershell
cd C:\Users\kollu\Desktop\projects\blockchain\project1\web
npm run dev
```

From the project root:

```powershell
npm run web
```

Open [http://localhost:3000](http://localhost:3000).

Optional local environment values (defaults already match a laptop-only run):

```text
RPC_URL=http://127.0.0.1:8545
SHARED_DIR=../shared
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Copy `.env.example` to `web/.env.local` only if you need to override those values.

**Terminal 4 — mobile app**

See the next section.

## Run the mobile app

The web API must already be up on port 3000.

```powershell
cd C:\Users\kollu\Desktop\projects\blockchain\project1\mobile
npx expo start
```

From the project root:

```powershell
npm run mobile
```

If port 8081 is already in use, start Metro on 8082:

```powershell
cd C:\Users\kollu\Desktop\projects\blockchain\project1\mobile
npx expo start --port 8082
```

Expo prints a QR code and a URL such as `exp://192.168.29.112:8082`. On the phone:

1. Connect the phone to the same Wi-Fi router as the laptop. 5 GHz on the phone and 2.4 GHz on the laptop is fine when both bands belong to the same router. Mobile data cannot reach the laptop.
2. Open Expo Go and scan the Expo QR code, or enter the `exp://` URL.
3. Allow camera access when the scanner asks.

### Phone API URL

On a physical phone, `localhost` is the phone itself. The app must call the laptop Wi-Fi address.

Find that address:

```powershell
ipconfig
```

Use the **Wireless LAN adapter Wi-Fi** IPv4 address. On this laptop that address is currently `192.168.29.112`, so the API URL is:

```text
http://192.168.29.112:3000
```

In the TrueMark app, open the **API** tab, enter that URL, and save it. Then return to Home and tap **Verify serial**.

Confirm the laptop is serving the API on the LAN:

```powershell
curl.exe http://192.168.29.112:3000/api/health
```

Replace `192.168.29.112` with the Wi-Fi IPv4 from `ipconfig` if it has changed. Do not use VMware, VirtualBox, or WSL adapter addresses.

Other hosts:

| Where the app runs | API URL |
| --- | --- |
| Physical phone on the same Wi-Fi | `http://<laptop-wifi-ip>:3000` |
| Android emulator | `http://10.0.2.2:3000` |
| iOS simulator or Expo web | `http://localhost:3000` |

If the phone still cannot connect, allow inbound TCP 3000 in Windows Firewall (run PowerShell as Administrator):

```powershell
netsh advfirewall firewall add rule name="TrueMark API 3000" dir=in action=allow protocol=TCP localport=3000
```

## Demo serials

After seed:

| Serial | Expected result |
| --- | --- |
| `TM-NL-1001` | Authentic earbuds, already transferred to CityMart retail |
| `TM-NL-1002` | Authentic earbuds, still at the factory |
| `TM-VX-2044` | Authentic serum, held by Harbor distribution |
| `TM-VX-2045` | Recalled serum |
| `FAKE-0000` | Not on the ledger, treated as counterfeit |

QR codes on the web app encode a URL of the form `http://localhost:3000/verify/TM-NL-1001`. The scanner also accepts a raw serial or a `TRUEMARK:TM-NL-1001` payload.

## Use the web app

| Page | URL | What it does |
| --- | --- | --- |
| Home | `/` | Type a serial or open a sample check |
| Verify | `/verify` | Scan a QR code with the laptop camera |
| Result | `/verify/TM-NL-1001` | Verdict, product details, and custody history |
| Catalog | `/products` | Registered units and QR codes |
| Manufacturer | `/manufacturer` | Register, transfer, checkpoint, or recall a unit |
| Ledger | `/ledger` | Chain snapshot and recent scans |

Health and verify API examples:

```powershell
curl.exe http://localhost:3000/api/health
curl.exe http://localhost:3000/api/verify/TM-NL-1001
curl.exe http://localhost:3000/api/verify/FAKE-0000
curl.exe http://localhost:3000/api/products
curl.exe http://localhost:3000/api/ledger
```

## Use the mobile app

- **Home:** type a serial and tap **Verify serial**, or tap a sample chip.
- **Scan:** open the camera and point it at a product QR or barcode.
- **History:** recent checks stored on the phone.
- **API:** set the laptop API URL.

## Manufacturer desk

The manufacturer page signs with local Hardhat demo accounts. These keys are for local development only.

| Role | Can do |
| --- | --- |
| Northline Audio | Register products, transfer custody, record checkpoints, recall |
| Virex Labs | Register products, transfer custody, record checkpoints, recall |
| Harbor Distribution | Transfer custody and record checkpoints while it holds the unit |
| CityMart Retail | Transfer custody and record checkpoints while it holds the unit |

To register a new unit, choose Northline Audio or Virex Labs, fill the form, and submit. Then open `/verify/<SERIAL>` or check the same serial on the phone.

## Tests

```powershell
cd C:\Users\kollu\Desktop\projects\blockchain\project1\blockchain
npx hardhat test
```

From the project root:

```powershell
npm run test
```

## Root scripts

Run these from `C:\Users\kollu\Desktop\projects\blockchain\project1`:

| Command | What it does |
| --- | --- |
| `npm run docker:up` | Build and start chain + web in Docker |
| `npm run docker:down` | Stop the Docker stack |
| `npm run chain` | Start the local Hardhat node on port 8545 |
| `npm run seed` | Deploy the contract and write demo data to `shared/` |
| `npm run web` | Start the Next.js dev server on port 3000 |
| `npm run mobile` | Start Expo |
| `npm run test` | Run the Hardhat contract tests |

## Troubleshooting

**Docker engine is not running**  
Start Docker Desktop and wait until it reports that the engine is running, then run `docker compose up --build` again.

**Port 3000 or 8545 is already in use**  
Stop the other process, or run `docker compose down` if a previous stack is still up.

**Web health check returns 503**  
The chain is not ready, or `shared/deployment.json` is missing. Wait for `Ledger ready`, or run `npm run seed` on the local path.

**Phone loads Expo but Verify serial fails to connect**  
The phone is reaching Metro and still calling the wrong API host, or the API URL still points at `localhost`. Set the API tab to `http://<laptop-wifi-ip>:3000` and confirm `curl.exe http://<laptop-wifi-ip>:3000/api/health` returns HTTP 200.

**Expo QR code does not open on the phone**  
Keep the phone and laptop on the same Wi-Fi. If Metro started on 8082, use the `exp://...:8082` URL. Reload the project in Expo Go after code changes.

**Layout sits under the phone navigation bar**  
Reload Expo Go so it picks up the safe-area layout.

**Hardhat nonce or seed errors after a crash**  
Stop the chain, start it again, then run `npm run seed`. A fresh Hardhat node starts from a clean ledger.
