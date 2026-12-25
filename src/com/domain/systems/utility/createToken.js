const { chromium } = require('playwright');
//const { writeFile, readFile } = require("fs");
const path = require('path');
const fs = require("fs");
const myArgs = process.argv.slice(1);
const workspaceName =myArgs[1];
const env = myArgs[2];
const fileName =myArgs[3];
var workingDir = process.cwd();
const {  spawn } = require ('child_process');
var retryLoginRequested = false;
var retryInProgress = false;

//require("./logger");
var capturedAccessToken = null;
global.responseQueue = Promise.resolve();


console.log(require('dotenv').config({
  path: path.join(workingDir, './env/' + workspaceName + '/.env.' + env)
})
);


/* variables */
//var cookies;
var browser;
var context;
var page;

/*This function is for the login  */
async function LogintoApp(){

    browser = await chromium.launch({ headless: false });
    context = await browser.newContext();
   
  try {
    page = await pageAfterRetries(context, process.env.URL, "//div[text()='Login'] | //button[text()=' Login ']", 3);
    await page.waitForTimeout(5000);


    //TODO- Update the credentials as part of environment variables
    await page.locator("//div[text()='Login'] | //button[text()=' Login ']").click();
    await page.locator("//input[@id='username']").fill(process.env.User);
    await page.locator("//input[@id='password']").fill(process.env.Password);
   // await getAccessToken(page);
    await page.locator("//input[@id='kc-login']").click({timeout:5000});
    await page.waitForLoadState();
    cookies = await context.cookies();
    await page.waitForTimeout(5000);
    register401Handler(page);       // watch for 401s
    monitorAndRetryLogin(page);     // background retry loop

    
  } catch (err) {
    throw new Error(err.message);
  }
}

/* retry login in case applications redirects to login page*/
function register401Handler(page) {
  page.on("response", (response) => {
    try {
      if (response.status() === 401) {
        console.warn("401 detected:", response.url());

        // Trigger retry only if not already requested or in progress
        if (!retryLoginRequested && !retryInProgress) {
          retryLoginRequested = true;
          console.log("Login retry requested");
        }
      }

    } catch (err) {
      console.error("response handler error:", err.message);
    }
  });
}

async function monitorAndRetryLogin(page) {
  while (true) {

    if (retryLoginRequested && !retryInProgress) {
      retryInProgress = true;         // lock so only 1 retry happens
      retryLoginRequested = false;    // consume request

      console.log("Retrying login after 401...");
      await page.waitForTimeout(2000); // brief wait before retry
      try {
        const loginBtn = page.locator("//div[text()='Login'] | //button[text()=' Login ']");
        await loginBtn.waitFor({ timeout: 5000 });
        await loginBtn.click();
        console.log("Login retry successful");

      } catch (err) {
        console.error("Retry login failed:", err.message);
      }

      // unlock after retry is finished
      retryInProgress = false;
    }

    await page.waitForTimeout(1000);
  }
}
/* this function intercepts the keycloak refresh token request and fetches the access_token*/
async function getAccessToken(page){
  
   page.on("response",  (response) => {
    const url = response.url();
    
    // Match EXACT Keycloak token endpoint from .env file
    if (url .includes('protocol/openid-connect/token')) {
      responseQueue = responseQueue.then(async () => {
      console.log(">>> QUEUE START at", new Date().toISOString());
      capturedAccessToken = null;
      console.log(" Token endpoint hit:", url);

      try {
        const data = await response.json();   // <-- Parse the JSON body

        if (data?.access_token) {
          capturedAccessToken = data.access_token;
          console.log("\n ACCESS TOKEN FOUND:\n");
          console.log(capturedAccessToken);
           updateGlobalFileWithtokenValue(capturedAccessToken);
          console.log("<<< QUEUE END at", new Date().toISOString());
          console.log("-----------------------------------------");

        } else {
          console.log(" No access_token field in response.");
        }
      } catch (err) {
        console.error("Error parsing JSON token response:", err);
      }
    });
    }
  });
    

}
/* application login retry */
async function pageAfterRetries (context, url, locator, maxRetries)  {
  if (!maxRetries) return;

  const page = await context.newPage();
  await getAccessToken(page);
  await page.goto(process.env.URL);
  await page.waitForTimeout(5000);
  var count = await page.locator(locator).count();
  if (count == 0 ) {
      // Retry if this happens
      await page.close();
      return pageAfterRetries(context, url, locator, maxRetries - 1);
  }
  else if (count == 3){
    process.exit(1);
  }
 
  return page;
}


/* update the global environment file with token value */

  function updateGlobalFileWithtokenValue(_token){

  var workingDir = process.cwd();
  console.log("Working directory", workingDir);
  const filePath = path.join(workingDir, "./global_environment/workspace.postman_globals_cookie.json");
  try{
  const raw = fs.readFileSync(filePath, "utf8");
  const parsedData = JSON.parse(raw);   
    // updating name in json file
     const tokenObj = parsedData.values.find(v => v.key === "token");
    if (!tokenObj) {
          console.log("Token key not found in globals");
          return;
    }

    tokenObj.value = _token;//updating the current token

   fs.writeFileSync(
      filePath,
      JSON.stringify(parsedData, null, 2),
      "utf8"
    );
   
    console.log("Token updated in global file");
   // raw = await fs.promises.readFile(filePath, "utf8");
    console.log(JSON.stringify(parsedData));
    capturedAccessToken = null;
    
  } catch (err) {
    console.error("Error updating token file:", err);
  }
  
  }

  /* run the postman collection while the application is still logged in */
async function runPostmanAsync() {
  return new Promise((resolve) => {
    const cmd = spawn("node", [
      "runner/execution.js",
      workspaceName,
      env,
      fileName
    ], { shell: true, stdio: "inherit" });

    cmd.on("exit", () => {
      console.log("Postman run finished.");
      resolve();
    });
  });
}

/* This is the main function */
async function appToken(){
     updateGlobalFileWithtokenValue("");
    await LogintoApp();
  //  setTimeout(() => {
  //       updateGlobalFileWithtokenValue(capturedAccessToken);
  //        }, 3 * 60 * 1000);
    await new Promise(r => setTimeout(r, 5000)); 
   //  spawnSync("node" + " runner/execution.js " + workspaceName +" " + env + " "+ fileName, [], { shell: true, stdio: 'inherit' });
    await runPostmanAsync(); 
    await new Promise(r => setTimeout(r, 5000)); 
    await browser.close();
  

}
appToken();

