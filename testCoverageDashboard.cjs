/**
 * Test Coverage Dashboard Generator - API Automation Template
 * Generates a tabbed dashboard showing API test coverage across workspace services and platforms.
 * Counts: Postman collections, API requests, test data files, and environments per service/platform.
 */

const fs = require('fs');
const path = require('path');

const SERVICES_BASE = path.join(__dirname, 'src', 'com', 'domain', 'systems', 'services');
const REPORTS_DIR = 'reports';
const COVERAGE_DIR = path.join(REPORTS_DIR, 'coverage');

const SERVICES = {
  Application1: {
    name: 'Application1',
    description: 'Application1 API collections',
    icon: '\u{1F4E6}',
    color: '#4CAF50',
    platforms: ['MFB', 'MFD']
  },
  Application2: {
    name: 'Application2',
    description: 'Application2 API collections',
    icon: '\u{1F4CA}',
    color: '#2196F3',
    platforms: ['MFA', 'MFB']
  },
  Application3: {
    name: 'Application3',
    description: 'Application3 API collections',
    icon: '\u{1F4C4}',
    color: '#FF9800',
    platforms: ['MFA', 'MFB']
  },
  Application4: {
    name: 'Application4',
    description: 'Application4 API collections',
    icon: '\u{1F504}',
    color: '#9C27B0',
    platforms: ['MFB', 'MFD']
  },
  Application5: {
    name: 'Application5',
    description: 'Application5 API collections',
    icon: '\u{2696}\u{FE0F}',
    color: '#E91E63',
    platforms: ['MFB']
  },
  Application6: {
    name: 'Application6',
    description: 'Application6 API collections',
    icon: '\u{1F6AB}',
    color: '#00BCD4',
    platforms: ['MFA']
  },
  Application7: {
    name: 'Application7',
    description: 'Application7 API collections',
    icon: '\u{1F3AC}',
    color: '#795548',
    platforms: ['MFB', 'MFD']
  }
};

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function countRequestsInItem(item) {
  let count = 0;
  if (item.request) {
    count = 1;
  }
  if (item.item && Array.isArray(item.item)) {
    for (const child of item.item) {
      count += countRequestsInItem(child);
    }
  }
  return count;
}

function scanCollections(servicePath) {
  const collectionsDir = path.join(servicePath, 'postman-Collections');
  if (!fs.existsSync(collectionsDir)) return { collections: [], totalRequests: 0 };

  const collections = [];
  function scanDir(dir) {
    const items = fs.readdirSync(dir);
    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        scanDir(fullPath);
      } else if (item.endsWith('.postman_collection.json') &&
                 !item.includes('_backup') &&
                 !item.includes('_original') &&
                 !item.includes('_confidential')) {
        try {
          const content = fs.readFileSync(fullPath, 'utf8');
          const collection = JSON.parse(content);
          let requestCount = 0;
          if (collection.item && Array.isArray(collection.item)) {
            for (const i of collection.item) {
              requestCount += countRequestsInItem(i);
            }
          }
          collections.push({
            name: collection.info ? collection.info.name : item.replace('.postman_collection.json', ''),
            fileName: item,
            requests: requestCount,
            relativePath: path.relative(collectionsDir, fullPath)
          });
        } catch (e) {
          collections.push({
            name: item.replace('.postman_collection.json', ''),
            fileName: item,
            requests: 0,
            relativePath: path.relative(collectionsDir, fullPath)
          });
        }
      }
    }
  }
  scanDir(collectionsDir);

  const totalRequests = collections.reduce((sum, c) => sum + c.requests, 0);
  return { collections, totalRequests };
}

function countDataFiles(servicePath, platform) {
  const dataDir = path.join(servicePath, 'data', platform);
  if (!fs.existsSync(dataDir)) return { count: 0, files: [] };

  const files = [];
  function scanDir(dir) {
    const items = fs.readdirSync(dir);
    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        scanDir(fullPath);
      } else if (item.endsWith('.json')) {
        files.push(path.relative(dataDir, fullPath));
      }
    }
  }
  scanDir(dataDir);
  return { count: files.length, files };
}

