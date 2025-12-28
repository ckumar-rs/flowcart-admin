# IIS Deployment Guide for Next.js

## Important: Don't Copy Just `.next` Folder

For IIS deployment, you need to use the **standalone build output**, not just the `.next` folder.

## Step 1: Build the Application

```bash
npm run build
```

This creates a standalone build in `.next/standalone/` directory.

## Step 2: Prepare Files for IIS

After building, you need to copy these folders to your IIS deployment directory:

### Required Files/Folders:

1. **`.next/standalone/`** - The entire standalone folder (contains server.js and minimal node_modules)
2. **`.next/static/`** - Static assets (CSS, JS, images)
3. **`public/`** - Public static files (if any)

### Directory Structure on IIS Server:

```
C:\inetpub\wwwroot\flowcart-admin\
├── .next/
│   ├── standalone/
│   │   ├── server.js
│   │   ├── node_modules/
│   │   └── ...
│   └── static/
│       └── ...
├── public/
│   └── ...
└── web.config
```

## Step 3: Create web.config for IIS

Create a `web.config` file in your IIS deployment root:

```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <system.webServer>
    <handlers>
      <add name="iisnode" path="server.js" verb="*" modules="iisnode"/>
    </handlers>
    <rewrite>
      <rules>
        <rule name="NodeInspector" patternSyntax="ECMAScript" stopProcessing="true">
          <match url="^server.js\/debug[\/]?" />
        </rule>
        <rule name="StaticContent">
          <action type="Rewrite" url="public{REQUEST_URI}"/>
        </rule>
        <rule name="DynamicContent">
          <conditions>
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="True"/>
          </conditions>
          <action type="Rewrite" url=".next/standalone/server.js"/>
        </rule>
      </rules>
    </rewrite>
    <security>
      <requestFiltering>
        <hiddenSegments>
          <remove segment="bin"/>
        </hiddenSegments>
      </requestFiltering>
    </security>
    <httpErrors existingResponse="PassThrough" />
    <iisnode 
      node_env="production"
      nodeProcessCountPerApplication="1"
      maxConcurrentRequestsPerProcess="1024"
      maxNamedPipeConnectionRetry="100"
      namedPipeConnectionRetryDelay="250"
      maxNamedPipeConnectionPoolSize="512"
      maxNamedPipePooledConnectionAge="30000"
      asyncCompletionThreadCount="0"
      initialRequestBufferSize="4096"
      maxRequestBufferSize="65536"
      watchedFiles="*.js;iisnode.yml"
      uncFileChangesPollingInterval="5000"
      gracefulShutdownTimeout="60000"
      loggingEnabled="true"
      logDirectory="iisnode"
      debuggingEnabled="false"
      debugHeaderEnabled="false"
      debuggerPortRange="5058-6058"
      debuggerPathSegment="debug"
      maxLogFileSizeInKB="128"
      maxTotalLogFileSizeInKB="1024"
      maxLogFiles="20"
      devErrorsEnabled="false"
      flushResponse="false"
      enableXFF="false"
      promoteServerVars=""
      configOverrides="iisnode.yml"
      />
  </system.webServer>
</configuration>
```

## Step 4: Alternative - Use Reverse Proxy (Recommended)

Instead of running Node.js directly in IIS, you can:

1. **Run Next.js as a Windows Service** (using PM2 or NSSM)
2. **Configure IIS as Reverse Proxy** to forward requests to the Node.js server

### Option A: Using PM2

1. Install PM2 globally: `npm install -g pm2`
2. Start the app: `pm2 start .next/standalone/server.js --name flowcart-admin`
3. Save PM2 config: `pm2 save`
4. Setup PM2 startup: `pm2 startup`

### Option B: Using IIS Reverse Proxy (URL Rewrite)

1. Install **Application Request Routing (ARR)** and **URL Rewrite** modules in IIS
2. Configure reverse proxy rules in `web.config`:

```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <rule name="ReverseProxyInboundRule" stopProcessing="true">
          <match url="(.*)" />
          <action type="Rewrite" url="http://localhost:3000/{R:1}" />
        </rule>
      </rules>
    </rewrite>
  </system.webServer>
</configuration>
```

3. Run Next.js server: `node .next/standalone/server.js` (or use PM2)

## Step 5: Environment Variables

Create a `.env.production` file or set environment variables in IIS:

- `NODE_ENV=production`
- `NEXT_PUBLIC_API_BASE_URL=https://your-api-url.com`
- Any other environment variables your app needs

## Quick Deployment Script

Create a `deploy.ps1` script:

```powershell
# Build the application
npm run build

# Create deployment directory
$deployPath = "C:\inetpub\wwwroot\flowcart-admin"
New-Item -ItemType Directory -Force -Path $deployPath

# Copy standalone build
Copy-Item -Path ".next\standalone\*" -Destination "$deployPath\.next\standalone\" -Recurse -Force

# Copy static files
Copy-Item -Path ".next\static" -Destination "$deployPath\.next\static\" -Recurse -Force

# Copy public folder (if exists)
if (Test-Path "public") {
    Copy-Item -Path "public\*" -Destination "$deployPath\public\" -Recurse -Force
}

# Copy web.config
Copy-Item -Path "web.config" -Destination "$deployPath\web.config" -Force

Write-Host "Deployment completed to $deployPath"
```

## Important Notes:

1. **Node.js must be installed** on the IIS server
2. **iisnode module** is required if using direct IIS integration (not reverse proxy)
3. **Port Configuration**: If using reverse proxy, ensure the Node.js server port (default 3000) is not blocked
4. **Firewall**: Open necessary ports in Windows Firewall
5. **Permissions**: Ensure IIS_IUSRS has read/execute permissions on the deployment folder

## Troubleshooting:

- Check IIS logs: `C:\inetpub\logs\LogFiles\`
- Check Node.js logs: `C:\inetpub\wwwroot\flowcart-admin\iisnode\`
- Verify Node.js is accessible: `node --version`
- Test the standalone server locally: `node .next/standalone/server.js`

