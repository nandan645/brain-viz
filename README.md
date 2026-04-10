# Brain Viz

A Brain Visualization Application built with Next.js and packaged as a standalone Windows desktop application using Electron.

## Overview
This project uses Next.js for the core UI and data rendering, which is then wrapped in an Electron shell. It is configured to build a Next.js "standalone" server, meaning the final generated Windows executable (`.exe`) is completely self-contained and **does not require Node.js** to be installed on the user's computer.

## Prerequisites (For Development Only)
- [Node.js](https://nodejs.org/) installed on your development machine.

## Getting Started

### 1. Install Dependencies
Run the following command to install all required Node modules, Next.js dependencies, and Electron packages:
```bash
npm install
```

### 2. Development Mode
You have two ways to run the app in development:

**Option A: Web Browser Mode (Next.js Only)**
Great for quick UI testing in your standard web browser.
```bash
npm run dev
```
*Opens at http://localhost:3000*

**Option B: Desktop App Mode (Electron + Next.js)**
Runs the Next.js development server inside the native Electron window.
```bash
npm run electron:dev
```

## Building for Production

To create the final standalone Windows installer (`.exe`), run:
```bash
npm run electron:build
```

### What happens during the build?
1. Next.js creates a highly-optimized `standalone` production build.
2. Static assets and public files are copied into the standalone directory.
3. `electron-builder` takes the standalone server, the Electron wrapper (`main.js`), and your application icon, packaging them into a single installer.

### Build Output
Once the build completes successfully, you will find your compiled Windows installer inside the `dist/` folder. 
Double-click the generated `.exe` file to install and run the application natively on Windows!