function countEnvironments(servicePath) {
  const exeDir = path.join(servicePath, 'exe_priority_set');
  if (!fs.existsSync(exeDir)) return { count: 0, environments: [] };

  const environments = fs.readdirSync(exeDir)
    .filter(f => f.endsWith('.xlsx'))
    .map(f => f.replace('.xlsx', ''));

  return { count: environments.length, environments };
}

function generatePlatformReportHTML(serviceKey, serviceCfg, platform, metrics, timestamp) {
  const dataRows = metrics.dataFiles.files.map(f => `
    <tr><td>${f}</td></tr>
  `).join('');

  const collectionRows = metrics.collections.map(c => `
    <tr>
      <td>${c.name}</td>
      <td>${c.requests}</td>
      <td>${c.relativePath}</td>
    </tr>
  `).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${serviceCfg.name} (${platform}) - API Test Coverage</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      padding: 20px;
    }
    .container { max-width: 1400px; margin: 0 auto; }
    .header {
      background: white;
      border-radius: 16px;
      padding: 30px;
      margin-bottom: 20px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.1);
      border-left: 6px solid ${serviceCfg.color};
    }
    .header h1 { font-size: 2.5em; color: #333; margin-bottom: 10px; }
    .header .subtitle { color: #666; font-size: 1.1em; }
    .timestamp { color: #999; font-size: 0.9em; margin-top: 10px; }
    .back-link {
      display: inline-block;
      margin-bottom: 20px;
      color: white;
      text-decoration: none;
      padding: 10px 20px;
      background: rgba(255,255,255,0.2);
      border-radius: 8px;
      backdrop-filter: blur(10px);
    }
    .back-link:hover { background: rgba(255,255,255,0.3); }
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
      margin-bottom: 20px;
    }
    .metric-card {
      background: white;
      border-radius: 16px;
      padding: 25px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.1);
      text-align: center;
      transition: transform 0.3s;
    }
    .metric-card:hover { transform: translateY(-5px); }
    .metric-card.primary { border-top: 4px solid ${serviceCfg.color}; }
    .metric-icon { font-size: 2.5em; margin-bottom: 10px; }
    .metric-value { font-size: 2.5em; font-weight: bold; color: #333; }
    .metric-label { color: #666; font-size: 0.9em; text-transform: uppercase; letter-spacing: 1px; }
    .section {
      background: white;
      border-radius: 16px;
      padding: 25px;
      margin-bottom: 20px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.1);
    }
    .section h2 { color: #333; margin-bottom: 20px; font-size: 1.5em; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #eee; }
    th { background: #f8f9fa; font-weight: 600; color: #555; }
    tr:hover { background: #f8f9fa; }
    .scroll-container { max-height: 500px; overflow-y: auto; }
  </style>
</head>
<body>
  <div class="container">
    <a href="dashboard.html" class="back-link">\u2190 Back to Dashboard</a>

    <div class="header">
      <h1>${serviceCfg.icon} ${serviceCfg.name} (${platform})</h1>
      <p class="subtitle">${serviceCfg.description}</p>
      <p class="timestamp">Generated: ${timestamp}</p>
    </div>

    <div class="metrics-grid">
      <div class="metric-card primary">
        <div class="metric-icon">\u{1F4DA}</div>
        <div class="metric-value">${metrics.collections.length}</div>
        <div class="metric-label">Collections</div>
      </div>
      <div class="metric-card primary">
        <div class="metric-icon">\u{1F680}</div>
        <div class="metric-value">${metrics.totalRequests}</div>
        <div class="metric-label">API Requests</div>
      </div>
      <div class="metric-card primary">
        <div class="metric-icon">\u{1F4C2}</div>
        <div class="metric-value">${metrics.dataFiles.count}</div>
        <div class="metric-label">Data Files</div>
      </div>
    </div>

    <div class="section">
      <h2>\u{1F4DA} Postman Collections</h2>
      <div class="scroll-container">
        <table>
          <thead>
            <tr>
              <th>Collection Name</th>
              <th>Requests</th>
              <th>Path</th>
            </tr>
          </thead>
          <tbody>
            ${collectionRows || '<tr><td colspan="3" style="text-align:center;">No collections found</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>

    <div class="section">
      <h2>\u{1F4C2} Test Data Files (${platform})</h2>
      <div class="scroll-container">
        <table>
          <thead>
            <tr>
              <th>File Path</th>
            </tr>
          </thead>
          <tbody>
            ${dataRows || '<tr><td style="text-align:center;">No data files found</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function generateDashboardHTML(allResults, timestamp) {
  let grandTotalCollections = 0;
  let grandTotalRequests = 0;
  let grandTotalDataFiles = 0;
  let grandTotalEnvironments = 0;

  for (const [key, result] of Object.entries(allResults)) {
    grandTotalCollections += result.collections.length;
    grandTotalRequests += result.totalRequests;
    grandTotalEnvironments += result.environments.count;
    for (const [platform, data] of Object.entries(result.platformData)) {
      grandTotalDataFiles += data.dataFiles.count;
    }
  }

  const tabButtons = Object.entries(SERVICES).map(([key, cfg], idx) => {
    const activeClass = idx === 0 ? ' active' : '';
    return `<button class="tab-btn${activeClass}" onclick="switchTab('${key}')" data-tab="${key}">${cfg.icon} ${cfg.name}</button>`;
  }).join('\n        ');

  const tabContents = Object.entries(SERVICES).map(([key, cfg], idx) => {
    const activeClass = idx === 0 ? ' active' : '';
    const result = allResults[key];

    const platformCards = cfg.platforms.map(platform => {
      const pData = result.platformData[platform];
      return `
            <div class="platform-card" onclick="location.href='${key}_${platform}_coverage.html'">
              <div class="platform-header" style="background: ${cfg.color}">
                <h4>${platform}</h4>
              </div>
              <div class="platform-body">
                <div class="platform-metrics">
                  <div class="platform-metric">
                    <span class="platform-metric-value">${result.collections.length}</span>
                    <span class="platform-metric-label">Collections</span>
                  </div>
                  <div class="platform-metric">
                    <span class="platform-metric-value">${result.totalRequests}</span>
                    <span class="platform-metric-label">Requests</span>
                  </div>
                  <div class="platform-metric">
                    <span class="platform-metric-value">${pData.dataFiles.count}</span>
                    <span class="platform-metric-label">Data Files</span>
                  </div>
                </div>
              </div>
            </div>`;
    }).join('');

    return `
      <div class="tab-content${activeClass}" id="tab-${key}">
        <div class="tab-layout">
          <div class="tab-summary">
            <div class="summary-header" style="border-left: 5px solid ${cfg.color}">
              <h3>${cfg.icon} ${cfg.name}</h3>
            </div>
            <div class="summary-metrics">
              <div class="summary-metric">
                <span class="summary-metric-value">${result.collections.length}</span>
                <span class="summary-metric-label">Collections</span>
              </div>
              <div class="summary-metric">
                <span class="summary-metric-value">${result.totalRequests}</span>
                <span class="summary-metric-label">API Requests</span>
              </div>
              <div class="summary-metric">
                <span class="summary-metric-value">${result.environments.count}</span>
                <span class="summary-metric-label">Environments</span>
              </div>
            </div>
            <div class="summary-platforms-count">
              <span>${cfg.platforms.length} Platforms</span>
            </div>
          </div>
          <div class="tab-platforms">
            <h3>Platforms</h3>
            <div class="platforms-grid">
              ${platformCards}
            </div>
          </div>
        </div>
      </div>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>API Automation - Test Coverage Dashboard</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      padding: 20px;
    }
    .container { max-width: 1400px; margin: 0 auto; }
    .header { text-align: center; padding: 40px 20px; color: white; }
    .header h1 { font-size: 3em; margin-bottom: 10px; text-shadow: 2px 2px 4px rgba(0,0,0,0.2); }
    .header p { font-size: 1.2em; opacity: 0.9; }
    .overall-metrics {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
      margin-bottom: 30px;
    }
    .overall-card {
      background: white;
      border-radius: 16px;
      padding: 25px;
      text-align: center;
      box-shadow: 0 10px 40px rgba(0,0,0,0.1);
      transition: transform 0.3s;
    }
    .overall-card:hover { transform: translateY(-5px); }
    .overall-icon { font-size: 2.5em; margin-bottom: 10px; }
    .overall-value { font-size: 2.5em; font-weight: bold; color: #333; }
    .overall-label { color: #666; text-transform: uppercase; letter-spacing: 1px; font-size: 0.9em; }
    .tabs-container {
      background: white;
      border-radius: 16px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.1);
      overflow: hidden;
      margin-bottom: 30px;
    }
    .tab-bar {
      display: flex;
      background: #f8f9fa;
      border-bottom: 2px solid #e0e0e0;
      overflow-x: auto;
    }
    .tab-btn {
      padding: 16px 24px;
      border: none;
      background: none;
      font-size: 1em;
      font-weight: 500;
      color: #666;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.3s;
      border-bottom: 3px solid transparent;
      margin-bottom: -2px;
    }
    .tab-btn:hover { background: #eee; color: #333; }
    .tab-btn.active { color: #333; font-weight: 700; border-bottom-color: #667eea; background: white; }
    .tab-content { display: none; padding: 30px; }
    .tab-content.active { display: block; }
    .tab-layout { display: grid; grid-template-columns: 280px 1fr; gap: 30px; }
    @media (max-width: 800px) { .tab-layout { grid-template-columns: 1fr; } }
    .tab-summary {
      background: #f8f9fa;
      border-radius: 12px;
      padding: 24px;
    }
    .summary-header { padding-left: 15px; margin-bottom: 24px; }
    .summary-header h3 { font-size: 1.3em; color: #333; }
    .summary-metrics { display: flex; flex-direction: column; gap: 16px; margin-bottom: 20px; }
    .summary-metric { text-align: center; background: white; border-radius: 10px; padding: 16px; }
    .summary-metric-value { display: block; font-size: 2.2em; font-weight: bold; color: #333; }
    .summary-metric-label { font-size: 0.8em; color: #999; text-transform: uppercase; letter-spacing: 1px; }
    .summary-platforms-count { text-align: center; color: #888; font-size: 0.9em; }
    .tab-platforms h3 { margin-bottom: 16px; color: #333; font-size: 1.2em; }
    .platforms-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 16px;
    }
    .platform-card {
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 15px rgba(0,0,0,0.08);
      cursor: pointer;
      transition: transform 0.3s, box-shadow 0.3s;
    }
    .platform-card:hover { transform: translateY(-4px); box-shadow: 0 8px 25px rgba(0,0,0,0.12); }
    .platform-header { padding: 14px 18px; color: white; }
    .platform-header h4 { font-size: 1.1em; }
    .platform-body { padding: 18px; }
    .platform-metrics { display: flex; justify-content: space-around; }
    .platform-metric { text-align: center; }
    .platform-metric-value { display: block; font-size: 1.6em; font-weight: bold; color: #333; }
    .platform-metric-label { font-size: 0.75em; color: #999; text-transform: uppercase; }
    .timestamp { text-align: center; color: rgba(255,255,255,0.8); margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>\u{1F3AF} API Automation - Test Coverage Dashboard</h1>
      <p>API Test Coverage Across All Workspace Services and Platforms</p>
    </div>

    <div class="overall-metrics">
      <div class="overall-card">
        <div class="overall-icon">\u{1F4DA}</div>
        <div class="overall-value">${grandTotalCollections}</div>
        <div class="overall-label">Total Collections</div>
      </div>
      <div class="overall-card">
        <div class="overall-icon">\u{1F680}</div>
        <div class="overall-value">${grandTotalRequests}</div>
        <div class="overall-label">Total API Requests</div>
      </div>
      <div class="overall-card">
        <div class="overall-icon">\u{1F4C2}</div>
        <div class="overall-value">${grandTotalDataFiles}</div>
        <div class="overall-label">Total Data Files</div>
      </div>
      <div class="overall-card">
        <div class="overall-icon">\u{1F30D}</div>
        <div class="overall-value">${grandTotalEnvironments}</div>
        <div class="overall-label">Environments</div>
      </div>
      <div class="overall-card">
        <div class="overall-icon">\u{1F4E6}</div>
        <div class="overall-value">${Object.keys(SERVICES).length}</div>
        <div class="overall-label">Services</div>
      </div>
    </div>

    <div class="tabs-container">
      <div class="tab-bar">
        ${tabButtons}
      </div>
      ${tabContents}
    </div>

    <p class="timestamp">Last Updated: ${timestamp} (Updated Weekly)</p>
  </div>
  <script>
    function switchTab(tabId) {
      document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      document.querySelector('[data-tab="' + tabId + '"]').classList.add('active');
      document.getElementById('tab-' + tabId).classList.add('active');
    }
  </script>
</body>
</html>`;
}

function generateAllReports() {
  console.log('\u{1F3AF} API Automation - Test Coverage Dashboard Generator');
  console.log('================================================\n');

  ensureDir(REPORTS_DIR);
  ensureDir(COVERAGE_DIR);

  const timestamp = new Date().toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short'
  });

  const allResults = {};

  for (const [key, cfg] of Object.entries(SERVICES)) {
    console.log(`Processing ${cfg.name}...`);
    const servicePath = path.join(SERVICES_BASE, key);

    const { collections, totalRequests } = scanCollections(servicePath);
    const environments = countEnvironments(servicePath);

    const platformData = {};
    for (const platform of cfg.platforms) {
      const dataFiles = countDataFiles(servicePath, platform);
      platformData[platform] = { dataFiles, collections, totalRequests };
    }

    allResults[key] = { collections, totalRequests, environments, platformData };

    console.log(`  \u2713 Collections: ${collections.length}`);
    console.log(`  \u2713 API Requests: ${totalRequests}`);
    console.log(`  \u2713 Environments: ${environments.count} (${environments.environments.join(', ')})`);
    for (const platform of cfg.platforms) {
      console.log(`  \u2713 Data Files (${platform}): ${platformData[platform].dataFiles.count}`);
    }
    console.log('');

    for (const platform of cfg.platforms) {
      const platformMetrics = {
        collections,
        totalRequests,
        dataFiles: platformData[platform].dataFiles
      };
      const reportHTML = generatePlatformReportHTML(key, cfg, platform, platformMetrics, timestamp);
      const reportPath = path.join(COVERAGE_DIR, `${key}_${platform}_coverage.html`);
      fs.writeFileSync(reportPath, reportHTML);
      console.log(`  \u2713 Report: ${reportPath}`);
    }
    console.log('');
  }

  const dashboardHTML = generateDashboardHTML(allResults, timestamp);
  const dashboardPath = path.join(COVERAGE_DIR, 'dashboard.html');
  fs.writeFileSync(dashboardPath, dashboardHTML);
  console.log('\u2705 Dashboard generated: ' + dashboardPath);

  let grandTotalCollections = 0;
  let grandTotalRequests = 0;
  let grandTotalDataFiles = 0;
  let grandTotalEnvironments = 0;

  for (const [key, result] of Object.entries(allResults)) {
    grandTotalCollections += result.collections.length;
    grandTotalRequests += result.totalRequests;
    grandTotalEnvironments += result.environments.count;
    for (const [platform, data] of Object.entries(result.platformData)) {
      grandTotalDataFiles += data.dataFiles.count;
    }
  }

  const summary = {
    timestamp: new Date().toISOString(),
    overall: {
      totalCollections: grandTotalCollections,
      totalRequests: grandTotalRequests,
      totalDataFiles: grandTotalDataFiles,
      totalEnvironments: grandTotalEnvironments,
      services: Object.keys(SERVICES).length
    },
    services: {}
  };

  for (const [key, result] of Object.entries(allResults)) {
    summary.services[key] = {
      collections: result.collections.length,
      requests: result.totalRequests,
      environments: result.environments.environments,
      platforms: {}
    };
    for (const [platform, data] of Object.entries(result.platformData)) {
      summary.services[key].platforms[platform] = {
        dataFiles: data.dataFiles.count
      };
    }
  }

  const summaryPath = path.join(COVERAGE_DIR, 'coverage-summary.json');
  fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
  console.log('\u2705 Summary JSON: ' + summaryPath);

  console.log('\n\u{1F389} All reports generated successfully!');
  console.log(`\n\u{1F4CA} Total: ${grandTotalCollections} collections, ${grandTotalRequests} requests, ${grandTotalDataFiles} data files`);
  console.log('\n   Open: ' + path.resolve(dashboardPath));

  return summary;
}

if (require.main === module) {
  generateAllReports();
}

module.exports = { generateAllReports, SERVICES };
